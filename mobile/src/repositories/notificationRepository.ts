import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';

import { db } from '../firebase/firebase';
import type { AppNotification } from '../types/notification';

const PAGE = 50;

export async function markNotificationRead(userId: string, notificationId: string) {
  return updateDoc(doc(db, 'users', userId, 'notifications', notificationId), {
    isRead: true,
    readAt: serverTimestamp(),
  });
}

export function subscribeToNotifications(
  userId: string,
  onNotifications: (notifications: AppNotification[]) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    query(collection(db, 'users', userId, 'notifications'), orderBy('createdAt', 'desc'), limit(PAGE)),
    (snapshot) =>
      onNotifications(
        snapshot.docs.map((entry) => {
          const data = Object.entries(entry.data()).map(([name, value]) => [name, value instanceof Timestamp ? value.toMillis() : value]);
          return { ...Object.fromEntries(data), id: entry.id } as AppNotification;
        })
      ),
    onError
  );
}
