# Tests

What each file proves, and how to add to it. All of them run on this computer, against emulators, and can never reach a real project.

| File | What it proves | Command |
| --- | --- | --- |
| `shared.test.cjs` | Search in both languages, ranking, areas, Qatar time, counting | `npm run test:shared` |
| `rules.emulator.test.cjs` | Who may read and write what: each row for six kinds of people | `npm run test:backend` |
| `api.emulator.test.cjs` | Every function: what it does, whom it refuses, that twice is the same as once | the same |
| `background.emulator.test.cjs` | Deleting and exporting an account, the hourly and nightly jobs, what a changed place or organizer carries into older copies, summaries | the same |
| `photos.emulator.test.cjs` | From the upload to the photo people see, and its end | the same |
| `usage.emulator.test.cjs` | Counting visits and crashes says nothing about a person | the same |
| `places.emulator.test.cjs` | The import from the spreadsheet | the same |
| `rebuild.emulator.test.cjs` | Building every public copy again, and what must stay hidden meanwhile | the same |
| `phones/pages.test.cjs` | The iPhone and the Android app: every page in both languages, sharing something, a photo, a position, the keyboard, flight mode, a crash. The phone is a stand-in, the JavaScript is the real one | `npm run test:app` |
| `demo.emulator.test.cjs` | The small database of the demo behaves like Firestore: the same town in both, every document compared | with `npm run test:backend` |
| `web/demo.test.cjs` | The demo, as whoever follows the link finds it. Nothing leaves the tab | `npm run test:demo` |
| `web/journeys.test.cjs` | What people come to do, in real Chrome, with the built website | `npm run test:web:journeys` |
| `web/accessibility.test.cjs` | Every page in both languages, day and night, narrow and wide: WCAG 2.2 AA rules, words that are covered or cut off, text boxes nobody can see, contrast on pictures, the longest names, an empty server | `npm run test:web:accessibility` |
| `phones/journeys.test.cjs` | The same as for the web, on a simulated iPhone or Android phone with the real app. Leaves a picture of every step | `npm run test:phones`, or GitHub: Actions, Phone apps |

The two browser suites need the built website: `npm run test:web` builds it and runs both. If Chrome is somewhere unusual, set `CHROME_PATH`.

One file alone, or the tests in it with a word in their name:

```sh
npm run test:backend -- photos
npm run test:backend -- api slot
npm run test:backend -- api slot --logs    # with what the functions logged
```

Each file gets its own fresh emulators. They keep a process for every function that was called, so all files together would need more memory than a small computer has. The largest file needs about 5 GB.

## How they are built

- `support/emulator.cjs` makes people: `await e.member()`, `e.organizer()`, `e.guest()`. Each has their own login and calls functions with the same library as the app. `e.refusal(...)` returns the reason of a refused call.
- `support/browser.cjs` makes visitors in Chrome. They find things by role and name, the way a screen reader does. A button without a name fails the journey. So does any error in the browser's console that the journey did not announce.
- `support/standIn.cjs` stands in for a phone. It keeps the views that the app asks for, and answers for everything that is native code. Use it like a visitor: `phone.open('sign-in')`, `phone.type('Email', …)`, `phone.press('Sign in')`, `phone.see('…')`. `phone.fly(true)` takes the connection away, and `phone.kept()` is what the next start finds on the device. It draws nothing, so it cannot say how something looks.
- `support/phone.cjs` finds the simulated phone that is running. What people do there is written in `phones/*.yaml`, step by step, for [Maestro](https://docs.maestro.dev). An iPhone reads a whole row as one sentence and Android each word by itself, so look for words with `.*` around them.
- `support/site.cjs` serves the website with the same security headers as Firebase Hosting. For the demo it behaves like GitHub's pages: in a folder, and "404" for every address without a file.
- Every test makes its own people and content, so the order does not matter.
- Wait for the database, not for a number of seconds: `await e.eventually('the photo to disappear', async () => …)`.

## A good test here

Say what should be true for a person, in a sentence. Break the code on purpose once and see the test fail. If it does not, it proves nothing.
