import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type DocumentData,
  type QueryConstraint,
} from 'firebase/firestore';

import { db } from '../../firebase/firebase';
import {
  LIMITS,
  publicItemId,
  type ItemKind,
  type PublicComment,
  type PublicItem,
} from '../../shared';

/** A public item with every timestamp as milliseconds. */
export type ItemView = PublicItem<number>;
export type CommentView = PublicComment<number>;

type FeedFilter = {
  /** Empty means everywhere. Firestore accepts at most 30 values in one "in". */
  areaIds: string[];
  /** One entry from pickServerToken, or null. */
  token: string | null;
};

/** Every page first shows what the device has. Only when no answer follows is it called old. */
export const STALE_AFTER_MS = 3_000;
/** After this a page stops waiting and shows what it has, with a way to try again. */
export const PATIENCE_MS = 8_000;

/** Reads for one screen: at most 80 documents, usually far fewer. */
const FEED_LIMITS: Record<ItemKind, number> = { update: 30, place: 30, event: 20 };

const ITEMS = 'discoverableItems';

function toMs(value: unknown): number | null {
  if (typeof value === 'number') {
    return value;
  }
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

function toItem(data: DocumentData): ItemView {
  return {
    ...(data as PublicItem),
    activityAt: toMs(data.activityAt) ?? 0,
    startsAt: toMs(data.startsAt),
    endsAt: toMs(data.endsAt),
    changedAt: toMs(data.changedAt),
  };
}

function constraintsFor(kind: ItemKind, filter: FeedFilter, nowMs: number): QueryConstraint[] {
  const constraints: QueryConstraint[] = [where('kind', '==', kind)];
  if (filter.areaIds.length === 1) {
    constraints.push(where('areaId', '==', filter.areaIds[0]));
  } else if (filter.areaIds.length > 1) {
    constraints.push(where('areaId', 'in', filter.areaIds.slice(0, 30)));
  }
  if (filter.token) {
    constraints.push(where('searchTokens', 'array-contains', filter.token));
  }
  if (kind === 'event') {
    constraints.push(where('endsAt', '>', new Date(nowMs)), orderBy('endsAt', 'asc'));
  } else {
    constraints.push(orderBy('activityAt', 'desc'));
  }
  constraints.push(limit(FEED_LIMITS[kind]));
  return constraints;
}

export type FeedPage = {
  items: ItemView[];
  /** True when the server had more than fits, so the screen can suggest narrowing the search. */
  full: boolean;
  /** True when this came from the device because the server has not answered. */
  fromCache: boolean;
};

export function observeFeed(
  kind: ItemKind,
  filter: FeedFilter,
  nowMs: number,
  onPage: (page: FeedPage) => void,
  onError: (error: Error) => void
): () => void {
  return onSnapshot(
    query(collection(db, ITEMS), ...constraintsFor(kind, filter, nowMs)),
    { includeMetadataChanges: true },
    (snapshot) =>
      onPage({
        items: snapshot.docs.map((entry) => toItem(entry.data())),
        full: snapshot.size === FEED_LIMITS[kind],
        fromCache: snapshot.metadata.fromCache,
      }),
    onError
  );
}

let nameWords: Promise<string[]> | null = null;

/** The words in the names of all places and events, asked for once, and only by a search that found nothing. */
export function loadNameWords(): Promise<string[]> {
  nameWords ??= getDoc(doc(db, 'config', 'words'))
    .then((snapshot) => ((snapshot.data()?.words as string | undefined) ?? '').split(' ').filter(Boolean))
    .catch(() => {
      nameWords = null;
      return [];
    });
  return nameWords;
}

const PLACE_UPDATES = 5;

/** What people shared from one place, newest first. */
export function observePlaceUpdates(
  placeId: string,
  onUpdates: (updates: ItemView[]) => void,
  onError: (error: Error) => void
): () => void {
  return onSnapshot(
    query(
      collection(db, ITEMS),
      where('kind', '==', 'update'),
      where('placeId', '==', placeId),
      orderBy('activityAt', 'desc'),
      limit(PLACE_UPDATES)
    ),
    (snapshot) => onUpdates(snapshot.docs.map((entry) => toItem(entry.data()))),
    onError
  );
}

/** `null` means the item is hidden, deleted or never existed. The three look the same on purpose. */
export function observeItem(
  kind: ItemKind,
  itemId: string,
  onItem: (item: ItemView | null, fromCache: boolean) => void,
  onError: (error: Error) => void
): () => void {
  return onSnapshot(
    doc(db, ITEMS, publicItemId(kind, itemId)),
    { includeMetadataChanges: true },
    (snapshot) => {
      const data = snapshot.data();
      // An empty answer from the device only says "not loaded yet".
      if (data || !snapshot.metadata.fromCache) {
        onItem(data ? toItem(data) : null, snapshot.metadata.fromCache);
      }
    },
    onError
  );
}

export function observeComments(
  postId: string,
  onComments: (comments: CommentView[]) => void,
  onError: (error: Error) => void
): () => void {
  return onSnapshot(
    query(
      collection(db, ITEMS, publicItemId('update', postId), 'comments'),
      orderBy('createdAt', 'desc'),
      limit(LIMITS.commentsPage)
    ),
    (snapshot) =>
      onComments(
        snapshot.docs
          .map((entry) => {
            const data = entry.data();
            return { ...(data as PublicComment), createdAt: toMs(data.createdAt) ?? 0 };
          })
          .reverse()
      ),
    onError
  );
}
