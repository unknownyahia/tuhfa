const logger = require("firebase-functions/logger");
const {msToWallTime, publicItemId, wordsOf} = require("../shared");
const {clearOldPhotos, dropPhotos} = require("./photos");
const {buildEventItem, buildPlaceItem, buildPublicComment, buildUpdateItem} = require("./publicItems");
const {DAY_MS, FieldValue, Timestamp, db, deleteAll, eachDocument, publicName, refs} = require("./store");
const {checkGoals} = require("./usage");

const PAGE = 200;
const PURGE_AFTER_DAYS = 30;
const PAST_EVENT_DAYS = 30;
const CLOSED_REPORT_DAYS = 180;
/** How a report ends. `gone`: whoever it was about deleted their account. */
const CLOSED = ["dismissed", "action_taken", "corrected", "gone"];
/** The open book looks back this far. */
const NUMBERS_DAYS = 30;
/** About 60 KB. A phone only asks for it when a search found nothing. */
const MAX_NAME_WORDS = 6000;

/** An event that is over keeps its public copy for a month, so that shared links still explain themselves. */
const PUBLIC_STATES = ["published", "ended"];

/**
 * What public copies borrow from others. A copy must follow when one of these fields changes: see
 * refreshAuthor and refreshBorrowers. A test asks the builders, and fails when a field is missing here.
 */
const LENT = {
  users: ["username", "privacyMode", "status"],
  places: ["state", "name", "tags", "categoryId", "extraCategoryIds", "areaId", "point"],
  organizations: ["name", "verified"],
};

const isActive = (user) => user?.status === "active";

/** What the public copy of a source document should be right now, or null when it should not exist. */
async function expectedItem(kind, id, source, read) {
  if (!PUBLIC_STATES.includes(source?.state)) {
    return null;
  }
  if (kind === "place") {
    return buildPlaceItem(id, source);
  }
  const place = source.placeId ? await read(refs.place(source.placeId)) : null;
  const publicPlace = place?.state === "published" ? place : null;
  if (kind === "event") {
    const organization = source.organizationId ? await read(refs.organization(source.organizationId)) : null;
    return buildEventItem(id, source, {organization, place: publicPlace});
  }
  const author = await read(refs.user(source.userId));
  return isActive(author) ? buildUpdateItem(id, source, {authorName: publicName(author), place: publicPlace}) : null;
}

/** The same for a comment. */
async function expectedComment(postId, commentId, source, read) {
  if (!source || source.state !== "published") {
    return null;
  }
  const author = await read(refs.user(source.userId));
  return isActive(author) ? buildPublicComment(postId, commentId, source, publicName(author)) : null;
}

/** Order-independent comparison that understands timestamps. */
function sameItem(left, right) {
  const plain = (value) => JSON.stringify(value, (_, inner) => {
    if (inner instanceof Timestamp) {
      return inner.toMillis();
    }
    if (inner && typeof inner === "object" && !Array.isArray(inner)) {
      return Object.fromEntries(Object.keys(inner).sort().map((key) => [key, inner[key]]));
    }
    return inner;
  });
  return plain(left ?? null) === plain(right ?? null);
}

const SOURCES = {update: refs.post, event: refs.event, place: refs.place};

/**
 * Makes one public copy match its source. Returns true when it had to change something.
 *
 * It takes an id and reads everything in the transaction that writes. With a source that was read
 * earlier, it could put back what staff hid or the author changed in the meantime. A trial only
 * says whether the two differ.
 */
async function repairItem(kind, id, {isTrial = false} = {}) {
  return db.runTransaction(async (transaction) => {
    const read = async (ref) => (await transaction.get(ref)).data() ?? null;
    const count = async (query) => (await transaction.get(query.count())).data().count;
    const item = refs.item(kind, id);
    const [source, actual] = await Promise.all([read(SOURCES[kind](id)), read(item)]);
    // The hourly sweep took the copy away when the month was over. It stays away.
    if (source?.state === "ended" && !actual) {
      return false;
    }
    const expected = await expectedItem(kind, id, source, read);
    if (expected && kind === "update") {
      [expected.likeCount, expected.commentCount] = await Promise.all([
        count(refs.post(id).collection("reactions")),
        count(item.collection("comments")),
      ]);
    }
    if (sameItem(expected, actual)) {
      return false;
    }
    if (isTrial) {
      return true;
    }
    if (!expected) {
      transaction.delete(item);
      return true;
    }
    transaction.set(item, expected);
    if (kind === "update") {
      transaction.update(refs.post(id), {likeCount: expected.likeCount, commentCount: expected.commentCount});
    }
    return true;
  });
}

/** The same for one comment. */
async function repairComment(postId, commentId, {isTrial = false} = {}) {
  return db.runTransaction(async (transaction) => {
    const read = async (ref) => (await transaction.get(ref)).data() ?? null;
    const copy = refs.itemComment(postId, commentId);
    const [source, actual] = await Promise.all([read(refs.comment(postId, commentId)), read(copy)]);
    const expected = await expectedComment(postId, commentId, source, read);
    if (sameItem(expected, actual)) {
      return false;
    }
    if (!isTrial && expected) {
      transaction.set(copy, expected);
    } else if (!isTrial) {
      transaction.delete(copy);
    }
    return true;
  });
}

/**
 * Applies a username, privacy or suspension change to everything the person has published.
 * Repeating it is harmless, which is what lets the trigger retry.
 */
async function refreshAuthor(uid) {
  await eachDocument(
    db.collection("posts").where("userId", "==", uid).orderBy("__name__"),
    (doc) => repairItem("update", doc.id)
  );

  const commented = new Set();
  await eachDocument(
    db.collectionGroup("comments").where("userId", "==", uid).orderBy("__name__"),
    async (doc) => {
      const postId = doc.ref.parent.parent.id;
      await repairComment(postId, doc.id);
      commented.add(postId);
    }
  );
  for (const postId of commented) {
    await repairItem("update", postId);
  }
}

/** Whether a change to a person, a place or an organizer concerns the copies that borrow from it. */
function hasLentChanged(lender, before, after) {
  const lent = (source) => LENT[lender].map((field) => source[field] ?? null);
  return !sameItem(lent(before), lent(after));
}

/**
 * Carries a change of a place or an organizer into every update and event that names it. `field` is
 * how they name it: `placeId` or `organizationId`. Repeating it is harmless.
 */
async function refreshBorrowers(field, id) {
  for (const [kind, collection] of [["update", "posts"], ["event", "events"]]) {
    await eachDocument(
      db.collection(collection).where(field, "==", id).orderBy("__name__"),
      (doc) => repairItem(kind, doc.id)
    );
  }
}

/** Hourly. The app already leaves ended events out by time; this keeps the stored state true. */
async function sweepEvents(nowMs) {
  const ended = await db.collection("events")
    .where("state", "==", "published")
    .where("endsAt", "<=", Timestamp.fromMillis(nowMs))
    .limit(400)
    .get();
  for (const {ref} of ended.docs) {
    await db.runTransaction(async (transaction) => {
      // Since the list was read, it may have been moved to a later day, or hidden.
      const event = (await transaction.get(ref)).data();
      if (event?.state === "published" && event.endsAt.toMillis() <= nowMs) {
        transaction.update(ref, {state: "ended"});
      }
    });
  }

  const removed = await deleteAll(
    db.collection("discoverableItems")
      .where("kind", "==", "event")
      .where("endsAt", "<=", Timestamp.fromMillis(nowMs - PAST_EVENT_DAYS * DAY_MS)),
    (doc) => dropPhotos(doc.id)
  );
  logger.info("sweepEvents", {ended: ended.size, removed});
  return {ended: ended.size, removed};
}

/** Nightly. Purges what owners deleted a month ago and repairs any public copy that drifted. */
async function nightly(nowMs) {
  const cutoff = Timestamp.fromMillis(nowMs - PURGE_AFTER_DAYS * DAY_MS);
  const purge = await db.collection("posts")
    .where("state", "==", "deleted")
    .where("deletedAt", "<=", cutoff)
    .limit(PAGE)
    .get();
  for (const doc of purge.docs) {
    await dropPhotos(publicItemId("update", doc.id));
    await db.recursiveDelete(refs.item("update", doc.id));
    await db.recursiveDelete(doc.ref);
  }

  const closedReports = await deleteAll(
    db.collection("reports")
      .where("status", "in", CLOSED)
      .where("updatedAt", "<=", Timestamp.fromMillis(nowMs - CLOSED_REPORT_DAYS * DAY_MS))
  );
  await eachDocument(
    db.collection("moderationActions").where("previewUntil", "<=", Timestamp.fromMillis(nowMs)).orderBy("previewUntil"),
    (doc) => doc.ref.update({targetPreview: "", previewUntil: FieldValue.delete()})
  );

  let repaired = 0;
  const since = Timestamp.fromMillis(nowMs - 2 * DAY_MS);
  for (const [kind, collection] of [["update", "posts"], ["event", "events"], ["place", "places"]]) {
    await eachDocument(
      db.collection(collection).where("updatedAt", ">=", since).orderBy("updatedAt"),
      async (doc) => {
        try {
          if (await repairItem(kind, doc.id)) {
            repaired += 1;
            logger.warn("Public copy repaired", {kind, id: doc.id});
          }
        } catch (error) {
          // One that many people are using at this moment must not stop the rest. Tomorrow it is checked again.
          logger.warn("Public copy not checked", {kind, id: doc.id, message: error.message});
        }
      }
    );
  }

  const photos = await clearOldPhotos(nowMs);
  await rollUpNumbers(nowMs, await rollUpStats(nowMs));
  await rollUpWords(nowMs);
  await checkGoals(nowMs);
  logger.info("nightly", {purged: purge.size, closedReports, repaired, photos});
  return {purged: purge.size, closedReports, repaired, photos};
}

const countOf = async (query) => (await query.count().get()).data().count;

/** Totals for the staff in one small document, instead of downloading every collection. One for each day stays. */
async function rollUpStats(nowMs) {
  const [users, organizations, posts, events, places, openReports, comments, likes] = await Promise.all([
    countOf(db.collection("users")),
    countOf(db.collection("organizations")),
    countOf(db.collection("posts").where("state", "==", "published")),
    countOf(db.collection("events").where("state", "==", "published")),
    countOf(db.collection("places").where("state", "==", "published")),
    countOf(db.collection("reports").where("status", "==", "open")),
    countOf(db.collectionGroup("comments").where("state", "==", "published")),
    countOf(db.collectionGroup("reactions")),
  ]);
  const stats = {
    users, organizations, posts, events, places, openReports, comments, likes,
    generatedAt: Timestamp.fromMillis(nowMs),
  };
  await db.doc("stats/current").set(stats);
  await db.doc(`stats/${msToWallTime(nowMs).date}`).set(stats);
  return stats;
}

/** What anyone may know about how we work: see OpenNumbers in shared/contracts. */
async function rollUpNumbers(nowMs, {places, posts: updates, events}) {
  const reports = db.collection("reports");
  const since = Timestamp.fromMillis(nowMs - NUMBERS_DAYS * DAY_MS);
  const [received, closed] = await Promise.all([
    reports.where("createdAt", ">=", since).select("reason").get(),
    reports.where("closedAt", ">=", since).select("reason", "status", "createdAt", "closedAt").get(),
  ]);
  const isAppeal = (doc) => doc.data().reason === "appeal";
  const answered = closed.docs.filter((doc) => !isAppeal(doc)).map((doc) => doc.data()).filter(({status}) => status !== "gone");
  const waits = answered.map(({createdAt, closedAt}) => closedAt.toMillis() - createdAt.toMillis()).sort((a, b) => a - b);
  const ended = (status) => answered.filter((report) => report.status === status).length;

  await db.doc("config/numbers").set({
    days: NUMBERS_DAYS,
    places,
    updates,
    events,
    reports: {
      received: received.docs.filter((doc) => !isAppeal(doc)).length,
      answered: answered.length,
      withinDay: waits.filter((wait) => wait <= DAY_MS).length,
      medianHours: waits.length === 0 ? null : Math.round(waits[Math.floor((waits.length - 1) / 2)] / 3_600_000),
      hidden: ended("action_taken"),
      corrected: ended("corrected"),
      kept: ended("dismissed"),
    },
    secondLooks: {
      asked: received.docs.filter(isAppeal).length,
      changed: closed.docs.filter((doc) => isAppeal(doc) && doc.data().status === "action_taken").length,
    },
    generatedAt: Timestamp.fromMillis(nowMs),
  });
}

/** The words in the names of places and events, so that the app can tell a slip of the finger from a new name. */
async function rollUpWords(nowMs) {
  const names = [];
  for (const kind of ["place", "event"]) {
    await eachDocument(
      db.collection("discoverableItems").where("kind", "==", kind).orderBy("__name__"),
      (doc) => names.push(doc.data().title, doc.data().titleAr)
    );
  }
  const words = wordsOf(names);
  if (words.length > MAX_NAME_WORDS) {
    logger.warn("More words in names than the app is sent", {words: words.length});
  }
  await db.doc("config/words").set({
    words: words.slice(0, MAX_NAME_WORDS).join(" "),
    generatedAt: Timestamp.fromMillis(nowMs),
  });
  return words.length;
}

module.exports = {
  LENT,
  SOURCES,
  expectedComment,
  expectedItem,
  hasLentChanged,
  nightly,
  refreshAuthor,
  refreshBorrowers,
  repairComment,
  repairItem,
  rollUpNumbers,
  rollUpStats,
  rollUpWords,
  sweepEvents,
};
