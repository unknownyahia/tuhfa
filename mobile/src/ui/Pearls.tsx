import React from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet, View } from 'react-native';

import { useTheme } from './theme';
import type { Tone } from './T';

function useReducedMotion() {
  const [isReduced, setIsReduced] = React.useState(false);
  React.useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setIsReduced).catch(() => undefined);
    const watch = AccessibilityInfo.addEventListener('reduceMotionChanged', setIsReduced);
    return () => watch.remove();
  }, []);
  return isReduced;
}

/** Waiting: the two pearls of the mark, taking turns. */
export function Pearls({ tone = 'accent', size = 7 }: { tone?: Tone; size?: number }) {
  const theme = useTheme();
  const isReduced = useReducedMotion();
  const [beat] = React.useState(() => new Animated.Value(0));

  React.useEffect(() => {
    if (isReduced) {
      return undefined;
    }
    const half = { duration: 420, useNativeDriver: Platform.OS !== 'web' };
    const loop = Animated.loop(
      Animated.sequence([Animated.timing(beat, { toValue: 1, ...half }), Animated.timing(beat, { toValue: 0, ...half })])
    );
    loop.start();
    return () => loop.stop();
  }, [beat, isReduced]);

  const color = tone === 'white' ? '#FFFFFF' : theme[tone];
  const pearl = { backgroundColor: color, borderRadius: size / 2, height: size, width: size };

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.row}>
      <Animated.View style={[pearl, { opacity: isReduced ? 1 : beat.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }) }]} />
      <Animated.View style={[pearl, { opacity: isReduced ? 1 : beat.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }]} />
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: 5 } });
