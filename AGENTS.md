# For AI coding tools

Codex, Claude Code and others read this page by themselves. People start with [README.md](README.md).

**Find the place.** Take a task from [docs/TASKS.md](docs/TASKS.md), or what you were asked for. [docs/START_HERE.md, part 3](docs/START_HERE.md#3-change-something) says where each kind of change begins, and which spec to read with it. The [rules that must stay true](docs/PROJECT_DESIGN.md#rules-that-must-stay-true) name the code that holds each one up. [docs/DECISIONS.md](docs/DECISIONS.md) says why things are as they are, and when to look again: ask before going against one. [docs/PROBLEMS.md](docs/PROBLEMS.md) says what went wrong before. Read the kinds at its top before you build anything.

**Always**

- Every word on a screen comes from `mobile/src/i18n/copy.ts`, in English and in Arabic. Sides are `start` and `end`. Colours, type and sizes come from `mobile/src/ui/theme.ts`.
- What other people see is written by a function in `functions/src`, never by the app. The source and its public copy change in one transaction.
- Edit `mobile/src/shared`, never `functions/shared`. Then run `npm run shared:build`.
- What the app or the backend newly takes from Firebase needs its twin in `mobile/demo`. `npm run test:demo` says when one is missing.
- When a page no longer says what the code does, change it in the same commit.
- Read what the tests say before you commit, not in the same command.
- A commit has the owner's name alone, without a line about the tool. [README.md](README.md#how-it-was-made) says how this was made.
- A choice that someone will ask about: three lines in DECISIONS. A mistake that got past the tests: an entry in PROBLEMS, with a guard you have seen fail.
- A number, a position or a claim about the world comes with its source, and you opened that source. Say "I do not know" when you do not.

**Never, unless the owner asks for exactly that**

- Deploy, sign in anywhere, or run anything with `--project`. Everything can be tried on this computer.
- Write a key, a password or a person's data into a file.
- Weaken a test or raise a limit in `scripts/measure/limits.json` so that it passes.
- Rewrite, squash or tidy the history. What went wrong on the way belongs to it.

**Before you say it is done**

```sh
npm run typecheck && npm run lint && npm run docs:check
npm run test:backend -- api      # the file that covers what you changed: tests/README.md has the list
npm run test:app                 # the iPhone and Android apps, after any change in mobile
npm run measure                  # nothing got worse: search, download
npm run verify                   # everything, 17 minutes, before a merge
```

New behaviour gets a test that you have seen fail. Look at anything visible in both languages, light and dark, 390 and 1280 wide. Say what you could not check.
