# Search and ranking

How a sentence such as "مقهى هادئ في لوسيل" becomes a list, on the device, without sending a position anywhere. The code is in [mobile/src/shared](../../mobile/src/shared): pure functions, tested in `tests/shared.test.cjs` and measured with `npm run measure -- search`.

## From words to a list

1. **Understand.** `parseQuery` in [search.ts](../../mobile/src/shared/search.ts) finds the parts it knows, in either language: where (Lusail, Najma, Villaggio, all of Doha), what (coffee), how (quiet), when (tonight), "near me". The rest are plain words. The screen shows each part as a chip that can be taken away.
2. **Ask Firestore for little.** The areas, and one token: the longest plain word, or a quality, or a category. At most 30 updates, 30 places and 20 events come back.
3. **Check the rest on the device.** `matchesQuery` keeps what has every plain word, every quality and one of the categories.
4. **Rank.** `rankItems` in [ranking.ts](../../mobile/src/shared/ranking.ts).
5. **Nothing? Try the next best thing.** See below.

The same words can be written many ways. Before anything is compared, `normalizeText` removes case, diacritics, hamza forms, ة and ى, and turns Arabic digits into 0 to 9. `stemWord` removes "ال" and common endings, and no more.

## Where

| Someone names | Such as | The app asks for | And sorts by |
| --- | --- | --- | --- |
| an area, `AREAS` in [catalog.ts](../../mobile/src/shared/catalog.ts) | Lusail | that area | points |
| all of Doha, `WIDE_AREAS` | Doha | the 19 areas in the city | points |
| a neighbourhood or a landmark, `LANDMARKS` in [landmarks.ts](../../mobile/src/shared/landmarks.ts) | Najma, Souq Waqif | the areas around it | distance from it |
| "near me", or a part of the map | | the areas it touches, and what lies in none | distance, or points |

Every item has one area. Only a search can be as wide as Doha or as small as Najma: someone who posts "Doha" is asked which part.

## When nothing is found

`secondTries` goes through these, one after the other, and stops at the first that finds something. A search that finds anything is never touched.

1. The same words as the name of something: "The Coffee Club" is not only coffee.
2. A slip of the finger: one from four letters on, two from eight, and the first letter has to be right. It knows our own words, and the words of all public names from `config/words`.
3. The same thing outside the area, the closest first. For events: later than tonight.
4. The kind instead of the thing: "pizza" becomes food.
5. Without the words that nobody knows.

The page says what was changed: "Nothing matches “roastres”. This is for “Roasters”." What was typed stays in the box.

After the last result, and when there is none, one line lets people tell us by mail that a place is missing.

When a search for a mall, a gym or another thing in `WANTED` finds nothing, a counter goes up, and nothing else is kept. The staff page shows the list. That is how we learn what is missing.

## Without a connection

The device keeps the last list that nobody had narrowed, at most 80 items, for a week: [feedCache.ts](../../mobile/src/features/discovery/feedCache.ts). When no answer comes, that list stands in. A search checks and ranks it like any other, and the page says from when it is.

When nothing in it matches, the page says that we could not be reached. It never says that there is nothing, because nobody could be asked. The next best thing also has to wait for the connection.

## Tokens

Every public copy has `searchTokens`, made by `buildSearchTokens` when it is written:

| Token | From | Example |
| --- | --- | --- |
| `c:coffee` | its categories | |
| `q:quiet` | words about it, in either language | "هادئ", "calm" |
| `w:tow`, `w:towe`, `w:tower` | its names, from 2 letters on, so that typing finds it early | "Tower Cafe" |
| `w:library` | whole words of its text and tags, its area, and "Doha" for what lies in the city | |

At most 120. When you change how tokens are made, raise `SEARCH_VERSION`, and run `npm run rebuild` after the deploy. Otherwise older items stop matching new searches.

## Points

`POINTS` in [ranking.ts](../../mobile/src/shared/ranking.ts). The page "How it works" shows this table to everyone, from the same place.

| For | Points |
| --- | --- |
| having all the words that were typed. Fewer of them: up to 10 | 30 |
| being near: 1, 3, 5, 10 or 25 km | 20, 16, 12, 8, 4 |
| an event: on now, within 3 hours, a day, 3 days, a week, later | 20, 16, 12, 8, 4, 1 |
| an update: an hour, 6 hours, a day, 3 days, 2 weeks old | 16, 12, 8, 4, 1 |
| a place | 6 |
| being mainly in the category that was asked for | 10 |
| sponsored | 10 |
| likes, and comments twice | up to 8 |
| checked by our team | 6 |
| saved by this person | 4 |
| a photo | 2 |

Then a second item from the same place loses 16 points for each one before it, and sponsored cards are moved apart: at most one in eight. "Nearest" and "Newest" sort by that alone.

Ended and cancelled events never appear. Neither does anyone the person blocked.

## Position

- Nothing is asked before someone presses "Use my location".
- The position stays in the memory of the device. It is used for the order and the distance on cards.
- When someone shares something, they choose a place, an area or a point on the map. "Use the area I am in" turns the position into an area on the device.
- "Near me" asks Firestore for the areas within about 6 km and sorts by distance on the device. Those area names are the only trace of a position that leaves the phone. Without a position it shows everything, and says how to turn it on.

## The map

Without any key, the app draws Qatar's coast itself, on every platform ([QatarDrawing.tsx](../../mobile/src/features/map/QatarDrawing.tsx)). With keys, the website uses the tile address in `mobile/env`, and Android uses Google Maps. iPhones always use Apple's map. "Search this area" asks for the areas the map touches, and for what lies between them.

## How good it is

An open map gave 4,064 real places. One half helped to improve the search. The other half judges it, with 1,927 English and 214 Arabic names. Found means: among the first five results, in a town of 100 places (23 December 2026):

| | Before | Now, English | Now, Arabic |
| --- | --- | --- | --- |
| a place by its whole name | 92% | 99% | 99% |
| with one slip of the finger | 5% | 98% | 83% |
| "cafes in Najma": how many of the first five are cafes, and there | 10% | 83% | 88% |

A slip needs a word of five letters, so the shortest names get none. Arabic slips are harder: words are shorter, and one letter more often makes another real word. `npm run measure -- search` asks again. Working on the search? Look at the other half: `node scripts/measure/search.cjs learn`.

## Add words, an area or a category

- **A word people use** for a category or quality: add it to `CATEGORY_WORDS` or `QUALITY_WORDS` in [catalog.ts](../../mobile/src/shared/catalog.ts). A dish or another special thing: `SPECIFIC_WORDS`. List Arabic plurals such as مطاعم: they cannot be worked out. Add a line to `tests/fixtures/search-corpus.json`.
- **A neighbourhood or a landmark**: a line in [landmarks.ts](../../mobile/src/shared/landmarks.ts) with both names and its middle.
- **An area**: add it to `AREAS` with both names, other spellings, its middle and its radius. Never change an id: it is stored on every item.
- **A category**: `CATEGORY_IDS`, both word lists, its name in `copy.ts`, an icon in `icons.ts`, a picture in `design/art/plates.mjs`, and its crops in `Scene.tsx`. TypeScript finds the ones you forget.

Then `npm run shared:build && npm run test:shared && npm run measure -- search`. New words reach old items when their copies are rebuilt.
