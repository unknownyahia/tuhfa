# Tasks

What is left if people are to use Tuhfa one day, cut into pieces that one person can finish. To try the project or to show it, none of this is needed. [PRODUCTION_ROADMAP.md](PRODUCTION_ROADMAP.md) has the order. Each has steps, and a way to know it is done.

The letters: **S** server, **P** phones, **C** content, **O** running it, **L** legal.

| | Task | About | Needs |
| --- | --- | --- | --- |
| [P-05](#p-05-the-journeys-once-more) | The journeys, once more | 1 hour | |
| [S-01](#s-01-staging) | Staging | half a day | a Google account with a card |
| [P-02](#p-02-try-everything-on-real-phones) | Try everything on real phones | 2 days | S-01, P-05, two phones |
| [L-02](#l-02-is-the-name-free) | Is the name free? | half a day | |
| [C-01](#c-01-real-places) | Real places | 2 weeks | someone who goes there |
| [C-02](#c-02-a-native-editor-reads-the-arabic) | A native editor reads the Arabic | 1 day | an editor |
| [C-03](#c-03-the-first-updates-and-events) | The first updates and events | every week | C-01 |
| [C-04](#c-04-the-first-organizers) | The first organizers | 1 week | |
| [S-02](#s-02-production) | Production | half a day | S-01 |
| [S-03](#s-03-domain-and-mail) | Domain and mail | half a day | L-02, a domain |
| [S-04](#s-04-app-check) | App Check | 2 days | S-01 |
| [O-01](#o-01-restore-a-backup-once) | Restore a backup once | 2 hours | S-01 |
| [O-02](#o-02-alerts) | Alerts | 2 hours | S-01 |
| [O-03](#o-03-who-answers-reports) | Who answers reports | 1 hour | two people |
| [L-01](#l-01-terms-and-privacy) | Terms and privacy | 2 weeks of waiting | a lawyer |
| [P-03](#p-03-the-stores) | The stores | 1 week | P-02, L-01 |
| [C-07](#c-07-links-that-open-the-app) | Links that open the app | half a day | S-03 |
| [C-08](#c-08-decide-about-photos) | Decide about photos | a decision | O-03, L-01 |
| [P-04](#p-04-upgrade-react-native) | Upgrade React Native | 1 week | after step 4 has begun |

## Server

### S-01 Staging

1. Follow [START_HERE.md, part 6](START_HERE.md#6-staging-and-production) for a project such as `tuhfa-staging`.
2. `npm run deploy -- staging`, then make yourself admin.
3. Import two or three places with `status` set to `published`.
4. Open the website on a phone, on mobile data. Try: search in Arabic, save a place as a guest and sign in, post an update, hide it on the staff page.
5. `npm run load -- --project staging --visits 200 --at-once 25`.

**Done when** all of step 4 works, and the load check says "Within the targets". Write the time of the first list into the roadmap: it is the first real number we have.

If a list stays empty, look at [START_HERE.md, part 9](START_HERE.md#9-when-something-is-wrong).

### S-02 Production

The same as S-01, for a second project. Use another owner account with two-step sign-in, so that a mistake in staging cannot reach it. Turn on point-in-time recovery, daily backups and the budget alert before the first deploy.

**Done when** `npm run deploy -- production --confirm <id>` went through, and only the team can post: turn off "New updates" until step 4 of the roadmap.

### S-03 Domain and mail

1. Buy the domain after L-02. Connect it under Hosting, Custom domain.
2. Set `webOrigin` in `mobile/env/production.json`.
3. Authentication, Settings: add the domain. Templates: let the confirmation emails come from it.
4. Set up `support@` and put it in `supportEmail`. It appears in Settings, on the legal pages and in the stores.

**Done when** a new account gets its confirmation email from our domain, in the inbox and not in spam, on Gmail and on Outlook.

### S-04 App Check

It makes the backend answer only our own apps. Without it, anyone can write a script that signs up and posts, within the hourly limits.

1. **Website.** Google Cloud, reCAPTCHA Enterprise: make a key for the domain. App Check: register the web app with it. Put the key into `appCheckSiteKey`. Deploy. The code is ready ([firebase.web.ts](../mobile/src/firebase/firebase.web.ts)).
2. **Phones.** The JavaScript library has no provider for them ([Firebase says so](https://firebase.google.com/docs/web/environments-js-sdk)). Add `@react-native-firebase/app-check` only to fetch the token (App Attest on iPhone, Play Integrity on Android). In [firebase.ts](../mobile/src/firebase/firebase.ts) pass it on with a `CustomProvider`.
3. Look at App Check, Metrics for a week. Nearly all requests should be verified.
4. Then set `REQUIRE_APP_CHECK=true` for the functions, and enforce it for Firestore in the console. Not for Storage: a picture on a page is loaded without the proof and would disappear. Uploads are covered by their rules.

**Done when** a `curl` to `publishPost` is refused with `app_check_failed`, and both phones and the website still work.

## Phones

### P-05 The journeys, once more

On a simulated iPhone 17 and a simulated Pixel 7 with Android 15, both apps start, and every page, the search, the map and signing in work, in both languages, by day, at night and with the largest letters. The last repairs came after that. They were tried at the desk, on the stand-in and with Android's own text code, and no simulated phone has shown them yet:

- Android, in Arabic: "كل قطر" and "تصفّح أولًا" are there with both words.
- Both, in Arabic, enlarged: no letter is cut where its text ends. Look at the first one of "كتارا" and the last one of "قطر".
- Android: "Publish", the box for a comment and the sheet to change an update stay above the keyboard.
- iPhone: a touch on "Quiet Page Cafe" under "Where is this?" chooses it.
- Both: sharing an update, commenting on it and changing it, in one go.

1. GitHub, Actions, Phone apps, Run workflow, "local". In a public repository it costs nothing. In a private one, begin with "android": a minute on the Mac costs ten times as much.
2. Open the pictures at the end of the run, and look at all of them.

**Done when** all six journeys pass on both, and someone has looked at the pictures.

### P-02 Try everything on real phones

What is left after P-05 needs a hand, a camera, a street and a slow network.

Put them on an iPhone and on a middle-class Android phone. Android: GitHub, Actions, Phone apps, Run workflow, "staging", then install the file from the end of that run. iPhone: a Mac with Xcode, [START_HERE.md, part 5](START_HERE.md#5-run-it-on-a-phone). Go through the list in both languages, once in dark mode. Tick or write down.

- Join, confirm the email, sign out, forget the password.
- Search "مقهى هادئ في مشيرب". Take away a chip. Open the map, move it, search there.
- "Use my location": allow it once, refuse it once.
- Post with the keyboard open. Press Publish in flight mode, close the app, open it, publish again. There must be one update.
- With "Photos" on: take a photo, add one from the gallery, refuse the camera.
- Directions open the maps app. Share opens the share sheet.
- The largest text size of the phone. Nothing may be cut off. In Arabic, is the last word of every button there?
- An old, slow phone: how long until Home shows something?
- VoiceOver and TalkBack: find a place and save it without looking.
- Android: the back button and the gesture, from every page.

**Done when** the list is ticked on both phones and each problem has a task.

### P-03 The stores

1. Apple Developer Program and Google Play Console, in the name of whoever owns the app.
2. Android: make an upload key and keep it in two safe places. `UPLOAD_*` in `~/.gradle/gradle.properties`, never in the project.
3. Texts, five screenshots for each language, the icon. Privacy answers: they are the same facts as [PrivacyInfo.xcprivacy](../mobile/ios/App/PrivacyInfo.xcprivacy) and the privacy page.
4. Give the reviewers an account that is confirmed and has something saved, and tell them where Report, Block and Delete account are. Apple asks for them ([guidelines 1.2 and 5.1.1](https://developer.apple.com/app-store/review/guidelines/)).
5. TestFlight and Play closed testing first.

**Done when** the invited people installed it from TestFlight and Play.

### P-04 Upgrade React Native

0.81 gets no more fixes. From 0.82 there is only the new architecture, which Android already uses here and iPhones do not.

1. On a branch, set `RCT_NEW_ARCH_ENABLED` to `1` in `mobile/ios/Podfile` and `RCTNewArchEnabled` to true in `Info.plist`. Fix what breaks: most likely the map.
2. Upgrade one version at a time with the React Native upgrade helper, and with it the libraries that [dependabot.yml](../.github/dependabot.yml) leaves out.
3. Look at "كل قطر" on Explore, in Arabic, enlarged. If it is whole without the styles `Text` and `Field` in [styles.xml](../mobile/android/app/src/main/res/values/styles.xml), or without `ROOM` in [T.tsx](../mobile/src/ui/T.tsx) on an iPhone, take them out.
4. P-02 again.

## Content

### C-01 Real places

Forty places in one area are better than four in ten.

1. Open [content/places.csv](../content/places.csv) in a spreadsheet. The 24 drafts are a start. 22 pins lie at their object on OpenStreetMap, which is the middle of the place and not its door. `npm run places:check` names the other two, and the `note` column says what someone has to choose.
2. For each: is it still there? Both names as on the sign. The pin at the door. One sentence that is true next year too, in both languages, without opening hours or prices.
3. `tags`: what people would type, in both languages.
4. `source`: add `visit` when you stood there, or the address of the page that says so. Today's date in `checked_on`, `published` in `status`. The app then says "checked on" that day.
5. `npm run places:import`. It tells you what looks wrong.

A photo needs an https address and the right to use it. Without one, the drawing of its category shows, and that is fine.

**Done when** the launch area has 40 published places, and someone else opened ten of them and found nothing wrong.

### C-02 A native editor reads the Arabic

Every sentence is in [copy.ts](../mobile/src/i18n/copy.ts), next to the English. The legal pages are in `mobile/web/legal`. Search words are in [catalog.ts](../mobile/src/shared/catalog.ts): ask for words people in Qatar really type.

**Done when** the editor walked through the app in Arabic on a phone and their changes are in.

### C-03 The first updates and events

An empty list is worse than a short one. Before anyone is invited, and every week after: ten updates from people who were there, and what is on at the weekend. Never invent one. An update is shown with its age, and everyone can see how alive the place is.

**Done when** Home shows something from today, every day for a week.

### C-04 The first organizers

1. Find two or three who have something every week: a library, a cafe with evenings, a museum.
2. They join. An admin gives them a plan on the staff page, by email.
3. Sit next to them while they publish the first event. Write down where they hesitate.

**Done when** each published two events alone, in both languages.

### C-07 Links that open the app

A shared link opens the website today, also on phones that have the app.

1. iPhone: serve `/.well-known/apple-app-site-association` for `/places/*`, `/updates/*` and `/events/*`, and add the Associated Domains capability.
2. Android: serve `/.well-known/assetlinks.json` with the fingerprint of the signing key, and add an `autoVerify` intent filter for the domain in the manifest.
3. Put both files in `mobile/web` and copy them in the web build. In `firebase.json` the ignore pattern `**/.*` hides that folder: allow it.

**Done when** a link sent in WhatsApp opens the place in the app, and the website on a phone without it.

### C-08 Decide about photos

Photos make updates better, and riskier: faces, number plates, homes. The code is done and off.

Decide, and write it into [DECISIONS.md](DECISIONS.md):

- Who looks at new photos, how soon, on which days? If nobody can, leave them off.
- Before or after they are public? "Before" is not built. It would keep the update hidden until staff restore it.
- Only for people we know, at first?

**Done when** it is decided. Then turn on "Photos" on the staff page, in staging first.

## Running it

### O-01 Restore a backup once

1. In staging, delete a place in the console.
2. Clone the database as it was ten minutes ago ([START_HERE.md, part 9](START_HERE.md#9-when-something-is-wrong)).
3. Copy the place back. Write down how long all of it took.

**Done when** the place is back, and the time is written into START_HERE.

### O-02 Alerts

In Google Cloud, Monitoring, send an email to two people when:

- the log has `call failed` more than 5 times in 10 minutes,
- the log has `goal missed`: a number was surely worse than its goal in the last week,
- `nightly` did not finish in 25 hours,
- the bill passes half of the budget,
- the website does not answer (uptime check on `/home`).

**Done when** you broke something on purpose in staging and both got the email.

### O-03 Who answers reports

The terms promise 24 hours, and everyone can read on "How it works" how often that was kept. Agree on names and days, and on who may suspend someone. Second looks go to whoever did not decide the first time. Try it: one person reports, the other hides it and chooses the rule, the author asks for a second look.

Open the item before you hide it. Afterwards its photo cannot be opened any more, not even by staff.

**Done when** the days of the next month have names, and both have done it once.

## Legal

### L-01 Terms and privacy

Drafts: `mobile/web/legal/terms.html` and `privacy.html`, in both languages. Give the lawyer these questions:

- Qatar's law on personal data (13 of 2016): is anything missing, and does anyone have to be told?
- Pictures of people without consent (Article 333 of the penal code, and the [2025 addition to the cybercrime law](https://www.pinsentmasons.com/en-gb/out-law/news/qatar-penalties-unauthorised-photography-cybercrime-law)): what do we owe when someone uploads one?
- How long must we keep the record of what staff did? The words it was about go after 180 days, the decision stays.
- We tell authors which rule they broke, and never who reported them. Is that enough, and is it too much?
- From which age may people join?
- Who is the company behind it, and does it need a licence for user content or for selling promoted events?

Then remove the "Draft" boxes. If the terms changed, raise `CURRENT_TERMS_VERSION` in [contracts.ts](../mobile/src/shared/contracts.ts): everyone is asked again before they contribute.

**Done when** both pages have no "Draft" box.

### L-02 Is the name free?

Looked at on 23 December 2026, at a desk. This is not legal advice.

- **Trademarks in Qatar: none for this word.** [WIPO's register of brands](https://branddb.wipo.int/en/similarname) holds Qatar's trademarks up to 22 December 2026. The only one there with "تحفة" in it is a slogan of the Royal Commission for AlUla, number 145426. In Oman "تحفة" belongs to a trader (class 35) and "Tuhfa Printing" to a printer (class 40). In the Emirates there are perfumes and food. Nothing in classes 9, 39 or 42. Not in that register: Saudi Arabia, and Kuwait after January 2018.
- **Two other apps are called Tuhfa.** [The Tuhfa App](https://apps.apple.com/qa/app/the-tuhfa-app/id6823134558), with religious poems, also on Google Play. And [Tuhfa: Muslim Period & Salah](https://apps.apple.com/qa/app/tuhfa-muslim-period-salah/id6828507570), which says that it stands on the phone as just "Tuhfa", like ours would. No law stops us. But whoever searches the store for "Tuhfa" finds them first.
- **Addresses.** Nobody has `tuhfa.qa`, `tuhfa.com.qa` or `tuhfa.app`. `tuhfa.com` has been taken since 1999 and `tuhfa.net` since July 2026.

What is left:

1. Decide: Tuhfa with something beside it in the stores, such as "Tuhfa Qatar", or another name. This gets expensive after the first release.
2. Ask the same register once more on the day of the decision, and a lawyer before money is spent on the name.
3. Get `tuhfa.qa`, and the names on Instagram and X. They were not looked at: both ask for an account first.
4. Ask ten people in Qatar what the word makes them think of.

**Done when** it is ours, or `mobile/src/shared/brand.json` has another name and `npm run brand && npm run shared:build` ran.