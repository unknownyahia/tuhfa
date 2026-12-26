# Start here

From an empty computer to a running app, a tested change, a phone and a release. Do the parts in order the first time. Every command runs from the top folder of the project.

**Only want to look?** [The demo](https://unknownyahia.github.io/tuhfa/) is the whole product in a browser tab.

1. [Set up the computer](#1-set-up-the-computer)
2. [Start it](#2-start-it)
3. [Change something](#3-change-something)
4. [Test it](#4-test-it)
5. [Run it on a phone](#5-run-it-on-a-phone)
6. [Staging and production](#6-staging-and-production)
7. [Places](#7-places)
8. [Release, and go back](#8-release-and-go-back)
9. [When something is wrong](#9-when-something-is-wrong)

## 1. Set up the computer

| You need | On a Mac | Check |
| --- | --- | --- |
| Node 22 | `brew install node@22`, then the `PATH` line it prints. Or `nvm install` in this folder | `node -v` says v22 |
| Java 21 | `brew install --cask temurin@21` | `npm run setup` finds it, also when `java` is another version. Version 16 of the Firebase tools will ask for Java 25 |
| Git | comes with `xcode-select --install` | `git --version` |
| Chrome | from google.com/chrome | only for the browser tests |

```sh
git clone https://github.com/unknownyahia/tuhfa.git
cd tuhfa
npm run setup
```

`setup` checks the versions first and says what is missing. Then it installs the three parts (top folder, `functions`, `mobile`) exactly as their lockfiles say. With the emulators that is about 1.6 GB.

## 2. Start it

```sh
npm run local
```

The first start downloads the Firebase emulators, about 200 MB. When it says "Ready", open <http://localhost:3000>.

| Sign in as | To see |
| --- | --- |
| `member@example.test` | posting, saving, comments |
| `guide@example.test` | an author with comments and likes in the inbox, and an update that staff hid |
| `private@example.test` | someone who hides their name |
| `organizer@example.test` | an organization with events, under Profile |
| `moderator@example.test` | reports, a second look and the log of decisions, under Profile, Staff |
| `admin@example.test` | also the switches, organizations and the team |

The password is always `local-only`. Everything you do is gone after the next start. `npm run local:seed` puts the sample data back without a restart. <http://127.0.0.1:4000> shows the emulators' own pages, with every document.

New accounts work too. The confirmation email is not sent: its link is printed in the terminal.

`npm run demo` builds the demo and starts it at <http://localhost:3000/tuhfa/>, without any emulator. [How it works](PROJECT_DESIGN.md#the-demo).

## 3. Change something

Try it with one sentence, from start to end:

1. Keep `npm run local` running.
2. Open `mobile/src/i18n/copy.ts`. Every word of the app is here, English and Arabic side by side.
3. Find `'post.title'` and change both languages. The browser updates by itself. Open Post to see it.
4. Run `npm run typecheck && npm run lint`.
5. Put it back. Or hand it in: `git switch -c a-short-name`, commit, `git push -u origin a-short-name`, and open a pull request on GitHub. Every check runs there by itself, in about 13 minutes. Merge when Checks is green.

Where bigger changes begin:

| To change | Begin with | Then |
| --- | --- | --- |
| a screen | its folder in `mobile/src/features` | [specs/SCREENS.md](specs/SCREENS.md) |
| colours, type, buttons | `mobile/src/ui/theme.ts` | the design canvas, linked in the same spec |
| what a write does or refuses | `functions/src`, the file named after the thing | [specs/API.md](specs/API.md) |
| who can see something | `firestore.rules`, `storage.rules` | [specs/VISIBILITY.md](specs/VISIBILITY.md) |
| search words, areas, ranking | `mobile/src/shared` | [specs/DISCOVERY.md](specs/DISCOVERY.md) |
| the name of the app | `mobile/src/shared/brand.json` | `npm run brand`, then `npm run shared:build` |

After a change in `mobile/src/shared`, run `npm run shared:build`: the backend uses a copy. After changing a Firestore query, `npm run queries:check` says what else has to change.

## 4. Test it

| Command | What it proves | About |
| --- | --- | --- |
| `npm run typecheck && npm run lint` | the code fits together | 1 minute |
| `npm run test:shared` | search, ranking, time and places | 10 seconds |
| `npm run test:backend` | every rule and every function, in emulators | 5 minutes |
| `npm run test:app` | the iPhone and the Android app start, every page opens, and a member can share something. On a stand-in, so it needs no phone | 2 minutes |
| `npm run test:demo` | the demo works in one browser tab, and nothing leaves it | 1 minute |
| `npm run test:web` | 19 whole journeys and accessibility, in Chrome | 8 minutes |
| `npm run measure` | nothing got worse: how well the search finds real places, how much a visitor downloads | 15 seconds |
| `npm run verify` | all of the above and more. The same runs on GitHub for every pull request | 17 minutes |
| `npm run measure -- tests` | breaks 43 promises, one at a time: the tests have to notice each. Before a release, and after changing tests | 35 minutes |

Stop `npm run local` before `test:backend`, `test:app`, `test:web` and `verify`: they need the same ports. When a journey fails, `tests/web/failures` holds a picture of every page it had open. [tests/README.md](../tests/README.md) explains how the tests are built.

## 5. Run it on a phone

The apps talk to the same local backend. Start it without the website:

```sh
npm run local -- --no-web
```

**iPhone simulator.** Needs a Mac with Xcode 26 and Ruby 3.

```sh
cd mobile && bundle install && bundle exec pod install --project-directory=ios && cd ..
npm start          # keep this running
npm run ios        # in a second terminal
```

The exact versions are in `mobile/ios/Podfile.lock`. When `pod install` changes it, commit it.

**Android emulator.** Needs Android Studio, SDK 35 and 36, its licences accepted by you, and Java 17 beside Java 21 (`brew install --cask temurin@17`).

```sh
npm start
npm run android
adb reverse tcp:9199 tcp:9199    # only to see photos: the emulator has its own idea of 127.0.0.1
```

**A real phone on the same Wi-Fi.** Use the address of your computer, here 192.168.1.20:

```sh
npm run local -- --no-web --host 192.168.1.20
```

iPhone: turn on Developer Mode (Settings, Privacy & Security). Open `mobile/ios/App.xcworkspace` in Xcode, choose your team under Signing & Capabilities, choose the phone, and press Run. Keep `npm start` running.

Android: turn on USB debugging, connect the cable, then `adb reverse tcp:8081 tcp:8081` and `npm run android`.

**Without Xcode or Android Studio.** On GitHub: Actions, Phone apps, Run workflow. It builds an Android file you can install, and an app for the iPhone simulator. With "local" it then starts both on simulated phones and goes through the journeys in `tests/phones`. The pictures are at the end of the run: look at them, in both languages.

**The same journeys on your computer.** Install [Maestro](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli), start one simulator or emulator, and put a release on it: `npm run env -- local`, then `npm run ios -- --mode Release` or `npm run android -- --mode release`. Then `npm run test:phones`, which brings its own backend. The pictures are in `tests/phones/pictures`.

## 6. Staging and production

Two Firebase projects: one to try things, one for people. Do all of this for staging first, then again for production.

### Make the project (once each, about an hour)

1. On <https://console.firebase.google.com> add a project, for example `tuhfa-staging`. Analytics is not needed. Choose the Blaze plan: functions and photos need it.
2. Set a budget alert at once: Google Cloud console, Billing, Budgets. Start with 20 US dollars.
3. Authentication: turn on Email/Password. Under Templates, choose the sender name and edit the texts.
4. Firestore: create the database in its **Standard edition**, in **me-central1 (Doha)**, in production mode. The place can never be changed, and another edition means a new database. [Why this one](DECISIONS.md#firestore-in-its-standard-edition).
5. Storage: Get started, also in **me-central1**.
6. Project settings, Your apps: add a web app. Copy its values into `mobile/env/staging.json`. Also fill in `webOrigin` (`https://<project-id>.web.app` until there is a domain) and `supportEmail`, a mailbox that someone reads.
7. Copy `functions/.env.example` to `functions/.env.<project-id>`. Commit both files. They hold no secrets.

### Deploy

```sh
npx firebase login
npm run deploy -- staging --dry-run     # says what would happen
npm run deploy -- staging
```

The first time, Firebase asks two things: whether storage rules may look into Firestore (yes), and for how many days to keep old build images (1 is enough).

New indexes take a few minutes. Until the console shows them as "Enabled", some lists stay empty. Then:

```sh
gcloud auth application-default login
npm run admin -- --email you@example.com --project <project-id> --confirm <project-id>
```

Create your account in the app first. From then on, admins give roles to others on the staff page.

### Before people use it

- **Backups.** Firestore, Disaster recovery: turn on point-in-time recovery, and a daily backup kept for 14 days. Practise a restore once (task O-01).
- **Map.** Without keys the app draws Qatar's coast by itself, and that works. For streets: a tile address with its key in `map.tileUrl`, and for Android a Google Maps key in `map.androidKey`, restricted to the app id and signing key.
- **App Check.** Task S-04. It keeps scripts away from the backend.
- **AI summaries.** Off by default. To try them: `npx firebase functions:secrets:set OPENAI_API_KEY`, set `SUMMARY_MODEL` in the functions settings, deploy, then turn on "Area summaries" on the staff page.
- **Load.** `npm run load -- --project staging --visits 200 --at-once 25`.

## 7. Places

`content/places.csv` is a spreadsheet. The 24 rows in it are drafts: names and sentences from general knowledge, positions from the map. For each one, someone goes there or looks it up, corrects the row, moves the pin to the door, says in `source` where the facts come from, writes today's date in `checked_on` and sets `status` to `published`. The import explains every column at the top of [import-places.cjs](../scripts/import-places.cjs).

```sh
npm run places:check                                                   # pins far from the map, facts older than half a year
npm run places:import                                                  # what would change on this computer
npm run places:import -- --apply                                       # change it
npm run places:import -- --project <project-id> --apply --confirm <project-id>
```

Nothing is written while a row has a mistake. To take a place away, set its status to `hidden`. Do not delete the row. Commit the file each time, with a sentence about why: that is the history of every place.

## 8. Release, and go back

1. Merge to `main` when the checks are green.
2. `npm run deploy -- staging`. Try the change there, in both languages.
3. `npm run deploy -- production --confirm <project-id>`. It refuses when something is not committed, and leaves a tag such as `production-20261224-0915`. Push it: `git push --tags`.
4. For the stores, raise the version in `mobile/package.json` and run `npm run brand`: it writes the number into both phone projects and the backend. Android wants a higher build number for every upload: `./gradlew bundleRelease -PbuildNumber=12` in `mobile/android`, with your upload key in `~/.gradle/gradle.properties` (`UPLOAD_STORE_FILE`, `UPLOAD_STORE_PASSWORD`, `UPLOAD_KEY_ALIAS`, `UPLOAD_KEY_PASSWORD`). For iPhone: Product, Archive in Xcode.

Older apps stay on phones for months. A function may gain fields, and must keep accepting requests without them. When that is not possible, write the oldest version that still works on the staff page, under Switches: older ones then ask people to update. It is the last way out, and it sends people away.

**When public copies have to look different**, because of a new field or other search words: deploy, then `npm run rebuild -- --project <project-id>` counts what differs, and with `--apply --confirm <project-id>` puts it right. People can use the app meanwhile.

**Go back.** The fastest way is a switch on the staff page: posting, comments, events, photos and more turn off for everyone within seconds. To take back code, look up what was live with `git tag -n --sort=-creatordate --list 'production-*'`, `git checkout` the last good one and deploy it. Rules and indexes go the same way.

## 9. When something is wrong

| You see | Do |
| --- | --- |
| `Another program uses port …` | `npm run local` is still running somewhere, or a test. If not, `lsof -i :8080` names the program that has the port |
| The website says it is offline, on this computer | the Firestore emulator ran out of memory after hours of use. Restart `npm run local` |
| A list is empty on staging but not locally | an index is missing or still being built. Look in the browser's console, then `npm run queries:check` |
| `Your account is still being set up` | the function `bootstrapAccount` failed. Look at its log |
| A crash report on the staff page | `git checkout` the commit after the `+` in its version, build the website, then `npm run explain -- "app.1a2b3c.js:2:12345"`. For the phones: `npx metro-symbolicate` with the source map of that build |
| Something should not be public | hide it on the staff page. It is gone for everyone at once, photo included |

Logs: Google Cloud console, Logs Explorer. Every refused call is there with its reason, and never with what someone wrote.

**Restore lost data.** Restore into a new database, compare, then copy back what is missing. Never restore over the running one:

```sh
gcloud firestore databases clone --source-database='projects/<project-id>/databases/(default)' \
  --snapshot-time='2026-12-24T09:00:00Z' --destination-database='restored'
```
