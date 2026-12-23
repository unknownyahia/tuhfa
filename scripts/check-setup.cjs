#!/usr/bin/env node
/** Tells you what is missing on this computer, in one go, before a confusing error does. */
const fs = require('node:fs');
const path = require('node:path');
const { java } = require('./emulators.cjs');

const root = path.resolve(__dirname, '..');
const problems = [];

function checkNode() {
  const wanted = Number(fs.readFileSync(path.join(root, '.nvmrc'), 'utf8').trim());
  const actual = Number(process.versions.node.split('.')[0]);
  if (actual !== wanted) {
    problems.push(`Node ${wanted} is needed, this is ${process.versions.node}. With nvm: nvm install`);
  }
}

function checkJava() {
  if (!java.isFound) {
    problems.push(`Java 21 or newer is needed for the emulators${java.version ? `, only ${java.version} was found` : ''}. macOS: brew install --cask temurin@21`);
  }
}

function checkInstalled() {
  const missing = ['.', 'functions', 'mobile'].filter(
    (folder) => !fs.existsSync(path.join(root, folder, 'node_modules', '.package-lock.json'))
  );
  if (missing.length > 0) {
    problems.push(`Packages are missing in: ${missing.join(', ')}. Run: npm run setup`);
  }
}

checkNode();
checkJava();
if (!process.argv.includes('--before-install')) {
  checkInstalled();
}

if (problems.length > 0) {
  console.error(`Fix this first:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
  process.exit(1);
}
console.log('This computer has what the backend, the tests and the web app need.');
