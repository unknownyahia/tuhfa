import { distanceKm, middleOf, type Point } from './geo';
import { MAX_PREFIX, matchesQuery, type ParsedQuery } from './search';
import { todayRange, weekendRange } from './time';
import { publicItemId, type PublicItem } from './contracts';

/**
 * Ranking runs on the device, so a precise position never has to leave it.
 * It is a pure function of its inputs: same items, clock and position, same order.
 */

export type SortMode = 'recommended' | 'nearest' | 'recent';

export type RankContext = {
  nowMs: number;
  /** Device position, or null when it is denied, unavailable or not asked for. */
  origin: Point | null;
  query: ParsedQuery;
  /** Public item ids, such as place_abc. */
  savedIds?: ReadonlySet<string>;
};

export type RankableItem = PublicItem<number>;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** At most one sponsored card in every this many. */
export const SPONSORED_SPACING = 8;

/**
 * The most a card can earn for each thing. The page that says how the product works shows this table
 * as it is, so whoever changes a number here changes what everyone reads there.
 */
export const POINTS = {
  /** All the words that were typed are on it. */
  name: 30,
  /** On now, or shared within the hour. */
  time: 20,
  near: 20,
  /** Mainly the kind that was asked for. */
  kind: 10,
  /** A head start among things that already match. It is always labelled. */
  sponsored: 10,
  /** Likes, and comments twice. */
  talk: 8,
  checked: 6,
  saved: 4,
  photo: 2,
} as const;

function step(value: number, table: ReadonlyArray<readonly [number, number]>, otherwise: number) {
  for (const [limit, points] of table) {
    if (value <= limit) {
      return points;
    }
  }
  return otherwise;
}

function proximityScore(km: number | null) {
  if (km === null) {
    return 0;
  }
  return step(km, [[1, POINTS.near], [3, 16], [5, 12], [10, 8], [25, 4]], 0);
}

function timeScore(item: RankableItem, nowMs: number) {
  if (item.kind === 'event' && item.startsAt !== null && item.endsAt !== null) {
    if (nowMs >= item.startsAt && nowMs <= item.endsAt) {
      return POINTS.time;
    }
    return step(item.startsAt - nowMs, [[3 * HOUR, 16], [DAY, 12], [3 * DAY, 8], [7 * DAY, 4]], 1);
  }
  if (item.kind === 'place') {
    return 6;
  }
  return step(nowMs - item.activityAt, [[HOUR, 16], [6 * HOUR, 12], [DAY, 8], [3 * DAY, 4], [14 * DAY, 1]], 0);
}

function itemDistanceKm(item: RankableItem, origin: Point | null): number | null {
  return origin ? distanceKm(origin, item.point) : null;
}

/** Someone who types a whole name wants that one thing, before everything that is only like it. */
function nameScore(tokens: ReadonlySet<string>, typed: readonly string[]) {
  const found = typed.filter((word) => tokens.has(`w:${word.slice(0, MAX_PREFIX)}`)).length;
  return typed.length === 0 ? 0 : found === typed.length ? POINTS.name : Math.round((found / typed.length) * 10);
}

export function scoreItem(item: RankableItem, context: RankContext): number {
  const tokens = new Set(item.searchTokens);
  const primary = context.query.categories.includes(item.categoryId) ? POINTS.kind : 0;
  const engagement = Math.min(POINTS.talk, item.commentCount * 2 + item.likeCount);

  return (
    nameScore(tokens, context.query.typed) +
    primary +
    proximityScore(itemDistanceKm(item, context.origin)) +
    timeScore(item, context.nowMs) +
    engagement +
    (item.verified ? POINTS.checked : 0) +
    (item.sponsored ? POINTS.sponsored : 0) +
    (item.imageUrl ? POINTS.photo : 0) +
    (context.savedIds?.has(publicItemId(item.kind, item.itemId)) ? POINTS.saved : 0)
  );
}

function compareIds(left: RankableItem, right: RankableItem) {
  const a = `${left.kind}_${left.itemId}`;
  const b = `${right.kind}_${right.itemId}`;
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Repeats of one place, and long runs of one kind, sink. Works on a bounded page, so O(n²) is fine. */
function diversify(items: Array<{ item: RankableItem; score: number }>): RankableItem[] {
  const remaining = [...items];
  const result: RankableItem[] = [];
  const perPlace = new Map<string, number>();

  while (remaining.length > 0) {
    let bestIndex = 0;
    let bestScore = Number.NEGATIVE_INFINITY;
    remaining.forEach(({ item, score }, index) => {
      const seen = item.placeId ? perPlace.get(item.placeId) ?? 0 : 0;
      const adjusted = score - seen * 16;
      if (adjusted > bestScore) {
        bestIndex = index;
        bestScore = adjusted;
      }
    });

    const [{ item }] = remaining.splice(bestIndex, 1);
    result.push(item);
    if (item.placeId) {
      perPlace.set(item.placeId, (perPlace.get(item.placeId) ?? 0) + 1);
    }
  }

  return result;
}

/** Sponsored cards keep their relevance order but never sit closer than SPONSORED_SPACING. */
function spaceSponsored(items: RankableItem[]): RankableItem[] {
  const organic = items.filter((item) => !item.sponsored);
  const sponsored = items.filter((item) => item.sponsored);
  if (sponsored.length === 0 || organic.length === 0) {
    return items;
  }

  const result: RankableItem[] = [];
  let sinceSponsored = SPONSORED_SPACING;
  let organicIndex = 0;
  let sponsoredIndex = 0;
  const position = new Map(items.map((item, index) => [item, index]));

  while (organicIndex < organic.length || sponsoredIndex < sponsored.length) {
    const nextOrganic = organic[organicIndex];
    const nextSponsored = sponsored[sponsoredIndex];
    const sponsoredIsNext =
      nextSponsored !== undefined &&
      (nextOrganic === undefined ||
        (sinceSponsored >= SPONSORED_SPACING - 1 &&
          (position.get(nextSponsored) as number) < (position.get(nextOrganic) as number)));

    if (sponsoredIsNext) {
      result.push(nextSponsored);
      sponsoredIndex += 1;
      sinceSponsored = 0;
    } else {
      result.push(nextOrganic);
      organicIndex += 1;
      sinceSponsored += 1;
    }
  }

  return result;
}

function fitsWhen(item: RankableItem, context: RankContext): boolean {
  const { when } = context.query;
  if (when === null || item.kind !== 'event' || item.startsAt === null || item.endsAt === null) {
    return true;
  }
  const range = when === 'today' ? todayRange(context.nowMs) : weekendRange(context.nowMs);
  return item.startsAt < range.to && item.endsAt > range.from;
}

/** Drops ended and cancelled events and non-matches, then orders what is left. */
export function rankItems(
  items: readonly RankableItem[],
  context: RankContext,
  sort: SortMode = 'recommended'
): RankableItem[] {
  const eligible = items.filter(
    (item) =>
      matchesQuery(item, context.query) &&
      fitsWhen(item, context) &&
      item.eventStatus !== 'cancelled' &&
      !(item.kind === 'event' && item.endsAt !== null && item.endsAt <= context.nowMs)
  );

  if (sort === 'recent') {
    return [...eligible].sort((a, b) => b.activityAt - a.activityAt || compareIds(a, b));
  }

  // Whoever names a landmark wants what is close to it, wherever they are themselves.
  const from = sort === 'nearest' ? context.origin : middleOf(context.query.around);
  if (from) {
    return [...eligible].sort(
      (a, b) => (itemDistanceKm(a, from) as number) - (itemDistanceKm(b, from) as number) || compareIds(a, b)
    );
  }

  const scored = eligible
    .map((item) => ({ item, score: scoreItem(item, context) }))
    .sort((a, b) => b.score - a.score || compareIds(a.item, b.item));

  return spaceSponsored(diversify(scored));
}
