import React from 'react';
import { StyleSheet, View } from 'react-native';

import type { CategoryId } from '../../shared';
import { ICONS } from '../../ui/icons';
import { Circle, Defs, G, Path, RadialGradient, Stop, Svg } from '../../ui/svg';
import { useSvgId } from '../../ui/useSvgId';
import { useTheme } from '../../ui/theme';

export const PIN = { normal: 40, chosen: 58, small: 14 } as const;

type PinArtProps = { categoryId: CategoryId; isChosen?: boolean; isSmall?: boolean };

/** A pearl in its shell. The chosen one opens up. */
export function PinArt({ categoryId, isChosen = false, isSmall = false }: PinArtProps) {
  const theme = useTheme();
  const shell = isChosen ? theme.fill : theme.sea;

  if (isSmall) {
    return <View style={[styles.pearl, { backgroundColor: shell }]} />;
  }

  const size = isChosen ? PIN.chosen : PIN.normal;
  const height = Math.round(size * 1.16);
  return (
    <View style={{ height, width: size }}>
      <Svg width={size} height={height} viewBox="0 0 50 58">
        <Path d="M25 57l-6.5-8.5h13z" fill={shell} />
        <Circle cx={25} cy={25} r={25} fill={shell} />
        <Circle cx={25} cy={22.5} r={19.5} fill="#FFFFFF" />
        <G transform="translate(12.5 10) scale(1.04)" fill="none" stroke={isChosen ? '#C2185B' : '#0F2A2E'} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          {ICONS[categoryId].map((d) => (
            <Path key={d} d={d} />
          ))}
        </G>
      </Svg>
    </View>
  );
}

/** News from this spot, as light around it. Lies under every pin, so it never hides one. */
export const GLOW_SIZE = 88;

export function getGlowStrength(glow: number) {
  return 0.12 + 0.26 * glow;
}

export function PinGlow({ glow }: { glow: number }) {
  const theme = useTheme();
  const id = useSvgId();
  return (
    <Svg width={GLOW_SIZE} height={GLOW_SIZE} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0.3" stopColor={theme.accent} stopOpacity={getGlowStrength(glow)} />
          <Stop offset="1" stopColor={theme.accent} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={50} cy={50} r={50} fill={`url(#${id})`} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  pearl: { borderColor: '#FFFFFF', borderRadius: PIN.small / 2, borderWidth: 2, height: PIN.small, width: PIN.small },
});
