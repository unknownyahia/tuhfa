import React from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';

import { useCopy } from '../i18n/copy';
import { Mark } from './Mark';
import { Pearls } from './Pearls';
import { useTheme } from './theme';
import { T } from './T';

/** A picture, a sentence and what to do next, in the middle of the page. */
export function Centre({ picture, title, body, heading = 1, children }: React.PropsWithChildren<{ picture: React.ReactNode; title: string; body?: string; heading?: 1 | 2 }>) {
  return (
    <View style={styles.centre}>
      {picture}
      <T kind="title" size={27} heading={heading} align="center" style={styles.title}>
        {title}
      </T>
      {body ? (
        <T kind="lead" tone="ink2" align="center">
          {body}
        </T>
      ) : null}
      {children ? <View style={styles.actions}>{children}</View> : null}
    </View>
  );
}

/** The whole screen is still on its way. */
export function Splash() {
  const theme = useTheme();
  const c = useCopy();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={c('common.loading')} style={[styles.splash, { backgroundColor: theme.ground }]}>
      <Mark size={84} />
      <Pearls size={9} />
    </View>
  );
}

function Bone({ width, height, radius = 8 }: { width: DimensionValue; height: number; radius?: number }) {
  const theme = useTheme();
  return <View style={{ backgroundColor: theme.shell, borderRadius: radius, height, width }} />;
}

/** The shape of a few updates, while they load. */
export function RowBones({ count = 2, label }: { count?: number; label: string }) {
  const theme = useTheme();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={[styles.row, { borderBottomColor: theme.line }]}>
          <Bone width={46} height={46} radius={23} />
          <View style={styles.lines}>
            <Bone width="72%" height={16} />
            <Bone width="94%" height={13} />
            <Bone width="46%" height={11} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function CardBone({ height }: { height: number }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.card}>
      <Bone width="100%" height={height} radius={24} />
      <Bone width="60%" height={16} />
      <Bone width="38%" height={11} />
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { alignItems: 'center', alignSelf: 'center', flexGrow: 1, gap: 16, justifyContent: 'center', maxWidth: 460, paddingHorizontal: 32, paddingVertical: 40, width: '100%' },
  title: { marginTop: 8 },
  actions: { alignSelf: 'stretch', gap: 8, paddingTop: 10 },
  splash: { alignItems: 'center', flex: 1, gap: 22, justifyContent: 'center' },
  row: { borderBottomWidth: 1, flexDirection: 'row', gap: 14, paddingVertical: 16 },
  lines: { flex: 1, gap: 9, paddingTop: 4 },
  card: { gap: 12 },
});
