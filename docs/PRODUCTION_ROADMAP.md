# What is built, and what is left

Tuhfa is a personal project. As something to try, to look at and to read it is finished: on your own computer, and as [the demo](https://unknownyahia.github.io/tuhfa/). Nothing below has to happen for that.

If people are to use it one day, this is the way there. [TASKS.md](TASKS.md) has the steps.

## Built

| | Checked by |
| --- | --- |
| Browse, search in Arabic and English, map, details, directions, share, without an account | journeys in Chrome, accessibility in both languages, day and night |
| Accounts, saving, posting, comments, likes, inbox | the same, and every function in emulators |
| Report, block, hide, suspend. Whoever a decision concerns is told and can ask for a second look, and staff can take one back | the same |
| A page that says how it works, with the real points and how reports ended | the same |
| Organizers: events in both languages, plans, slots, cancelling | the same |
| Hide my name, download my data, delete my account | the same |
| Photos, points, leaderboard, area summaries. Switched off | the same |
| Staff page: reports, decisions, numbers with goals, crashes, switches, team | the same |
| One command each to start, test, deploy, import places, load-check | used while building it |
| The iPhone and the Android app: they build and start, and people find a place, sign in, share an update, comment on it and change it | every page on a stand-in for a phone with every change, six journeys on a simulated iPhone 17 and Pixel 7 |
| The demo: the whole of it in one browser tab | the same town in the real emulator and in the tab, and two journeys |

## Not yet

| | Task |
| --- | --- |
| No simulated iPhone has shown the last two repairs | P-05 |
| Nobody has held the phone apps in a hand | P-02 |
| Nothing runs on a server | S-01, S-02 |
| No real places are published | C-01 |
| No native speaker has read the Arabic | C-02 |
| The terms and the privacy page are drafts | L-01 |
| Two other apps are called Tuhfa too | L-02 |

## If people are to use it

Five steps. Each ends with something you can see.

### 1. It runs on real phones and a real server

P-05, S-01, P-02, L-02.

**Done when** someone with an iPhone and someone with an Android phone, each on mobile data, can search in Arabic, open a place, get directions, and post an update that the other one sees.

### 2. It has something in it

C-01, C-02, C-03, C-04.

Start with **one area**. Doha or Education City. Limit the areas on the staff page, so nobody lands somewhere empty.

**Done when** the area has 40 checked places and 10 updates or events from the last week, and a native speaker has read the Arabic.

### 3. It is safe to let people in

S-02, S-03, S-04, O-01, O-02, O-03, L-01.

**Done when** a report sent at 9 in the evening is answered within the time the terms promise, a backup has been restored once, and somebody who knows the law has read the terms.

### 4. People you know use it

P-03, then 50 to 100 invited people. Everyone may read. Posting is for the people you invited.

**Done when** the numbers below look right, and what people stumbled over is repaired.

### 5. Everyone

The stores, step by step: 10 percent, then half, then all. Open posting to everyone last. Then the next area, by the same rule as step 2.

New personal developer accounts on Google Play must first run a [test with 12 people for 14 days](https://support.google.com/googleplay/android-developer/answer/14151465). Step 4 covers it, if at least 12 of them have Android and join early.

## What to look at during step 4

The staff page shows these. It gives a range with each share, because small numbers lie: with 100 visits, a true 35 percent can look like 26 or 45.

The goals stand in `GOALS` in [usage.ts](../mobile/src/shared/usage.ts). The staff page marks a number that is surely worse, and every night the log says so, for each language: task O-02 turns that into an email.

| Question | Goal | Good | How many visits before it says something |
| --- | --- | --- | --- |
| Do people find something they use? Saw something, then directions, website or saved | `acted` | 35 percent or more | 400 give about 5 points either way |
| Do searches fail, in one of the languages? | `foundNothing` | 15 percent or less find nothing | 200 searches |
| Is it slow? First list after more than 3 seconds | `slow` | 5 percent or less | 200 |
| Does it break? | `crashed` | 1 percent or less, and no crash that happens twice | 1,000. Below that, read each crash instead |

These goals are guesses until the first hundred visits. If one turns out to be wrong, change it in the code, and say why in [DECISIONS.md](DECISIONS.md).

And three that no counter shows:

- **Watch 5 people in each language** do four things: find a quiet cafe without giving their position, see when an event ends, save a place, report something wrong. Write down where they stop.
- **Every report** is answered within a day, and unsafe ones within two hours while someone is on duty.
- **20 random places a week**: is the pin at the door, and is the sentence still true? `npm run places:check` says which pins are far from the map, and which facts are older than half a year.

## What it would cost

| | For 4,000 visits a day |
| --- | --- |
| Firestore | a few US dollars a month. A visit reads 67 documents in the middle, 112 at most |
| Functions, storage, hosting | near the free amounts |
| Map streets on the web | the plan of the tile provider. The drawn map is free |
| Apple | 99 US dollars a year |
| Google Play | 25 US dollars once |

Set the budget alert before anything else. Prices for Doha are on the [Firestore price page](https://cloud.google.com/firestore/pricing).

## If something goes wrong

1. Turn off what is broken on the staff page. It works within seconds.
2. If people saw something they should not have, hide it, and write down when it was up.
3. Go back to the last good version: [START_HERE.md](START_HERE.md#8-release-and-go-back).
4. Tell whoever it concerned, in plain words.
5. Write it into [PROBLEMS.md](PROBLEMS.md): why it happened, and why nobody noticed. Then write the test that would have found it.
