/**
 * What people come to do, on a simulated iPhone or Android phone, with the real app and the local backend.
 * Run it before a release: npm run test:phones. GitHub does it too: Actions, Phone apps.
 */
const { after, before, test } = require('node:test');
const { seed } = require('../../scripts/seed-local.cjs');
const { findPhone, follow } = require('../support/phone.cjs');

let phone;
const go = (journey, words) => follow(phone.platform, journey, words);

before(async () => {
  phone = findPhone();
  phone.setNight(false);
  phone.setLargeLetters(false);
  await seed({ log: () => undefined });
  go('start');
});

after(() => {
  phone?.setNight(false);
  phone?.setLargeLetters(false);
});

test('a guest finds a quiet cafe, reads about it and sees it on the map', () => {
  go('guest');
});

test('the same in Arabic, from right to left', () => {
  go('arabic');
});

test('a member signs in, shares what they found, sees it on Home and signs out', () => {
  go('member');
});

test('every page opens from a link, by day', () => {
  go('tour', { LOOK: 'day', LANGUAGE: 'English', SETTINGS: 'Account and privacy' });
});

test('every page at night, in Arabic', () => {
  phone.setNight(true);
  go('tour', { LOOK: 'night', LANGUAGE: 'العربية', SETTINGS: 'الحساب والخصوصية' });
});

test('every page with the largest letters of the phone', () => {
  phone.setNight(false);
  phone.setLargeLetters(true);
  go('tour', { LOOK: 'large', LANGUAGE: 'English', SETTINGS: 'Account and privacy' });
});
