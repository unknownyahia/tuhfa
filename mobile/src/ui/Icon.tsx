import React from 'react';
import { View } from 'react-native';

import { useLocalization } from '../context/LocalizationContext';
import { ICONS, type IconName } from './icons';
import { Path, Svg } from './svg';
import { useTheme } from './theme';
import type { Tone } from './T';

/** Icons that point somewhere, so they turn around in Arabic. */
const TURNS: ReadonlySet<IconName> = new Set<IconName>(['back', 'next', 'send', 'directions', 'external']);

type IconProps = { name: IconName; size?: number; tone?: Tone; color?: string; weight?: number; filled?: boolean };

/** Decoration for the eye. Whatever holds it carries the words for screen readers. */
export function Icon({ name, size = 24, tone = 'ink', color, weight = 1.75, filled = false }: IconProps) {
  const theme = useTheme();
  const { direction } = useLocalization();
  const stroke = color ?? (tone === 'white' ? '#FFFFFF' : theme[tone]);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[{ height: size, width: size }, direction === 'rtl' && TURNS.has(name) ? { transform: [{ scaleX: -1 }] } : null]}
    >
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={filled ? stroke : 'none'}
        stroke={stroke}
        strokeWidth={name === 'more' ? 3.2 : weight}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {ICONS[name].map((d) => (
          <Path key={d} d={d} />
        ))}
      </Svg>
    </View>
  );
}
