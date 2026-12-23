import { AppState, Platform } from 'react-native';

import { callApiOnce } from '../repositories/apiClient';
import type { Happening, Platform as AppPlatform } from '../shared';
import type { AppLanguage } from '../types/profile';

/** Counts what visits lead to, and nothing about who came. shared/usage explains every name. */

const SEND_AFTER_MS = 4_000;
/** Back after this long is a new visit. */
const AWAY_MS = 30 * 60_000;

/** Null until the switch has been read. */
let counting: { isOn: boolean; language: AppLanguage } | null = null;
let told = new Set<Happening>();
let waiting: Happening[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let leftAt: number | null = null;

function send() {
  clearTimeout(timer);
  timer = undefined;
  if (!counting || waiting.length === 0) {
    return;
  }
  const happened = waiting;
  waiting = [];
  if (counting.isOn) {
    // Not repeated when no answer comes: a visit that is missing does less harm than one counted twice.
    void callApiOnce('recordVisit', { platform: Platform.OS as AppPlatform, language: counting.language, happened }).catch(() => undefined);
  }
}

/** Only the first time in a visit counts, so this can be called as often as it is convenient. */
export function note(happening: Happening) {
  if (told.has(happening)) {
    return;
  }
  told.add(happening);
  waiting.push(happening);
  timer ??= setTimeout(send, SEND_AFTER_MS);
}

export function setCounting(next: { isOn: boolean; language: AppLanguage }) {
  counting = next;
}

export function watchVisits(): () => void {
  note('visit');
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'background') {
      leftAt = Date.now();
      send();
    } else if (state === 'active') {
      if (leftAt !== null && Date.now() - leftAt > AWAY_MS) {
        told = new Set();
        note('visit');
      }
      leftAt = null;
    }
  });
  return () => subscription.remove();
}
