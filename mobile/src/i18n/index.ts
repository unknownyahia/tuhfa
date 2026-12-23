import type { AppLanguage } from '../types/profile';

/** Direction and number rules for each language. The text itself is in ./copy.ts. */

export type Direction = 'ltr' | 'rtl';

/** Where the language someone chose is kept on the device. */
export const LANGUAGE_KEY = 'app.language';

export function isLanguage(value: unknown): value is AppLanguage {
  return value === 'en' || value === 'ar';
}

/** What the phone or browser is set to. People change it in the app when that is not what they want. */
export function getDeviceLanguage(): AppLanguage {
  // Only browsers fill in `navigator.language`. Phones answer through Intl.
  const inBrowser = typeof navigator === 'undefined' ? undefined : navigator.language;
  const wanted = inBrowser ?? (typeof Intl === 'undefined' ? 'en' : new Intl.DateTimeFormat().resolvedOptions().locale);
  return wanted.toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

let currentLanguage: AppLanguage = getDeviceLanguage();

/** Only for code that runs before there is a component to ask, such as setting up an account. */
export function getCurrentLanguage() {
  return currentLanguage;
}

export function setCurrentLanguage(language: AppLanguage) {
  currentLanguage = language;
}

export function getDirection(language: AppLanguage): Direction {
  return language === 'ar' ? 'rtl' : 'ltr';
}

const ARABIC_LETTER = /[\u0620-\u064A\u066E-\u06D3\u06FA-\u06FF\u0750-\u077F\u08A0-\u08C9\uFB50-\uFDFF\uFE70-\uFEFC]/;
const LETTER = /[A-Za-z\u00C0-\u024F\u0620-\u064A\u066E-\u06D3\u06FA-\u06FF\u0750-\u077F\u08A0-\u08C9\uFB50-\uFDFF\uFE70-\uFEFC]/;

export const hasArabic = (text: string) => ARABIC_LETTER.test(text);

/** Which way a text reads, from its first letter. Text without letters follows the app. */
export function directionOf(text: string, otherwise: Direction): Direction {
  const first = LETTER.exec(text)?.[0];
  return first ? (ARABIC_LETTER.test(first) ? 'rtl' : 'ltr') : otherwise;
}
