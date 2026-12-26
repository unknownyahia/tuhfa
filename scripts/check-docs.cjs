#!/usr/bin/env node
/**
 * Checks what the documents say against the project, so that they cannot quietly go wrong.
 *
 *   npm run docs:check
 *
 * Every link and heading, every file named in `code`, every `npm run` command, and every task
 * such as S-04, in the documents and in the comments of the code. Every decision says why, instead
 * of what, and when to look again. Every problem names a guard, and the guard is really there.
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const problems = [];
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

/**
 * Whether the next person has this file or folder. What Git ignores is only left over on this computer,
 * and does not count. Without Git, what is here counts.
 */
const exists = (() => {
  const { status, stdout } = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (status !== 0 || stdout === '') return (name) => fs.existsSync(path.join(root, name));
  const known = new Set(['.']);
  for (const file of stdout.split('\n').filter((name) => name && fs.existsSync(path.join(root, name)))) {
    for (let part = file; part !== '.'; part = path.posix.dirname(part)) known.add(part);
  }
  return (name) => known.has(path.posix.normalize(name).replace(/\/$/, ''));
})();

function filesIn(folder, pattern) {
  return fs.readdirSync(path.join(root, folder), { withFileTypes: true }).flatMap((entry) => {
    const file = path.posix.join(folder, entry.name);
    if (entry.isDirectory()) {
      return ['node_modules', 'dist', 'Pods', 'build', 'failures', 'archive'].includes(entry.name) || entry.name.startsWith('.git') ? [] : filesIn(file, pattern);
    }
    return pattern.test(entry.name) ? [file] : [];
  });
}

const documents = filesIn('.', /\.md$/);
const commands = new Set(['.', 'mobile', 'functions'].flatMap((folder) => Object.keys(JSON.parse(read(`${folder}/package.json`)).scripts)));
const tasks = new Set([...read('docs/TASKS.md').matchAll(/^### ([SPCOL]-\d\d) /gm)].map(([, id]) => id));

/** The address GitHub gives a heading. */
const slug = (heading) => heading.trim().toLowerCase().replace(/[`*]/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
const headings = (file) => new Set([...read(file).matchAll(/^#+ (.+)$/gm)].map(([, heading]) => slug(heading)));

/** Made by a command, so the next person does not have them yet. */
const MADE_LATER = ['tests/web/failures', 'tests/phones/pictures', 'design/canvas/out'];
/** Folders a path in `code` may start from, besides the top one. */
const STARTS = ['', 'mobile/src/features/', 'mobile/src/', 'mobile/', 'tests/', 'functions/src/'];
const LOOKS_LIKE_A_FILE = /^[\w@.-]+(\/[\w@.-]+)*\/?$/;
const ENDINGS = /\.(ts|tsx|js|cjs|mjs|json|md|csv|html|css|rules|yml|svg|xcprivacy|plist|lock)$/;

for (const file of documents) {
  const text = read(file).replace(/^```[\s\S]*?^```/gm, '');
  const lineOf = (index) => text.slice(0, index).split('\n').length;
  const report = (index, message) => problems.push(`${file}:${lineOf(index)}  ${message}`);

  for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const [target, anchor] = match[1].split('#');
    if (/^[a-z]+:/.test(match[1])) continue;
    const linked = target === '' ? file : path.posix.normalize(path.posix.join(path.posix.dirname(file), target));
    if (!exists(linked)) report(match.index, `${match[1]} does not exist`);
    else if (anchor && linked.endsWith('.md') && !headings(linked).has(anchor)) report(match.index, `${match[1]}: no such heading`);
  }
  for (const match of text.matchAll(/`([^`\n]+)`/g)) {
    const name = match[1];
    const isFile = LOOKS_LIKE_A_FILE.test(name) && ENDINGS.test(name);
    const isFolder = LOOKS_LIKE_A_FILE.test(name) && /^(mobile|functions|tests|scripts|docs|content|design)\//.test(name);
    if ((isFile || isFolder) && !MADE_LATER.includes(name) && !STARTS.some((start) => exists(path.posix.join(start, name))) && filesIn('.', new RegExp(`^${path.basename(name).replace(/[.]/g, '\\.')}$`)).length === 0) {
      report(match.index, `${name} does not exist`);
    }
  }
}

for (const file of [...documents, ...['mobile/src', 'mobile/web', 'functions/src', 'scripts', 'tests', '.github'].flatMap((folder) => filesIn(folder, /\.(ts|tsx|js|cjs|yml|html)$/))]) {
  const text = read(file);
  for (const [, command] of text.matchAll(/npm run (?:-s )?([a-z][\w:-]*)/g)) {
    if (!commands.has(command)) problems.push(`${file}  "npm run ${command}" does not exist`);
  }
  for (const [, id] of text.matchAll(/\b([SPCOL]-\d\d)\b/g)) {
    if (!tasks.has(id)) problems.push(`${file}  task ${id} is not in docs/TASKS.md`);
  }
}

// ---- Decisions and problems ----------------------------------------------------------------------

const DATE = /\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December) 20\d\d\b/;

/** Each "### title" with what stands under it. */
const entriesOf = (file) =>
  read(file)
    .split(/^(?=###? )/m)
    .filter((part) => part.startsWith('### '))
    .map((part) => ({ title: part.split('\n')[0].slice(4), text: part }));

function checkEntries(file, labels) {
  const entries = entriesOf(file);
  for (const { title, text } of entries) {
    const missing = labels.filter((label) => !new RegExp(`^\\*\\*${label}\\.\\*\\* \\S`, 'm').test(text));
    if (missing.length > 0) problems.push(`${file}  "${title}" does not say: ${missing.join(', ')}`);
  }
  return entries;
}

for (const { title, text } of checkEntries('docs/DECISIONS.md', ['Why', 'Instead of', 'Look again when'])) {
  if (!DATE.test(text)) problems.push(`docs/DECISIONS.md  "${title}" has no date`);
}
const known = checkEntries('docs/PROBLEMS.md', ['Seen', 'Why it happened', 'Why nobody noticed', 'Fixed', 'Guard']);
for (const { title, text } of known) {
  // A guard is a file and words that stand in it: `tests/x.test.cjs` "the name of the test".
  const guards = [...(/^\*\*Guard\.\*\* .*/m.exec(text)?.[0] ?? '').matchAll(/`([^`]+)` "([^"]+)"/g)];
  if (guards.length === 0) problems.push(`docs/PROBLEMS.md  "${title}" has no guard such as \`tests/x.test.cjs\` "name of the test"`);
  for (const [, file, words] of guards) {
    if (!fs.existsSync(path.join(root, file)) || !read(file).includes(words)) problems.push(`docs/PROBLEMS.md  "${title}": the guard is gone, ${file} does not hold "${words}"`);
  }
}

// ---- One fact, one place -------------------------------------------------------------------------

/** GOALS in shared/usage.ts are what the staff page and the nightly check use. The roadmap tells people the same. */
const { GOALS } = require('../functions/shared');
for (const [name, goal] of Object.entries(GOALS)) {
  const percent = Math.round((goal.atLeast ?? goal.atMost) * 100);
  if (!read('docs/PRODUCTION_ROADMAP.md').includes(`| \`${name}\` | ${percent} percent`)) {
    problems.push(`docs/PRODUCTION_ROADMAP.md  the goal "${name}" is ${percent} percent in mobile/src/shared/usage.ts, and not in the table`);
  }
}

/** "99% are found" says little without the names behind it. The measurement itself counts them. */
const asked = require('./measure/search.cjs').namesAsked();
const names = `${asked.en.toLocaleString('en')} English and ${asked.ar.toLocaleString('en')} Arabic names`;
for (const file of ['README.md', 'docs/PROJECT_DESIGN.md', 'docs/specs/DISCOVERY.md']) {
  if (!read(file).includes(names)) problems.push(`${file}  the search was asked with ${names}, and the page does not say so`);
}

/** A number such as "10K+ people" on the front page would be invented, or old tomorrow. */
const boast = /\b\d[\d,.]*\s?(k|m)?\+/i.exec(read('mobile/src/features/landing/LandingScreen.web.tsx'));
if (boast) problems.push(`mobile/src/features/landing/LandingScreen.web.tsx  "${boast[0]}" looks like an invented number`);

/** Screens are the same everywhere. A file for browsers only is here because a browser needs other code. */
const ONLY_FOR_BROWSERS = [
  'mobile/src/early.web.ts', 'mobile/src/features/landing/LandingScreen.web.tsx', 'mobile/src/features/map/ResultsMap.web.tsx', 'mobile/src/firebase/firebase.web.ts',
  'mobile/src/navigation/folder.web.ts', 'mobile/src/navigation/screens.web.tsx', 'mobile/src/services/locationService.web.ts', 'mobile/src/services/photoPicker.web.ts', 'mobile/src/services/watchCrashes.web.ts',
  'mobile/src/typefaces.web.ts', 'mobile/src/ui/Picture.web.tsx', 'mobile/src/ui/fonts.web.ts', 'mobile/src/ui/onDemand.web.tsx', 'mobile/src/ui/svg.web.tsx', 'mobile/src/utils/saveTextFile.web.ts',
  'mobile/src/utils/shareLink.web.ts',
];
for (const file of filesIn('mobile/src', /\.web\.tsx?$/)) {
  if (!ONLY_FOR_BROWSERS.includes(file)) problems.push(`${file}  is a second version for browsers. If a browser really needs it, add it to ONLY_FOR_BROWSERS in scripts/check-docs.cjs`);
}

if (problems.length > 0) {
  console.error(`${problems.length} things in the documents are not true:\n${[...new Set(problems)].join('\n')}`);
  process.exit(1);
}
console.log(`${documents.length} documents, ${tasks.size} tasks, ${entriesOf('docs/DECISIONS.md').length} decisions, ${known.length} problems: every link, file, command and guard exists.`);
