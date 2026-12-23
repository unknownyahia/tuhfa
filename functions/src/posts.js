const {LIMITS, SCHEMA_VERSION, publicItemId} = require("../shared");
const {fail} = require("./errors");
const {dropPhotos, resolvePhoto} = require("./photos");
const {buildUpdateItem, resolveLocation} = require("./publicItems");
const {FieldValue, Timestamp, db, loadActor, loadFlags, newId, refs, runOnce, takeRateLimit} = require("./store");
const v = require("./validate");

const XP = {post: 10, comment: 4, likeReceived: 2};

/** Adds points once per `key`. The caller has already made sure the action itself happens once. */
function awardXp(transaction, flags, uid, key, points, nowMs) {
  if (!flags.xp) {
    return;
  }
  transaction.set(refs.xpEvent(uid, key), {points, createdAt: Timestamp.fromMillis(nowMs)});
  transaction.set(refs.user(uid), {xp: FieldValue.increment(points)}, {merge: true});
}

async function loadPlace(transaction, placeId) {
  if (!placeId) {
    return null;
  }
  const snapshot = await transaction.get(refs.place(placeId));
  return snapshot.exists && snapshot.data().state === "published" ? snapshot.data() : null;
}

async function publishPost({data, auth, nowMs}) {
  const requestId = v.requestId(data);
  const input = {
    title: v.requiredText(data, "title", LIMITS.title),
    text: v.requiredText(data, "text", LIMITS.updateText, {multiline: true}),
    categoryId: v.categoryId(data),
    location: v.location(data),
    photoId: v.photoId(data),
  };

  return runOnce({auth, action: "publishPost", requestId, payload: input, nowMs}, async (transaction) => {
    const actor = await loadActor(transaction, auth, {contribute: true});
    const flags = await loadFlags(transaction);
    if (!flags.posting) {
      fail("feature_disabled");
    }
    const commitRateLimit = await takeRateLimit(transaction, auth.uid, "publishPost", nowMs);
    const place = await loadPlace(transaction, input.location.placeId);
    if (input.location.type === "place" && !place) {
      fail("invalid_field", {field: "location.placeId"});
    }

    const ref = refs.post(newId(auth.uid, requestId));
    const itemId = publicItemId("update", ref.id);
    const photo = await resolvePhoto(transaction, input.photoId, itemId, flags);
    const now = Timestamp.fromMillis(nowMs);
    const post = {
      schemaVersion: SCHEMA_VERSION,
      version: 1,
      state: "published",
      userId: auth.uid,
      title: input.title,
      text: input.text,
      categoryId: input.categoryId,
      ...resolveLocation(input.location, place),
      imageUrl: null,
      imageRatio: null,
      ...photo.changes,
      likeCount: 0,
      commentCount: 0,
      createdAt: now,
      publishedAt: now,
      updatedAt: now,
    };

    commitRateLimit();
    photo.commit();
    transaction.create(ref, post);
    transaction.create(
      refs.item("update", ref.id),
      buildUpdateItem(ref.id, post, {authorName: actor.publicName, place})
    );
    awardXp(transaction, flags, auth.uid, `post_${ref.id}`, XP.post, nowMs);
    return {postId: ref.id, itemId};
  });
}

async function updatePost({data, auth, nowMs}) {
  const requestId = v.requestId(data);
  const input = {
    postId: v.documentId(data, "postId"),
    version: data.version,
    title: v.requiredText(data, "title", LIMITS.title),
    text: v.requiredText(data, "text", LIMITS.updateText, {multiline: true}),
    categoryId: v.categoryId(data),
    photoId: v.photoId(data),
  };
  const itemId = publicItemId("update", input.postId);

  const answer = await runOnce({auth, action: "updatePost", requestId, payload: input, nowMs}, async (transaction) => {
    const actor = await loadActor(transaction, auth, {contribute: true});
    const flags = await loadFlags(transaction);
    const snapshot = await transaction.get(refs.post(input.postId));
    if (!snapshot.exists || snapshot.data().userId !== auth.uid || snapshot.data().state !== "published") {
      fail("not_found");
    }
    if (snapshot.data().version !== input.version) {
      fail("stale_version");
    }
    const place = await loadPlace(transaction, snapshot.data().placeId);
    const photo = await resolvePhoto(transaction, input.photoId, itemId, flags);

    const changes = {
      ...photo.changes,
      title: input.title,
      text: input.text,
      categoryId: input.categoryId,
      version: input.version + 1,
      editedAt: Timestamp.fromMillis(nowMs),
      updatedAt: Timestamp.fromMillis(nowMs),
    };
    photo.commit();
    transaction.update(snapshot.ref, changes);
    transaction.set(
      refs.item("update", input.postId),
      buildUpdateItem(input.postId, {...snapshot.data(), ...changes}, {authorName: actor.publicName, place})
    );
    return {postId: input.postId, version: changes.version};
  });
  if (input.photoId !== undefined) {
    await dropPhotos(itemId, (await refs.post(input.postId).get()).data()?.imageUrl);
  }
  return answer;
}

/** Leaves the public feed at once. The source is purged 30 days later by the nightly job. */
async function deletePost({data, auth, nowMs}) {
  const postId = v.documentId(data, "postId");

  await db.runTransaction(async (transaction) => {
    await loadActor(transaction, auth);
    const snapshot = await transaction.get(refs.post(postId));
    if (!snapshot.exists || snapshot.data().userId !== auth.uid) {
      fail("not_found");
    }
    if (snapshot.data().state !== "deleted") {
      const now = Timestamp.fromMillis(nowMs);
      transaction.update(snapshot.ref, {state: "deleted", imageUrl: null, imageRatio: null, deletedAt: now, updatedAt: now});
      transaction.delete(refs.item("update", postId));
    }
  });
  await dropPhotos(publicItemId("update", postId));
  return {postId};
}

module.exports = {XP, awardXp, deletePost, loadPlace, publishPost, updatePost};
