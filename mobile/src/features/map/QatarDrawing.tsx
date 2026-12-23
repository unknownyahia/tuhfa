import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import type { Point } from '../../shared';
import { Path, Rect, Svg } from '../../ui/svg';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { getAreaLabels, LAND, LAND_CREDIT, placeLabels, type Obstacle } from './model';

export type View2D = { width: number; height: number; center: Point; /** Pixels for one degree of latitude. */ scale: number };

/** One degree of longitude is this much shorter than one of latitude in Qatar. */
const SHRINK = Math.cos((25.3 * Math.PI) / 180);

export function project({ width, height, center, scale }: View2D) {
  return (point: Point) => ({
    x: (point.lng - center.lng) * SHRINK * scale + width / 2,
    y: (center.lat - point.lat) * scale + height / 2,
  });
}

export function unproject({ width, height, center, scale }: View2D) {
  return (x: number, y: number): Point => ({
    lat: center.lat - (y - height / 2) / scale,
    lng: center.lng + (x - width / 2) / (SHRINK * scale),
  });
}

type XY = readonly [number, number];

/** Sutherland and Hodgman's way of cutting a shape down to a rectangle, one side at a time. */
function clip(shape: XY[], low: XY, high: XY): XY[] {
  let points = shape;
  for (const axis of [0, 1] as const) {
    for (const [limit, side] of [[low[axis], 1], [high[axis], -1]] as const) {
      const isInside = (point: XY) => (point[axis] - limit) * side >= 0;
      const cut = (from: XY, to: XY): XY => {
        const share = (limit - from[axis]) / (to[axis] - from[axis]);
        const other = from[1 - axis] + share * (to[1 - axis] - from[1 - axis]);
        return axis === 0 ? [limit, other] : [other, limit];
      };
      points = points.flatMap((point, index) => {
        const before = points[(index + points.length - 1) % points.length];
        if (isInside(point)) {
          return isInside(before) ? [point] : [cut(before, point), point];
        }
        return isInside(before) ? [cut(before, point)] : [];
      });
      if (points.length === 0) {
        return [];
      }
    }
  }
  return points;
}

/** Room outside the frame, so the bands of water along the coast have no cut ends. */
const MARGIN = 60;

function drawLand(view: View2D): string {
  const at = project(view);
  const low: XY = [-MARGIN, -MARGIN];
  const high: XY = [view.width + MARGIN, view.height + MARGIN];
  return LAND.flatMap((rings) =>
    rings.map((ring) => {
      const points = clip(
        ring.map(([lng, lat]) => {
          const { x, y } = at({ lat, lng });
          return [x, y] as const;
        }),
        low,
        high
      );
      return points.length < 3 ? '' : `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
    })
  ).join('');
}

type QatarDrawingProps = {
  view: View2D;
  /** What must stay readable: names keep away from it. */
  keepClear?: readonly Obstacle[];
};

/** Qatar's real coast, with the water getting deeper. Needs no key and no connection. */
export function QatarDrawing({ view, keepClear = [] }: QatarDrawingProps) {
  const theme = useTheme();
  const { language } = useLocalization();
  const { center, height, scale, width } = view;
  const land = React.useMemo(() => drawLand({ center: { lat: center.lat, lng: center.lng }, height, scale, width }), [center.lat, center.lng, height, scale, width]);
  const at = project(view);

  const labels = placeLabels(getAreaLabels(view.scale, language), keepClear, at).filter(
    ({ x, y, name, size }) => x > name.length * size * 0.28 && x < view.width - name.length * size * 0.28 && y > 14 && y < view.height - 14
  );

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none" style={{ height: view.height, width: view.width }}>
      <Svg width={view.width} height={view.height} viewBox={`0 0 ${view.width} ${view.height}`}>
        <Rect width={view.width} height={view.height} fill={theme.water} />
        <Path d={land} fill="none" stroke={theme.deep} strokeWidth={74} strokeLinejoin="round" />
        <Path d={land} fill="none" stroke={theme.shoal} strokeWidth={44} strokeLinejoin="round" />
        <Path d={land} fill={theme.land} stroke={theme.landEdge} strokeWidth={1.5} strokeLinejoin="round" />
      </Svg>
      {labels.map((label) => (
        <View key={label.id} style={[styles.label, { left: label.x - 80, top: label.y - 12 }]}>
          <T kind="label" size={label.size} tone="ink2" align="center" numberOfLines={1} maxFontSizeMultiplier={1.2}>
            {label.name}
          </T>
        </View>
      ))}
    </View>
  );
}

export function MapCredit() {
  const theme = useTheme();
  return (
    <View pointerEvents="none" style={[styles.credit, { backgroundColor: theme.float }]}>
      <T kind="caption" size={11} tone="ink3" dir="ltr" maxFontSizeMultiplier={1.2}>
        {LAND_CREDIT}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { position: 'absolute', width: 160 },
  credit: { borderRadius: 8, bottom: 8, left: 8, opacity: 0.92, paddingHorizontal: 7, paddingVertical: 1, position: 'absolute' },
});
