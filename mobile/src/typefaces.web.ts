import { pageLanguage } from './i18n/pageLanguage';
import { FACES } from './ui/fonts.web';

/**
 * Asks for our typefaces as the first thing the app does in a browser, so they arrive while it is still getting
 * ready. By itself, a browser asks for one only when it meets a word that needs it. Until then the word stands in a
 * typeface of the computer, and where that one is wider or narrower, the page moves when ours arrives.
 */
const LETTERS = {
  en: 'a',
  // Spaces and digits are in the Latin files.
  ar: 'aع',
}[pageLanguage()];

Object.values(FACES).forEach(({ fontWeight, fontFamily }) => {
  document.fonts.load(`${fontWeight} 1em ${fontFamily}`, LETTERS).catch(() => undefined);
});
