import React from 'react';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import type { IconName } from '../../ui/icons';
import type { ExploreParams, MainTabParamList } from '../../navigation/types';
import { getAreaName, isCategoryId, isSearchAreaId, withoutPart, type Bounds, type QueryPart, type SortMode } from '../../shared';
import { toast } from '../../ui/messages';
import { useDeviceLocation, type LocationStatus } from '../discovery/useDeviceLocation';
import { useDiscoveryFeed } from '../discovery/useDiscoveryFeed';

const TYPING_DELAY_MS = 300;
export const SORTS = ['recommended', 'nearest', 'recent'] as const satisfies readonly SortMode[];

type Understood = { key: string; label: string; icon?: IconName; remove: () => void };

const PROBLEM = { denied: 'location.denied', outside: 'location.outside', unavailable: 'location.unavailable' } as const;

/** The state behind Explore. The address holds it, so a search can be shared, reloaded and gone back to. */
export function useExplore() {
  const { params = {} } = useRoute<RouteProp<MainTabParamList, 'Explore'>>();
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList, 'Explore'>>();
  const { language } = useLocalization();
  const c = useCopy();
  const device = useDeviceLocation();

  // An address can be typed by hand, so nothing in it is taken at its word.
  const text = params.text ?? '';
  const categoryId = isCategoryId(params.categoryId) ? params.categoryId : null;
  const areaId = isSearchAreaId(params.areaId) ? params.areaId : null;
  const sort = SORTS.find((mode) => mode === params.sort) ?? 'recommended';
  const view = params.view === 'map' ? 'map' : 'list';

  const change = React.useCallback((part: ExploreParams) => navigation.setParams(part), [navigation]);

  // What is in the box runs ahead of the search by a moment.
  const [draft, setDraft] = React.useState(text);
  const searched = React.useRef(text);
  React.useEffect(() => {
    if (text !== searched.current) {
      searched.current = text;
      setDraft(text);
    }
  }, [text]);
  const search = React.useCallback(
    (next: string) => {
      searched.current = next;
      change({ text: next || undefined });
    },
    [change]
  );
  React.useEffect(() => {
    if (draft === searched.current) {
      return undefined;
    }
    const timer = setTimeout(() => search(draft), TYPING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft, search]);

  const [bounds, setBounds] = React.useState<Bounds | null>(null);
  const feed = useDiscoveryFeed({ text, categoryId, areaId, bounds, sort });
  const { parsed } = feed;

  // After a second try the chips stand for the corrected words, so those are what a chip is taken from.
  const drop = (part: QueryPart) => {
    const next = withoutPart(feed.instead ? feed.text : draft, part);
    setDraft(next);
    search(next);
  };

  const understood: Understood[] = [
    ...parsed.categories.map((id) => ({
      key: `category-${id}`,
      label: c(`category.${id}`),
      icon: id,
      remove: () => (categoryId ? change({ categoryId: undefined }) : drop({ type: 'category', id })),
    })),
    ...parsed.qualities.map((id) => ({ key: `quality-${id}`, label: c(`quality.${id}`), remove: () => drop({ type: 'quality', id }) })),
    ...(parsed.when ? [{ key: 'when', label: c(`when.${parsed.when}`), icon: 'clock' as const, remove: () => drop({ type: 'when', id: parsed.when as 'today' }) }] : []),
  ];

  const where: { label: string; icon: IconName; remove: (() => void) | null } = parsed.areaId
    ? {
        label: getAreaName(parsed.areaId)[language],
        icon: 'pin',
        remove: () => (areaId ? change({ areaId: undefined }) : drop({ type: 'area', id: parsed.areaId as string })),
      }
    : bounds
      ? { label: c('explore.thisMap'), icon: 'map', remove: () => setBounds(null) }
      : parsed.nearMe
        ? { label: c('explore.nearMe'), icon: 'locate', remove: () => drop({ type: 'nearMe' }) }
        : { label: c('explore.anywhere'), icon: 'pin', remove: null };

  const { locate: ask } = device;
  /** Asks for the position if it is not known yet, and says why when it does not work. */
  const locate = React.useCallback(async (): Promise<LocationStatus> => {
    const status = await ask();
    if (status in PROBLEM) {
      toast(c(PROBLEM[status as keyof typeof PROBLEM]), 'bad');
    }
    return status;
  }, [ask, c]);

  return {
    draft,
    setDraft,
    clear: () => {
      setDraft('');
      search('');
    },
    startOver: () => {
      setDraft('');
      setBounds(null);
      searched.current = '';
      change({ text: undefined, categoryId: undefined, areaId: undefined });
    },
    wantsKeyboard: Boolean(params.focus),
    keyboardOpened: () => change({ focus: undefined }),
    categoryId,
    chooseCategory: (id: NonNullable<ExploreParams['categoryId']>) => change({ categoryId: id }),
    chooseArea: (id: string | null) => {
      setBounds(null);
      // The new answer replaces an area named in the text.
      if (parsed.areaId && !areaId) {
        drop({ type: 'area', id: parsed.areaId });
      }
      change({ areaId: id ?? undefined });
    },
    sort,
    chooseSort: async (mode: SortMode) => {
      if (mode !== 'nearest' || device.origin || (await locate()) === 'on') {
        change({ sort: mode === 'recommended' ? undefined : mode });
      }
    },
    view,
    chooseView: (next: 'list' | 'map') => change({ view: next === 'map' ? 'map' : undefined }),
    bounds,
    searchHere: (next: Bounds) => {
      setBounds(next);
      if (parsed.areaId) {
        drop({ type: 'area', id: parsed.areaId });
      }
      change({ areaId: undefined });
    },
    understood,
    where,
    isNarrowed: text !== '' || categoryId !== null || areaId !== null || bounds !== null,
    needsLocation: parsed.nearMe && !device.origin,
    isLocating: device.status === 'asking',
    locate,
    feed,
  };
}
