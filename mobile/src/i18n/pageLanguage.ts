import { getDeviceLanguage, isLanguage, LANGUAGE_KEY } from './index';

/** For the few lines that run in a browser before the app does: what someone chose here, or what the browser is set to. */
export function pageLanguage() {
  try {
    const chosen = window.localStorage.getItem(LANGUAGE_KEY);
    return isLanguage(chosen) ? chosen : getDeviceLanguage();
  } catch {
    // Some people keep sites from storing anything.
    return getDeviceLanguage();
  }
}
