import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { useCopy } from '../i18n/copy';
import { CrashGuard } from '../ui/CrashGuard';
import { ExploreScreen, HomeScreen, PostScreen, ProfileScreen } from './screens';
import { TabBar } from './TabBar';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabs() {
  const c = useCopy();
  return (
    <Tab.Navigator
      tabBar={(props) => <TabBar {...props} />}
      screenLayout={({ children }) => <CrashGuard>{children}</CrashGuard>}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: c('nav.home') }} />
      <Tab.Screen name="Explore" component={ExploreScreen} options={{ title: c('nav.explore') }} />
      <Tab.Screen name="Post" component={PostScreen} options={{ title: c('nav.post') }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: c('nav.profile') }} />
    </Tab.Navigator>
  );
}
