const crypto = require("node:crypto");
const {getAuth} = require("firebase-admin/auth");
const {BRAND, CURRENT_TERMS_VERSION, EVENT_SLOTS, LIMITS} = require("../shared");
const {fail, failField} = require("./errors");
const {Timestamp, db, loadActor, logDecision, refs, requireAuth, runOnce, takeRateLimit} = require("./store");
const v = require("./validate");

const USERNAME = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]*$/u;
const APP_NAMES = Object.values(BRAND.name).map((name) => name.toLowerCase());
const RESERVED = ["admin", "administrator", "moderator", "support", "الدعم", ...APP_NAMES];

/** Never derived from the email address. */
function defaultUsername() {
  return `Member ${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

function username(data) {
  const value = v.requiredText(data, "username", LIMITS.username, {min: LIMITS.usernameMin});
  if (!USERNAME.test(value) || RESERVED.includes(value.toLowerCase())) {
    failField("username");
  }
  return value;
}

function acceptedTerms(data, nowMs) {
  if (data.acceptTermsVersion === undefined) {
    return null;
  }
  if (data.acceptTermsVersion !== CURRENT_TERMS_VERSION) {
    failField("acceptTermsVersion");
  }
  return {version: CURRENT_TERMS_VERSION, acceptedAt: Timestamp.fromMillis(nowMs)};
}

/** Slots held by promoted events that have not ended. The rest expire by themselves. */
function liveSlots(organization, nowMs) {
  return Object.fromEntries(
    Object.entries(organization.activeEvents ?? {}).filter(([, endsAtMs]) => endsAtMs > nowMs)
  );
}

function slotLimit(organization) {
  const usable = ["active", "trial"].includes(organization.planStatus);
  return usable ? EVENT_SLOTS[organization.planLevel] ?? 0 : 0;
}

function accountView(auth, user, organizationSnapshot, nowMs) {
  const organization = organizationSnapshot?.exists ? organizationSnapshot.data() : null;
  return {
    userId: auth.uid,
    username: user.username,
    role: user.role,
    status: user.status,
    emailVerified: auth.token?.email_verified === true,
    termsAccepted: (user.terms?.version ?? 0) >= CURRENT_TERMS_VERSION,
    organization: organization && {
      organizationId: organizationSnapshot.id,
      name: organization.name,
      verified: organization.verified === true,
      planLevel: organization.planLevel,
      planStatus: organization.planStatus,
      slotLimit: slotLimit(organization),
      slotsUsed: Object.keys(liveSlots(organization, nowMs)).length,
    },
  };
}

/**
 * Creates the account document once, and afterwards only fills in what is missing.
 * Safe to call on every launch and from two devices at the same moment.
 */
async function bootstrapAccount({data, auth, nowMs}) {
  requireAuth(auth);
  const requested = data.username === undefined ? null : username(data);
  const language = data.language === undefined ? "en" : v.oneOf(data, "language", ["en", "ar"]);
  const terms = acceptedTerms(data, nowMs);

  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(refs.user(auth.uid));
    const current = snapshot.data() ?? {};
    if (current.status === "deleting") {
      fail("account_deleting");
    }

    const now = Timestamp.fromMillis(nowMs);
    const defaults = {
      id: auth.uid,
      email: auth.token?.email ?? null,
      role: "user",
      status: "active",
      username: requested ?? defaultUsername(),
      bio: "",
      language,
      privacyMode: false,
      leaderboardOptIn: false,
      xp: 0,
      organizationId: null,
      terms: null,
      createdAt: now,
    };
    const missing = Object.fromEntries(
      Object.entries(defaults).filter(([key]) => current[key] === undefined)
    );
    if (terms && (current.terms?.version ?? 0) < terms.version) {
      missing.terms = terms;
    }

    const user = {...current, ...missing};
    const organization = user.organizationId ?
      await transaction.get(refs.organization(user.organizationId)) : null;
    if (Object.keys(missing).length > 0) {
      transaction.set(refs.user(auth.uid), {...missing, updatedAt: now}, {merge: true});
    }
    return {account: accountView(auth, user, organization, nowMs)};
  });
}

/** A username or privacy change reaches old posts and comments through onUserChanged. */
async function updateProfile({data, auth, nowMs}) {
  const changes = {};
  if (data.username !== undefined) {
    changes.username = username(data);
  }
  if (data.bio !== undefined) {
    changes.bio = v.requiredText(data, "bio", LIMITS.bio, {min: 0, multiline: true});
  }
  for (const field of ["privacyMode", "leaderboardOptIn"]) {
    if (data[field] !== undefined) {
      changes[field] = v.bool(data, field);
    }
  }
  const terms = acceptedTerms(data, nowMs);
  if (terms) {
    changes.terms = terms;
  }

  return db.runTransaction(async (transaction) => {
    const actor = await loadActor(transaction, auth);
    const commitRateLimit = await takeRateLimit(transaction, auth.uid, "updateProfile", nowMs);
    const organization = actor.organizationId ?
      await transaction.get(refs.organization(actor.organizationId)) : null;

    commitRateLimit();
    transaction.update(refs.user(auth.uid), {...changes, updatedAt: Timestamp.fromMillis(nowMs)});
    return {account: accountView(auth, {...actor, ...changes}, organization, nowMs)};
  });
}

/** An admin knows people by their email address, not by an id. */
async function findByEmail(address) {
  try {
    return (await getAuth().getUserByEmail(address)).uid;
  } catch (error) {
    if (error.code === "auth/user-not-found") {
      fail("not_found");
    }
    throw error;
  }
}

/** Staff changes to who may do what. Each one leaves an audit record in the same transaction. */
async function setUserRole({data, auth, nowMs}) {
  const requestId = v.requestId(data);
  const address = v.email(data, "email");
  const role = v.oneOf(data, "role", ["user", "moderator", "admin"]);
  const reason = v.requiredText(data, "reason", LIMITS.moderationReason, {min: 3});

  return runOnce({auth, action: "setUserRole", requestId, payload: {address, role, reason}, nowMs},
    async (transaction) => {
      const actor = await loadActor(transaction, auth, {admin: true});
      const userId = await findByEmail(address);
      if (userId === auth.uid) {
        fail("not_allowed");
      }
      const target = await transaction.get(refs.user(userId));
      if (!target.exists) {
        fail("not_found");
      }

      const now = Timestamp.fromMillis(nowMs);
      transaction.update(target.ref, {role, updatedAt: now});
      logDecision(transaction, actor, {
        action: "set_role",
        targetType: "user",
        targetId: userId,
        targetUserId: userId,
        targetPreview: target.data().username ?? "",
        before: target.data().role,
        after: role,
        reason,
        nowMs,
      });
      return {userId, role};
    });
}

/** Creates the organization for an account, or changes its plan and verification. */
async function setOrganization({data, auth, nowMs}) {
  const requestId = v.requestId(data);
  const address = v.email(data, "email");
  const input = {
    name: v.requiredText(data, "name", LIMITS.organizationName, {min: 2}),
    verified: v.bool(data, "verified"),
    planLevel: v.oneOf(data, "planLevel", Object.keys(EVENT_SLOTS)),
    planStatus: v.oneOf(data, "planStatus", ["active", "trial", "inactive"]),
  };

  return runOnce({auth, action: "setOrganization", requestId, payload: {address, ...input}, nowMs},
    async (transaction) => {
      const actor = await loadActor(transaction, auth, {admin: true});
      const ownerUserId = await findByEmail(address);
      const owner = await transaction.get(refs.user(ownerUserId));
      if (!owner.exists) {
        fail("not_found");
      }
      const organizationId = owner.data().organizationId ?? ownerUserId;
      const current = await transaction.get(refs.organization(organizationId));

      const now = Timestamp.fromMillis(nowMs);
      transaction.set(refs.organization(organizationId), {
        ...input,
        ownerUserId,
        memberIds: current.data()?.memberIds ?? [ownerUserId],
        activeEvents: current.data()?.activeEvents ?? {},
        createdAt: current.data()?.createdAt ?? now,
        updatedAt: now,
      });
      transaction.update(owner.ref, {
        organizationId,
        role: owner.data().role === "user" ? "organization" : owner.data().role,
        updatedAt: now,
      });
      logDecision(transaction, actor, {
        action: "set_organization",
        targetType: "organization",
        targetId: organizationId,
        targetUserId: ownerUserId,
        targetPreview: input.name,
        before: current.exists ? `${current.data().planLevel}/${current.data().planStatus}` : null,
        after: `${input.planLevel}/${input.planStatus}`,
        reason: input.name,
        nowMs,
      });
      return {organizationId};
    });
}

module.exports = {
  bootstrapAccount,
  liveSlots,
  setOrganization,
  setUserRole,
  slotLimit,
  updateProfile,
};
