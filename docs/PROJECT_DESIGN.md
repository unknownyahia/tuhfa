# How it is built

Tuhfa helps people in Qatar decide where to go right now. Someone opens it, sees what is near and fresh, opens one thing, and gets directions or saves it. Anyone with an account can add what they just saw in two lines. Arabic and English are equal.

This page explains the whole in one reading. The details live in the specs: [data](specs/DATA_MODEL.md), [functions](specs/API.md), [who sees what](specs/VISIBILITY.md), [search and ranking](specs/DISCOVERY.md), [screens](specs/SCREENS.md).

## The one idea

**Everything people publish exists twice: a source, and a public copy.** The source is private. The public copy holds only what everyone may see. Whoever can find a public copy may read it, without an account. Hiding or deleting something removes the public copy, and with it the comments, the photo and every list entry, for everyone at once.

The app never writes something other people see. It asks a function, and the function checks and writes both places in one transaction, or neither. The sources are `posts`, `events` and `places`, and the copies are `discoverableItems`.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="architecture-night.png">
  <img alt="How Tuhfa is built. One app calls Cloud Functions. They write a private source and a public copy in one transaction. The public copy arrives live in every open app." src="architecture.png">
</picture>
</p>

## The parts

| Part | Where | What it does |
| --- | --- | --- |
| Shared facts | [mobile/src/shared](../mobile/src/shared) | Areas, categories, search, ranking, time in Qatar, limits, every request and answer. The backend gets a copy through `npm run shared:build` |
| Screens | [mobile/src/features](../mobile/src/features) | One folder for each part of the product. The same screens on phones and on the web. A file ending in `.web` exists only where a browser needs other code |
| Design system | [mobile/src/ui](../mobile/src/ui) | Colours for day and night, type, buttons, sheets. All text goes through [T.tsx](../mobile/src/ui/T.tsx), which knows both languages |
| Words | [mobile/src/i18n/copy.ts](../mobile/src/i18n/copy.ts) | Every sentence, in both languages. A missing one fails the build |
| Calls | [mobile/src/repositories/apiClient.ts](../mobile/src/repositories/apiClient.ts) | The only way to the backend. Repeats a call that got no answer, with the same request id, and takes the first answer that comes |
| Functions | [functions/src/endpoints.js](../functions/src/endpoints.js) | The list of everything the backend offers. The work is in the files next to it |
| Public copies | [functions/src/publicItems.js](../functions/src/publicItems.js) | Builds a copy from its source. The functions, the import, the nightly repair and `npm run rebuild` all use it |
| Rules | [firestore.rules](../firestore.rules), [storage.rules](../storage.rules) | What a client may read, and the few things it may write |

## What happens when

**A guest opens the app.** It shows what the device still has, then listens to three lists of public copies: 30 updates, 30 places, 20 events. It ranks them on the device. If a position is known, it is used there and is not sent. After three seconds without an answer the page says that this may be old.

**Someone publishes an update.** The app creates a request id with the draft and keeps both on the device. Publish sends them. If the answer gets lost, the same request goes out again, and the backend returns the first result. With a photo, two steps come first: the upload to a private place, and `preparePhoto`, which draws the picture again without anything the phone stored in it.

**Staff hide something.** `moderate` sets the source to hidden, deletes the public copy, answers every open report about it, writes who did it and why, and leaves a line in the inbox of whoever it concerns. One transaction. The author reads which rule it was and can ask for a second look, once. An import cannot publish it again until staff restore it.

**A search finds nothing.** The device tries the next best thing: the same words as a name, a slip of the finger, farther away, a kind instead of a thing. It says what it changed. [DISCOVERY.md](specs/DISCOVERY.md#when-nothing-is-found) has the steps.

**An organizer publishes an event.** Promoted events hold a slot in the organization's document. Two at the same moment touch the same document, so Firestore makes one wait, and the plan's limit holds.

**Someone deletes their account.** It stops working at once. A job then removes updates, photos, comments, likes, notifications, blocks and the login, and leaves a receipt without a name. If the job is interrupted it starts again from the top.

## Rules that must stay true

Before changing something, look here for what holds it up. Each rule has a test that fails when the rule is broken. `npm run measure -- tests` tries it: it takes 43 promises out of the code, one at a time, and the tests have to notice.

| Always true | Held up by | Proven in `tests/` |
| --- | --- | --- |
| Hidden or deleted content is gone for everyone at once, with its comments and photo | public copies, [firestore.rules](../firestore.rules), [storage.rules](../storage.rules) | rules, photos, journeys |
| No job puts it back, even one that runs at that moment | the transaction that writes a copy also reads its source: `repairItem` in [maintenance.js](../functions/src/maintenance.js) | background, rebuild |
| What a copy borrows follows whoever lent it: a name, a corrected pin, the check mark | `LENT` in [maintenance.js](../functions/src/maintenance.js), and a trigger for each lender in [endpoints.js](../functions/src/endpoints.js) | background |
| An exact position never leaves the device | ranking on the device. A pin is rounded to 3 decimals in [geo.ts](../mobile/src/shared/geo.ts) and again in [publicItems.js](../functions/src/publicItems.js) | api, shared, journeys |
| A photo says nothing about where, when or with what it was taken | [photos.js](../functions/src/photos.js) draws it again from its pixels | photos, journeys |
| No email address is ever public | names come from `username`. New accounts get "Member" and six characters | api |
| Repeating a request changes nothing | `runOnce` in [store.js](../functions/src/store.js) | api, journeys |
| Two devices cannot undo each other | `version` on updates and events | api, journeys |
| A plan's number of promoted events cannot be passed | slots in one document, [events.js](../functions/src/events.js) | api |
| At most one sponsored card in eight, always labelled | [ranking.ts](../mobile/src/shared/ranking.ts) | shared |
| Someone who is blocked cannot comment or like | `loadOpenPost` in [engagement.js](../functions/src/engagement.js) | api, journeys |
| Taking away a role or suspending someone works on their next request | roles are read from the account every time, never from the login | rules, api |
| Every staff action is on record with a reason | the same transaction writes `moderationActions` | api |
| Whoever a decision concerns is told, and never who decided or who reported | `tell` in [moderation.js](../functions/src/moderation.js) | api, journeys |
| A search that finds something is never "corrected". One that was changed says so | `secondTries` in [search.ts](../mobile/src/shared/search.ts) | shared, journeys |
| The points that people can read are the points a card gets | `POINTS` in [ranking.ts](../mobile/src/shared/ranking.ts) | shared, journeys |
| No place is published without a source | [import-places.cjs](../scripts/import-places.cjs) | places |
| Contributing needs a confirmed email and the current terms | `loadActor` in [store.js](../functions/src/store.js) | api, journeys |
| Counting visits says nothing about a person | only fixed names are accepted, [usage.js](../functions/src/usage.js) | usage, journeys |
| Both languages say everything, and every page meets WCAG 2.2 AA in an automatic check | types in [copy.ts](../mobile/src/i18n/copy.ts) | accessibility |

## The app

- **State.** What the server knows is read live from Firestore. What a screen knows stays in that screen. Four things are shared by all: the account, the language, the switches, and what is saved. No state library.
- **Navigation.** One stack for guests and members, so signing in returns to the same page and finishes what was asked, such as a save. In browsers the address holds the state of Explore, so a search can be shared.
- **Language.** The first language follows the device, then the person's choice. What people write is shown in the direction it was written in. Digits are 0 to 9 in both languages.
- **Time.** Everything is Qatar time, on every device.
- **Without a connection.** What was loaded stays readable, and [a search looks through it](specs/DISCOVERY.md#without-a-connection). A draft stays on the device, and so does the backend's last word on what this person may do, so that they reach it. The page says so only when no answer came.
- **On the web.** The first download holds the pages that visitors open. Posting, the account, organizers, staff and maps come when they are needed. A tiny script asks for the opening picture and the typeface of the buttons before the app has arrived ([early.web.ts](../mobile/src/early.web.ts)). The app then asks for its other typefaces before anything else, so that the page does not move when they come. All other pictures wait until they are near.

## The backend

- Second generation functions on Node 22, in Doha, next to the data.
- Every function checks its input field by field. Whatever changes something for a person reads their account fresh and works in one transaction. What somebody could flood has [a limit for each hour](specs/API.md#the-list).
- A refusal carries a reason from a fixed list. The app has a sentence for each, in both languages.
- Every hour at five past: events that are over are closed. Every night at three: things deleted a month ago are erased, copies that differ from their source are repaired, forgotten uploads are cleared, totals are counted, how reports ended is added up for everyone to read, and last week is compared with the goals.
- Switches in `config/public` turn posting, comments, events, photos, summaries, leaderboard, points and visit counting on and off, without a release.

## The demo

[The demo](https://unknownyahia.github.io/tuhfa/) is the same app and the same backend, both in one browser tab. `npm run demo` starts it here.

- [webpack.config.js](../mobile/webpack.config.js) takes the app and `functions/src` as they are, and puts the files in `mobile/demo` in the place of the libraries: `client.js` for Firebase in the browser, `server.cjs` for Firebase on a server, and `database.cjs` for Firestore.
- Each visit begins with the invented town of `npm run local`, made by the backend's own functions. The bar at the top changes who you are.
- **What it leaves out.** The rules in `firestore.rules`, because there is no server to guard. Emails, the nightly job and AI summaries. The app does not notice: it never tries what the rules refuse.
- **What holds it up.** [One test](../tests/demo.emulator.test.cjs) fills the real emulator and the small database with the same town, and every document has to be the same. [Two journeys](../tests/web/demo.test.cjs) use the finished pages and fail when anything leaves the tab.

What the app or the backend newly takes from Firebase needs its twin there. `npm run test:demo` says when one is missing.

## Numbers

| | |
| --- | --- |
| Documents a visit reads | half need 67 or fewer, 95% need 112 or fewer, with 10,000 items (`npm run load`) |
| What that costs | 4,000 visits a day are about 8 million reads a month. At 0.03 to 0.06 US dollars for 100,000, that is 2 to 5 dollars. Check the price for Doha |
| First download of the website | 430 KB of code, compressed, plus the fonts and pictures of the page. `npm run measure` fails above 445 |
| Pictures before anyone scrolls, on a phone | 500 KB on Home, 320 on Explore |
| Finding a place by its name, asked with 1,927 English and 214 Arabic names | 99%. With one slip of the finger 98% in English, 83% in Arabic. [All of it](specs/DISCOVERY.md#how-good-it-is) |
| A first visit on a modest phone | the page after about 2 seconds, results after 3, and nothing jumps. Measured in Chrome with a processor four times slower, at 4.8 Mbit/s |
| Photo as people see it | at most 1600 pixels, WebP |

## Not built, on purpose

Ratings and stars, payments, push notifications, video, following people, chat, a search service, personal recommendations. [DECISIONS.md](DECISIONS.md) says why, and what would change the answer.
