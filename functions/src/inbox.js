const {Timestamp} = require("./store");

/**
 * One line in someone's inbox. Only facts are stored, never a sentence, so that it can be read in
 * either language. `actor` is the other member in it: who commented, or whose update was reported.
 * When they delete their account, the line goes too. It never says which of the staff decided.
 */
function notification(type, {itemId = null, title = "", titleAr = null, actor = null, nowMs, ...facts}) {
  return {
    type,
    itemId,
    itemTitle: title,
    itemTitleAr: titleAr,
    actorId: actor?.uid ?? null,
    actorName: actor?.publicName ?? null,
    ...facts,
    isRead: false,
    readAt: null,
    createdAt: Timestamp.fromMillis(nowMs),
  };
}

module.exports = {notification};
