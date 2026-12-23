import React from 'react';
import { StyleSheet, View } from 'react-native';
import { getFocusedRouteNameFromRoute, type NavigationState } from '@react-navigation/native';

import { useAuth } from '../context/AuthContext';
import { useLocalization } from '../context/LocalizationContext';
import { useUnreadCount } from '../features/account/useInbox';
import { Avatar } from '../features/people/Avatar';
import { sayCount, useCopy } from '../i18n/copy';
import { BRAND } from '../shared';
import { Brand } from '../ui/Mark';
import { Button, IconButton, TextButton } from '../ui/Button';
import { Press } from '../ui/Press';
import { useTheme } from '../ui/theme';
import { T } from '../ui/T';
import { PATHS } from './linking';
import { HerePearls, TABS } from './TabBar';
import type { MainTabParamList, RootNavigation, RootStackParamList } from './types';

/** These fill the whole window and bring their own way out. */
const WITHOUT_BAR: ReadonlySet<string> = new Set<keyof RootStackParamList>(['Landing', 'Login', 'Register']);
const LINKS = ['Home', 'Explore', 'Post'] as const;

function getCurrentTab(state: NavigationState): keyof MainTabParamList | null {
  const route = state.routes[state.index];
  if (route.name === 'Main') {
    return (getFocusedRouteNameFromRoute(route) ?? 'Home') as keyof MainTabParamList;
  }
  return route.name === 'Place' || route.name === 'Update' || route.name === 'Event' ? 'Explore' : null;
}

export function showsTopBar(state: NavigationState) {
  return !WITHOUT_BAR.has(state.routes[state.index].name);
}

/** The bar on top of wide windows. It stays put while pages change below it. */
export function TopBar({ state, navigation }: { state: NavigationState; navigation: Pick<RootNavigation, 'navigate'> }) {
  const theme = useTheme();
  const c = useCopy();
  const { user, account } = useAuth();
  const { language, setLanguagePreference } = useLocalization();
  const unread = useUnreadCount();
  const current = getCurrentTab(state);
  const go = (screen: keyof MainTabParamList) => navigation.navigate('Main', { screen });
  const other = language === 'ar' ? ({ id: 'en', name: 'English' } as const) : ({ id: 'ar', name: 'العربية' } as const);

  return (
    <View style={[styles.bar, { backgroundColor: theme.ground, borderBottomColor: theme.line }]}>
      <View style={styles.inner}>
        <Press accessibilityLabel={`${BRAND.name[language]}, ${c('nav.home')}`} to={PATHS.home} onPress={() => go('Home')}>
          <Brand size={38} />
        </Press>
        <View accessibilityLabel={c('nav.main')} role="navigation" style={styles.links}>
          {LINKS.map((name) => {
            const isOn = name === current;
            return (
              <Press key={name} to={TABS[name].path} onPress={() => go(name)} aria-current={isOn ? 'page' : undefined} style={styles.link}>
                <View style={styles.pearls}>
                  <HerePearls isOn={isOn} />
                </View>
                <T kind="label" size={16} tone={isOn ? 'ink' : 'ink3'}>
                  {c(TABS[name].label)}
                </T>
              </Press>
            );
          })}
        </View>
        <View style={styles.end}>
          <TextButton label={other.name} icon="globe" tone="ink" onPress={() => void setLanguagePreference(other.id)} style={styles.language} />
          {user ? (
            <>
              <IconButton
                icon="bell"
                label={unread > 0 ? sayCount('newNotifications', unread, language) : c('inbox.title')}
                dot={unread > 0}
                to={PATHS.profile}
                onPress={() => go('Profile')}
              />
              <Press
                accessibilityLabel={c('nav.yourProfile', { name: account?.username ?? '' })}
                to={PATHS.profile}
                onPress={() => go('Profile')}
                style={styles.round}
              >
                <Avatar name={account?.username ?? null} seed={user.id} />
              </Press>
            </>
          ) : (
            <Button label={c('auth.signIn')} tone="quiet" full={false} height={44} to={PATHS.signIn} onPress={() => navigation.navigate('Login')} />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderBottomWidth: 1 },
  inner: { alignItems: 'center', alignSelf: 'center', flexDirection: 'row', gap: 32, maxWidth: 1392, minHeight: 76, paddingHorizontal: 24, width: '100%' },
  links: { flexDirection: 'row', gap: 4 },
  link: { justifyContent: 'center', minHeight: 52, paddingHorizontal: 16 },
  pearls: { alignItems: 'center', end: 0, position: 'absolute', start: 0, top: 5 },
  end: { alignItems: 'center', flexDirection: 'row', gap: 10, marginStart: 'auto' },
  language: { paddingHorizontal: 14 },
  round: { borderRadius: 22 },
});
