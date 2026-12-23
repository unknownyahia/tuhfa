#!/usr/bin/env node
/**
 * Writes the name from mobile/src/shared/brand.json and the version from mobile/package.json into the
 * native projects and the backend, so that each is written down in one place only.
 *
 *   npm run brand            write
 *   npm run brand:check      fail if a file does not match (runs in CI)
 *
 * The app, the website and the backend read brand.json directly and need no step for the name.
 */
const fs = require('node:fs');
const path = require('node:path');

const mobile = path.resolve(__dirname, '..', 'mobile');
const brand = JSON.parse(fs.readFileSync(path.join(mobile, 'src', 'shared', 'brand.json'), 'utf8'));
const { version } = JSON.parse(fs.readFileSync(path.join(mobile, 'package.json'), 'utf8'));
const checkOnly = process.argv.includes('--check');

const LOCATION_REASON = {
  en: `${brand.name} uses your location to show what is near you and to suggest the area when you share something. Your exact position is never shared.`,
  ar: 'يستخدم التطبيق موقعك لعرض ما هو قريب منك واقتراح المنطقة عندما تشارك شيئًا. لا تتم مشاركة موقعك الدقيق أبدًا.',
};

const CAMERA_REASON = {
  en: `${brand.name} uses the camera when you take a photo to share.`,
  ar: 'يستخدم التطبيق الكاميرا عندما تلتقط صورة لمشاركتها.',
};
const PHOTOS_REASON = {
  en: `${brand.name} uses only the photo you choose to share.`,
  ar: 'يستخدم التطبيق فقط الصورة التي تختار مشاركتها.',
};

const xml = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const androidString = (value) => xml(value).replace(/'/g, "\\'");
const infoStrings = (name, language) =>
  [
    '/* Written by scripts/set-brand.cjs */',
    `CFBundleDisplayName = "${name}";`,
    `CFBundleName = "${name}";`,
    `NSCameraUsageDescription = "${CAMERA_REASON[language]}";`,
    `NSLocationWhenInUseUsageDescription = "${LOCATION_REASON[language]}";`,
    `NSPhotoLibraryUsageDescription = "${PHOTOS_REASON[language]}";`,
    '',
  ].join('\n');
const androidStrings = (entries) =>
  `<resources>\n${entries.map(([key, value]) => `    <string name="${key}">${androidString(value)}</string>`).join('\n')}\n</resources>\n`;

/** Replaces every match and refuses to go on when the file no longer looks the way this script expects. */
function swap(text, pattern, value, file) {
  if (!pattern.test(text)) {
    throw new Error(`${file}: could not find ${pattern}. Update scripts/set-brand.cjs.`);
  }
  pattern.lastIndex = 0;
  return text.replace(pattern, (whole, before, after) => `${before}${value}${after}`);
}
const plistString = (key) => new RegExp(`(<key>${key}</key>\\s*<string>)[^<]*(</string>)`, 'g');

const edits = {
  'app.json': (text, file) => swap(text, /("displayName": ")[^"]*(")/g, brand.name, file),
  'ios/App/Info.plist': (text, file) => {
    let next = swap(text, plistString('CFBundleDisplayName'), xml(brand.name), file);
    next = swap(next, plistString('CFBundleURLName'), xml(brand.appId), file);
    next = swap(next, /(<key>CFBundleURLSchemes<\/key>\s*<array>\s*<string>)[^<]*(<\/string>)/g, xml(brand.scheme), file);
    next = swap(next, plistString('NSCameraUsageDescription'), xml(CAMERA_REASON.en), file);
    next = swap(next, plistString('NSPhotoLibraryUsageDescription'), xml(PHOTOS_REASON.en), file);
    return swap(next, plistString('NSLocationWhenInUseUsageDescription'), xml(LOCATION_REASON.en), file);
  },
  'ios/App.xcodeproj/project.pbxproj': (text, file) =>
    swap(swap(text, /(PRODUCT_BUNDLE_IDENTIFIER = )[^;]*(;)/g, brand.appId, file), /(MARKETING_VERSION = )[^;]*(;)/g, version, file),
  'android/app/build.gradle': (text, file) =>
    swap(swap(text, /(applicationId ")[^"]*(")/g, brand.appId, file), /(versionName ")[^"]*(")/g, version, file),
  '../functions/package.json': (text, file) => swap(text, /("version": ")[^"]*(")/g, version, file),
};

const whole = {
  'ios/App/en.lproj/InfoPlist.strings': infoStrings(brand.name, 'en'),
  'ios/App/ar.lproj/InfoPlist.strings': infoStrings(brand.nameAr, 'ar'),
  'android/app/src/main/res/values/strings.xml': androidStrings([
    ['app_name', brand.name],
    ['app_scheme', brand.scheme],
  ]),
  'android/app/src/main/res/values-ar/strings.xml': androidStrings([['app_name', brand.nameAr]]),
};

function main() {
  for (const [key, pattern] of Object.entries({
    name: /^[^"<>\\]{2,30}$/,
    nameAr: /^[^"<>\\]{2,30}$/,
    scheme: /^[a-z][a-z0-9.-]{2,30}$/,
    appId: /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/,
  })) {
    if (!pattern.test(brand[key] ?? '')) {
      throw new Error(`brand.json: "${key}" is not usable: ${JSON.stringify(brand[key])}`);
    }
  }
  if (!/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error(`mobile/package.json: the version has to look like 1.2.0, and it is ${JSON.stringify(version)}`);
  }

  const stale = [];
  const put = (file, next) => {
    const target = path.join(mobile, file);
    const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
    if (current === next) {
      return;
    }
    stale.push(file);
    if (!checkOnly) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, next);
    }
  };
  Object.entries(edits).forEach(([file, edit]) =>
    put(file, edit(fs.readFileSync(path.join(mobile, file), 'utf8'), file))
  );
  Object.entries(whole).forEach(([file, text]) => put(file, text));

  if (checkOnly && stale.length > 0) {
    throw new Error(`These files do not match brand.json or the version in mobile/package.json: ${stale.join(', ')}\nRun: npm run brand`);
  }
  console.log(
    checkOnly
      ? `The native projects carry "${brand.name}" ${version} (${brand.appId}).`
      : `${brand.name} / ${brand.nameAr} ${version}: ${stale.length > 0 ? `updated ${stale.join(', ')}` : 'nothing to change'}.` +
          '\nRun npm run shared:build next, so the backend has the name too.'
  );
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
