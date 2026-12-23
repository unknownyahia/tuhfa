import QATAR from '../../../assets/map/qatar.json';
import { AREAS, publicItemId, type Bounds, type CategoryId, type Point } from '../../shared';
import type { AppLanguage } from '../../types/profile';
import type { ItemView } from '../discovery/discoveryRepository';
import { getItemTitle } from '../discovery/itemText';

/** What every map here shares, whoever draws it: Leaflet, Apple, Google, or our own drawing. */

type Ring = ReadonlyArray<readonly [number, number]>;

/** Cuts every corner in two (Chaikin), so a coast stored every 100 m does not look folded from paper. */
function smooth(ring: Ring): Ring {
  return ring.flatMap(([x, y], index) => {
    const [nextX, nextY] = ring[(index + 1) % ring.length];
    return [
      [x * 0.75 + nextX * 0.25, y * 0.75 + nextY * 0.25],
      [x * 0.25 + nextX * 0.75, y * 0.25 + nextY * 0.75],
    ] as const;
  });
}

/** Rings of [lng, lat] for each piece of land. */
export const LAND: ReadonlyArray<ReadonlyArray<Ring>> = (QATAR as unknown as Ring[][]).map((rings) => rings.map((ring) => smooth(smooth(ring))));

/** Must stay visible on every map drawn from LAND. The data's licence asks for it. */
export const LAND_CREDIT = '© OpenStreetMap contributors';

/** Doha, Lusail, Al Wakrah and the airport: where most answers are. */
export const HOME_BOUNDS: Bounds = { minLat: 25.14, maxLat: 25.46, minLng: 51.38, maxLng: 51.64 };

export type MapPin = {
  /** The public id of the item the pin opens. */
  id: string;
  /** Everything at this very spot: a place, and what people shared from it. */
  ids: readonly string[];
  title: string;
  point: Point;
  categoryId: CategoryId;
  /** 0 to 1: how much is happening here right now. Drawn as a glow. */
  glow: number;
};

export type ResultsMapProps = {
  pins: readonly MapPin[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  origin: Point | null;
  /** The person moved the map, so "Search this area" makes sense. */
  onMove: (bounds: Bounds) => void;
  /** Shows all pins whenever they change. Off while the view itself is the search. */
  isFollowing: boolean;
  /** Room taken by what floats over the map. */
  padding: { top: number; bottom: number; side: number };
};

export type ResultsMapHandle = { zoomBy: (steps: 1 | -1) => void; goTo: (point: Point) => void };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Newer updates glow more. Events glow from the day before until they are over. */
function getGlow(item: ItemView, nowMs: number): number {
  if (item.kind === 'event' && item.startsAt !== null) {
    const untilStart = item.startsAt - nowMs;
    return untilStart <= 0 ? 1 : untilStart < 3 * HOUR ? 0.85 : untilStart < DAY ? 0.5 : 0;
  }
  return item.kind === 'update' ? Math.max(0, 1 - (nowMs - item.activityAt) / DAY) : 0;
}

const LEAD = { place: 0, event: 1, update: 2 } as const;

/** One pin for each spot. The place itself leads, and shines with the news shared from it. */
export function toPins(items: readonly ItemView[], nowMs: number, language: AppLanguage): MapPin[] {
  const groups = new Map<string, ItemView[]>();
  for (const item of items) {
    const key = `${item.point.lat},${item.point.lng}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.values()].map((here) => {
    const lead = here.reduce((best, item) => (LEAD[item.kind] < LEAD[best.kind] ? item : best));
    return {
      id: publicItemId(lead.kind, lead.itemId),
      ids: here.map((item) => publicItemId(item.kind, item.itemId)),
      title: getItemTitle(lead, language),
      point: lead.point,
      categoryId: lead.categoryId,
      glow: Math.max(...here.map((item) => getGlow(item, nowMs))),
    };
  });
}

/** Closer than this on screen, and the lower-ranked pin becomes a small pearl until there is room. */
const ROOM = 30;

export function getSmallPins(pins: readonly MapPin[], selectedId: string | null, toScreen: (point: Point) => { x: number; y: number }): ReadonlySet<string> {
  const small = new Set<string>();
  const placed: Array<{ x: number; y: number }> = [];
  const chosenFirst = [...pins].sort((a, b) => Number(b.ids.includes(selectedId ?? '')) - Number(a.ids.includes(selectedId ?? '')));
  for (const pin of chosenFirst) {
    const spot = toScreen(pin.point);
    if (placed.some((other) => Math.hypot(other.x - spot.x, other.y - spot.y) < ROOM)) {
      small.add(pin.id);
    } else {
      placed.push(spot);
    }
  }
  return small;
}

/** Which names to write on our own map, by how many pixels a degree takes. Towns first. */
const TOWNS = new Set(['doha', 'al-wakrah', 'al-khor', 'dukhan', 'mesaieed', 'lusail']);
const DISTRICTS_FROM = 1100;

type AreaLabel = { id: string; name: string; point: Point; isTown: boolean };

export function getAreaLabels(pixelsPerDegree: number, language: AppLanguage): AreaLabel[] {
  return AREAS.filter((area) => TOWNS.has(area.id) || (pixelsPerDegree >= DISTRICTS_FROM && area.id !== 'msheireb')).map((area) => ({
    id: area.id,
    name: area.name[language],
    point: area.center,
    isTown: area.id === 'doha',
  }));
}

type Box = { x: number; y: number; w: number; h: number };

/** What a name must not lie under: a pin stands on its spot, a small pearl lies around it. */
export type Obstacle = { point: Point; isSmall?: boolean };

type PlacedLabel = AreaLabel & { x: number; y: number; size: number };

/** Writes each name where it hides nothing: on its spot, or a step below, above or beside it. */
export function placeLabels(labels: readonly AreaLabel[], obstacles: readonly Obstacle[], toScreen: (point: Point) => { x: number; y: number }): PlacedLabel[] {
  const taken: Box[] = obstacles.map(({ point, isSmall }) => {
    const { x, y } = toScreen(point);
    return isSmall ? { x, y, w: 9, h: 9 } : { x, y: y - 24, w: 23, h: 26 };
  });
  return labels.flatMap((label) => {
    const spot = toScreen(label.point);
    const size = label.isTown ? 17 : 13.5;
    const w = (label.name.length * size) / 3.6 + 4;
    const h = size * 0.75;
    const steps = [[0, 0], [0, 20], [-(w + 30), -18], [w + 30, -18], [0, -66], [-(w + 30), 6], [w + 30, 6]] as const;
    const free = steps
      .map(([dx, dy]) => ({ x: spot.x + dx, y: spot.y + dy, w, h }))
      .find((box) => taken.every((other) => Math.abs(other.x - box.x) >= other.w + box.w || Math.abs(other.y - box.y) >= other.h + box.h));
    if (!free) {
      return [];
    }
    taken.push(free);
    return [{ ...label, x: free.x, y: free.y, size }];
  });
}

export function boundsOf(points: readonly Point[]): Bounds | null {
  if (points.length === 0) {
    return null;
  }
  const lats = points.map((point) => point.lat);
  const lngs = points.map((point) => point.lng);
  return { minLat: Math.min(...lats), maxLat: Math.max(...lats), minLng: Math.min(...lngs), maxLng: Math.max(...lngs) };
}
