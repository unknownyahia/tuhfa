import { observeComments, type CommentView } from '../features/discovery/discoveryRepository';
import { callApi } from '../repositories/apiClient';

export { observeComments };
export type { CommentView };

/** Keep `requestId` until this succeeds, so a repeated send is still one comment. */
export async function addComment(input: { requestId: string; postId: string; text: string }) {
  return callApi('addComment', input);
}

export async function deleteComment(postId: string, commentId: string) {
  return callApi('deleteComment', { postId, commentId });
}
