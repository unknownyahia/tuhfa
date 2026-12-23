import React from 'react';
import { Animated, PanResponder, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { useCopy } from '../../i18n/copy';
import type { Bounds, Point } from '../../shared';
import { LEFT_TO_RIGHT } from '../../ui/DirectionRoot';
import { Press } from '../../ui/Press';
import { useTheme } from '../../ui/theme';
import { boundsOf, getSmallPins, HOME_BOUNDS, type ResultsMapHandle, type ResultsMapProps } from './model';
import { GLOW_SIZE, PIN, PinArt, PinGlow } from './PinArt';
import { MapCredit, project, QatarDrawing, unproject, type View2D } from './QatarDrawing';
import { YouAreHere } from './YouAreHere';

const FARTHEST = 260;
const CLOSEST = 22_000;
const SHRINK = Math.cos((25.3 * Math.PI) / 180);

type Size = { width: number; height: number };

function fit(bounds: Bounds, { width, height }: Size, padding: ResultsMapProps['padding']): View2D {
  const free = { width: Math.max(60, width - padding.side * 2), height: Math.max(60, height - padding.top - padding.bottom) };
  const tall = Math.max(bounds.maxLat - bounds.minLat, 0.02);
  const wide = Math.max(bounds.maxLng - bounds.minLng, 0.02) * SHRINK;
  const scale = Math.min(free.height / tall, free.width / wide, 9000);
  const center = {
    lat: (bounds.minLat + bounds.maxLat) / 2 + (padding.top - padding.bottom) / 2 / scale,
    lng: (bounds.minLng + bounds.maxLng) / 2,
  };
  return { width, height, center, scale };
}

function toBounds(view: View2D): Bounds {
  const at = unproject(view);
  const [high, low] = [at(0, 0), at(view.width, view.height)];
  return { minLat: low.lat, maxLat: high.lat, minLng: high.lng, maxLng: low.lng };
}

function spread({ nativeEvent: { touches } }: GestureResponderEvent) {
  return touches.length < 2 ? 0 : Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY);
}

/** Our own map, moved with one finger and stretched with two. For Android builds without a Google key. */
export const DrawnMap = React.forwardRef<ResultsMapHandle, ResultsMapProps>(function DrawnMap(
  { pins, selectedId, onSelect, origin, onMove, isFollowing, padding },
  ref
) {
  const theme = useTheme();
  const c = useCopy();
  const [size, setSize] = React.useState<Size>({ width: 0, height: 0 });
  const [view, setView] = React.useState<View2D | null>(null);
  const [move] = React.useState(() => new Animated.ValueXY());
  const [stretch] = React.useState(() => new Animated.Value(1));

  const key = pins.map((pin) => pin.id).sort().join('|');
  React.useEffect(() => {
    if (size.width > 0 && (isFollowing || view === null)) {
      setView(fit(boundsOf(pins.map((pin) => pin.point)) ?? HOME_BOUNDS, size, padding));
    }
    // `key` stands for the pins, which are a new list every few minutes without having moved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFollowing, key, size.height, size.width]);

  const latest = React.useRef({ view, onMove });
  latest.current = { view, onMove };

  const settle = React.useCallback((next: View2D) => {
    setView({ ...next, scale: Math.min(CLOSEST, Math.max(FARTHEST, next.scale)) });
    latest.current.onMove(toBounds(next));
  }, []);

  React.useImperativeHandle(
    ref,
    () => ({
      zoomBy: (steps) => view && settle({ ...view, scale: view.scale * 2 ** steps }),
      goTo: (point: Point) => view && setView({ ...view, center: point, scale: Math.max(view.scale, 6000) }),
    }),
    [settle, view]
  );

  const [gestures] = React.useState(() => {
    let startSpread = 0;
    let factor = 1;
    const finish = (dx: number, dy: number) => {
      const { view: from } = latest.current;
      move.setValue({ x: 0, y: 0 });
      stretch.setValue(1);
      if (from) {
        const center = unproject(from)(from.width / 2 - dx / factor, from.height / 2 - dy / factor);
        settle({ ...from, center, scale: from.scale * factor });
      }
      startSpread = 0;
      factor = 1;
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder: (event, { dx, dy }) => spread(event) > 0 || Math.hypot(dx, dy) > 4,
      onPanResponderMove: (event, { dx, dy }) => {
        const now = spread(event);
        if (now > 0) {
          startSpread = startSpread || now;
          factor = now / startSpread;
          stretch.setValue(factor);
        }
        move.setValue({ x: dx, y: dy });
      },
      onPanResponderRelease: (_, { dx, dy }) => finish(dx, dy),
      onPanResponderTerminate: (_, { dx, dy }) => finish(dx, dy),
    });
  });

  const at = view ? project(view) : null;
  const small = at ? getSmallPins(pins, selectedId, at) : new Set<string>();

  return (
    <View
      accessibilityLabel={c('map.label')}
      onLayout={({ nativeEvent: { layout } }) => setSize({ width: Math.round(layout.width), height: Math.round(layout.height) })}
      style={[LEFT_TO_RIGHT, styles.frame, { backgroundColor: theme.water }]}
      {...gestures.panHandlers}
    >
      {view && at ? (
        <Animated.View style={{ transform: [...move.getTranslateTransform(), { scale: stretch }] }}>
          <QatarDrawing view={view} keepClear={pins.map((pin) => ({ point: pin.point, isSmall: small.has(pin.id) }))} />
          {pins
            .filter((pin) => pin.glow > 0)
            .map((pin) => (
              <View key={`glow-${pin.id}`} pointerEvents="none" style={[styles.spot, { left: at(pin.point).x - GLOW_SIZE / 2, top: at(pin.point).y - 26 - GLOW_SIZE / 2 }]}>
                <PinGlow glow={pin.glow} />
              </View>
            ))}
          {origin ? (
            <View pointerEvents="none" style={[styles.spot, { left: at(origin).x - 18, top: at(origin).y - 18 }]}>
              <YouAreHere />
            </View>
          ) : null}
          {pins.map((pin) => {
            const isChosen = selectedId !== null && pin.ids.includes(selectedId);
            const isSmall = small.has(pin.id);
            const width = isSmall ? PIN.small : isChosen ? PIN.chosen : PIN.normal;
            const { x, y } = at(pin.point);
            return (
              <Press
                key={pin.id}
                accessibilityLabel={pin.title}
                accessibilityState={{ selected: isChosen }}
                hitSlop={isSmall ? 12 : 2}
                onPress={() => onSelect(pin.id)}
                style={[styles.spot, { left: x - width / 2, top: isSmall ? y - width / 2 : y - width * 1.14, zIndex: isChosen ? 3 : isSmall ? 1 : 2 }]}
              >
                <PinArt categoryId={pin.categoryId} isChosen={isChosen} isSmall={isSmall} />
              </Press>
            );
          })}
        </Animated.View>
      ) : null}
      <MapCredit />
    </View>
  );
});

const styles = StyleSheet.create({
  frame: { bottom: 0, left: 0, overflow: 'hidden', position: 'absolute', right: 0, top: 0 },
  spot: { position: 'absolute' },
});
