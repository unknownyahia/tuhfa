import React from 'react';
import { StyleSheet, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { env } from '../config/env';
import { useAuth } from '../context/AuthContext';
import { useLocalization } from '../context/LocalizationContext';
import { OutdatedScreen } from '../features/about/OutdatedScreen';
import { usePublicConfig } from '../features/config/PublicConfigContext';
import { useCopy } from '../i18n/copy';
import { isOlderRelease } from '../shared';
import { CrashGuard } from '../ui/CrashGuard';
import { Splash } from '../ui/States';
import { useLayout, useTheme } from '../ui/theme';
import { MainTabs } from './MainTabs';
import {
  BlockedScreen,
  DeleteAccountScreen,
  DetailsScreen,
  EventScreen,
  HelpScreen,
  HowItWorksScreen,
  LandingScreen,
  LoginScreen,
  NotFoundScreen,
  OrganizerScreen,
  PlaceScreen,
  RegisterScreen,
  SettingsScreen,
  StaffScreen,
  UpdateScreen,
} from './screens';
import { showsTopBar, TopBar } from './TopBar';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Visitors and members share one stack, so signing in returns to the page that asked for it.
 * Browsers start on the landing page, phones on Home.
 */
export function AppNavigator() {
  const { isInitializing } = useAuth();
  const { direction } = useLocalization();
  const theme = useTheme();
  const { isWide } = useLayout();
  const { oldestRelease } = usePublicConfig();
  const c = useCopy();

  if (oldestRelease && isOlderRelease(env.release, oldestRelease)) {
    return <OutdatedScreen />;
  }
  if (isInitializing) {
    return <Splash />;
  }

  return (
    <Stack.Navigator
      initialRouteName={LandingScreen ? 'Landing' : 'Main'}
      layout={({ children, state, navigation }) => (
        <View style={styles.fill}>
          {isWide && showsTopBar(state) ? <TopBar state={state} navigation={navigation} /> : null}
          <View style={styles.fill}>{children}</View>
        </View>
      )}
      screenLayout={({ children }) => <CrashGuard>{children}</CrashGuard>}
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.ground, direction } }}
    >
      {LandingScreen ? <Stack.Screen name="Landing" component={LandingScreen} options={{ title: '' }} /> : null}
      <Stack.Screen name="Main" component={MainTabs} />
      <Stack.Screen name="Place" component={PlaceScreen} />
      <Stack.Screen name="Update" component={UpdateScreen} />
      <Stack.Screen name="Event" component={EventScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: c('settings.title') }} />
      <Stack.Screen name="Details" component={DetailsScreen} options={{ title: c('settings.details') }} />
      <Stack.Screen name="Blocked" component={BlockedScreen} options={{ title: c('settings.blocked') }} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} options={{ title: c('settings.delete') }} />
      <Stack.Screen name="Help" component={HelpScreen} options={{ title: c('settings.help') }} />
      <Stack.Screen name="HowItWorks" component={HowItWorksScreen} options={{ title: c('settings.how') }} />
      <Stack.Screen name="Organizer" component={OrganizerScreen} options={{ title: c('organizer.yourEvents') }} />
      <Stack.Screen name="Staff" component={StaffScreen} options={{ title: c('staff.title') }} />
      <Stack.Screen name="Login" component={LoginScreen} options={{ title: c('auth.signIn') }} />
      <Stack.Screen name="Register" component={RegisterScreen} options={{ title: c('auth.create') }} />
      <Stack.Screen name="NotFound" component={NotFoundScreen} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
