import { doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore';

import { db } from '../firebase/firebase';
import type { AppLanguage, AppProfile } from '../types/profile';

/** Calls back with null while the account document does not exist yet. */
export function subscribeToProfileById(
  userId: string,
  onProfile: (profile: AppProfile | null) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    doc(db, 'users', userId),
    (snapshot) => onProfile((snapshot.data() as AppProfile | undefined) ?? null),
    onError
  );
}

/** The only field of the account that a client may write. Everything else goes through updateProfile. */
export async function updateLanguage(userId: string, language: AppLanguage) {
  await updateDoc(doc(db, 'users', userId), { language, updatedAt: serverTimestamp() });
}
