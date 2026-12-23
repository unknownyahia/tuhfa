#!/usr/bin/env node
/**
 * Copies mobile/src/shared to functions/shared so the app and the backend use the same
 * name, areas, search, limits and error codes.
 *
 *   npm run shared:build    write the copies
 *   npm run shared:check    fail if a copy is out of date (runs in CI)
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const sourceDir = path.join(root, 'mobile', 'src', 'shared');
const outputDir = path.join(root, 'functions', 'shared');
const checkOnly = process.argv.includes('--check');

const sources = fs.readdirSync(sourceDir).filter((name) => name.endsWith('.ts')).sort();
const expected = new Map(
  sources.map((name) => {
    const { outputText } = ts.transpileModule(fs.readFileSync(path.join(sourceDir, name), 'utf8'), {
      fileName: name,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
        removeComments: true,
      },
    });
    const header = `// GENERATED from mobile/src/shared/${name}. Edit that file, then run: npm run shared:build\n`;
    return [name.replace(/\.ts$/, '.js'), header + outputText];
  })
);
fs.readdirSync(sourceDir)
  .filter((name) => name.endsWith('.json'))
  .forEach((name) => expected.set(name, fs.readFileSync(path.join(sourceDir, name), 'utf8')));

const existing = fs.existsSync(outputDir) ? fs.readdirSync(outputDir) : [];
const stale = [
  ...[...expected.keys()].filter(
    (name) =>
      !existing.includes(name) || fs.readFileSync(path.join(outputDir, name), 'utf8') !== expected.get(name)
  ),
  ...existing.filter((name) => !expected.has(name)),
];

if (checkOnly) {
  if (stale.length > 0) {
    console.error(`functions/shared is out of date: ${stale.join(', ')}\nRun: npm run shared:build`);
    process.exit(1);
  }
  console.log(`functions/shared matches mobile/src/shared (${expected.size} files).`);
} else {
  fs.mkdirSync(outputDir, { recursive: true });
  existing.filter((name) => !expected.has(name)).forEach((name) => fs.unlinkSync(path.join(outputDir, name)));
  expected.forEach((text, name) => fs.writeFileSync(path.join(outputDir, name), text));
  console.log(`Wrote ${expected.size} files to functions/shared.`);
}
