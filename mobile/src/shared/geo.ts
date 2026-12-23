import { AREAS, MARKET, OTHER_AREA_ID, WIDE_AREAS, getArea, isAreaId, type Area, type LocalizedText } from './catalog';
import { LANDMARKS, type Landmark } from './landmarks';

export type Point = { lat: number; lng: number };

export type Bounds = { minLat: number; maxLat: number; minLng: number; maxLng: number };

const EARTH_RADIUS_KM = 6371;

/** About 110 metres. A dropped pin is stored this coarsely; a venue keeps its real position. */
export const PIN_DECIMALS = 3;

export function isPoint(value: unknown): value is Point {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { lat, lng } = value as Partial<Point>;
  return Number.isFinite(lat) && Number.isFinite(lng);
}

export function isInsideMarket(point: Point): boolean {
  const { minLat, maxLat, minLng, maxLng } = MARKET.bounds;
  return point.lat >= minLat && point.lat <= maxLat && point.lng >= minLng && point.lng <= maxLng;
}

export function isInsideBounds(point: Point, bounds: Bounds): boolean {
  return (
    point.lat >= bounds.minLat &&
    point.lat <= bounds.maxLat &&
    point.lng >= bounds.minLng &&
    point.lng <= bounds.maxLng
  );
}

export function distanceKm(from: Point, to: Point): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = radians(to.lat - from.lat);
  const dLng = radians(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function coarsenPin(point: Point): Point {
  const factor = 10 ** PIN_DECIMALS;
  return {
    lat: Math.round(point.lat * factor) / factor,
    lng: Math.round(point.lng * factor) / factor,
  };
}

/** The named area a point belongs to, or null. Overlaps go to the nearest centre. */
export function findAreaForPoint(point: Point): Area | null {
  let best: Area | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const area of AREAS) {
    const distance = distanceKm(point, area.center);
    if (distance <= area.radiusKm && distance < bestDistance) {
      best = area;
      bestDistance = distance;
    }
  }

  return best;
}

export function areaIdForPoint(point: Point): string {
  return findAreaForPoint(point)?.id ?? OTHER_AREA_ID;
}

/** Areas a map viewport touches, nearest to its centre first, and what lies in none. */
export function areaIdsForBounds(bounds: Bounds): string[] {
  const middle = {
    lat: (bounds.minLat + bounds.maxLat) / 2,
    lng: (bounds.minLng + bounds.maxLng) / 2,
  };

  const named = AREAS.map((area) => {
    const closest = {
      lat: Math.min(Math.max(area.center.lat, bounds.minLat), bounds.maxLat),
      lng: Math.min(Math.max(area.center.lng, bounds.minLng), bounds.maxLng),
    };
    return {
      id: area.id,
      touches: distanceKm(area.center, closest) <= area.radiusKm,
      distance: distanceKm(area.center, middle),
    };
  })
    .filter((entry) => entry.touches)
    .sort((left, right) => left.distance - right.distance)
    .map((entry) => entry.id);
  // Between the named areas there are places too. What is too far away is left out by the bounds.
  return [...named, OTHER_AREA_ID];
}

// ---- Where a search looks -------------------------------------------------------------------------

/** A search can name an area, all of Doha, or a landmark such as Najma or Villaggio. An item only has an area. */
export function getLandmark(id: string | null | undefined): Landmark | null {
  return LANDMARKS.find((landmark) => landmark.id === id) ?? null;
}

export function isSearchAreaId(value: unknown): value is string {
  return isAreaId(value) || WIDE_AREAS.some((area) => area.id === value) || LANDMARKS.some((landmark) => landmark.id === value);
}

export function getAreaName(id: string | null | undefined): LocalizedText {
  return (getArea(id) ?? WIDE_AREAS.find((area) => area.id === id) ?? getLandmark(id))?.name ?? MARKET.name;
}

/** The areas to ask the server for. A landmark can lie on the edge of one, so its neighbours come too. */
export function areaIdsOf(id: string): readonly string[] {
  const landmark = getLandmark(id);
  if (landmark) {
    const { center, radiusKm } = landmark;
    const lat = radiusKm / 111;
    const lng = lat / Math.cos((center.lat * Math.PI) / 180);
    return areaIdsForBounds({ minLat: center.lat - lat, maxLat: center.lat + lat, minLng: center.lng - lng, maxLng: center.lng + lng });
  }
  return WIDE_AREAS.find((area) => area.id === id)?.areaIds ?? [id];
}

export function isInSearchArea(areaId: string, id: string): boolean {
  return areaIdsOf(id).includes(areaId);
}

/** The middle of an area or a landmark. All of Doha has none: nobody who says "Doha" means one point of it. */
export function middleOf(id: string | null | undefined): Point | null {
  return getLandmark(id)?.center ?? getArea(id)?.center ?? null;
}
