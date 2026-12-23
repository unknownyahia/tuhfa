/**
 * A small invented town: places, people, updates and events. Everything goes through the real backend code, so a change
 * that breaks publishing breaks this too. seed-local.cjs fills the emulators with it, and the demo in a browser tab
 * (mobile/demo) its database in memory.
 */
const sample = require('./fixtures/local-sample.json');
const accounts = require('../functions/src/accounts.js');
const engagement = require('../functions/src/engagement.js');
const events = require('../functions/src/events.js');
const { rollUpNumbers, rollUpStats, rollUpWords } = require('../functions/src/maintenance.js');
const moderation = require('../functions/src/moderation.js');
const photos = require('../functions/src/photos.js');
const posts = require('../functions/src/posts.js');
const { buildPlaceItem } = require('../functions/src/publicItems.js');
const safety = require('../functions/src/safety.js');
const { DAY_MS, Timestamp, db, refs } = require('../functions/src/store.js');
const { reportCrash } = require('../functions/src/usage.js');
const { DEFAULT_PUBLIC_CONFIG, SCHEMA_VERSION, msToWallTime, wallTimeToMs } = require('../functions/shared');

let requests = 0;
const requestId = () => `local-seed-${String((requests += 1)).padStart(12, '0')}`;

/** `day` counts from today, in Qatar. An event that is already over moves to tomorrow. */
function getTimes({ day, from, to }, nowMs) {
  const at = (days, time) => wallTimeToMs({ date: msToWallTime(nowMs + days * DAY_MS).date, time });
  const shift = at(day, to) <= nowMs ? day + 1 : day;
  return { startsAt: at(shift, from), endsAt: at(shift, to) };
}

/** Two invented weeks for the staff page. More people come at the weekend. */
async function addNumbers(nowMs) {
  const batch = db.batch();
  for (let ago = 0; ago < 14; ago += 1) {
    const at = nowMs - ago * DAY_MS;
    const day = msToWallTime(at).date;
    const isWeekend = [5, 6].includes(new Date(at).getUTCDay());
    // Arabic searches find too little here, so that the page shows what a missed goal looks like.
    const count = (visits, isArabic = false) => ({
      visit: visits, results: Math.round(visits * 0.93), opened: Math.round(visits * 0.61), acted: Math.round(visits * 0.34),
      searched: Math.round(visits * 0.42), guessed: Math.round(visits * 0.06), foundNothing: Math.round(visits * (isArabic ? 0.11 : 0.02)),
      slow: Math.round(visits * 0.03), crashed: ago === 5 ? 1 : 0, ...(isArabic ? { want_mall: ago % 3, want_gym: ago === 4 ? 1 : 0 } : {}),
    });
    const visits = (isWeekend ? 96 : 52) + ((ago * 7) % 11) - (ago === 0 ? 30 : 0);
    batch.set(db.doc(`usage/${day}_0`), {
      day,
      counts: { web_ar: count(Math.round(visits * 0.4), true), web_en: count(Math.round(visits * 0.3)), ios_ar: count(Math.round(visits * 0.2), true), android_en: count(Math.round(visits * 0.1)) },
      expiresAt: Timestamp.fromMillis(nowMs + DAY_MS),
    });
  }
  await batch.commit();
  const crash = { platform: 'web', screen: 'Explore', message: "TypeError: Cannot read properties of undefined (reading 'lat')", stack: 'at getPoint (app.1a2b3c4d5e.js:2:150622)' };
  await reportCrash({ data: { ...crash, release: '1.0.0+0000001' }, nowMs: nowMs - 5 * DAY_MS });
  await reportCrash({ data: { ...crash, release: '1.0.0+0000002' }, nowMs: nowMs - 2 * DAY_MS });
}

/** One of each: something hidden whose author asks for a second look, and a place that was put right. */
async function addDecisions(people, nowMs) {
  const at = (hours) => nowMs - hours * 60 * 60_000;
  const { postId } = await posts.publishPost({
    data: {
      requestId: requestId(), title: 'Half price today, order now', text: 'Only here, only today. Send a message for the menu.',
      categoryId: 'food', location: { type: 'area', areaId: 'west-bay' },
    },
    auth: people.guide,
    nowMs: at(30),
  });
  const hidden = { targetType: 'post', targetId: postId };
  await safety.submitReport({ data: { ...hidden, reason: 'spam' }, auth: people.private, nowMs: at(29) });
  const { actionId } = await moderation.moderate({
    data: { requestId: requestId(), action: 'hide', rule: 'spam', reason: 'The third time this week', ...hidden }, auth: people.moderator, nowMs: at(27),
  });
  await safety.askAgain({ data: { actionId, note: 'I was there and nobody paid me. It really was half price.' }, auth: people.guide, nowMs: at(5) });

  const place = { targetType: 'place', targetId: 'sample-old-pier' };
  await safety.submitReport({ data: { ...place, reason: 'wrong_spot', note: 'It is on the other side of the harbour.' }, auth: people.member, nowMs: at(50) });
  await moderation.moderate({ data: { requestId: requestId(), action: 'correct', reason: 'Moved the pin to the pier', ...place }, auth: people.admin, nowMs: at(44) });
}

/**
 * `createPerson(email)` makes an account and returns its id. `sendPhoto(drawing, path)` puts one of the drawings in
 * mobile/assets/art where a phone would have put a photo.
 */
async function fillTown({ createPerson, sendPhoto, nowMs }) {
  requests = 0;
  const people = {};
  for (const person of sample.people) {
    const uid = await createPerson(person.email);
    const auth = { uid, token: { email: person.email, email_verified: true } };
    people[person.key] = auth;
    await accounts.bootstrapAccount({ data: { username: person.username, acceptTermsVersion: 1 }, auth, nowMs });
    await refs.user(uid).update({ role: person.role, privacyMode: person.privacyMode === true });
  }
  // Everything is on here, so that nothing is forgotten. A real project starts with the defaults.
  await refs.publicConfig().set({
    flags: Object.fromEntries(Object.keys(DEFAULT_PUBLIC_CONFIG.flags).map((name) => [name, true])),
    launchAreaIds: [],
  });
  await accounts.setOrganization({
    data: {
      requestId: requestId(),
      email: people[sample.organization.owner].token.email,
      name: sample.organization.name,
      verified: sample.organization.verified,
      planLevel: sample.organization.planLevel,
      planStatus: 'active',
    },
    auth: people.admin,
    nowMs,
  });

  const now = Timestamp.fromMillis(nowMs);
  const batch = db.batch();
  for (const entry of sample.places) {
    const place = {
      schemaVersion: SCHEMA_VERSION,
      state: 'published',
      name: { en: entry.en, ar: entry.ar },
      categoryId: entry.category,
      extraCategoryIds: entry.also,
      areaId: entry.areaId,
      point: { lat: entry.lat, lng: entry.lng },
      tags: entry.tags,
      summary: { en: entry.summaryEn, ar: entry.summaryAr },
      imageUrl: null,
      linkUrl: null,
      verifiedAt: entry.checked ? now : null,
      createdAt: now,
      updatedAt: now,
    };
    batch.set(refs.place(entry.id), place);
    batch.set(refs.item('place', entry.id), buildPlaceItem(entry.id, place));
  }
  await batch.commit();

  const postIds = [];
  for (const update of sample.updates) {
    const id = requestId();
    const auth = people[update.by];
    if (update.photo) {
      // Goes the way a photo from a phone goes. The drawings of the app stand in for one here.
      await sendPhoto(update.photo, `uploads/${auth.uid}/${id}`);
      await photos.preparePhoto({ data: { photoId: id, kind: 'update', requestId: id }, auth, nowMs });
    }
    const { postId } = await posts.publishPost({
      data: {
        requestId: id,
        photoId: update.photo ? id : undefined,
        title: update.title,
        text: update.text,
        categoryId: update.categoryId,
        location: update.place ? { type: 'place', placeId: update.place } : { type: 'area', areaId: update.area },
      },
      auth,
      nowMs: nowMs - update.minutesAgo * 60_000,
    });
    postIds.push(postId);
  }
  for (const comment of sample.comments) {
    await engagement.addComment({
      data: { requestId: requestId(), postId: postIds[comment.on], text: comment.text },
      auth: people[comment.by],
      nowMs,
    });
  }
  for (const [index, fans] of sample.likes) {
    for (const fan of fans) {
      await engagement.setReaction({ data: { postId: postIds[index], liked: true }, auth: people[fan], nowMs });
    }
  }
  for (const event of sample.events) {
    const { startsAt, endsAt } = getTimes(event, nowMs);
    await events.saveEvent({
      data: {
        requestId: requestId(),
        title: event.title,
        titleAr: event.titleAr,
        description: event.description,
        descriptionAr: event.descriptionAr,
        categoryId: 'events',
        location: { type: 'place', placeId: event.place },
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        promoted: event.promoted === true,
      },
      auth: people[sample.organization.owner],
      nowMs,
    });
  }
  await addDecisions(people, nowMs);
  // A month ago there was less of everything, so that the totals have something to grow from.
  await rollUpStats(nowMs - 30 * DAY_MS);
  const monthAgo = db.doc(`stats/${msToWallTime(nowMs - 30 * DAY_MS).date}`);
  await monthAgo.update({ users: 2, places: 4, posts: 1, events: 1, comments: 0, likes: 1 });
  await rollUpNumbers(nowMs, await rollUpStats(nowMs));
  await rollUpWords(nowMs);
  await addNumbers(nowMs);
}

module.exports = { fillTown, sample };
