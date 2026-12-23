import React from 'react';

import type { ItemKind } from '../../shared';
import { observeItem, type ItemView } from '../discovery/discoveryRepository';
import { useSaved } from './SavedContext';

/** The newest saved items that are still public, in the order they were saved. */
export function useSavedItems(max: number): { items: ItemView[]; total: number; isLoading: boolean } {
  const { ids } = useSaved();
  const [byId, setById] = React.useState<Record<string, ItemView | null>>({});
  const wanted = ids.slice(0, max);
  const key = wanted.join(',');

  React.useEffect(() => {
    const stops = (key === '' ? [] : key.split(',')).map((id) => {
      const cut = id.indexOf('_');
      return observeItem(
        id.slice(0, cut) as ItemKind,
        id.slice(cut + 1),
        (item) => setById((current) => ({ ...current, [id]: item })),
        () => setById((current) => ({ ...current, [id]: null }))
      );
    });
    return () => stops.forEach((stop) => stop());
  }, [key]);

  return {
    items: wanted.flatMap((id) => byId[id] ?? []),
    total: ids.length,
    isLoading: wanted.length > 0 && wanted.every((id) => byId[id] === undefined),
  };
}
