# Tuhfa · تحفة

[![Checks](https://github.com/unknownyahia/tuhfa/actions/workflows/checks.yml/badge.svg)](https://github.com/unknownyahia/tuhfa/actions/workflows/checks.yml)

**Qatar’s gems, as locals know them.** A city guide with places, events and fresh updates from people who are there. One code base for iPhone, Android and the web, in English and in Arabic.

### [Try it in your browser](https://unknownyahia.github.io/tuhfa/)

Nothing to install and no account. Search, share an update, then look at it as a guest, an organizer or a moderator. What you do stays in your tab.

[![A film of the app in twelve short chapters: what is on tonight, a search with a typo, the map, a place, sharing an update, which appears on another phone at once, the desert without a signal, the website, Arabic, the night, an organizer who puts on an event, and the team that takes an update down](docs/tour.gif)](https://unknownyahia.github.io/tuhfa/)

<sub>The real app with its real backend, filmed by [a script](design/tour.cjs). The people and places in it are made up.</sub>

## What it does

- **It finds things the way people ask.** "quiet cofee in Lusail" and "مقهى هادئ في لوسيل" lead to the same answer. When nothing fits, it tries the next best thing and says what it changed.
- **It shows what is fresh.** Someone shares two lines about where they are. The ring around their letter empties within a day.
- **It asks for nothing first.** Search, map, directions and sharing a link work without an account. Your position stays on your phone.
- **It has every side of a real product.** Organizers with plans and limited slots. Staff with reports, a log of decisions and second looks. An inbox. "Download my data" and "Delete my account" that really do.
- **Both languages are equal.** Every page in English and in Arabic, from right to left, by day and by night, on a phone and on a wide screen.

![The same app in a wide browser and on phones, in both languages, by day and by night](docs/overview.jpg)

## How it is built

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/architecture-night.png">
  <img alt="How Tuhfa is built. One app calls Cloud Functions. They write a private source and a public copy in one transaction. The public copy arrives live in every open app." src="docs/architecture.png">
</picture>
</p>

**The one idea: everything people publish exists twice**, as a private source and as a public copy that holds only what everyone may see. The app reads copies and never writes one. A function checks each change and writes both in one transaction, or neither. So hiding something takes it away for everyone at once, with its photo, its comments and every list it was in, and there is no private field that a page could forget to leave out.

[The design in one reading](docs/PROJECT_DESIGN.md) has the rules that must stay true, and the test that proves each.

## Worth a look

- **The demo has no server.** The backend's own functions run in your tab, on [a small Firestore in memory](mobile/demo/database.cjs). [A test](tests/demo.emulator.test.cjs) fills that one and the real emulator with the same town, and compares every document.
- **A lost answer does not publish twice.** A phone can lose its connection after the work is done and before the answer comes. Whatever creates something carries an id, and a repeat gets [the first answer](functions/src/store.js).
- **Search without a search service.** Typos, two languages and Arabic spelling, [on the device](mobile/src/shared/search.ts). Asked with 1,927 English and 214 Arabic names of real places in Qatar: 99% are found, and after a typo 98% in English and 83% in Arabic. [How it works](docs/specs/DISCOVERY.md).
- **Photos forget where they were taken.** Each one is [drawn again from its pixels](functions/src/photos.js), so place, time and camera never reach anyone.
- **Both phone apps are tried on simulated phones.** GitHub's computers build them and start them on an iPhone 17 and a Pixel 7. [Six journeys](tests/phones) find a place, share an update and open the main pages, in both languages, at night and with the largest letters.
- **The tests are tested.** [One command](scripts/measure/mutations.cjs) breaks 43 promises in the code, one at a time, and a test has to notice each.
- **Mistakes are kept.** [Every one](docs/PROBLEMS.md) with why it happened, why nobody noticed, and a guard that was seen failing. [Every choice](docs/DECISIONS.md) with its why and its why not.

![The iPhone app and the Android app: Home, choosing a place while the keyboard is open, a cafe in Arabic, a fort at night in Arabic, the map, and an update that was just shared](docs/phones.jpg)

<sub>Three screens of the iPhone app and three of the Android app, as the journeys left them.</sub>

**Made with** React Native 0.81 and React Native Web, TypeScript, Cloud Functions on Node 22, Firestore, Storage and Authentication. Tested with the Firebase emulators, Playwright, axe and Maestro.

## Run it

On a Mac or Linux computer with Node 22, Java 21, Git and Chrome. No Firebase account and no keys.

```sh
npm run setup      # once: checks the computer and installs everything
npm run local      # backend, sample data and website, then open http://localhost:3000
```

Sign in as `member@example.test` with the password `local-only`.

| Command | What it does |
| --- | --- |
| `npm run demo` | the demo, on your own computer |
| `npm run verify` | every check: types, rules, functions, both phone apps, journeys in Chrome, accessibility, search, size |
| `npm run ios`, `npm run android` | the phone apps. [START_HERE](docs/START_HERE.md#5-run-it-on-a-phone) says what they need |

| Folder | What is in it |
| --- | --- |
| `mobile/` | The app. `src/features` holds the screens, `src/ui` the design system, `src/shared` what app and backend agree on, `demo` the browser demo |
| `functions/` | The backend: every write, the nightly jobs, account deletion |
| `tests/` | Rules, functions, phones, journeys, accessibility. [What each one proves](tests/README.md) |
| `design/` | The drawings, the map, the film and the diagram above, as code |
| `docs/` | [Start here](docs/START_HERE.md), [the design](docs/PROJECT_DESIGN.md), [the specs](docs/specs), [what is left](docs/PRODUCTION_ROADMAP.md) |

## Where it stands

A personal project. It runs whole on one computer and in the demo. Not proven yet:

- **On a real phone.** Both apps pass all six journeys on simulated phones. Nobody has held them in a hand yet.
- **On a server.** It has never run on a real one. One lock is still open: [App Check](docs/TASKS.md#s-04-app-check), which lets only the real app talk to the backend. It is not in the stores.
- **With real places.** The ones you see are samples.
- **The Arabic.** It was written with AI, and no native editor has read it.

## How it was made

By [Yahia Zagad](https://github.com/unknownyahia). The idea and the direction are mine. [Claude Code](https://claude.com/claude-code) was my development tool, and it wrote most of the code and the tests. [AGENTS.md](AGENTS.md) is what it reads first.

## Licence

The code and the drawings are under the [MIT licence](LICENSE): use them, and keep the name. The fonts are under the SIL Open Font License, and the coast on the map is © OpenStreetMap contributors. [mobile/assets](mobile/assets/README.md) and [tests/fixtures](tests/fixtures/README.md) have the details.
