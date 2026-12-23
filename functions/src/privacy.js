const crypto = require("node:crypto");
const {getAuth} = require("firebase-admin/auth");
const logger = require("firebase-functions/logger");
const {fail} = require("./errors");
const {publicItemId} = require("../shared");
const {repairItem} = require("./maintenance");
const {dropPhotos, dropUploads} = require("./photos");
const {FieldValue, Timestamp, db, deleteAll, loadActor, refs, requireAuth, takeRateLimit} = require("./store");

const REAUTH_SECONDS = 10 * 60;
const EXPORT_LIMIT = 5000;

/**
 * Queues the deletion. The account stops working at once; onDeletionRequested does the rest.
 * Asks for a fresh sign-in, because a borrowed phone must not be able to erase an account.
 */
async function requestAccountDeletion({auth, nowMs}) {
  requireAuth(auth);
  if (nowMs / 1000 - (auth.token?.auth_time ?? 0) > REAUTH_SECONDS) {
    fail("reauth_required");
  }

  return db.runTransaction(async (transaction) => {
    const user = await transaction.get(refs.user(auth.uid));
    const job = await transaction.get(db.doc(`deletionJobs/${auth.uid}`));
    if (job.exists) {
      return {status: "queued"};
    }
    const now = Timestamp.fromMillis(nowMs);
    if (user.exists) {
      transaction.update(user.ref, {status: "deleting", updatedAt: now});
    }
    transaction.create(job.ref, {uid: auth.uid, state: "queued", requestedAt: now});
    return {status: "queued"};
  });
}

/**
 * Erases one account. Every step finds its own remaining work, so a crash or timeout halfway
 * is fixed by running it again from the top.
 */
async function runDeletion(uid, nowMs) {
  const counts = {};
  const repairParent = new Set();

  const posts = await db.collection("posts").where("userId", "==", uid).get();
  await dropUploads(uid);
  for (const post of posts.docs) {
    await dropPhotos(publicItemId("update", post.id));
    await db.recursiveDelete(refs.item("update", post.id));
    await db.recursiveDelete(post.ref);
  }
  counts.posts = posts.size;

  // Finds the source and the public copy: they name the author `userId` and `authorId`.
  counts.comments = await deleteAll(
    db.collectionGroup("comments").where("userId", "==", uid),
    (doc) => repairParent.add(doc.ref.parent.parent.id)
  );
  await deleteAll(db.collectionGroup("comments").where("authorId", "==", uid));
  counts.likes = await deleteAll(
    db.collectionGroup("reactions").where("userId", "==", uid),
    (doc) => repairParent.add(doc.ref.parent.parent.id)
  );
  for (const postId of repairParent) {
    await repairItem("update", postId);
  }

  const organizations = await db.collection("organizations").where("ownerUserId", "==", uid).get();
  for (const organization of organizations.docs) {
    const events = await db.collection("events").where("organizationId", "==", organization.id).get();
    for (const event of events.docs) {
      await dropPhotos(publicItemId("event", event.id));
      await refs.item("event", event.id).delete();
      await event.ref.delete();
    }
    await organization.ref.delete();
    counts.events = (counts.events ?? 0) + events.size;
  }
  const memberships = await db.collection("organizations").where("memberIds", "array-contains", uid).get();
  for (const organization of memberships.docs) {
    await organization.ref.update({memberIds: FieldValue.arrayRemove(uid)});
  }

  // Traces of this person in other people's accounts.
  counts.notifications = await deleteAll(db.collectionGroup("notifications").where("actorId", "==", uid));
  counts.blocks = await deleteAll(db.collectionGroup("blocks").where("blockedUserId", "==", uid));

  // Reports and decisions stay, so that staff learn from them, without this person in them.
  // The document id of a report held the uid of who sent it, so that one is replaced.
  const now = Timestamp.fromMillis(nowMs);
  const sent = await db.collection("reports").where("reporterUserId", "==", uid).get();
  for (const report of sent.docs) {
    await db.collection("reports").add({...report.data(), reporterUserId: null});
    await report.ref.delete();
  }
  counts.reports = sent.size;
  const about = await db.collection("reports").where("targetUserId", "==", uid).get();
  for (const report of about.docs) {
    const isOpen = report.data().status === "open";
    await report.ref.update({
      targetUserId: null, targetTitle: "", targetTitleAr: null, targetPreview: "", note: "",
      // There is nothing left to decide about.
      ...(isOpen ? {status: "gone", closedAt: now, updatedAt: now} : {}),
    });
  }
  const decisions = await db.collection("moderationActions").where("targetUserId", "==", uid).get();
  for (const decision of decisions.docs) {
    await decision.ref.update({
      targetUserId: null, targetPreview: "",
      ...(decision.data().targetType === "user" ? {targetId: "deleted"} : {}),
    });
  }
  const decided = await db.collection("moderationActions").where("actorUserId", "==", uid).get();
  for (const decision of decided.docs) {
    await decision.ref.update({actorName: null});
  }

  await deleteAll(db.collection("photoDrafts").where("uid", "==", uid));
  await deleteAll(db.collection("operations").where("uid", "==", uid));
  await deleteAll(db.collection("rateLimits").where("uid", "==", uid));
  await db.recursiveDelete(refs.user(uid));
  await getAuth().deleteUser(uid).catch((error) => {
    if (error.code !== "auth/user-not-found") {
      throw error;
    }
  });

  // The receipt proves the work was done and cannot be traced back to a person.
  const receiptId = crypto.createHash("sha256").update(uid).digest("hex");
  await db.doc(`deletionReceipts/${receiptId}`).set({
    counts,
    completedAt: Timestamp.fromMillis(nowMs),
  });
  await db.doc(`deletionJobs/${uid}`).delete();
  logger.info("Account deleted", {receiptId, counts});
  return counts;
}

function toPlain(value) {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (Array.isArray(value)) {
    return value.map(toPlain);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, toPlain(inner)]));
  }
  return value;
}

/** Everything the account owns, as one JSON text the app offers to share or save. */
async function exportMyData({auth, nowMs}) {
  await db.runTransaction(async (transaction) => {
    await loadActor(transaction, auth);
    (await takeRateLimit(transaction, auth.uid, "exportMyData", nowMs))();
  });

  const read = async (query) => (await query.limit(EXPORT_LIMIT).get()).docs
    .map((doc) => ({id: doc.id, ...toPlain(doc.data())}));
  const {uid} = auth;
  const [profile, posts, comments, likes, saved, notifications, blocks, reports] = await Promise.all([
    refs.user(uid).get().then((doc) => toPlain(doc.data())),
    read(db.collection("posts").where("userId", "==", uid)),
    read(db.collectionGroup("comments").where("userId", "==", uid)),
    read(db.collectionGroup("reactions").where("userId", "==", uid)),
    read(db.collection(`users/${uid}/favorites`)),
    read(db.collection(`users/${uid}/notifications`)),
    read(db.collection(`users/${uid}/blocks`)),
    read(db.collection("reports").where("reporterUserId", "==", uid)),
  ]);

  return {
    json: JSON.stringify({
      exportedAt: new Date(nowMs).toISOString(),
      profile, posts, comments, likes, saved, notifications, blocks, reports,
    }, null, 2),
  };
}

module.exports = {exportMyData, requestAccountDeletion, runDeletion};
