import { callApi } from '../repositories/apiClient';

export { subscribeToOwnLike as observeOwnLike } from '../repositories/reactionRepository';

/** Sends the wanted state, not a toggle, so a late or repeated call cannot flip it back. */
export async function setPostLiked(postId: string, liked: boolean) {
  return callApi('setReaction', { postId, liked });
}
