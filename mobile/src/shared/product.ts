import brand from './brand.json';

/**
 * The product's name and identifiers. This is the only place that has them.
 * To rename: edit brand.json, then run `npm run brand`, which updates the native projects.
 * `scheme` and `appId` can change until the first store release, and never after it.
 *
 * It must not be called brand.ts: phones would then take brand.json whenever someone asks for "./brand".
 */
export const BRAND = {
  name: { en: brand.name, ar: brand.nameAr },
  tagline: { en: brand.tagline, ar: brand.taglineAr },
  scheme: brand.scheme,
  appId: brand.appId,
};
