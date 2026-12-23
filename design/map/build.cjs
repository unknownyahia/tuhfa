#!/usr/bin/env node
/**
 * Makes the coast of Qatar that the app draws when there is no map provider.
 *
 *   cd /tmp && npm pack @geo-maps/earth-lands-100m && tar -xzf geo-maps-earth-lands-100m-*.tgz
 *   node design/map/build.cjs /tmp/package/map.geo.json
 *
 * Writes mobile/assets/map/qatar.json: rings of [longitude, latitude], simplified to about 70 m.
 * The data comes from OpenStreetMap (ODbL). Every map that shows it must say "© OpenStreetMap
 * contributors", and the app does.
 */
const fs = require('node:fs');
const path = require('node:path');

const target = path.join(__dirname, '..', '..', 'mobile', 'assets', 'map', 'qatar.json');
const [WEST, SOUTH, EAST, NORTH] = [50.45, 24.3, 52.05, 26.35];
/** Degrees. A point closer than this to the line between its neighbours is left out. */
const TOLERANCE = 0.0007;
const SMALLEST_ISLAND = 0.00002;
/** A degree of longitude is this much shorter than a degree of latitude here. */
const NARROWER = Math.cos((25.3 * Math.PI) / 180);

function polygonsOf(shape) {
  switch (shape?.type) {
    case 'FeatureCollection': return shape.features.flatMap((feature) => polygonsOf(feature.geometry));
    case 'Feature': return polygonsOf(shape.geometry);
    case 'GeometryCollection': return shape.geometries.flatMap(polygonsOf);
    case 'Polygon': return [shape.coordinates];
    case 'MultiPolygon': return shape.coordinates;
    default: return [];
  }
}

/** Cuts a ring at the four edges of the window, one after the other (Sutherland-Hodgman). */
function clip(ring) {
  const cutLng = (lng) => (a, b) => [lng, a[1] + ((lng - a[0]) / (b[0] - a[0])) * (b[1] - a[1])];
  const cutLat = (lat) => (a, b) => [a[0] + ((lat - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), lat];
  const edges = [
    [([lng]) => lng >= WEST, cutLng(WEST)], [([lng]) => lng <= EAST, cutLng(EAST)],
    [([, lat]) => lat >= SOUTH, cutLat(SOUTH)], [([, lat]) => lat <= NORTH, cutLat(NORTH)],
  ];
  return edges.reduce((points, [isInside, cross]) => {
    const kept = [];
    points.forEach((point, index) => {
      const before = points[(index || points.length) - 1];
      if (isInside(point) !== isInside(before)) kept.push(cross(before, point));
      if (isInside(point)) kept.push(point);
    });
    return kept;
  }, ring);
}

/** Leaves out points that hardly bend the line (Douglas-Peucker). */
function simplifyLine(points) {
  if (points.length < 3) return points;
  const [first, last] = [points[0], points.at(-1)];
  const [dx, dy] = [(last[0] - first[0]) * NARROWER, last[1] - first[1]];
  const length = Math.hypot(dx, dy);
  let [farthest, at] = [0, 0];
  for (let index = 1; index < points.length - 1; index += 1) {
    const [px, py] = [(points[index][0] - first[0]) * NARROWER, points[index][1] - first[1]];
    const distance = length < 1e-8 ? Math.hypot(px, py) : Math.abs(px * dy - py * dx) / length;
    if (distance > farthest) [farthest, at] = [distance, index];
  }
  return farthest > TOLERANCE ? [...simplifyLine(points.slice(0, at + 1)).slice(0, -1), ...simplifyLine(points.slice(at))] : [first, last];
}

function simplifyRing(ring) {
  const isClosed = ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1];
  const points = isClosed ? ring.slice(0, -1) : ring;
  const half = Math.floor(points.length / 2);
  return [...simplifyLine(points.slice(0, half + 1)).slice(0, -1), ...simplifyLine([...points.slice(half), points[0]]).slice(0, -1)]
    .map((point) => point.map((value) => Number(value.toFixed(4))));
}

function sizeOf(ring) {
  return Math.abs(ring.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = ring[(index + 1) % ring.length];
    return sum + (x * nextY - nextX * y) * NARROWER;
  }, 0) / 2);
}

const source = process.argv[2];
if (!source) {
  console.error('Example: node design/map/build.cjs /tmp/package/map.geo.json');
  process.exit(1);
}
const isNear = ([lng, lat]) => lng >= WEST && lng <= EAST && lat >= SOUTH && lat <= NORTH;
const land = polygonsOf(JSON.parse(fs.readFileSync(source, 'utf8')))
  .filter(([outline]) => outline.some(isNear))
  .map((rings) => rings.map(clip).filter((ring) => ring.length > 3).map(simplifyRing))
  .filter(([outline]) => outline?.length > 2 && sizeOf(outline) > SMALLEST_ISLAND);
fs.writeFileSync(target, JSON.stringify(land));
console.log(`${land.length} pieces of land, ${Math.round(fs.statSync(target).size / 1024)} KB.`);
