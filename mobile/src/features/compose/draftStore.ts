import AsyncStorage from '@react-native-async-storage/async-storage';

import type { CategoryId } from '../../shared';
import { createRequestId } from '../../repositories/apiClient';

/**
 * One unfinished update per account, kept on the device until the backend confirms it.
 *
 * `requestId` is created with the draft and sent with every attempt. If the answer to a publish
 * is lost, trying again returns the first result instead of publishing twice.
 */
export type PostDraft = {
  requestId: string;
  categoryId: CategoryId;
  title: string;
  text: string;
  placeText: string;
  areaId: string | null;
  placeId: string | null;
  /** The photo itself is not kept. Coming back, the person is asked to add it again. */
  hasPhoto?: boolean;
};

const key = (userId: string | null | undefined) => `app.draft.${userId ?? 'guest'}`;

export function emptyDraft(categoryId: CategoryId): PostDraft {
  return { requestId: createRequestId(), categoryId, title: '', text: '', placeText: '', areaId: null, placeId: null };
}

export function hasContent(draft: PostDraft) {
  return draft.title.trim() !== '' || draft.text.trim() !== '';
}

export async function loadDraft(userId: string | null | undefined): Promise<PostDraft | null> {
  try {
    return JSON.parse((await AsyncStorage.getItem(key(userId))) ?? 'null') as PostDraft | null;
  } catch {
    return null;
  }
}

export async function saveDraft(userId: string | null | undefined, draft: PostDraft) {
  await (hasContent(draft)
    ? AsyncStorage.setItem(key(userId), JSON.stringify(draft))
    : AsyncStorage.removeItem(key(userId))
  ).catch(() => undefined);
}

export async function clearDraft(userId: string | null | undefined) {
  await AsyncStorage.removeItem(key(userId)).catch(() => undefined);
}
