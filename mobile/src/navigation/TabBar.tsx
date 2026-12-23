import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCopy } from '../i18n/copy';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { useLayout, useTheme } from '../ui/theme';
import { T } from '../ui/T';
import { PATHS } from './linking';
import type { MainTabParamList } from './types';

export const TABS = {
  Home: { icon: 'home', label: 'nav.home', path: PATHS.home },
  Explore: { icon: 'explore', label: 'nav.explore', path: PATHS.explore },
  Post: { icon: 'post', label: 'nav.post', path: PATHS.post },
  Profile: { icon: 'person', label: 'nav.profile', path: PATHS.profile },
} as const satisfies Record<keyof MainTabParamList, object>;

/** The two pearls of the mark, over the place you are. */
export function HerePearls({ isOn }: { isOn: boolean }) {
  const theme = useTheme();
  const color = { backgroundColor: isOn ? theme.accent : 'transparent' };
  return (
    <View style={styles.pearls}>
      <View style={[styles.pearl, color]} />
      <View style={[styles.pearl, color]} />
    </View>
  );
}

/** Phones and narrow windows. Wide ones have the bar on top: TopBar.tsx. */
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const theme = useTheme();
  const c = useCopy();
  const insets = useSafeAreaInsets();
  const { isWide } = useLayout();

  if (isWide) {
    return null;
  }

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={c('nav.main')}
      style={[styles.bar, { backgroundColor: theme.ground, borderTopColor: theme.line, paddingBottom: Math.max(insets.bottom - 10, 8) }]}
    >
      {state.routes.map((route, index) => {
        const isOn = index === state.index;
        const tab = TABS[route.name as keyof typeof TABS];
        return (
          <Press
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={c(tab.label)}
            accessibilityState={{ selected: isOn }}
            to={tab.path}
            onPress={() => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!isOn && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }}
            style={styles.tab}
          >
            <HerePearls isOn={isOn} />
            <Icon name={tab.icon} size={26} tone={isOn ? 'ink' : 'ink3'} weight={isOn ? 2.2 : 1.75} />
            <T kind="label" size={12} tone={isOn ? 'ink' : 'ink3'} align="center" maxFontSizeMultiplier={1.3} numberOfLines={1}>
              {c(tab.label)}
            </T>
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: 1, flexDirection: 'row', paddingHorizontal: 8, paddingTop: 6 },
  tab: { alignItems: 'center', flex: 1, gap: 2, justifyContent: 'flex-end', minHeight: 52 },
  pearls: { flexDirection: 'row', gap: 4, height: 5 },
  pearl: { borderRadius: 3, height: 5, width: 5 },
});
