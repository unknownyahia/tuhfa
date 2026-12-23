// GENERATED from mobile/src/shared/geo.ts. Edit that file, then run: npm run shared:build
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PIN_DECIMALS = void 0;
exports.isPoint = isPoint;
exports.isInsideMarket = isInsideMarket;
exports.isInsideBounds = isInsideBounds;
exports.distanceKm = distanceKm;
exports.coarsenPin = coarsenPin;
exports.findAreaForPoint = findAreaForPoint;
exports.areaIdForPoint = areaIdForPoint;
exports.areaIdsForBounds = areaIdsForBounds;
exports.getLandmark = getLandmark;
exports.isSearchAreaId = isSearchAreaId;
exports.getAreaName = getAreaName;
exports.areaIdsOf = areaIdsOf;
exports.isInSearchArea = isInSearchArea;
exports.middleOf = middleOf;
const catalog_1 = require("./catalog");
const landmarks_1 = require("./landmarks");
const EARTH_RADIUS_KM = 6371;
exports.PIN_DECIMALS = 3;
function isPoint(value) {
    if (typeof value !== 'object' || value === null) {
        return false;
    }
    const { lat, lng } = value;
    return Number.isFinite(lat) && Number.isFinite(lng);
}
function isInsideMarket(point) {
    const { minLat, maxLat, minLng, maxLng } = catalog_1.MARKET.bounds;
    return point.lat >= minLat && point.lat <= maxLat && point.lng >= minLng && point.lng <= maxLng;
}
function isInsideBounds(point, bounds) {
    return (point.lat >= bounds.minLat &&
        point.lat <= bounds.maxLat &&
        point.lng >= bounds.minLng &&
        point.lng <= bounds.maxLng);
}
function distanceKm(from, to) {
    const radians = (degrees) => (degrees * Math.PI) / 180;
    const dLat = radians(to.lat - from.lat);
    const dLng = radians(to.lng - from.lng);
    const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(dLng / 2) ** 2;
    return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function coarsenPin(point) {
    const factor = 10 ** exports.PIN_DECIMALS;
    return {
        lat: Math.round(point.lat * factor) / factor,
        lng: Math.round(point.lng * factor) / factor,
    };
}
function findAreaForPoint(point) {
    let best = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const area of catalog_1.AREAS) {
        const distance = distanceKm(point, area.center);
        if (distance <= area.radiusKm && distance < bestDistance) {
            best = area;
            bestDistance = distance;
        }
    }
    return best;
}
function areaIdForPoint(point) {
    return findAreaForPoint(point)?.id ?? catalog_1.OTHER_AREA_ID;
}
function areaIdsForBounds(bounds) {
    const middle = {
        lat: (bounds.minLat + bounds.maxLat) / 2,
        lng: (bounds.minLng + bounds.maxLng) / 2,
    };
    const named = catalog_1.AREAS.map((area) => {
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
    return [...named, catalog_1.OTHER_AREA_ID];
}
function getLandmark(id) {
    return landmarks_1.LANDMARKS.find((landmark) => landmark.id === id) ?? null;
}
function isSearchAreaId(value) {
    return (0, catalog_1.isAreaId)(value) || catalog_1.WIDE_AREAS.some((area) => area.id === value) || landmarks_1.LANDMARKS.some((landmark) => landmark.id === value);
}
function getAreaName(id) {
    return ((0, catalog_1.getArea)(id) ?? catalog_1.WIDE_AREAS.find((area) => area.id === id) ?? getLandmark(id))?.name ?? catalog_1.MARKET.name;
}
function areaIdsOf(id) {
    const landmark = getLandmark(id);
    if (landmark) {
        const { center, radiusKm } = landmark;
        const lat = radiusKm / 111;
        const lng = lat / Math.cos((center.lat * Math.PI) / 180);
        return areaIdsForBounds({ minLat: center.lat - lat, maxLat: center.lat + lat, minLng: center.lng - lng, maxLng: center.lng + lng });
    }
    return catalog_1.WIDE_AREAS.find((area) => area.id === id)?.areaIds ?? [id];
}
function isInSearchArea(areaId, id) {
    return areaIdsOf(id).includes(areaId);
}
function middleOf(id) {
    return getLandmark(id)?.center ?? (0, catalog_1.getArea)(id)?.center ?? null;
}
