/**
 * A simulated phone with the app on it: an Android emulator, reached through adb, or an iPhone simulator, reached
 * through simctl. Maestro (https://maestro.dev) looks, taps and types. What it does is in tests/phones/*.yaml.
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { appId, scheme } = require('../../mobile/src/shared/brand.json');

const flows = path.join(__dirname, '..', 'phones');
/** What every journey looked like. Not in Git: look at them, then throw them away. */
const pictures = path.join(flows, 'pictures');

function run(file, args, settings = {}) {
  const { error, status, stdout, stderr } = spawnSync(file, args, { encoding: 'utf8', ...settings });
  if (error || status !== 0) {
    throw new Error(`${file} ${args.join(' ')}\n${error?.message ?? `${stdout}${stderr}`}`);
  }
  return stdout;
}

const adb = (...args) => run('adb', ['shell', ...args]);
const simctl = (...args) => run('xcrun', ['simctl', ...args]);

const PHONES = {
  android: {
    isThere: () => /\tdevice$/m.test(run('adb', ['devices'])),
    hasApp: () => adb('pm', 'list', 'packages', appId).includes(appId),
    setNight: (isNight) => adb('cmd', 'uimode', 'night', isNight ? 'yes' : 'no'),
    /** The largest size in Android's settings. */
    setLargeLetters: (isLarge) => adb('settings', 'put', 'system', 'font_scale', isLarge ? '2.0' : '1.0'),
    prepare: () => undefined,
  },
  ios: {
    isThere: () => simctl('list', 'devices', 'booted').includes('(Booted)'),
    hasApp: () => simctl('listapps', 'booted').includes(`"${appId}"`),
    setNight: (isNight) => simctl('ui', 'booted', 'appearance', isNight ? 'dark' : 'light'),
    setLargeLetters: (isLarge) => simctl('ui', 'booted', 'content_size', isLarge ? 'accessibility-extra-extra-extra-large' : 'large'),
    // iOS asks before it hands a link to an app. This is the answer "Open".
    prepare: () => simctl('spawn', 'booted', 'defaults', 'write', 'com.apple.launchservices.schemeapproval', `com.apple.CoreSimulator.CoreSimulatorBridge-->${scheme}`, appId),
  },
};

function isSafely(check) {
  try {
    return check();
  } catch {
    return false;
  }
}

function findPhone() {
  const platform = Object.keys(PHONES).find((name) => isSafely(PHONES[name].isThere));
  if (!platform) {
    throw new Error('No simulated phone is running. Start an Android emulator or an iPhone simulator first: docs/START_HERE.md, part 5.');
  }
  if (!PHONES[platform].hasApp()) {
    throw new Error('The app is not on that phone yet. Install a release build first: docs/START_HERE.md, part 5.');
  }
  PHONES[platform].prepare();
  return { platform, ...PHONES[platform] };
}

/** Goes through one journey. It fails with the step that did not work. */
function follow(platform, journey, words = {}) {
  const installed = path.join(os.homedir(), '.maestro', 'bin', 'maestro');
  const maestro = fs.existsSync(installed) ? installed : 'maestro';
  const look = words.LOOK ?? journey;
  const output = path.join(pictures, platform, look);
  fs.rmSync(output, { recursive: true, force: true });
  const settings = Object.entries({ APP: appId, SCHEME: scheme, ...words }).flatMap(([name, value]) => ['-e', `${name}=${value}`]);
  const { error, status, stdout, stderr } = spawnSync(
    maestro,
    [`--platform=${platform}`, 'test', '--no-ansi', `--test-output-dir=${output}`, ...settings, path.join(flows, `${journey}.yaml`)],
    { encoding: 'utf8', env: { ...process.env, MAESTRO_CLI_NO_ANALYTICS: '1', MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED: 'true' } }
  );
  if (error) {
    throw new Error(`Maestro is not installed: docs/START_HERE.md, part 5. (${error.message})`);
  }
  const said = `${stdout}${stderr}`.split('\n').filter((line) => !/JAVA_TOOL_OPTIONS/.test(line)).join('\n');
  if (status !== 0) {
    throw new Error(`"${journey}" stopped on ${platform}:\n${said}`);
  }
  return said;
}

module.exports = { findPhone, follow, pictures };
