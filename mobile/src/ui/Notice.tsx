import React from 'react';
import { StyleSheet, View } from 'react-native';

import type { IconName } from './icons';
import { Icon } from './Icon';
import { useTheme } from './theme';
import { T } from './T';

export type NoticeTone = 'good' | 'time' | 'bad' | 'place';

const LOOK = {
  good: { icon: 'check', ink: 'sidra', back: 'sidraSoft' },
  time: { icon: 'clock', ink: 'karak', back: 'karakSoft' },
  bad: { icon: 'warning', ink: 'danger', back: 'dangerSoft' },
  place: { icon: 'info', ink: 'sea', back: 'seaSoft' },
} as const satisfies Record<NoticeTone, { icon: IconName; ink: string; back: string }>;

/** One line about what just happened. Screen readers speak it as soon as it appears. */
export function Notice({ tone, icon, children }: { tone: NoticeTone; icon?: IconName; children: string }) {
  const theme = useTheme();
  const look = LOOK[tone];
  return (
    <View
      accessible
      accessibilityLiveRegion={tone === 'bad' ? 'assertive' : 'polite'}
      accessibilityRole={tone === 'bad' ? 'alert' : undefined}
      style={[styles.notice, { backgroundColor: theme[look.back] }]}
    >
      <Icon name={icon ?? look.icon} size={22} tone={look.ink} />
      <T kind="label" tone={look.ink} style={styles.text}>
        {children}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { borderRadius: 16, flexDirection: 'row', gap: 11, paddingHorizontal: 16, paddingVertical: 14 },
  text: { flex: 1 },
});
