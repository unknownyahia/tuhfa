import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../context/LocalizationContext';
import { BRAND } from '../shared';
import { Circle, Path, Svg } from './svg';
import { useTheme } from './theme';
import { T, type Tone } from './T';

const SHELL = 'M5 13c0 10.5 6.5 15 15 15s15-4.5 15-15';

function Drawing({ size, children }: React.PropsWithChildren<{ size: number }>) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: size * 0.8, width: size }}>
      <Svg width={size} height={size * 0.8} viewBox="0 0 40 32" fill="none">
        {children}
      </Svg>
    </View>
  );
}

/** The letter ت as a shell holding two pearls. */
export function Mark({ size = 34, tone = 'accent' }: { size?: number; tone?: Tone }) {
  const theme = useTheme();
  const color = tone === 'white' ? '#FFFFFF' : theme[tone];
  return (
    <Drawing size={size}>
      <Path d={SHELL} stroke={color} strokeWidth={5.5} strokeLinecap="round" />
      <Circle cx={14.5} cy={6.5} r={3.7} fill={color} />
      <Circle cx={25.5} cy={6.5} r={3.7} fill={color} />
    </Drawing>
  );
}

/** Open, with room for two pearls: there is nothing here yet. */
export function EmptyShell({ size = 132 }: { size?: number }) {
  const { sea } = useTheme();
  return (
    <Drawing size={size}>
      <Path d={SHELL} stroke={sea} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={14.5} cy={6.5} r={3} stroke={sea} strokeWidth={1.2} strokeDasharray="1.9 1.9" />
      <Circle cx={25.5} cy={6.5} r={3} stroke={sea} strokeWidth={1.2} strokeDasharray="1.9 1.9" />
    </Drawing>
  );
}

/** Shut: it is not available, and that is nobody's fault. */
export function ShutShell({ size = 132 }: { size?: number }) {
  const { sea } = useTheme();
  const line = { stroke: sea, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Drawing size={size}>
      <Path {...line} strokeWidth={4} d="M5 15.5c0 8 6.5 12 15 12s15-4 15-12" />
      <Path {...line} strokeWidth={4} d="M5 15.5C8 7.5 13 4.5 20 4.5s12 3 15 11" />
      <Path {...line} strokeWidth={1.6} d="M5 15.5h30M20 15.5v-7M13.5 15.5l-2-5.5M26.5 15.5l2-5.5" />
    </Drawing>
  );
}

/** The mark and the name, in the reader's script. */
export function Brand({ size = 34, tone = 'ink' }: { size?: number; tone?: Tone }) {
  const { language } = useLocalization();
  return (
    <View style={styles.brand}>
      <Mark size={size} tone={tone} />
      <T kind="heading" size={Math.round(size * 0.68)} tone={tone}>
        {BRAND.name[language]}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center', flexDirection: 'row', gap: 10 },
});
