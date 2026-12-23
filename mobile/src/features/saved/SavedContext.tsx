import React from 'react';
import { useNavigation } from '@react-navigation/native';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { say } from '../../i18n/copy';
import type { RootNavigation } from '../../navigation/types';
import { observeSavedIds, setSaved } from '../../services/favoriteService';
import { note } from '../../services/visitService';
import { toast } from '../../ui/messages';
import { getFailureMessage } from '../../utils/failureMessage';

type SavedContextValue = {
  /** Public item ids, newest first. */
  ids: readonly string[];
  set: ReadonlySet<string>;
  change: (itemId: string, saved: boolean) => Promise<void>;
  /** Finishes this save once the person has signed in. */
  remember: (itemId: string) => void;
};

const SavedContext = React.createContext<SavedContextValue | null>(null);

/** A save that waited longer than this for a sign-in was given up. */
const PENDING_MS = 15 * 60_000;

/** What this person saved, for every heart of a card and every page at once. */
export function SavedProvider({ children }: React.PropsWithChildren) {
  const { user } = useAuth();
  const { language } = useLocalization();
  const userId = user?.id;
  const [ids, setIds] = React.useState<string[]>([]);
  const pending = React.useRef<{ itemId: string; at: number } | null>(null);

  React.useEffect(() => observeSavedIds(userId, setIds), [userId]);

  const change = React.useCallback(
    async (itemId: string, saved: boolean) => {
      try {
        await setSaved(userId, itemId, saved);
        if (saved) {
          note('acted');
        }
        toast(say(saved ? 'common.saved' : 'item.unsaved', language));
      } catch (error) {
        toast(getFailureMessage(error, language), 'bad');
      }
    },
    [language, userId]
  );

  React.useEffect(() => {
    const waiting = pending.current;
    if (userId && waiting) {
      pending.current = null;
      if (Date.now() - waiting.at < PENDING_MS) {
        void change(waiting.itemId, true);
      }
    }
  }, [change, userId]);

  const value = React.useMemo<SavedContextValue>(
    () => ({
      ids,
      set: new Set(ids),
      change,
      remember: (itemId) => {
        pending.current = { itemId, at: Date.now() };
      },
    }),
    [change, ids]
  );

  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export function useSaved() {
  const context = React.useContext(SavedContext);
  if (!context) {
    throw new Error('useSaved must be used within a SavedProvider');
  }
  const { user } = useAuth();
  const navigation = useNavigation<RootNavigation>();
  const { change, ids, remember, set } = context;

  /** Visitors are asked to sign in. The save finishes by itself when they come back. */
  const toggle = React.useCallback(
    (itemId: string) => {
      if (user) {
        void change(itemId, !set.has(itemId));
      } else {
        remember(itemId);
        navigation.navigate('Login');
      }
    },
    [change, navigation, remember, set, user]
  );

  return { ids, set, toggle };
}
