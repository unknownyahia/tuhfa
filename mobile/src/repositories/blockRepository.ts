import { collection, onSnapshot } from 'firebase/firestore';

import { db } from '../firebase/firebase';

export type BlockedPerson = { userId: string; username: string | null };

export function subscribeToBlocks(
  userId: string,
  onBlocks: (people: BlockedPerson[]) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    collection(db, 'users', userId, 'blocks'),
    (snapshot) =>
      onBlocks(
        snapshot.docs.map((entry) => ({
          userId: entry.id,
          username: typeof entry.data().username === 'string' ? entry.data().username : null,
        }))
      ),
    onError
  );
}
