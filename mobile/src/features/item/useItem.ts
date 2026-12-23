import React from 'react';
import { Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { itemUrl } from '../../navigation/linking';
import type { RootNavigation } from '../../navigation/types';
import type { ItemKind } from '../../shared';
import { note } from '../../services/visitService';
import { toast } from '../../ui/messages';
import { getFailureMessage } from '../../utils/failureMessage';
import { shareLink } from '../../utils/shareLink';
import { observeItem, PATIENCE_MS, STALE_AFTER_MS, type ItemView } from '../discovery/discoveryRepository';
import { getItemTitle } from '../discovery/itemText';

export type ItemState = { status: 'loading' | 'ready' | 'gone' | 'offline'; item: ItemView | null; isStale: boolean; retry: () => void };

/** One public item, live. "Gone" covers hidden, deleted and never existed: people are told the same. */
export function useItem(kind: ItemKind, itemId: string): ItemState {
  const { language } = useLocalization();
  const navigation = useNavigation<RootNavigation>();
  const [attempt, setAttempt] = React.useState(0);
  const [state, setState] = React.useState<Omit<ItemState, 'retry' | 'isStale'> & { isFromCache: boolean }>({ status: 'loading', item: null, isFromCache: false });
  const [isLate, setIsLate] = React.useState(false);

  React.useEffect(() => {
    setState({ status: 'loading', item: null, isFromCache: false });
    setIsLate(false);
    const late = setTimeout(() => setIsLate(true), STALE_AFTER_MS);
    const patience = setTimeout(
      () => setState((current) => (current.status === 'loading' ? { ...current, status: 'offline' } : current)),
      PATIENCE_MS
    );
    const stop = observeItem(
      kind,
      itemId,
      (item, isFromCache) => setState({ status: item ? 'ready' : 'gone', item, isFromCache }),
      () => setState((current) => ({ ...current, status: current.item ? 'ready' : 'gone' }))
    );
    return () => {
      clearTimeout(late);
      clearTimeout(patience);
      stop();
    };
  }, [attempt, itemId, kind]);

  const isReady = state.status === 'ready';
  React.useEffect(() => {
    if (isReady) {
      note('opened');
    }
  }, [isReady]);

  // The name of the browser tab, and of the page in the phone's list of screens.
  const title = state.item ? getItemTitle(state.item, language) : '';
  React.useEffect(() => navigation.setOptions({ title }), [navigation, title]);

  return { status: state.status, item: state.item, isStale: state.isFromCache && isLate, retry: React.useCallback(() => setAttempt((value) => value + 1), []) };
}

/** Things to do with any item. Each says so when it does not work. */
export function useItemActions(item: ItemView) {
  const { language } = useLocalization();
  const c = useCopy();
  const fail = (error: unknown) => toast(getFailureMessage(error, language), 'bad');

  return {
    share: async () => {
      try {
        if (await shareLink(getItemTitle(item, language), itemUrl(item.kind, item.itemId))) {
          toast(c('item.linkCopied'));
        }
      } catch (error) {
        fail(error);
      }
    },
    /** Opens the maps app people already use, on every platform. */
    openDirections: () => {
      note('acted');
      void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${item.point.lat},${item.point.lng}`).catch(fail);
    },
    openWebsite: () => {
      if (item.linkUrl) {
        note('acted');
        void Linking.openURL(item.linkUrl).catch(fail);
      }
    },
  };
}
