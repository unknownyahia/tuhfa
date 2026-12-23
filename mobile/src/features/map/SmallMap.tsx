import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { CategoryId, Point } from '../../shared';
import { LEFT_TO_RIGHT } from '../../ui/DirectionRoot';
import { useTheme } from '../../ui/theme';
import { PIN, PinArt } from './PinArt';
import { MapCredit, project, QatarDrawing, type View2D } from './QatarDrawing';

type SmallMapProps = {
  point: Point;
  categoryId: CategoryId;
  /** Only the area is known, so this shows a circle and not a pin. */
  isApproximate?: boolean;
  height: number;
  style?: StyleProp<ViewStyle>;
};

/** Where in Qatar this is, at a glance. Directions are one tap away, so it does not move. */
export function SmallMap({ point, categoryId, isApproximate = false, height, style }: SmallMapProps) {
  const theme = useTheme();
  const [width, setWidth] = React.useState(0);
  const view: View2D = { width, height, center: { lat: point.lat + 14 / 2600, lng: point.lng }, scale: 2600 };
  const spot = project(view)(point);
  const reach = 46;

  return (
    <View onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))} style={[LEFT_TO_RIGHT, styles.frame, { backgroundColor: theme.water, height }, style]}>
      {width > 0 ? (
        <>
          <QatarDrawing view={view} keepClear={[{ point }]} />
          {isApproximate ? (
            <View style={[styles.circle, { backgroundColor: theme.accent, borderRadius: reach, height: reach * 2, left: spot.x - reach, top: spot.y - reach, width: reach * 2 }]} />
          ) : (
            <View style={[styles.pin, { left: spot.x - PIN.chosen / 2, top: spot.y - PIN.chosen * 1.14 }]}>
              <PinArt categoryId={categoryId} isChosen />
            </View>
          )}
          <MapCredit />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  pin: { position: 'absolute' },
  circle: { opacity: 0.22, position: 'absolute' },
});
