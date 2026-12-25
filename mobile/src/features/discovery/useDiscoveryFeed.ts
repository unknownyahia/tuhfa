import React from 'react';

import {
  areaIdsForBounds,
  areaIdsOf,
  findWanted,
  isInsideBounds,
  NEAR_ME,
  pickServerToken,
  rankItems,
  readRequest,
  secondTries,
  type Bounds,
  type CategoryId,
  type ItemKind,
  type ParsedQuery,
  type Point,
  type SecondTry,
  type SortMode,
} from '../../shared';
import { note } from '../../services/visitService';
import { useBlockedIds } from '../people/useBlockedIds';
import { useSaved } from '../saved/SavedContext';
import { loadNameWords, observeFeed, PATIENCE_MS, STALE_AFTER_MS, type FeedPage, type ItemView } from './discoveryRepository';
import { loadCachedFeed, saveCachedFeed } from './feedCache';
import { useNow } from '../../utils/useNow';
import { useDeviceLocation } from './useDeviceLocation';

const KINDS: ItemKind[] = ['update', 'place', 'event'];
const NOTHING: ItemView[] = [];
/** About 6 km each way around the person. */
const NEAR_ME_DEGREES = 0.055;
/** What one "in" of Firestore takes. */
const MAX_AREAS = 30;

type FeedRequest = {
  /** What the person typed. It may name an area, a kind of place, a quality or "near me". */
  text?: string;
  /** Chosen with a tap. These win over the same thing in the text. */
  categoryId?: CategoryId | null;
  areaId?: string | null;
  /** The part of the map the person chose to search, or null. */
  bounds?: Bounds | null;
  sort?: SortMode;
};

type FeedResult = {
  items: ItemView[];
  status: 'loading' | 'ready' | 'offline';
  /** Set when the items were saved earlier and the server has not confirmed them. */
  staleSince: number | null;
  /** Some matches did not fit. Narrowing the area or the words will show them. */
  isTruncated: boolean;
  /** What was searched for. After a second try it is not quite what was typed. */
  parsed: ParsedQuery;
  /** The words that `parsed` stands for. */
  text: string;
  /** Set when nothing matched what was typed and this is the next best thing. */
  instead: Pick<SecondTry, 'instead' | 'beyond' | 'later'> | null;
  origin: Point | null;
  retry: () => void;
};

/** What came back for one request. It is kept with the request, so an old answer never counts for a new search. */
type Answer = { request: string; pages: Partial<Record<ItemKind, FeedPage>>; failed: boolean; isLate: boolean };
const NO_ANSWER: Omit<Answer, 'request'> = { pages: {}, failed: false, isLate: false };

function chooseAreas(parsed: ParsedQuery, bounds: Bounds | null, origin: Point | null): string[] {
  if (parsed.areaId) {
    return [...areaIdsOf(parsed.areaId)];
  }
  const around =
    bounds ??
    (parsed.nearMe && origin
      ? {
          minLat: origin.lat - NEAR_ME_DEGREES,
          maxLat: origin.lat + NEAR_ME_DEGREES,
          minLng: origin.lng - NEAR_ME_DEGREES,
          maxLng: origin.lng + NEAR_ME_DEGREES,
        }
      : null);
  const areaIds = around ? areaIdsForBounds(around) : [];
  // A map that shows the whole country needs no list of its areas.
  return areaIds.length > MAX_AREAS ? [] : areaIds;
}

/**
 * The next best thing, one step at a time, when nothing matches what was typed. It ends with the first
 * step that finds something, or after the last one.
 */
function useSecondTries(text: string, categoryId: CategoryId | null, areaId: string | null) {
  const request = `${text}|${categoryId ?? ''}|${areaId ?? ''}`;
  const [state, setState] = React.useState<{ request: string; at: number; tries: SecondTry[] }>({ request, at: 0, tries: [] });
  const isCurrent = state.request === request;
  const now = isCurrent && state.at > 0 ? state.tries[state.at - 1] : null;

  const next = React.useCallback(async () => {
    if (isCurrent && state.at > 0) {
      setState((last) => (last.request === request ? { ...last, at: last.at + 1 } : last));
      return;
    }
    const tries = secondTries(text, text.trim() ? await loadNameWords() : [], { categoryId, areaId });
    setState({ request, at: 1, tries });
  }, [areaId, categoryId, isCurrent, request, state.at, text]);

  return {
    /** Undefined after the last step. */
    now: now === undefined ? null : now,
    isOver: isCurrent && state.at > state.tries.length,
    next,
  };
}

/** Everything Home and Explore show: at most 80 documents, ranked on this device. */
export function useDiscoveryFeed({
  text = '',
  categoryId = null,
  areaId = null,
  bounds = null,
  sort = 'recommended',
}: FeedRequest): FeedResult {
  const { origin } = useDeviceLocation();
  const { set: savedIds } = useSaved();
  const hiddenAuthorIds = useBlockedIds();

  const second = useSecondTries(text, categoryId, areaId);
  const parsed = React.useMemo(() => second.now?.query ?? readRequest(text, { categoryId, areaId }), [areaId, categoryId, second.now, text]);
  const areaIds = React.useMemo(() => chooseAreas(parsed, bounds, origin), [bounds, origin, parsed]);
  const token = pickServerToken(parsed);
  const areaKey = areaIds.join(',');
  const isPlainFeed = areaKey === '' && token === null;

  const [attempt, setAttempt] = React.useState(0);
  const request = `${areaKey}|${token ?? ''}|${attempt}`;
  const [answer, setAnswer] = React.useState<Answer>({ request, ...NO_ANSWER });
  const { pages, failed, isLate } = answer.request === request ? answer : NO_ANSWER;
  const [saved, setSaved] = React.useState<{ items: ItemView[]; savedAt: number } | null>(null);
  const nowMs = useNow(5 * 60_000);

  React.useEffect(() => {
    let active = true;
    const learn = (change: (known: Answer) => Partial<Answer>) => {
      if (active) {
        setAnswer((last) => {
          const known = last.request === request ? last : { request, ...NO_ANSWER };
          return { ...known, ...change(known) };
        });
      }
    };
    const fail = () => learn(() => ({ failed: true }));

    const stops = KINDS.map((kind) =>
      observeFeed(
        kind,
        { areaIds: areaKey === '' ? [] : areaKey.split(','), token },
        Date.now(),
        (page) => learn((known) => ({ pages: { ...known.pages, [kind]: page } })),
        fail
      )
    );
    const late = setTimeout(() => learn(() => ({ isLate: true })), STALE_AFTER_MS);
    const patience = setTimeout(fail, PATIENCE_MS);

    return () => {
      active = false;
      clearTimeout(late);
      clearTimeout(patience);
      stops.forEach((stop) => stop());
    };
  }, [areaKey, request, token]);

  const live = React.useMemo(() => KINDS.flatMap((kind) => pages[kind]?.items ?? []), [pages]);
  const confirmed = KINDS.every((kind) => pages[kind] && !pages[kind]?.fromCache);
  // The three lists come within a moment of each other. Shown one by one, they would be ranked again
  // each time, and what someone is about to tap would jump.
  const isComing = !KINDS.every((kind) => pages[kind]) && !failed && !isLate;
  // What was loaded the last time stands in for an answer. A search waits a moment for its own.
  const wantsSaved = !confirmed && (isComing ? isPlainFeed : live.length === 0);
  React.useEffect(() => {
    if (wantsSaved) {
      loadCachedFeed(Date.now()).then(setSaved).catch(() => undefined);
    }
  }, [wantsSaved]);
  const showsSaved = wantsSaved && saved !== null;
  const pool = showsSaved ? saved.items : isComing ? NOTHING : live;

  React.useEffect(() => {
    if (confirmed && isPlainFeed && live.length > 0) {
      void saveCachedFeed(live, Date.now());
    }
  }, [confirmed, isPlainFeed, live]);

  const items = React.useMemo(
    () =>
      rankItems(
        pool.filter(
          (item) =>
            (!item.authorId || !hiddenAuthorIds.has(item.authorId)) &&
            // The backend sends only what lies there. The saved list holds all of Qatar.
            (areaIds.length === 0 || areaIds.includes(item.areaId)) &&
            (bounds === null || isInsideBounds(item.point, bounds))
        ),
        { nowMs, origin, query: parsed, savedIds },
        (parsed.nearMe || second.now?.beyond === NEAR_ME) && origin && sort === 'recommended' ? 'nearest' : sort
      ),
    [areaIds, bounds, hiddenAuthorIds, nowMs, origin, parsed, pool, savedIds, second.now, sort]
  );

  const hasItems = items.length > 0;
  const isNarrowed = text.trim() !== '' || categoryId !== null || areaId !== null;
  // The part of the map someone chose is meant exactly as it is.
  const wantsNext = confirmed && !hasItems && isNarrowed && bounds === null && !second.isOver;
  const { next } = second;
  React.useEffect(() => {
    if (wantsNext) {
      void next();
    }
  }, [next, wantsNext]);

  const isSearch = text.trim() !== '';
  const isSettled = confirmed && !wantsNext;
  const isGuess = second.now !== null;
  React.useEffect(() => {
    if (hasItems) {
      note('results');
    } else if (isLate) {
      note('slow');
    }
    // Someone may still be typing. What stands for a moment was meant.
    const timer = setTimeout(() => {
      if (isSearch && isSettled) {
        note('searched');
        if (!hasItems) {
          note('foundNothing');
        } else if (isGuess) {
          note('guessed');
        }
        if (!hasItems || isGuess) {
          findWanted(text).forEach((id) => note(`want_${id}`));
        }
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [hasItems, isGuess, isLate, isSearch, isSettled, text]);

  const retry = React.useCallback(() => setAttempt((value) => value + 1), []);
  const isWaiting = !failed && ((!confirmed && !hasItems) || wantsNext);

  return {
    items,
    status: isWaiting ? 'loading' : failed && !confirmed ? 'offline' : 'ready',
    staleSince: showsSaved && hasItems && (isLate || failed) ? saved.savedAt : null,
    isTruncated: KINDS.some((kind) => pages[kind]?.full),
    parsed,
    text: second.now?.text ?? text,
    instead: second.now && hasItems ? second.now : null,
    origin,
    retry,
  };
}
