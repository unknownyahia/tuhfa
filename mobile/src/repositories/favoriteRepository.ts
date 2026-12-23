import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';

import { db } from '../firebase/firebase';

const MAX_SAVED = 200;

function favoriteRef(userId: string, itemId: string) {
  return doc(db, 'users', userId, 'favorites', itemId);
}

/** `itemId` is a public item id, so places, updates and events are saved the same way. */
export async function saveFavorite(userId: string, itemId: string) {
  return setDoc(favoriteRef(userId, itemId), { itemId, createdAt: serverTimestamp() });
}

export async function removeFavorite(userId: string, itemId: string) {
  return deleteDoc(favoriteRef(userId, itemId));
}

export async function isPublicItem(itemId: string) {
  return (await getDoc(doc(db, 'discoverableItems', itemId))).exists();
}

/** Newest first. */
export function subscribeToFavoriteIds(
  userId: string,
  onIds: (itemIds: string[]) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    query(collection(db, 'users', userId, 'favorites'), orderBy('createdAt', 'desc'), limit(MAX_SAVED)),
    (snapshot) => onIds(snapshot.docs.map((entry) => entry.id)),
    onError
  );
}
