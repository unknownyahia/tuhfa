import { doc, getDoc } from 'firebase/firestore';

import { db } from '../firebase/firebase';
import { ApiError, callApi } from '../repositories/apiClient';
import type { ApiRequest, CategoryId } from '../shared';

export async function publishPost(request: ApiRequest<'publishPost'>) {
  return callApi('publishPost', request);
}

type OwnPost = { version: number; title: string; text: string; categoryId: CategoryId };

/**
 * The update as its author may change it. The version goes back with the change: the backend
 * refuses one made to an older version, so two devices cannot undo each other.
 */
export async function loadOwnPost(postId: string): Promise<OwnPost> {
  const post = (await getDoc(doc(db, 'posts', postId))).data() as OwnPost | undefined;
  if (!post) {
    throw new ApiError('not_found');
  }
  return { version: post.version, title: post.title, text: post.text, categoryId: post.categoryId };
}

export async function updatePost(request: ApiRequest<'updatePost'>) {
  return callApi('updatePost', request);
}

export async function deletePost(postId: string) {
  return callApi('deletePost', { postId });
}
