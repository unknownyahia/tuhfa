const {LIMITS, SCHEMA_VERSION, publicItemId} = require("../shared");
const {fail} = require("./errors");
const {notification} = require("./inbox");
const {XP, awardXp} = require("./posts");
const {buildPublicComment} = require("./publicItems");
const {FieldValue, Timestamp, db, loadActor, loadFlags, refs, runOnce, takeRateLimit} = require("./store");
const v = require("./validate");

/** The post a member is acting on, refused unless it is public and neither side blocked the other. */
async function loadOpenPost(transaction, postId, uid) {
  const [post, item] = await Promise.all([
    transaction.get(refs.post(postId)),
    transaction.get(refs.item("update", postId)),
  ]);
  if (!post.exists || !item.exists) {
    fail("not_found");
  }
  const ownerId = post.data().userId;
  if (ownerId !== uid) {
    const [blockedByOwner, blockedOwner] = await Promise.all([
      transaction.get(refs.block(ownerId, uid)),
      transaction.get(refs.block(uid, ownerId)),
    ]);
    if (blockedByOwner.exists || blockedOwner.exists) {
      fail("blocked");
    }
  }
  return {ref: post.ref, ...post.data()};
}

function changeCount(transaction, postId, field, by) {
  transaction.update(refs.post(postId), {[field]: FieldValue.increment(by)});
  transaction.update(refs.item("update", postId), {[field]: FieldValue.increment(by)});
}

async function addComment({data, auth, nowMs}) {
  const requestId = v.requestId(data);
  const input = {
    postId: v.documentId(data, "postId"),
    text: v.requiredText(data, "text", LIMITS.commentText, {multiline: true}),
  };

  return runOnce({auth, action: "addComment", requestId, payload: input, nowMs}, async (transaction) => {
    const actor = await loadActor(transaction, auth, {contribute: true});
    const flags = await loadFlags(transaction);
    if (!flags.comments) {
      fail("feature_disabled");
    }
    const commitRateLimit = await takeRateLimit(transaction, auth.uid, "addComment", nowMs);
    const post = await loadOpenPost(transaction, input.postId, auth.uid);

    const commentRef = db.collection(`posts/${input.postId}/comments`).doc();
    const comment = {
      schemaVersion: SCHEMA_VERSION,
      state: "published",
      userId: auth.uid,
      text: input.text,
      createdAt: Timestamp.fromMillis(nowMs),
    };

    commitRateLimit();
    transaction.create(commentRef, comment);
    transaction.create(
      refs.itemComment(input.postId, commentRef.id),
      buildPublicComment(input.postId, commentRef.id, comment, actor.publicName)
    );
    changeCount(transaction, input.postId, "commentCount", 1);
    if (post.userId !== auth.uid) {
      transaction.create(
        refs.notification(post.userId, `comment_${commentRef.id}`),
        notification("comment_on_post", {itemId: publicItemId("update", input.postId), title: post.title, actor, nowMs})
      );
    }
    awardXp(transaction, flags, auth.uid, `comment_${commentRef.id}`, XP.comment, nowMs);
    return {commentId: commentRef.id};
  });
}

async function deleteComment({data, auth, nowMs}) {
  const postId = v.documentId(data, "postId");
  const commentId = v.documentId(data, "commentId");

  return db.runTransaction(async (transaction) => {
    await loadActor(transaction, auth);
    const [comment, item] = await Promise.all([
      transaction.get(refs.comment(postId, commentId)),
      transaction.get(refs.item("update", postId)),
    ]);
    if (!comment.exists || comment.data().userId !== auth.uid) {
      fail("not_found");
    }
    if (comment.data().state === "deleted") {
      return {commentId};
    }

    const wasPublic = comment.data().state === "published";
    transaction.update(comment.ref, {state: "deleted", deletedAt: Timestamp.fromMillis(nowMs)});
    transaction.delete(refs.itemComment(postId, commentId));
    if (wasPublic) {
      transaction.update(refs.post(postId), {commentCount: FieldValue.increment(-1)});
      if (item.exists) {
        transaction.update(item.ref, {commentCount: FieldValue.increment(-1)});
      }
    }
    return {commentId};
  });
}

/** Takes the wanted state, not a toggle, so a repeated or late call settles on the right answer. */
async function setReaction({data, auth, nowMs}) {
  const postId = v.documentId(data, "postId");
  const liked = v.bool(data, "liked");

  return db.runTransaction(async (transaction) => {
    const actor = await loadActor(transaction, auth);
    const flags = await loadFlags(transaction);
    const post = await loadOpenPost(transaction, postId, auth.uid);
    const isOwn = post.userId === auth.uid;
    const notificationId = `like_${postId}_${auth.uid}`;
    const [reaction, notified, rewarded] = await Promise.all([
      transaction.get(refs.reaction(postId, auth.uid)),
      transaction.get(refs.notification(post.userId, notificationId)),
      transaction.get(refs.xpEvent(post.userId, notificationId)),
    ]);
    const likeCount = post.likeCount ?? 0;
    if (reaction.exists === liked) {
      return {liked, likeCount};
    }
    const commitRateLimit = await takeRateLimit(transaction, auth.uid, "setReaction", nowMs);

    commitRateLimit();
    if (liked) {
      transaction.create(reaction.ref, {
        postId, userId: auth.uid, type: "like", createdAt: Timestamp.fromMillis(nowMs),
      });
      if (!isOwn && !notified.exists) {
        transaction.create(
          notified.ref, notification("like_on_post", {itemId: publicItemId("update", postId), title: post.title, actor, nowMs})
        );
      }
      if (!isOwn && !rewarded.exists) {
        awardXp(transaction, flags, post.userId, notificationId, XP.likeReceived, nowMs);
      }
    } else {
      transaction.delete(reaction.ref);
    }
    changeCount(transaction, postId, "likeCount", liked ? 1 : -1);
    return {liked, likeCount: likeCount + (liked ? 1 : -1)};
  });
}

module.exports = {addComment, deleteComment, setReaction};
