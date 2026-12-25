import AsyncStorage from '@react-native-async-storage/async-storage';

import { SCHEMA_VERSION, SEARCH_VERSION } from '../../shared';
import type { ItemView } from './discoveryRepository';

/**
 * The last unfiltered feed, so the app opens with something useful when there is no connection, and a
 * search has something to look through. It only ever holds public items. Nothing about the person is
 * stored here.
 */
const KEY = `app.feed.${SCHEMA_VERSION}.${SEARCH_VERSION}`;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

type CachedFeed = { items: ItemView[]; savedAt: number };

export async function loadCachedFeed(nowMs: number): Promise<CachedFeed | null> {
  try {
    const cached = JSON.parse((await AsyncStorage.getItem(KEY)) ?? 'null') as CachedFeed | null;
    return cached && nowMs - cached.savedAt < MAX_AGE_MS ? cached : null;
  } catch {
    return null;
  }
}

export async function saveCachedFeed(items: ItemView[], nowMs: number): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify({ items, savedAt: nowMs } satisfies CachedFeed));
  } catch {
    // A full disk only costs the offline start.
  }
}
