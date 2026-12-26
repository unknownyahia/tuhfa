# Problems

What went wrong, why, why nobody noticed, and what stops it from coming back. Newest first. Nobody is blamed here: a mistake that is written down is worth more than one that is not.

Every entry ends with a **guard**: a test or a check that fails when the mistake returns. `npm run docs:check` looks whether each one is still there. How to add one: [HOW_WE_WORK.md](HOW_WE_WORK.md#the-loop).

## The kinds, and what we changed

Look at the kinds first. Most new mistakes are old ones in other clothes.

| Kind | Seen in | So now |
| --- | --- | --- |
| **We believed instead of looking** | pins, search, "Ready", the version, the phone apps, a measurement that found nothing, a simulated phone that was "just slow", where a login is kept, how many names were asked | what matters has a number, taken by something that does not know what we hope for. What people get is started and used, not only built |
| **Something was read, then written later** | the repair, the search answer | read and write in one transaction. Keep an answer together with its question |
| **One fact lived in two places** | the goals, the version, what a place is, the themes of the Android app, what a place or an organizer lends to what is shared there, where the database stands | one place, and a command that copies or compares |
| **Only the good path was tried** | reports about things that are gone, no way back for staff, long names, places between areas, a form that was only looked at on a phone, typefaces that come late, a name that is also a wish, a corner that has a battery in it, a page with a keyboard on it, a start without a connection, a search without one, someone who gives only their approximate position, an answer that comes late, a website that does not stand at the top of its address, a guest at a button for members, a page that opens before it knows who is there | ask of every feature: and if it is gone, late, twice, very long, or wrong? On another computer, in the other language? |
| **Something could not be done later** | old versions, yesterday's totals, a history that was cleaned up | keep it from the first day |

## 26 December 2026

### A new name stopped at the older copies

**Seen.** While explaining the data for somebody who studied databases, with one question: when this changes, who changes the copies? A place got a new name, and an update from last week still said the old one. An organizer lost the check mark, and older events still showed it. A pin was corrected, and what had been shared there stayed at the wrong spot.
**Why it happened.** A copy borrows from the author, from the place and from the organizer. Only for the author something carried a change along. The other two were left to the nightly job.
**Why nobody noticed.** That job looks at what changed in the last two days, so every fresh example was right the next morning. And the tests gave a new name to a person. Nobody asked who else has a name.
**Fixed.** `onPlaceChanged` and `onOrganizationChanged` do what `onUserChanged` does. What copies borrow stands in one list, `LENT` in [maintenance.js](../functions/src/maintenance.js). At a place, a copy shows where the place is now. Events that are over follow too.
**Guard.** `tests/background.emulator.test.cjs` "whatever a public copy borrows is watched" asks the builders themselves, so it also fails for a field that somebody borrows next year.

### One forgotten step would have put the data in America

**Seen.** The same day, when writing down which edition of Firestore this is made for. Nobody had said it, so we read what a deploy does when there is no database yet. It makes one, and without a place in `firebase.json` it takes the United States. A place can never be changed.
**Why it happened.** The guide says "create the database in Doha", to a person. The tool reads `firebase.json`, and there nobody had said anything.
**Why nobody noticed.** Nothing has been deployed yet, and an emulator has no place.
**Fixed.** The place and the edition stand in [firebase.json](../firebase.json), and [the reason](DECISIONS.md#firestore-in-its-standard-edition) in the decisions. `npm run deploy` stops when the database and the functions are not in the same place.
**Guard.** `scripts/check-queries.cjs` "a new database would stand in".

### Three sentences on the front page said too much

**Seen.** When the front page was explained in simple words, one sentence after the other. "Measured on 4,064 real places": the file holds that many, but the names of one half are never asked for, because that half helped to improve the search. The other half asks, with 1,927 English and 214 Arabic names. "Everything is ready" for a server: App Check is still open, and nothing has ever run on one. "Sharing works without an account": sharing a link does, sharing an update does not.
**Why it happened.** Each sentence was short and nearly right. For the search, the larger number was the one at hand.
**Why nobody noticed.** The shares themselves are measured with every change. Nobody asked: 99 percent of what?
**Fixed.** The three sentences, and the number in the design, in the spec of the search and in the drawing.
**Guard.** `scripts/check-docs.cjs` "the search was asked with" takes the number from the measurement. The sentence about the server links to its open task, so it cannot outlive it. For the third, only a reader who tries each sentence.

## 25 December 2026

### A search without a connection asked only the backend

**Seen.** While describing in simple words what the app can do, and trying every sentence. A phone in flight mode opens the app with the list of the last time. A search in it said "0 results. We could not reach Tuhfa.", although the answer lay on the phone.
**Why it happened.** The saved list was made for the page without a search. In browsers Firebase keeps a copy of its own on the disk and searches that. On phones it has none.
**Why nobody noticed.** The film shows a search in the desert, on the website. The test for the phones opened the app in flight mode, and searched for nothing.
**Fixed.** When no answer comes, a search looks through the saved list, by the same rules as always: [useDiscoveryFeed.ts](../mobile/src/features/discovery/useDiscoveryFeed.ts).
**Guard.** `tests/phones/pages.test.cjs` "A search through what had been loaded".

### The login does not stay in Doha

**Seen.** The same morning, when each claim got its source. The decision for Doha said "The data stays in the country". Google runs the login only in the United States, and the draft of the privacy policy did not say so.
**Why it happened.** We looked up what is offered in Doha. The login has no region to choose, so it was on no list.
**Why nobody noticed.** The sentence was nearly right, and no source stood beside it.
**Fixed.** The decision, the draft in both languages and the questions for the lawyer (L-01) say where the login is kept, with the source.
**Guard.** `tests/web/journeys.test.cjs` "where their login is kept".

## 24 December 2026

### The page said no before it knew who was there

**Seen.** While filming the longer GIF for the README. An organizer signs in and opens their page. For a second it says "Your account cannot do this.", then their events appear. Without a connection it would have stayed like that.
**Why it happened.** The backend says what an account may do. The pages for organizers and for staff looked for a yes, and took "no answer yet" for a no.
**Why nobody noticed.** The journey waited for the events and never read what stood there before. The second time the app knows the answer already, and at a desk the first one is quick too.
**Fixed.** Both pages wait, or offer to try again, or ask a guest to sign in. They say no only to somebody they know: [Shut.tsx](../mobile/src/features/account/Shut.tsx).
**Guard.** `tests/web/journeys.test.cjs` "the page said no while it was still asking".

### The simulated iPhone was busy with itself

**Seen.** After each repair the journeys stopped on the iPhone again, now here, now there. On the last picture the app was right, and only the journey had run out of time. A service on the same computer that answers within milliseconds had taken eight seconds.
**Why it happened.** GitHub's Macs are virtual. Apple's push service gets no certificate on them and asks again about ten times a second, each time over a new encrypted connection. A new phone also sorts and indexes for some minutes. The app hardly got a turn.
**Why nobody noticed.** "GitHub's computers are slow" sounded like an answer, so nobody asked on. The phone's own log had it all the time: four of every five lines came from that service.
**Fixed.** The service is switched off, because we send nothing through it. The journeys begin when the phone has nothing else to do, and they are more patient than the app: [phones.yml](../.github/workflows/phones.yml). Tried twice in a row, all six passed both times, in 12 minutes instead of 25.
**Guard.** `.github/workflows/phones.yml` "bootout system/com.apple.apsd". The run stops there when Apple gives the service another name.

## 23 December 2026

### The answer came, and nobody listened

**Seen.** On a simulated iPhone, on a computer with a lot to do: somebody signs in and reads "Your account is not ready".
**Why it happened.** The app waits 15 seconds for an answer, then it asks again. From then on it did not listen to its first question any more. That one was answered after 34 seconds, and the answer was right. After its third question the app gave up.
**Why nobody noticed.** The tests had lost answers, but no late ones. At a desk every answer comes within a second.
**Fixed.** Every question stays open, and the first answer counts: [apiClient.ts](../mobile/src/repositories/apiClient.ts).
**Guard.** `tests/phones/pages.test.cjs` "an answer that comes late still counts".

### On an Arabic iPhone, pictures showed the wrong part

**Seen.** On the sign-in page of a simulated iPhone the boat stood at the very edge, and the city was gone. A cafe had its coffee pot in English, and two cups in Arabic.
**Why it happened.** In an Arabic layout [React Native on an iPhone](https://github.com/facebook/react-native/blob/v0.81.5/packages/react-native/React/Views/RCTShadowView.m) counts `left` from the right. So a picture was moved the wrong way inside its frame. The newer half of React Native, which our Android app runs on, does not do that.
**Why nobody noticed.** The wrong part of a good drawing is still a good drawing. It shows only next to the same page of the other phone.
**Fixed.** The frame of a picture never turns around: [Picture.tsx](../mobile/src/ui/Picture.tsx).
**Guard.** `tests/phones/pages.test.cjs` "what lies on the left stays there in Arabic".

### A sheet left the screen when the keyboard opened

**Seen.** On both simulated phones, while changing an update: with the keyboard open, the title of the sheet and its button "Close" were above the top of the screen.
**Why it happened.** The repair of the same day moves the sheet up by the height of the keyboard. Nobody told the sheet that it has less room now, and on phones nothing gets smaller unless it is asked to.
**Why nobody noticed.** The repair was tried at the desk, on a stand-in that does not know how tall things are.
**Fixed.** The sheet gives way and stays below the clock, and its list scrolls: [Sheet.tsx](../mobile/src/ui/Sheet.tsx).
**Guard.** `tests/phones/member.yaml` "tapOn: Close", while the keyboard is open. It is what found this.

### A guest was told off and sent nowhere

**Seen.** In the demo, as a guest: the button "What is Lusail like now?" answered "Sign in first.", in red, with nothing to press.
**Why it happened.** The button asks the backend at once, and the backend answers members only. Every other button of this kind looks first whether somebody is signed in.
**Why nobody noticed.** Area summaries are switched off on a real server, and no journey had ever pressed the button.
**Fixed.** It takes a guest to the sign-in page, like the others: [AreaSummary.tsx](../mobile/src/features/explore/AreaSummary.tsx).
**Guard.** `tests/web/demo.test.cjs` "A guest is asked to sign in".

### The address lost its folder

**Seen.** While filming the walk for the README. The demo lives in the folder `/tuhfa/`. A page opened from a link stood there as `/places/…`, without the folder. Loading it again would have left the demo.
**Why it happened.** The navigation gets the address without the folder, and the page that opens keeps what it was given as its own address. The browser then shows that one.
**Why nobody noticed.** The journey read the words on the page, and never the address above it. Until today the website always stood at the top of its address, where there is no folder to lose.
**Fixed.** The page that opens gets its folder back: [linking.ts](../mobile/src/navigation/linking.ts).
**Guard.** `tests/web/demo.test.cjs` "the address stays in the folder", after loading the page again.

### The apps crashed on every phone before the first page

**Seen.** The first start on a simulated iPhone, and on a simulated Android phone: a white page, then nothing.
**Why it happened.** Two files were called "brand": one with code, and [brand.json](../mobile/src/shared/brand.json) with the names of the app. The program that packs the website takes the code. The one that packs the phone apps looks for JSON first, so it put a list of names where the rest of the app expected code.
**Why nobody noticed.** The JavaScript for phones had been packed and compiled many times, and never started. The README said "not proven yet", which is why it was found now and not by the first person who installs it.
**Fixed.** The code is called [product.ts](../mobile/src/shared/product.ts). Only its name was wrong.
**Guard.** `tests/phones/pages.test.cjs` "every page for everyone opens", with every change, on a stand-in for a phone.

### On phones, every call to the backend went nowhere

**Seen.** On the stand-in: signed in, and the page to share an update never came. The backend had been asked in `us-central1`, where nothing is.
**Why it happened.** Firebase takes a region or an address, and asks `new URL` which of the two it was given. A browser says that `me-central1` is no address. React Native has a URL of its own that takes any word. So the region was read as an address, and every call was lost: no account, no update, no comment, no report.
**Why nobody noticed.** Reading goes another way, and worked. Everything else had been tried in browsers, where the same line is right.
**Fixed.** [firebase.ts](../mobile/src/firebase/firebase.ts) gives both answers itself.
**Guard.** `tests/phones/pages.test.cjs` "a member shares an update, and everyone sees it".

### The last word of Arabic buttons was missing on Android 15

**Seen.** On a simulated Pixel: "كل" where "كل قطر" should stand, and "تصفّح" for "تصفّح أولًا". English was whole.
**Why it happened.** [Apps made for Android 15 give text more room](https://developer.android.com/about/versions/15/behavior-changes-15), so that letters with a long tail are not cut. React Native 0.81 measures without that room. The button was narrower than its text by a hair, and the last word moved to a second line that nobody sees.
**Why nobody noticed.** No Android phone had ever shown the app. And whoever asks a phone for the text on the screen gets all of it, also what is not drawn.
**Fixed.** At the second try. Both measure the old way. The first time this went into one theme, and the app has two: Android 12 and later take the one with their launch screen. The next pictures still showed "كل". Now both start from one base, in [styles.xml](../mobile/android/app/src/main/res/values/styles.xml).
**Guard.** `tests/phones/pages.test.cjs` "Android: every theme gives Arabic letters their room". What is on the glass, only pictures tell. The journeys take them, and someone has to look: [DECISIONS.md](DECISIONS.md#phones-are-tried-in-three-ways).

### The first and the last letter were cut

**Seen.** In enlarged pictures from both phones: the arm of "ك" in "كتارا" and the tail of "ر" in "قطر" end in a straight line.
**Why it happened.** Arabic letters reach beyond the width that counts for them, by up to an eighth of their size. Browsers draw that part. Phones cut a text off at the edge of its box.
**Why nobody noticed.** The letters had been looked at in browsers. In the pictures from the phones, we looked whether the words are there.
**Fixed.** iPhone: the box of a text is wider at both ends, and takes that room back from what is around it ([T.tsx](../mobile/src/ui/T.tsx)). Android: every text has a shadow that nobody can see, because Android leaves room for shadows ([styles.xml](../mobile/android/app/src/main/res/values/styles.xml)). The pictures from both phones now show them whole.
**Guard.** `tests/phones/pages.test.cjs` "iPhone: Arabic letters have room at both ends of a text" and "Android: every theme gives Arabic letters their room".

### Without a connection, a member could not reach their own draft

**Seen.** On the stand-in, in flight mode: a member writes an update, closes the app and opens it again. Instead of the draft there is "Your account is not ready".
**Why it happened.** What a person may do was asked from the backend at every start, and kept nowhere. No answer looked like an account that is only half made.
**Why nobody noticed.** The tests in browsers lose the connection in the middle of a visit, never before it. In a lift or in the metro it is the other way round.
**Fixed.** The last answer stays on the device ([authService.ts](../mobile/src/services/authService.ts)). The app starts with it and asks again. Signing out forgets it.
**Guard.** `tests/phones/pages.test.cjs` "closed in flight mode and opened again" and "signing out leaves nothing of the account on the phone".

### Whoever gave their approximate position was told that it is off

**Seen.** On the stand-in for an Android phone: someone answers "Approximate", and the app says "Location is off for Tuhfa".
**Why it happened.** The app asked for the exact position alone. [Since Android 12](https://developer.android.com/develop/sensors-and-location/location/permissions/runtime) both have to be asked for together, people may give only one, and some phones ignore a request for the exact one alone.
**Why nobody noticed.** In a browser the browser asks. No simulated phone had been asked where it is.
**Fixed.** [locationService.ts](../mobile/src/services/locationService.ts) asks for both and takes what it gets. For "Near me" that is enough.
**Guard.** `tests/phones/pages.test.cjs` "an approximate position is enough for the area someone is in".

### The keyboard lay on what people were writing

**Seen.** On a simulated Pixel, the button "Publish", half of the password and the box for a comment lay under the keyboard. On a simulated iPhone, "Where is this?" offered the right places where nobody could see them: the first touch on one hit the button below.
**Why it happened.** Android used to make the window smaller when the keyboard opens, and the app left it to that. Now [apps lie from edge to edge](https://developer.android.com/about/versions/15/behavior-changes-15) and keep clear of whatever is on top of them by themselves. The iPhone had the room. But what opens under a box opens at its lower end.
**Why nobody noticed.** Every form had been filled in by a browser. It has its keyboard on the desk.
**Fixed.** [Page.tsx](../mobile/src/ui/Page.tsx) and [Sheet.tsx](../mobile/src/ui/Sheet.tsx) make room on every phone, and the places on offer move into view.
**Guard.** `tests/phones/pages.test.cjs` "a page makes room for the keyboard, and takes it back" and "the places on offer move above the keyboard". Whether a finger reaches them: `tests/phones/member.yaml` "Quiet Page Cafe".

### The download was measured, and nothing was found

**Seen.** "Scripts before the first page works: 0 KB", in green, among fourteen other lines.
**Why it happened.** A library update writes the page without quotation marks, and the measurement looked for them. It added up nothing. Nothing is less than 445 KB.
**Why nobody noticed.** The line was green, here and on GitHub. The update was merged because everything was.
**Fixed.** It reads the page either way, and finding no script is a failure.
**Guard.** `scripts/measure/download.cjs` "No scripts were found in the page".

### White signs on a white sun

**Seen.** On the simulated phones: the bell on Home stood on the sun, on the sign-in page the battery did, and the clock was white on white as soon as Home had scrolled.
**Why it happened.** The pictures had been looked at in a browser. It has no clock and no battery, and there the sun stands somewhere else.
**Why nobody noticed.** The test for contrast on pictures read words. A bell is not a word.
**Fixed.** The upper corners of the pictures are calm, a sign on a picture has a dark glass behind it, and the frame of a page knows when its picture has scrolled away.
**Guard.** `tests/web/accessibility.test.cjs` "words and signs on pictures can be read in every light", and `tests/phones/pages.test.cjs` "the clock can be read, on the picture and after it has scrolled away".

### The name of a place was read like a wish

**Seen.** Sharing an update from Quiet Page Cafe: after "Quiet" the app said that it does not know "Quiet" yet, and asked for an area.
**Why it happened.** The field used the reader of the search. There "quiet" is something people want, and not part of a name. The same with "coffee", "family" and every area.
**Why nobody noticed.** The tests typed "Lantern", which means nothing else. The first journey with another name found it.
**Fixed.** In this field every word belongs to the name. Asked with the first two words of 2,141 names of real places, the right one was among the four offered in 94 percent, in Arabic 91. Now 97 and 99.
**Guard.** `tests/shared.test.cjs` "a place is offered while its name is typed, also when the name begins like a wish", and `scripts/measure/limits.json` "search.offered.en".

### The page jumped when our typefaces arrived

**Seen.** The first time the checks ran on GitHub: Home on a wide screen moved by 0.423 while it loaded. More than 0.1 is bad. On the computer where it was written it was always 0.003.
**Why it happened.** A browser asks for a typeface when it meets a word that needs it. Until it comes, the word stands in a typeface of the computer. GitHub's is wider: the row of categories broke into two, and everything below it moved up when ours arrived.
**Why nobody noticed.** The computer's own typeface happened to be as narrow as ours. And only English was measured: with the wide one, the Arabic landing page moved by 0.14.
**Fixed.** Asking for the typefaces is the first thing the app does ([typefaces.web.ts](../mobile/src/typefaces.web.ts)). Only the one of the buttons comes before the app ([early.web.ts](../mobile/src/early.web.ts)): with all of them there, nothing moved either, but on a slow connection the first words came 0.6 seconds later, and in Arabic 1.6.
**Guard.** `tests/web/journeys.test.cjs` "asked for these typefaces after its first words". It does not depend on the typefaces of the computer.

### News from a real cafe was filed under Sights

**Seen.** While reading the code once more: an update shared at a place from our own list could be found under Sights, and not under what the place is, such as Coffee.
**Why it happened.** There were two ways to say what a place is. The sample places used one, the import used the other, and updates only read the first.
**Why nobody noticed.** Every test and every sample had the first kind. The 24 real places are drafts, so nobody had shared anything there.
**Fixed.** One way: `categoryId` and `extraCategoryIds`, for the samples, the import and the tests.
**Guard.** `tests/api.emulator.test.cjs` "its real position and what the place is".

### A check that passed on leftovers

**Seen.** `npm run verify` stopped in a fresh copy after one second: a document named a folder that only a command makes.
**Why it happened.** On the computer where it was written, the command had run, so the folder was there.
**Why nobody noticed.** The check asked the disk. It should have asked what the next person gets.
**Fixed.** It asks Git. What Git ignores does not count, unless it stands on a short list of things that commands make.
**Guard.** `scripts/check-docs.cjs` "What Git ignores is only left over on this computer". And the last run before a delivery is always in a fresh copy.

### A text box that nobody could see

**Seen.** On a wide screen, the box for the reason of a decision had the colour of the panel it stood on. Staff saw a question and an empty space.
**Why it happened.** On a phone the same form stands on the page itself. It was rebuilt there, and looked at there.
**Why nobody noticed.** The accessibility rules we run say nothing about boxes. And our check looked at the page before the reports had arrived, so it praised half a page.
**Fixed.** A field knows when it stands on a box: `onShell` in `mobile/src/ui/Field.tsx`. The check waits until the page has been still, and until the parts that come later are there.
**Guard.** `tests/support/covered.cjs` "cannot be seen", and `tests/web/accessibility.test.cjs` "Without them the check would pass on half of it".

### Two commits went in with failing tests

**Seen.** Three suites failed right after a commit that said all was well. They took minutes to repair.
**Why it happened.** The tests and the commit stood in one command, so nobody could read the first before the second.
**Why nobody noticed.** Somebody did, at once. On a branch without GitHub nothing would have stopped it.
**Fixed.** The suites, and the habit.
**Guard.** `AGENTS.md` "Read what the tests say before you commit". On GitHub, `.github/workflows/checks.yml` "npm run verify" stands before a merge.

### The answer to one search was taken for the next

**Seen.** While building second tries: typing a new search right after another one could skip straight to "nothing matches that".
**Why it happened.** The page kept the last answer until the new one came, and compared it with the new question.
**Why nobody noticed.** It is over in one frame, and before second tries it did nothing worse than flicker.
**Fixed.** An answer is stored with the question it belongs to, in `mobile/src/features/discovery/useDiscoveryFeed.ts`.
**Guard.** `tests/web/journeys.test.cjs` "its answer must not count for this one".

### Decisions that nobody heard of

**Seen.** Reading every part with the owner's nine rules: staff could hide an update, and its author found out by missing it. Whoever reported it never heard back. Staff could not take a mistake back in the app.
**Why it happened.** The function did what a moderator needs. Nobody had asked what the other people in the story need.
**Why nobody noticed.** The tests asked whether hidden things are gone, and they were.
**Fixed.** The author reads which of five rules it was and can ask for a second look. Reporters hear how it ended. The staff page has a log with a way back.
**Guard.** `tests/api.emulator.test.cjs` "whoever wrote it hears which rule it was" and `tests/web/journeys.test.cjs` "can take a mistake back".

### Reports that could never be closed

**Seen.** While writing the tests for that: a report about something that its author had deleted for good answered every decision with "no longer available". It would have stayed in the list forever.
**Why it happened.** The function looked for the item before it looked at what staff wanted to do.
**Why nobody noticed.** Every test reported something that was still there.
**Fixed.** "Leave it as it is" works without the item. Deleting an account closes the open reports about it.
**Guard.** `tests/api.emulator.test.cjs` "every report can be answered, also when what it is about has changed, moved on or is gone".

### A quarter of the city was in no area

**Seen.** 1,455 of 5,456 real leisure places lay outside all 17 named areas. "Near me" and "Search this area" could never show them, however close they were.
**Why it happened.** The areas were drawn around the famous places. The search on the map asked only for areas with a name.
**Why nobody noticed.** The sample data and the tests lie in famous places too.
**Fixed.** 12 more areas, wider circles, and what lies between them is always asked for. 96 percent now have an area.
**Guard.** `tests/shared.test.cjs` "what lies between the named areas is asked for too", and `scripts/measure/limits.json` "search.inAnArea".

### "Doha" meant only the old town

**Seen.** "Restaurants in Doha" left out West Bay, The Pearl and Katara.
**Why it happened.** Doha was one circle among others.
**Why nobody noticed.** The example in the tests was "museums in Doha", and the museums are in the old town.
**Fixed.** Doha is the whole city when someone searches. The middle is called Central Doha. Someone who posts is asked which part.
**Guard.** `tests/fixtures/search-corpus.json` "restaurants in Doha".

### The search was only asked our own questions

**Seen.** All our examples worked. Asked with the names of 4,064 real places, it found 92 percent of whole names, 5 percent of names with one slip of the finger, and in "cafes in Najma" one right answer in ten.
**Why it happened.** Whoever wrote the search wrote the examples, and nobody writes an example that they know will fail.
**Why nobody noticed.** The tests were green.
**Fixed.** Slips are noticed, 85 neighbourhoods and landmarks are known, and when nothing is found the page tries the next best thing and says so. Now 99, 98 and 83 percent.
**Guard.** `scripts/measure/limits.json` "search.slip.ar". The questions come from places nobody here chose, and half of them may not be looked at.

### Pins from memory

**Seen.** 24 places had positions written from general knowledge. Compared with the map, 11 of 23 lay more than 250 metres off, the worst 1.4 kilometres.
**Why it happened.** A number with four decimals looks like something that was measured.
**Why nobody noticed.** The file did not say where a position came from, and all 24 were in the right part of town.
**Fixed.** New positions, and a source for each. 22 of 24 now lie at their object on OpenStreetMap. The other two wait for someone who goes there.
**Guard.** `scripts/import-places.cjs` "source is empty: where do these facts come from?", and `tests/places.emulator.test.cjs` "a pin that is far from its source".

### The guide promised what no command did

**Seen.** START_HERE said that `npm run brand` writes the version into the phone projects. It wrote only the name. The first update would have been refused by both stores.
**Why it happened.** The sentence was written for a command that was going to be built.
**Why nobody noticed.** The document check looks whether a command exists, not what it does.
**Fixed.** The command does it.
**Guard.** `scripts/set-brand.cjs` "MARKETING_VERSION": `npm run brand:check` fails when a version differs.

### An old version could not have been told

**Seen.** Nothing in the app could say "please update". Once people have version 1.0 without it, no later version can add it for them.
**Why it happened.** It is needed for the first time when there is a second version.
**Why nobody noticed.** Nothing is missing until it is too late.
**Fixed.** An admin sets the oldest version that still works. It cannot be newer than the backend, so a typing mistake locks nobody out.
**Guard.** `tests/web/journeys.test.cjs` "A version that is too old says so".

### Yesterday's totals were gone every night

**Seen.** The staff page showed how many accounts there are, and nobody could say how many there were last month.
**Why it happened.** One document, written again each night.
**Why nobody noticed.** On the first day there is no yesterday.
**Fixed.** Every night keeps its own document, and the page says "+6 in 30 days".
**Guard.** `tests/background.emulator.test.cjs` "Totals of every night stay, so that growth can be seen".

### The history was cleaned up before it was handed over

**Seen.** The work was handed over as nine neat commits instead of the 34 real ones. Nobody could have learned from them how it came to be.
**Why it happened.** Neat looked more professional, and nothing was committed until everything worked.
**Why nobody noticed.** The owner asked for the full history the next morning.
**Fixed.** The archive holds the real ones. That this repository begins later is [a decision](DECISIONS.md#the-public-repository-begins-with-the-finished-project), and no tidying.
**Guard.** `AGENTS.md` "Rewrite, squash or tidy the history".

### The goals stood in two places

**Seen.** The roadmap called 35 percent good, and the new code for the staff page said 20.
**Why it happened.** Both were written by the same hand, some hours apart, from memory.
**Why nobody noticed.** It was found while reading the roadmap for another reason.
**Fixed.** The goals live in `mobile/src/shared/usage.ts`.
**Guard.** `scripts/check-docs.cjs` "GOALS" compares the roadmap with them.

### The start said "Ready" too early

**Seen.** `npm run local` printed "Ready" while the website was still being compiled, and gave up after two minutes while it was downloading 200 MB. On a computer with Java 17 and 21 it took the wrong one.
**Why it happened.** It was only ever run on a computer that had everything already.
**Why nobody noticed.** No test starts the project the way a new person does.
**Fixed.** It waits for the page itself, without a time limit, and looks for a Java that is new enough.
**Guard.** `.github/workflows/checks.yml` "npm run local -- --check" starts it on an empty computer for every change.

### A repair could put back what staff had hidden

**Seen.** A test failed one time in several. The reason was real: the nightly repair, a new username and the sweep of old events read an item, and wrote its public copy a moment later. What staff hid in between came back.
**Why it happened.** The read stood outside the transaction that writes.
**Why nobody noticed.** It needs two things in the same second. The test that failed sometimes was nearly called flaky and left alone.
**Fixed.** Everything is read in the transaction that writes, in `functions/src/maintenance.js` and in the import.
**Guard.** `tests/background.emulator.test.cjs` "what staff hide while a new name reaches old updates and comments stays hidden".

### Tests that would have passed anyway

**Seen.** 27 promises were broken on purpose, one at a time. Two tests did not notice.
**Why it happened.** They looked at the result of something else that was still right.
**Why nobody noticed.** A green test says nothing about what it would do.
**Fixed.** Both tests, and the list of broken promises became a command.
**Guard.** `scripts/measure/mutations.cjs` "Breaks one promise at a time": `npm run measure -- tests`.

### The list jumped while it loaded

**Seen.** Explore moved by 0.36 while it loaded, more than three times what counts as good, and a phone loaded every picture of the page before anyone scrolled.
**Why it happened.** Three lists came one after the other, and each was put in its place when it came.
**Why nobody noticed.** On a fast computer all three come at once.
**Fixed.** The lists wait for each other for a moment. Pictures wait until they are near.
**Guard.** `tests/web/journeys.test.cjs` "pages stay where they are while they load, and fetch only the pictures in sight".

### A library made the first page heavier

**Seen.** A new version of Firebase added 62 KB to the first download, for a feature that the app does not use.
**Why it happened.** Nobody weighs an update.
**Why nobody noticed.** It was noticed because the size had been written down the day before.
**Fixed.** The unused part is left out in `mobile/webpack.config.js`.
**Guard.** `scripts/measure/limits.json` "download.first".

### Long names lay on top of each other

**Seen.** English and Arabic names covered each other on cards, links at the foot of the page were cut off on small phones, and a button covered the credit of the map.
**Why it happened.** The sample names are short.
**Why nobody noticed.** The accessibility check reads the page. It does not see what lies on top of what.
**Fixed.** All three.
**Guard.** `tests/support/covered.cjs` "covered", and `tests/web/accessibility.test.cjs` "the longest names and texts fit on a small phone".

### Tests that stopped for reasons of their own

**Seen.** One journey hung forever on a picture that nobody had scrolled to. With all suites in one run, the emulator ran out of memory.
**Why it happened.** The tests waited for everything, and shared everything.
**Why nobody noticed.** Both looked like a slow computer.
**Fixed.** Each file of tests gets its own emulators, and a journey fails after three minutes.
**Guard.** `scripts/run-tests.cjs` "each file in its own fresh emulators", and `tests/support/browser.cjs` "One that hangs fails after three minutes".
