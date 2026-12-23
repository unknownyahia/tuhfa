const logger = require("firebase-functions/logger");
const {GOALS, HAPPENINGS, PLATFORMS, checkGoal, msToWallTime, sumUsage} = require("../shared");
const {failField} = require("./errors");
const {DAY_MS, FieldValue, Timestamp, db, fingerprint, loadFlags} = require("./store");
const v = require("./validate");

/** One document takes about one write a second for long. Four are enough for thousands of visits a day. */
const SHARDS = 4;
const KEEP_USAGE_DAYS = 400;
const KEEP_CRASH_DAYS = 30;
/** A flood of invented crashes stops here. Crashes that are known already are still counted. */
const NEW_CRASHES_A_DAY = 50;
const MAX_RELEASES = 20;
const FLAGS_FOR_MS = 60_000;

let flags = {until: 0, usage: false};

/** These calls need no account, so they must cost next to nothing: the switch is read once a minute. */
async function isCounting(nowMs) {
  if (nowMs >= flags.until) {
    flags = {until: nowMs + FLAGS_FOR_MS, usage: (await loadFlags()).usage};
  }
  return flags.usage;
}

/** Adds one to each counter that is named. Nothing about who, where or what. See shared/usage. */
async function recordVisit({data, nowMs}) {
  const platform = v.oneOf(data, "platform", PLATFORMS);
  const language = v.oneOf(data, "language", ["en", "ar"]);
  const {happened} = data;
  if (!Array.isArray(happened) || happened.length === 0 || happened.some((name) => !HAPPENINGS.includes(name))) {
    failField("happened");
  }
  if (await isCounting(nowMs)) {
    const {date} = msToWallTime(nowMs);
    await db.doc(`usage/${date}_${Math.floor(Math.random() * SHARDS)}`).set({
      day: date,
      counts: {
        [`${platform}_${language}`]: Object.fromEntries([...new Set(happened)].map((name) => [name, FieldValue.increment(1)])),
      },
      expiresAt: Timestamp.fromMillis(nowMs + KEEP_USAGE_DAYS * DAY_MS),
    }, {merge: true});
  }
  return {};
}

const GOAL_DAYS = 7;

/**
 * Compares the last week with GOALS, for each language, and logs what is surely worse. The alert on
 * the log turns that into an email, so nobody has to remember to look.
 */
async function checkGoals(nowMs) {
  const days = Array.from({length: GOAL_DAYS}, (_, index) => msToWallTime(nowMs - (index + 1) * DAY_MS).date).reverse();
  const shards = await db.collection("usage").where("day", ">=", days[0]).where("day", "<=", days[GOAL_DAYS - 1]).get();
  const {by} = sumUsage(shards.docs.map((doc) => doc.data()), days);
  const missed = [];
  for (const language of ["en", "ar"]) {
    for (const id of Object.keys(GOALS)) {
      const rate = checkGoal(id, by[language]);
      if (rate?.isBad) {
        missed.push({goal: id, language, share: Number(rate.share.toFixed(3))});
      }
    }
  }
  if (missed.length > 0) {
    logger.error("goal missed", {missed});
  }
  return missed;
}

/** A quoted name from the code, such as 'title', and not something a person typed. */
const CODE_NAME = /^[\w.$[\]-]{1,40}$/;
const quoted = (whole, inside) => CODE_NAME.test(inside) ? whole : "(text)";

/** Error texts sometimes repeat what someone typed. Names and places in the code stay, the rest goes. */
function scrub(text) {
  return text
    .replace(/https?:\/\/[^\s)]*\//g, "")
    .replace(/[\w.+-]+@(?![\w./-]*\.(?:js|bundle|jsbundle)\b)[\w-]+(?:\.[\w-]+)+/g, "(email)")
    .replace(/["“«`]([^"”»`\n]{0,400})["”»`]/g, quoted)
    .replace(/(?<!\w)'([^'\n]{0,400})'(?!\w)/g, quoted)
    .replace(/[\u0600-\u06ff][\u0600-\u06ff\s]*/g, "(text)")
    .replace(/(?<![\w:.])\d{4,}(?![\w.])/g, "(number)");
}

/** What went wrong, where in the code, and how often. The same mistake is one document. */
async function reportCrash({data, nowMs}) {
  const platform = v.oneOf(data, "platform", PLATFORMS);
  const release = v.requiredText(data, "release", 40);
  const screen = v.requiredText(data, "screen", 40);
  const message = scrub(v.requiredText(data, "message", 2000)).slice(0, 300);
  const stack = scrub(v.optionalText(data, "stack", 8000, {multiline: true}) ?? "").split("\n").slice(0, 12).join("\n").slice(0, 2000);
  const now = Timestamp.fromMillis(nowMs);
  const latest = {lastSeenAt: now, expiresAt: Timestamp.fromMillis(nowMs + KEEP_CRASH_DAYS * DAY_MS)};

  // The first place in the code that is named tells two mistakes with the same words apart.
  const place = stack.split("\n").find((line) => /:\d+/.test(line)) ?? "";
  const ref = db.doc(`crashes/${fingerprint([platform, message, place]).slice(0, 20)}`);
  const budget = db.doc(`budgets/crashes_${msToWallTime(nowMs).date}`);

  await db.runTransaction(async (transaction) => {
    const [known, used] = await Promise.all([transaction.get(ref), transaction.get(budget)]);
    if (known.exists) {
      const {releases} = known.data();
      const isNew = !releases.includes(release) && releases.length < MAX_RELEASES;
      transaction.update(ref, {...latest, count: FieldValue.increment(1), ...(isNew ? {releases: [...releases, release]} : {})});
      return;
    }
    const count = used.data()?.used ?? 0;
    if (count < NEW_CRASHES_A_DAY) {
      transaction.set(budget, {used: count + 1, expiresAt: Timestamp.fromMillis(nowMs + 7 * DAY_MS)});
      transaction.create(ref, {platform, screen, message, stack, releases: [release], count: 1, firstSeenAt: now, ...latest});
    }
  });
  return {};
}

module.exports = {checkGoals, recordVisit, reportCrash, scrub};
