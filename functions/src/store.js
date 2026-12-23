const crypto = require("node:crypto");
const {getApps, initializeApp} = require("firebase-admin/app");
const {FieldValue, Timestamp, getFirestore} = require("firebase-admin/firestore");
const {
  CURRENT_TERMS_VERSION,
  DEFAULT_PUBLIC_CONFIG,
  RATE_LIMITS,
  publicItemId,
} = require("../shared");
const {ALLOW_UNVERIFIED_EMAIL} = require("./config");
const {fail} = require("./errors");

if (getApps().length === 0) {
  initializeApp();
}

const db = getFirestore();
const DAY_MS = 24 * 60 * 60 * 1000;
const RECEIPT_DAYS = 30;
const STAFF_ROLES = ["moderator", "admin"];
const PAGE = 200;

const refs = {
  user: (uid) => db.doc(`users/${uid}`),
  block: (uid, blockedUid) => db.doc(`users/${uid}/blocks/${blockedUid}`),
  notification: (uid, id) => db.doc(`users/${uid}/notifications/${id}`),
  xpEvent: (uid, id) => db.doc(`users/${uid}/xpEvents/${id}`),
  organization: (id) => db.doc(`organizations/${id}`),
  post: (id) => db.doc(`posts/${id}`),
  comment: (postId, id) => db.doc(`posts/${postId}/comments/${id}`),
  reaction: (postId, uid) => db.doc(`posts/${postId}/reactions/${uid}`),
  event: (id) => db.doc(`events/${id}`),
  place: (id) => db.doc(`places/${id}`),
  item: (kind, id) => db.doc(`discoverableItems/${publicItemId(kind, id)}`),
  itemComment: (postId, id) => db.doc(`discoverableItems/${publicItemId("update", postId)}/comments/${id}`),
  report: (id) => db.doc(`reports/${id}`),
  operation: (uid, requestId) => db.doc(`operations/${uid}_${requestId}`),
  rateLimit: (uid, action) => db.doc(`rateLimits/${uid}_${action}`),
  publicConfig: () => db.doc("config/public"),
};

/** Same value, same text, whatever order the keys arrived in. */
function stableStringify(value) {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }
  if (value !== null && typeof value === "object") {
    return `{${Object.keys(value).sort().filter((key) => value[key] !== undefined)
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

function fingerprint(value) {
  return crypto.createHash("sha256").update(stableStringify(value)).digest("hex");
}

/**
 * The id of what a request creates. Known before the work starts, so that a photo can be prepared
 * for it, and the same on every retry.
 */
function newId(uid, requestId) {
  return fingerprint({uid, requestId}).slice(0, 20);
}

/** Kill switches. A missing document or field means the default in shared/contracts. */
async function loadFlags(transaction) {
  const ref = refs.publicConfig();
  const snapshot = await (transaction ? transaction.get(ref) : ref.get());
  return {...DEFAULT_PUBLIC_CONFIG.flags, ...(snapshot.data()?.flags ?? {})};
}

function requireAuth(auth) {
  if (!auth?.uid) {
    fail("sign_in_required");
  }
  return auth;
}

/**
 * The account behind a call, read fresh so a suspension or role change applies at once.
 * `contribute` adds the checks for anything other people will see.
 */
async function loadActor(transaction, auth, {contribute = false, staff = false, admin = false} = {}) {
  requireAuth(auth);
  const snapshot = await transaction.get(refs.user(auth.uid));
  if (!snapshot.exists) {
    fail("account_missing");
  }

  const user = snapshot.data();
  if (user.status === "deleting") {
    fail("account_deleting");
  }
  if (user.status === "suspended") {
    fail("account_suspended");
  }
  if ((staff && !STAFF_ROLES.includes(user.role)) || (admin && user.role !== "admin")) {
    fail("not_allowed");
  }
  if (contribute) {
    if (!ALLOW_UNVERIFIED_EMAIL.value() && auth.token?.email_verified !== true) {
      fail("email_unverified");
    }
    if ((user.terms?.version ?? 0) < CURRENT_TERMS_VERSION) {
      fail("terms_required");
    }
  }

  return {uid: auth.uid, ...user, publicName: publicName(user)};
}

function publicName(user) {
  return user?.privacyMode === true || !user?.username ? null : user.username;
}

/** Counts a call against the account's hourly allowance. Reads now, writes when `commit` runs. */
async function takeRateLimit(transaction, uid, action, nowMs) {
  const rule = RATE_LIMITS[action];
  const ref = refs.rateLimit(uid, action);
  const current = (await transaction.get(ref)).data();
  const windowMs = rule.windowSeconds * 1000;
  const inWindow = current && nowMs < current.windowStart + windowMs;
  const count = inWindow ? current.count : 0;
  const windowStart = inWindow ? current.windowStart : nowMs;

  if (count >= rule.max) {
    fail("rate_limited", {retryAfterSeconds: Math.ceil((windowStart + windowMs - nowMs) / 1000)});
  }

  return () => transaction.set(ref, {
    uid,
    action,
    windowStart,
    count: count + 1,
    expiresAt: Timestamp.fromMillis(windowStart + windowMs + DAY_MS),
  });
}

/**
 * Runs a change exactly once per `requestId`, however often the call is repeated.
 *
 * The receipt is written in the same transaction as the change. A repeat returns the
 * first answer; the same id with different input is refused.
 *
 * `work(transaction)` must do every read before its first write (a Firestore rule) and
 * return the response.
 */
async function runOnce({auth, action, requestId, payload, nowMs}, work) {
  requireAuth(auth);
  const ref = refs.operation(auth.uid, requestId);
  const hash = fingerprint({action, payload});

  return db.runTransaction(async (transaction) => {
    const receipt = await transaction.get(ref);
    if (receipt.exists) {
      if (receipt.data().fingerprint !== hash) {
        fail("request_id_reused");
      }
      return receipt.data().result;
    }

    const result = await work(transaction);
    transaction.set(ref, {
      uid: auth.uid,
      action,
      fingerprint: hash,
      result,
      createdAt: Timestamp.fromMillis(nowMs),
      expiresAt: Timestamp.fromMillis(nowMs + RECEIPT_DAYS * DAY_MS),
    });
    return result;
  });
}

/**
 * One line in the log of what staff did. Written in the same transaction as the change itself, so
 * neither exists without the other. `reason` is for the staff, `rule` is what others are told.
 */
function logDecision(transaction, actor, {nowMs, targetPostId = null, targetUserId = null, targetPreview = "", rule = null, ...decision}) {
  const ref = db.collection("moderationActions").doc();
  transaction.create(ref, {
    actorUserId: actor.uid,
    actorName: actor.username ?? null,
    targetPostId,
    targetUserId,
    targetPreview,
    rule,
    ...decision,
    createdAt: Timestamp.fromMillis(nowMs),
  });
  return ref.id;
}

/** Runs `visit` over a query in document order, one page at a time. */
async function eachDocument(query, visit) {
  let last = null;
  for (;;) {
    let page = query.limit(PAGE);
    if (last) {
      page = page.startAfter(last);
    }
    const snapshot = await page.get();
    for (const doc of snapshot.docs) {
      await visit(doc);
    }
    if (snapshot.size < PAGE) {
      return;
    }
    last = snapshot.docs[snapshot.docs.length - 1];
  }
}

/** Deletes every document a query returns, page by page. Safe to repeat. */
async function deleteAll(query, onBatch) {
  let total = 0;
  for (;;) {
    const page = await query.limit(PAGE).get();
    if (page.empty) {
      return total;
    }
    const batch = db.batch();
    for (const doc of page.docs) {
      await onBatch?.(doc, batch);
      batch.delete(doc.ref);
    }
    await batch.commit();
    total += page.size;
  }
}

module.exports = {
  DAY_MS,
  FieldValue,
  STAFF_ROLES,
  Timestamp,
  db,
  deleteAll,
  eachDocument,
  fingerprint,
  loadActor,
  loadFlags,
  logDecision,
  newId,
  publicName,
  refs,
  requireAuth,
  runOnce,
  takeRateLimit,
};
