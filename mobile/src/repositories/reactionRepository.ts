import { doc, onSnapshot } from 'firebase/firestore';

import { db } from '../firebase/firebase';

/** Whether this person liked the post. Who else liked it is not readable; the count is on the item. */
export function subscribeToOwnLike(
  postId: string,
  userId: string,
  onLiked: (liked: boolean) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    doc(db, 'posts', postId, 'reactions', userId),
    (snapshot) => onLiked(snapshot.exists()),
    onError
  );
}
