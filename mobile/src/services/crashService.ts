import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { env } from '../config/env';
import { getScreenName } from '../navigation/navigationRef';
import { callApiOnce } from '../repositories/apiClient';
import type { ApiRequest, Platform as AppPlatform } from '../shared';
import { note } from './visitService';

const KEPT = 'app.crash';
const MOST_IN_A_VISIT = 3;
const sent = new Set<string>();

function describe(error: unknown): ApiRequest<'reportCrash'> {
  const { name, message, stack } = error instanceof Error ? error : new Error(String(error));
  return {
    platform: Platform.OS as AppPlatform,
    release: env.release,
    screen: getScreenName(),
    message: `${name}: ${message}`.slice(0, 2000),
    stack: stack?.slice(0, 8000),
  };
}

function send(crash: ApiRequest<'reportCrash'>) {
  if (!sent.has(crash.message) && sent.size < MOST_IN_A_VISIT) {
    sent.add(crash.message);
    void callApiOnce('reportCrash', crash).catch(() => undefined);
  }
}

/** Tells the team what went wrong and where in the code. The backend removes anything people typed. */
export function reportCrash(error: unknown) {
  note('crashed');
  send(describe(error));
}

/** Something failed quietly, and the page went on. */
export function reportFault(error: unknown) {
  send(describe(error));
}

/** For a crash that closes the app before anything can be sent. */
export async function keepCrash(error: unknown) {
  await AsyncStorage.setItem(KEPT, JSON.stringify(describe(error)));
}

/** Sends what was kept when the app closed last time. */
export async function sendKeptCrash() {
  const kept = await AsyncStorage.getItem(KEPT);
  if (kept) {
    await AsyncStorage.removeItem(KEPT);
    note('crashed');
    send(JSON.parse(kept) as ApiRequest<'reportCrash'>);
  }
}
