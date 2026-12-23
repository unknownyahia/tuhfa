import React from 'react';

import { useAuth } from '../../context/AuthContext';
import { observeNotifications } from '../../services/notificationService';
import type { AppNotification } from '../../types/notification';

/** Everything that waits for this person, newest first. */
export function useInbox(): AppNotification[] {
  const { user } = useAuth();
  const [entries, setEntries] = React.useState<AppNotification[]>([]);
  React.useEffect(() => observeNotifications(user?.id, setEntries, () => undefined), [user?.id]);
  return entries;
}

export function useUnreadCount(): number {
  return useInbox().filter((entry) => !entry.isRead).length;
}
