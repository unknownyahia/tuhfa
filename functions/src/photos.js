const {getStorage} = require("firebase-admin/storage");
const logger = require("firebase-functions/logger");
const {publicItemId} = require("../shared");
const {fail, failField} = require("./errors");
const {DAY_MS, Timestamp, db, loadActor, loadFlags, newId, refs, takeRateLimit} = require("./store");
const v = require("./validate");

/**
 * One photo for an update or an event.
 *
 *   uploads/{uid}/{photoId}           what the phone sent. Private, and gone within a day.
 *   photos/{itemId}/{photoId}.webp    what people see. storage.rules lets anyone read it for
 *                                     exactly as long as discoverableItems/{itemId} exists.
 *
 * Nobody ever sees the original: it can hold the exact position, the time and the phone it was
 * taken with. The public file is drawn again from its pixels and holds nothing else.
 */
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PIXELS = 50_000_000;
const LONGEST_SIDE = 1600;
const KINDS = ["update", "event"];

const uploadPath = (uid, photoId) => `uploads/${uid}/${photoId}`;
const photoPath = (itemId, photoId) => `photos/${itemId}/${photoId}.webp`;
const draftRef = (itemId, photoId) => db.doc(`photoDrafts/${itemId}_${photoId}`);

function photoUrl(path) {
  const bucket = getStorage().bucket().name;
  const emulator = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
  const host = emulator ? `http://${emulator}` : "https://firebasestorage.googleapis.com";
  return `${host}/v0/b/${bucket}/o/${encodeURIComponent(path)}?alt=media`;
}

/** Decodes and draws it again: `{data, info}`. Anything that is not really a picture fails here. */
async function clean(bytes) {
  const sharp = require("sharp");
  try {
    return await sharp(bytes, {failOn: "error", limitInputPixels: MAX_PIXELS})
      .autoOrient()
      .resize({width: LONGEST_SIDE, height: LONGEST_SIDE, fit: "inside", withoutEnlargement: true})
      .webp({quality: 82})
      .toBuffer({resolveWithObject: true});
  } catch (error) {
    logger.info("Photo refused", {message: error.message});
    return failField("photoId");
  }
}

/** The item a photo is for: one that exists and is theirs, or the one this requestId will create. */
async function loadTarget(transaction, actor, {kind, eventId, postId, requestId}) {
  if (requestId) {
    return publicItemId(kind, newId(actor.uid, requestId));
  }
  if (kind === "update") {
    const post = await transaction.get(refs.post(postId));
    if (post.data()?.userId !== actor.uid) {
      fail("not_found");
    }
    return publicItemId(kind, postId);
  }
  const event = await transaction.get(refs.event(eventId));
  if (!event.exists || !actor.organizationId || event.data().organizationId !== actor.organizationId) {
    fail("not_found");
  }
  return publicItemId(kind, eventId);
}

/** Turns an upload into the public file. Repeating it after a lost answer gives the same answer. */
async function preparePhoto({data, auth, nowMs}) {
  const photoId = v.photoId(data);
  const kind = v.oneOf(data, "kind", KINDS);
  const target = {
    kind,
    requestId: data.requestId === undefined ? null : v.requestId(data),
    postId: data.requestId === undefined && kind === "update" ? v.documentId(data, "postId") : null,
    eventId: data.requestId === undefined && kind === "event" ? v.documentId(data, "eventId") : null,
  };

  const {itemId, isReady} = await db.runTransaction(async (transaction) => {
    const actor = await loadActor(transaction, auth, {contribute: true});
    if (!(await loadFlags(transaction)).photos) {
      fail("feature_disabled");
    }
    const commitRateLimit = await takeRateLimit(transaction, auth.uid, "preparePhoto", nowMs);
    const id = await loadTarget(transaction, actor, target);
    const draft = await transaction.get(draftRef(id, photoId));
    commitRateLimit();
    if (draft.data()?.ratio) {
      return {itemId: id, isReady: true};
    }
    // Until something is published with it, the nightly job may throw it away.
    transaction.set(draft.ref, {itemId: id, photoId, uid: auth.uid, ratio: null, createdAt: Timestamp.fromMillis(nowMs)});
    return {itemId: id, isReady: false};
  });

  const bucket = getStorage().bucket();
  const upload = bucket.file(uploadPath(auth.uid, photoId));
  const photo = bucket.file(photoPath(itemId, photoId));
  if (isReady) {
    await upload.delete({ignoreNotFound: true});
    return {photoId};
  }
  if (!(await upload.exists())[0]) {
    // Published with it already, and only the answers were lost.
    if ((await photo.exists())[0]) {
      return {photoId};
    }
    fail("not_found");
  }
  const [metadata] = await upload.getMetadata();
  if (Number(metadata.size) > MAX_BYTES) {
    await upload.delete({ignoreNotFound: true});
    failField("photoId");
  }
  const [bytes] = await upload.download();
  const {data: picture, info} = await clean(bytes).finally(() => upload.delete({ignoreNotFound: true}));
  await photo.save(picture, {
    resumable: false,
    metadata: {contentType: "image/webp", cacheControl: "public, max-age=3600"},
  });
  await draftRef(itemId, photoId).update({ratio: Math.round((info.width / info.height) * 1000) / 1000});
  return {photoId};
}

/**
 * What a callable was told about the photo: undefined leaves it, null removes it, an id sets it.
 * Returns the change for the document, or an empty one.
 */
async function resolvePhoto(transaction, photoId, itemId, flags) {
  if (photoId === undefined) {
    return {changes: {}, commit: () => undefined};
  }
  if (photoId === null) {
    return {changes: {imageUrl: null, imageRatio: null}, commit: () => undefined};
  }
  if (!flags.photos) {
    fail("feature_disabled");
  }
  const draft = await transaction.get(draftRef(itemId, photoId));
  const ratio = draft.data()?.ratio;
  if (!ratio) {
    failField("photoId");
  }
  return {
    changes: {imageUrl: photoUrl(photoPath(itemId, photoId)), imageRatio: ratio},
    commit: () => transaction.delete(draft.ref),
  };
}

/** Removes the files of an item, except the one it shows. A file that stays behind is unreadable anyway. */
async function dropPhotos(itemId, keepUrl = null) {
  try {
    const [files] = await getStorage().bucket().getFiles({prefix: `photos/${itemId}/`});
    await Promise.all(files.filter((file) => photoUrl(file.name) !== keepUrl).map((file) => file.delete({ignoreNotFound: true})));
  } catch (error) {
    logger.warn("Photos were not removed", {itemId, message: error.message});
  }
}

/** Nightly: uploads nobody finished, and photos nothing was published with. */
async function clearOldPhotos(nowMs) {
  const bucket = getStorage().bucket();
  const [uploads] = await bucket.getFiles({prefix: "uploads/"});
  const old = uploads.filter((file) => Date.parse(file.metadata.timeCreated) < nowMs - DAY_MS);
  await Promise.all(old.map((file) => file.delete({ignoreNotFound: true})));

  const drafts = await db.collection("photoDrafts")
    .where("createdAt", "<", Timestamp.fromMillis(nowMs - DAY_MS))
    .limit(500)
    .get();
  for (const {ref} of drafts.docs) {
    const unused = await db.runTransaction(async (transaction) => {
      const draft = (await transaction.get(ref)).data();
      if (!draft) {
        // Something was published with it just now.
        return null;
      }
      const path = photoPath(draft.itemId, draft.photoId);
      const item = await transaction.get(db.doc(`discoverableItems/${draft.itemId}`));
      transaction.delete(ref);
      // Prepared a second time after it was published: then it is in use after all.
      return item.data()?.imageUrl === photoUrl(path) ? null : path;
    });
    if (unused) {
      await bucket.file(unused).delete({ignoreNotFound: true});
    }
  }
  return {uploads: old.length, drafts: drafts.size};
}

async function dropUploads(uid) {
  await getStorage().bucket().deleteFiles({prefix: `uploads/${uid}/`, force: true});
}

module.exports = {clearOldPhotos, dropPhotos, dropUploads, preparePhoto, resolvePhoto};
