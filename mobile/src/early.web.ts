import { TALL, WIDE } from './features/home/bayPictures';
import { pageLanguage } from './i18n/pageLanguage';
import { FOLDER } from './navigation/folder';
import type { Daylight } from './shared';
import { daylightAt } from './shared/calendar';

/**
 * Runs in browsers while the app itself, a hundred times larger, is still on its way. It asks at once for the
 * little that decides how the first page looks, so that it is there when the app draws it. index.html cannot
 * name it: it depends on the language, on the hour in Qatar and on the width.
 *
 * What is asked for here holds up the app. With all typefaces, the first words came up to a second and a half later
 * on a slow connection. So it is only the one of the buttons: a row of them that breaks into two moves the whole
 * page. typefaces.web.ts asks for the others.
 */
const LATIN = require('@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-500-normal.woff2');
const ARABIC = require('@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-500-normal.woff2');

function fetchEarly(file: unknown, how: Partial<HTMLLinkElement>) {
  document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', href: file, ...how }));
}

// Without crossOrigin a browser fetches a typeface twice.
(pageLanguage() === 'ar' ? [ARABIC, LATIN] : [LATIN]).forEach((file) => fetchEarly(file, { as: 'font', crossOrigin: 'anonymous' }));

/** Four pages open with a picture of the bay. */
const outside = () => daylightAt(Date.now());
const OPENS_WITH: Record<string, () => Daylight> = { '/': () => 'dusk', '/home': outside, '/sign-in': outside, '/register': outside };

const light = OPENS_WITH[window.location.pathname.slice(FOLDER.length)]?.();
if (light) {
  fetchEarly((window.innerWidth >= 600 ? WIDE : TALL)[light], { as: 'image', fetchPriority: 'high' });
}
