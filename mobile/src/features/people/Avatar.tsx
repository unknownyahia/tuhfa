import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { BRAND } from '../../shared';
import { Circle, G, Svg } from '../../ui/svg';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { hash } from '../discovery/Scene';

const COLORS = ['#0E6B75', '#8A4B12', '#8E1145', '#2F6E58'];
/** Someone who hides their name looks the same as everyone else who does. */
const HIDDEN = '#46495F';

const DAY = 24 * 60 * 60_000;

type AvatarProps = { name: string | null; seed: string | null; size?: number };

export function Avatar({ name, seed, size = 44 }: AvatarProps) {
  const { language } = useLocalization();
  const initial = Array.from((name ?? BRAND.name[language]).trim())[0]?.toUpperCase() ?? '';
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={[
        styles.disc,
        { backgroundColor: name && seed ? COLORS[hash(seed) % COLORS.length] : HIDDEN, borderRadius: size / 2, height: size, width: size },
      ]}
    >
      <T kind="name" size={Math.round(size * 0.46)} tone="white" align="center" maxFontSizeMultiplier={1}>
        {initial}
      </T>
    </View>
  );
}

/** Who shared it and how fresh it is: the ring empties over a day. */
export function FreshRing({ name, seed, sharedAt, nowMs, size = 46 }: AvatarProps & { sharedAt: number; nowMs: number }) {
  const theme = useTheme();
  const c = useCopy();
  const { direction } = useLocalization();
  const around = 2 * Math.PI * 21;
  const left = Math.max(0, 1 - (nowMs - sharedAt) / DAY);

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={name ?? c('common.member')} style={{ height: size, width: size }}>
      <Svg width={size} height={size} viewBox="0 0 46 46" fill="none">
        <Circle cx={23} cy={23} r={21} stroke={theme.line} strokeWidth={2.5} />
        {left > 0 ? (
          <G transform={direction === 'rtl' ? 'matrix(0 -1 -1 0 46 46)' : 'rotate(-90 23 23)'}>
            <Circle
              cx={23}
              cy={23}
              r={21}
              stroke={theme.accent}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeDasharray={`${Math.max(0.03, left) * around} ${around}`}
            />
          </G>
        ) : null}
      </Svg>
      <View style={styles.inside}>
        <Avatar name={name} seed={seed} size={Math.round(size * 0.74)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  disc: { alignItems: 'center', justifyContent: 'center' },
  inside: { alignItems: 'center', bottom: 0, end: 0, justifyContent: 'center', position: 'absolute', start: 0, top: 0 },
});
