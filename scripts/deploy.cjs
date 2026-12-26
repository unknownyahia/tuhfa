#!/usr/bin/env node
/**
 * Puts the backend and the website of this checkout into a real Firebase project.
 *
 *   npm run deploy -- staging --dry-run                      say what would happen
 *   npm run deploy -- staging
 *   npm run deploy -- production --confirm <project-id>
 *   npm run deploy -- staging --only hosting                 one part: firestore, storage, functions or hosting
 *
 * Sign in first: npx firebase login. docs/START_HERE.md, "Staging and production", has the steps
 * for a new project. The phone apps are built separately and go through the stores.
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const PARTS = ['firestore', 'storage', 'functions', 'hosting'];

function parseArgs(argv) {
  const value = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : null);
  const args = { name: argv[0], isDryRun: argv.includes('--dry-run'), confirm: value('--confirm'), parts: value('--only')?.split(',') ?? PARTS };
  if (!['staging', 'production'].includes(args.name)) {
    throw new Error('Choose staging or production. Example: npm run deploy -- staging');
  }
  const unknown = args.parts.filter((part) => !PARTS.includes(part));
  if (unknown.length > 0) {
    throw new Error(`Unknown part: ${unknown.join(', ')}. Parts: ${PARTS.join(', ')}`);
  }
  return args;
}

/** The app, the backend and the database read the same facts from three files. They must agree before anything is sent. */
function readSettings(name) {
  const env = JSON.parse(fs.readFileSync(path.join(root, 'mobile', 'env', `${name}.json`), 'utf8'));
  const projectId = env.firebase.projectId;
  if (JSON.stringify(env).includes('"TODO"')) {
    throw new Error(`mobile/env/${name}.json still has TODO in it.`);
  }
  const settings = path.join(root, 'functions', `.env.${projectId}`);
  if (!fs.existsSync(settings)) {
    throw new Error(`functions/.env.${projectId} is missing. Copy functions/.env.example and fill it in.`);
  }
  const region = /^APP_REGION=(.*)$/m.exec(fs.readFileSync(settings, 'utf8'))?.[1].trim();
  if (region !== env.functionsRegion) {
    throw new Error(`The regions differ: ${region} in functions/.env.${projectId}, ${env.functionsRegion} in mobile/env/${name}.json.`);
  }
  // Firebase makes the database at the first deploy, when nobody has done it before. It can never be moved.
  const { location } = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'), 'utf8')).firestore;
  if (region !== location) {
    throw new Error(`The regions differ: ${region} in functions/.env.${projectId}, ${location} for the database in firebase.json.`);
  }
  return { projectId };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const { projectId } = readSettings(args.name);
  if (args.name === 'production' && !args.isDryRun && args.confirm !== projectId) {
    throw new Error(`This changes what people use. To go ahead, add: --confirm ${projectId}`);
  }

  const git = (...options) => {
    const { status, stdout } = spawnSync('git', options, { cwd: root, encoding: 'utf8' });
    return status === 0 ? stdout.trim() : null;
  };
  const commit = git('rev-parse', '--short', 'HEAD');
  const changes = git('status', '--porcelain');
  console.log(`${args.isDryRun ? 'Would put' : 'Putting'} ${args.parts.join(', ')} of ${commit ?? 'this folder'} into ${projectId}.`);
  if (commit === null || changes !== '') {
    const text = commit === null ? 'This folder has no Git history yet. docs/START_HERE.md, part 1, has the lines for it.' : `There are changes that are not committed:\n${changes}`;
    if (args.name === 'production' && !args.isDryRun) throw new Error(`${text}\nCommit first, so that it is always known what is live.`);
    console.log(text);
  }

  const run = (command, options) => {
    console.log(`> ${command} ${options.join(' ')}`);
    if (!args.isDryRun && spawnSync(command, options, { cwd: root, stdio: 'inherit' }).status !== 0) {
      throw new Error('Stopped. Nothing after this step was done.');
    }
  };
  run('npm', ['run', 'shared:check']);
  run('npm', ['run', 'queries:check']);
  if (args.parts.includes('hosting')) {
    run('node', ['scripts/set-env.cjs', args.name]);
    run('npm', ['run', 'web:build']);
  }
  // Rules and indexes go first: the new code may need them, and the old code works with them.
  for (const part of PARTS.filter((name) => args.parts.includes(name))) {
    run('npx', ['firebase', 'deploy', '--project', projectId, '--only', part]);
  }
  if (args.parts.includes('hosting')) {
    run('node', ['scripts/set-env.cjs', 'local']);
  }
  if (args.name === 'production') {
    // So that anyone can say later what was live, and since when.
    const tag = `production-${new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-')}`;
    run('git', ['tag', '-a', tag, '-m', `${args.parts.join(', ')} into ${projectId}`]);
    console.log(`Marked as ${tag}. To share it: git push origin ${tag}`);
  }
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
