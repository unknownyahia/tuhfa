# How we work

Nine rules, set by the owner on 23 December 2026. A rule that only stands on a page is forgotten in a month, so the last column names what holds each one up without anyone remembering it.

| | The rule | Here it means | Held up by |
| --- | --- | --- | --- |
| 1 | **Find problems, find why, plan, do it. Never the same mistake twice** | Every mistake that reached someone, or nearly did, goes into [PROBLEMS.md](PROBLEMS.md) with two causes: why it happened, and why nobody noticed | Each entry names a guard, a test or a check that fails when it comes back. `npm run docs:check` looks whether the guard is really there |
| 2 | **Everything may change** | One fact lives in one place, so changing it is cheap | `shared/`, `brand.json`, switches on the staff page, the oldest version that still works, `npm run rebuild` |
| 3 | **Keep the full history** | What changed, when and why, for code, places, decisions, numbers and what staff did | Git from the first day, [the first part in an archive](DECISIONS.md#the-public-repository-begins-with-the-finished-project), a tag for every release, the log on the staff page, totals of every night, [history.csv](../scripts/measure/history.csv) |
| 4 | **Every decision with its why and its why not** | Three lines: why, instead of what, and when to look again | [DECISIONS.md](DECISIONS.md). `npm run docs:check` refuses an entry without them |
| 5 | **Stay open** | We write down what would change our mind before we need it. Someone who did not build a thing judges it | "Look again when", the half of the search questions nobody may tune on, second looks for authors, a native editor, five people we watch |
| 6 | **Hide nothing that someone needs** | People can read how it works, why this order, and how reports ended. Whoever a decision concerns is told. We say what we do not know | [HowItWorksScreen.tsx](../mobile/src/features/about/HowItWorksScreen.tsx) shows the points and numbers the product itself uses. "Not proven yet" in the [README](../README.md) |
| 7 | **Learn from what exists** | Before building something, look for papers, standards, data and code, and write down what we took | "Learned from" in the table below |
| 8 | **Not too much, not too little** | Build what someone needs now, and what cannot be added later | The two lists below |
| 9 | **Measure** | A number, a limit, and a range that says how sure it is | `npm run measure`, the goals on the staff page, checked every night |

What we do keep to ourselves, on purpose: exact positions, email addresses, who reported something, and which of the staff decided. Openness is about how we work, never about other people.

## The loop

1. **See it.** A test, a report, a number that is worse than its limit, a line in the log, someone who stops and frowns. Write it down at once: [a problem](../.github/ISSUE_TEMPLATE/problem.yml).
2. **Find why, twice.** Why did it happen? And why did nobody notice? The second answer is usually the better one: it stops the next ten. One "root cause" is rarely the whole story.
3. **Plan the smallest change that removes the cause.** Write the test or the check first, and see it fail.
4. **Do it, and look again.** The guard passes, the number is back, the entry is in [PROBLEMS.md](PROBLEMS.md). If the same kind of mistake shows up a third time, change how we work, not only the code.

## Too much, too little

**Built now because it cannot be added later.** Asking old versions to update: an app without it can never be told. Ids that never change. A source for every place. Consent and deletion. History: what was not kept is gone.

**Left out until someone needs it.** A search service, push notifications, ratings, personal recommendations, tests that show two versions to different people (with a few hundred visits they would only show chance), an editor for places in the app, more languages. [DECISIONS.md](DECISIONS.md) says for each what would change the answer.

When in doubt: would we miss it in the first month? Could we still add it then? Two times yes means wait.

## Part by part

| Part | How we know it works | Learned from | The mistake that taught us most |
| --- | --- | --- | --- |
| The idea | the share of visits that use what they found: goal 35 percent | five people in each language, still to be watched | |
| Search | `npm run measure -- search`: questions made by rule from 4,064 real places, half of them never looked at | typo limits of [Algolia](https://www.algolia.com/doc/guides/managing-results/optimize-search-results/typo-tolerance/in-depth/configuring-typo-tolerance) and [Meilisearch](https://meilisearch.com/docs/learn/relevancy/typo_tolerance_calculations), then our own test of both | [the search was only asked our own questions](PROBLEMS.md#the-search-was-only-asked-our-own-questions) |
| Order of the list | the points are one table, shown to everyone, and a test compares it with what cards get | | |
| Backend | every function called over HTTP in emulators, with repeats and races | [Firestore's own rules for transactions](https://firebase.google.com/docs/firestore/manage-data/transactions) | [a repair put back what staff had hidden](PROBLEMS.md#a-repair-could-put-back-what-staff-had-hidden) |
| Privacy | one test for each cell of [who sees what](specs/VISIBILITY.md), and a search for every trace after a deletion | Qatar's law 13 of 2016, for the lawyer to check | [an approximate position counted as none](PROBLEMS.md#whoever-gave-their-approximate-position-was-told-that-it-is-off) |
| Reports and decisions | answered within a day, and how often a second look changed the answer. Everyone can read both | [explaining a removal lowers the chance of the next one](https://medium.com/acm-cscw/does-transparency-in-moderation-really-matter-b86bab9b4810), from 32 million posts. [Santa Clara Principles](https://santaclaraprinciples.org/history): numbers, notice, appeal | [a decision that nobody heard of](PROBLEMS.md#decisions-that-nobody-heard-of) |
| Screens | whole journeys in Chrome, and WCAG 2.2 AA on every page in both languages, by day and night | [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | [names that covered each other](PROBLEMS.md#long-names-lay-on-top-of-each-other) |
| Phones | `npm run test:app` opens every page of both apps with every change. When a change of the app is on `main`, a simulated Android phone goes through the journeys. Before a release an iPhone does too, and someone looks at the pictures | [Maestro](https://docs.maestro.dev), which uses an app from outside, as people do | [the apps crashed before the first page](PROBLEMS.md#the-apps-crashed-on-every-phone-before-the-first-page) |
| The demo | the same town in the real emulator and in the tab, and every document is the same | | [the address lost its folder](PROBLEMS.md#the-address-lost-its-folder) |
| Speed | `npm run measure -- download`, and how much a page moves while it loads: goal [0.1 or less](https://web.dev/articles/cls) | web.dev | [the list jumped while it loaded](PROBLEMS.md#the-list-jumped-while-it-loaded) |
| Places | `npm run places:check` compares each pin with the map | [Overture Maps](https://docs.overturemaps.org/guides/places) and [OpenStreetMap](https://www.openstreetmap.org/copyright), to check with | [pins from memory](PROBLEMS.md#pins-from-memory) |
| Tests | `npm run measure -- tests` breaks 43 promises one at a time. All of them have to be noticed | [fitness functions](https://www.infoq.com/articles/fitness-functions-architecture/): checks that let a system change safely | [tests that would have passed anyway](PROBLEMS.md#tests-that-would-have-passed-anyway) |
| Running it | the goals are checked every night. Once there is a server: an email when one is missed (task O-02), and a backup that was restored once (O-01) | [how Google writes about failures](https://sre.google/workbook/postmortem-culture/): without blame, with one tracked action each | [the start said "Ready" too early](PROBLEMS.md#the-start-said-ready-too-early) |
| Documents | `npm run docs:check`: links, files, commands, tasks, decisions, guards, goals | | [the guide promised what no command did](PROBLEMS.md#the-guide-promised-what-no-command-did) |
