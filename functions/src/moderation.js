const {CONTENT_RULES, LIMITS, STAFF_ACTIONS, publicItemId} = require("../shared");
const {fail, failField} = require("./errors");
const {notification} = require("./inbox");
const {buildEventItem, buildPlaceItem, buildPublicComment, buildUpdateItem} = require("./publicItems");
const {readTarget, targetKey, targetRef, whatItIs} = require("./safety");
const {DAY_MS, FieldValue, Timestamp, db, loadActor, logDecision, publicName, refs, runOnce} = require("./store");
const v = require("./validate");

/** The words of what was decided about stay in the log this long. The decision itself stays. */
const PREVIEW_DAYS = 180;
const KIND = {post: "update", event: "event", place: "place"};
/** Which open reports a decision answers. An appeal asks to put something back, so hiding more does not answer it. */
const ANSWERS = {
  reports: ["hide", "suspend_user", "correct", "dismiss"],
  appeals: ["restore", "reinstate_user", "dismiss"],
};
const STATUS = {
  hide: "action_taken",
  suspend_user: "action_taken",
  correct: "corrected",
  dismiss: "dismissed",
  restore: "action_taken",
  reinstate_user: "action_taken",
};
/** What whoever wrote it, or was suspended, is told. */
const TELL = {
  hide: "content_hidden",
  restore: "content_restored",
  suspend_user: "account_suspended",
  reinstate_user: "account_restored",
};

/**
 * One staff decision: change the item, its public copy, the open reports about it and the log
 * together, or not at all. Everyone it concerns finds a line in their inbox.
 */
async function moderate({data, auth, nowMs}) {
  const requestId = v.requestId(data);
  const action = v.oneOf(data, "action", STAFF_ACTIONS);
  const target = readTarget(data);
  const reason = v.requiredText(data, "reason", LIMITS.moderationReason, {min: 3});
  const isUserAction = action.endsWith("_user");
  const isAnswerOnly = action === "dismiss" || action === "correct";
  if (isUserAction !== (target.targetType === "user") && !isAnswerOnly) {
    failField("action");
  }
  // Whoever wrote something is told which rule it broke. Nobody wrote a place, it may just have closed.
  const needsRule = action === "suspend_user" || (action === "hide" && target.targetType !== "place");
  const rule = needsRule ? v.oneOf(data, "rule", CONTENT_RULES) : null;

  return runOnce({auth, action: "moderate", requestId, payload: {action, target, reason, rule}, nowMs},
    async (transaction) => {
      const actor = await loadActor(transaction, auth, {staff: true});
      const subject = await transaction.get(targetRef(target));
      // Reports about something its author deleted for good can still be answered.
      if (!subject.exists && !isAnswerOnly) {
        fail("not_found");
      }
      const before = stateOf(target, subject);
      if (isUserAction) {
        // Staff accounts are only suspended by an admin, and nobody suspends themselves.
        const isStaff = ["moderator", "admin"].includes(subject.data().role);
        if (subject.id === auth.uid || (isStaff && actor.role !== "admin")) {
          fail("not_allowed");
        }
      }
      // Suspending someone takes down everything they shared, so it answers every report about them.
      const about = action === "suspend_user" ?
        ["targetUserId", "==", target.targetId] : ["targetKey", "==", targetKey(target)];
      const open = await transaction.get(
        db.collection("reports").where(...about).where("status", "==", "open").limit(200)
      );
      const context = action === "restore" ? await loadForRestore(transaction, subject) : null;
      const parentItem = target.targetType === "comment" ?
        await transaction.get(refs.item("update", target.targetPostId)) : null;

      const now = Timestamp.fromMillis(nowMs);
      const after = applyDecision(transaction, {action, target, subject, before, context, parentItem, now});

      const answered = open.docs.filter((doc) => ANSWERS[doc.data().reason === "appeal" ? "appeals" : "reports"].includes(action));
      const it = whatItIs(target, subject.data());
      const actionId = logDecision(transaction, actor, {
        action,
        ...target,
        targetUserId: it.userId,
        targetPreview: it.preview,
        previewUntil: Timestamp.fromMillis(nowMs + PREVIEW_DAYS * DAY_MS),
        before,
        after,
        rule,
        reason,
        reportIds: answered.map((doc) => doc.id),
        nowMs,
      });
      answered.forEach((doc) => transaction.update(doc.ref, {
        status: STATUS[action],
        resolvedBy: auth.uid,
        actionId,
        closedAt: now,
        updatedAt: now,
      }));
      tell(transaction, {action, target, it, rule, actionId, answered, hasChanged: before !== after, nowMs});
      return {actionId, closedReports: answered.length};
    });
}

function stateOf(target, subject) {
  if (!subject.exists) {
    return "gone";
  }
  return target.targetType === "user" ? subject.data().status : subject.data().state;
}

/** The public id of what a decision or a report is about. Null for a person. */
function publicIdOf({targetType, targetId, targetPostId}) {
  if (targetType === "comment") {
    return publicItemId("update", targetPostId);
  }
  return KIND[targetType] ? publicItemId(KIND[targetType], targetId) : null;
}

/** Whoever wrote it hears what happened and which rule it was. Whoever reported it hears how it ended. */
function tell(transaction, {action, target, it, rule, actionId, answered, hasChanged, nowMs}) {
  const type = TELL[action];
  const toAuthor = Boolean(type) && hasChanged && it.userId !== null;
  if (toAuthor) {
    transaction.set(refs.notification(it.userId, `decision_${actionId}`), notification(type, {
      targetType: target.targetType,
      title: it.title,
      titleAr: it.titleAr,
      // What is hidden has no page to open.
      itemId: action === "restore" ? publicIdOf(target) : null,
      actionId,
      rule,
      askedAt: null,
      nowMs,
    }));
  }

  const staysPublic = it.exists && (action === "dismiss" || action === "correct");
  for (const doc of answered) {
    const report = doc.data();
    if (report.reporterUserId && !(toAuthor && report.reporterUserId === it.userId)) {
      // Named by the report and not by what was decided about: a person can be suspended for a comment.
      transaction.set(refs.notification(report.reporterUserId, `report_${doc.id}_${actionId}`), notification("report_closed", {
        targetType: report.targetType,
        title: report.targetTitle ?? "",
        titleAr: report.targetTitleAr ?? null,
        actor: {uid: report.targetUserId ?? null},
        itemId: staysPublic && report.reason !== "appeal" ? publicIdOf(target) : null,
        outcome: STATUS[action],
        isSecondLook: report.reason === "appeal",
        nowMs,
      }));
    }
  }
}

/** Everything needed to put an item back in public, read before the first write. */
async function loadForRestore(transaction, subject) {
  const data = subject.data();
  const authorId = data.userId ?? null;
  const [author, place, organization] = await Promise.all([
    authorId ? transaction.get(refs.user(authorId)) : null,
    data.placeId ? transaction.get(refs.place(data.placeId)) : null,
    data.organizationId ? transaction.get(refs.organization(data.organizationId)) : null,
  ]);
  return {
    authorIsActive: !authorId || author.data()?.status === "active",
    authorName: publicName(author?.data()),
    place: place?.data()?.state === "published" ? place.data() : null,
    organization: organization?.data() ?? null,
  };
}

function applyDecision(transaction, {action, target, subject, before, context, parentItem, now}) {
  if (action === "dismiss" || action === "correct") {
    return before;
  }
  if (action === "suspend_user" || action === "reinstate_user") {
    const status = action === "suspend_user" ? "suspended" : "active";
    // onUserChanged removes or rebuilds the person's public content.
    transaction.update(subject.ref, {status, updatedAt: now});
    return status;
  }

  const wanted = action === "hide" ? "hidden" : "published";
  if (before === wanted) {
    return before;
  }
  if (before !== "published" && before !== "hidden") {
    fail("not_found");
  }
  // `heldByStaff` keeps an import or an edit from quietly publishing it again.
  transaction.update(subject.ref, {state: wanted, heldByStaff: action === "hide", updatedAt: now});
  setPublicCopy(transaction, {show: action === "restore", target, subject, context, parentItem});
  return wanted;
}

function setPublicCopy(transaction, {show, target, subject, context, parentItem}) {
  const {targetType, targetId, targetPostId} = target;
  const source = {...subject.data(), state: show ? "published" : "hidden"};

  if (targetType === "comment") {
    const copy = refs.itemComment(targetPostId, targetId);
    if (show && context.authorIsActive) {
      transaction.set(copy, buildPublicComment(targetPostId, targetId, source, context.authorName));
    } else {
      transaction.delete(copy);
    }
    const step = {commentCount: FieldValue.increment(show ? 1 : -1)};
    transaction.update(refs.post(targetPostId), step);
    if (parentItem.exists) {
      transaction.update(parentItem.ref, step);
    }
    return;
  }

  const kind = KIND[targetType];
  const item = refs.item(kind, targetId);
  if (!show || !context.authorIsActive) {
    transaction.delete(item);
  } else if (kind === "update") {
    transaction.set(item, buildUpdateItem(targetId, source, context));
  } else if (kind === "event") {
    transaction.set(item, buildEventItem(targetId, source, context));
  } else {
    transaction.set(item, buildPlaceItem(targetId, source));
  }
}

module.exports = {moderate};
