import { ApiError } from '../repositories/apiClient';
import { isPublicItem, removeFavorite, saveFavorite, subscribeToFavoriteIds } from '../repositories/favoriteRepository';

/** Takes the wanted state. `itemId` is a public item id: place_x, update_x or event_x. */
export async function setSaved(userId: string | null | undefined, itemId: string, saved: boolean) {
  if (!userId) {
    throw new ApiError('sign_in_required');
  }
  if (!saved) {
    await removeFavorite(userId, itemId);
    return;
  }
  try {
    await saveFavorite(userId, itemId);
  } catch (error) {
    // The rules refuse to save something that is no longer public.
    throw (await isPublicItem(itemId).catch(() => true)) ? error : new ApiError('not_found');
  }
}

export function observeSavedIds(
  userId: string | null | undefined,
  onIds: (itemIds: string[]) => void,
  onError?: (error: Error) => void
) {
  if (!userId) {
    onIds([]);
    return () => undefined;
  }
  return subscribeToFavoriteIds(userId, onIds, onError);
}
