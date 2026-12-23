const {LIMITS, REASONS_FOR, REPORT_TARGETS, SCHEMA_VERSION} = require("../shared");
const {fail, failField} = require("./errors");
const {Timestamp, db, loadActor, publicName, refs, requireAuth, takeRateLimit} = require("./store");
const v = require("./validate");

const URGENT = ["unsafe", "offensive", "privacy"];

function readTarget(data) {
  const targetType = v.oneOf(data, "targetType", REPORT_TARGETS);
  const targetId = v.documentId(data, "targetId");
  const targetPostId = targetType === "comment" ? v.documentId(data, "postId") : null;
  return {targetType, targetId, targetPostId};
}

function targetRef({targetType, targetId, targetPostId}) {
  switch (targetType) {
    case "comment": return refs.comment(targetPostId, targetId);
    case "event": return refs.event(targetId);
    case "place": return refs.place(targetId);
    case "user": return refs.user(targetId);
    default: return refs.post(targetId);
  }
}

function targetKey({targetType, targetId, targetPostId}) {
  return [targetType, targetPostId, targetId].filter(Boolean).join(":");
}

const shorten = (text, size) => [...text].length > size ? `${[...text].slice(0, size - 1).join("")}…` : text;

/**
 * What is needed to talk about something without opening it: a title for the inbox of whoever wrote
 * or reported it, and enough words for staff to judge. Never an email address.
 */
function whatItIs({targetType, targetId}, data) {
  if (!data) {
    return {exists: false, userId: null, title: "", titleAr: null, preview: ""};
  }
  if (targetType === "user") {
    const name = data.username ?? "";
    return {exists: true, userId: targetId, title: name, titleAr: null, preview: name};
  }
  if (targetType === "place") {
    const {en = "", ar = null} = data.name ?? {};
    return {exists: true, userId: null, title: en, titleAr: ar, preview: en};
  }
  const words = data.text ?? data.description ?? "";
  return {
    exists: data.state !== "deleted",
    userId: data.userId ?? data.createdBy ?? null,
    title: data.title ?? shorten(words, LIMITS.title),
    titleAr: data.titleAr ?? null,
    preview: [data.title, words].filter(Boolean).join(": ").slice(0, 300),
  };
}

/** One open report per person and target. Reporting again updates it and returns the same id. */
async function submitReport({data, auth, nowMs}) {
  const target = readTarget(data);
  const reason = v.oneOf(data, "reason", REASONS_FOR[target.targetType]);
  const note = v.optionalText(data, "note", LIMITS.reportNote, {multiline: true});

  return db.runTransaction(async (transaction) => {
    await loadActor(transaction, auth);
    if (target.targetType === "user" && target.targetId === auth.uid) {
      failField("targetId");
    }
    const commitRateLimit = await takeRateLimit(transaction, auth.uid, "submitReport", nowMs);
    const reportId = [auth.uid, target.targetType, target.targetId].join("_");
    const [report, subject] = await Promise.all([
      transaction.get(refs.report(reportId)),
      transaction.get(targetRef(target)),
    ]);
    if (!subject.exists || subject.data().state === "deleted") {
      fail("not_found");
    }

    const now = Timestamp.fromMillis(nowMs);
    const it = whatItIs(target, subject.data());
    const isWaiting = report.data()?.status === "open";
    commitRateLimit();
    transaction.set(refs.report(reportId), {
      schemaVersion: SCHEMA_VERSION,
      reporterUserId: auth.uid,
      ...target,
      targetKey: targetKey(target),
      targetUserId: it.userId,
      targetTitle: it.title,
      targetTitleAr: it.titleAr,
      targetPreview: it.preview,
      reason,
      note: note ?? "",
      severity: URGENT.includes(reason) ? "high" : "normal",
      status: "open",
      // What was answered before and is reported again waits from now on, not since the first time.
      createdAt: isWaiting ? report.data().createdAt : now,
      updatedAt: now,
    });
    return {reportId};
  });
}

/**
 * Whoever wrote something that staff hid, or was suspended, can ask for a second look, once for each
 * decision. It waits in the same list as the reports. A suspended account can do this and nothing else.
 */
async function askAgain({data, auth, nowMs}) {
  const actionId = v.documentId(data, "actionId");
  const note = v.requiredText(data, "note", LIMITS.reportNote, {min: 3, multiline: true});
  requireAuth(auth);

  return db.runTransaction(async (transaction) => {
    const reportId = `appeal_${actionId}`;
    const line = refs.notification(auth.uid, `decision_${actionId}`);
    const [action, asked, inbox] = await Promise.all([
      transaction.get(db.doc(`moderationActions/${actionId}`)),
      transaction.get(refs.report(reportId)),
      transaction.get(line),
    ]);
    const decision = action.data();
    if (decision?.targetUserId !== auth.uid || !["hide", "suspend_user"].includes(decision.action)) {
      fail("not_found");
    }
    if (asked.exists) {
      return {reportId};
    }
    const {targetType, targetId, targetPostId} = decision;
    const target = {targetType, targetId, targetPostId};
    const subject = (await transaction.get(targetRef(target))).data();
    if (subject?.status !== "suspended" && subject?.state !== "hidden") {
      fail("not_found");
    }

    const now = Timestamp.fromMillis(nowMs);
    const it = whatItIs(target, subject);
    transaction.create(refs.report(reportId), {
      schemaVersion: SCHEMA_VERSION,
      reporterUserId: auth.uid,
      ...target,
      targetKey: targetKey(target),
      targetUserId: auth.uid,
      targetTitle: it.title,
      targetTitleAr: it.titleAr,
      targetPreview: it.preview,
      reason: "appeal",
      note,
      // Who decided, and why, so that someone else can look at it.
      decision: {actionId, rule: decision.rule, reason: decision.reason, actorUserId: decision.actorUserId, actorName: decision.actorName},
      severity: "high",
      status: "open",
      createdAt: now,
      updatedAt: now,
    });
    if (inbox.exists) {
      transaction.update(line, {askedAt: now});
    }
    return {reportId};
  });
}

/** The app hides a blocked person's content; the backend stops them from interacting. */
async function setBlock({data, auth, nowMs}) {
  const userId = v.documentId(data, "userId");
  const blocked = v.bool(data, "blocked");
  if (userId === auth?.uid) {
    failField("userId");
  }

  return db.runTransaction(async (transaction) => {
    await loadActor(transaction, auth);
    const commitRateLimit = await takeRateLimit(transaction, auth.uid, "setBlock", nowMs);
    const other = await transaction.get(refs.user(userId));

    commitRateLimit();
    if (blocked) {
      if (!other.exists) {
        fail("not_found");
      }
      transaction.set(refs.block(auth.uid, userId), {
        blockedUserId: userId,
        username: publicName(other.data()),
        createdAt: Timestamp.fromMillis(nowMs),
      });
    } else {
      transaction.delete(refs.block(auth.uid, userId));
    }
    return {userId, blocked};
  });
}

module.exports = {askAgain, readTarget, setBlock, submitReport, targetKey, targetRef, whatItIs};
