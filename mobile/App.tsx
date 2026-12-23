import React from 'react';
import { DarkTheme, DefaultTheme, NavigationContainer, type Theme } from '@react-navigation/native';
import { LogBox } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from './src/context/AuthContext';
import { LocalizationProvider, useLocalization } from './src/context/LocalizationContext';
import { DemoBar } from './src/demo/DemoBar';
import { PublicConfigProvider } from './src/features/config/PublicConfigContext';
import { useVisits } from './src/features/config/useVisits';
import { SavedProvider } from './src/features/saved/SavedContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { linking } from './src/navigation/linking';
import { navigationRef } from './src/navigation/navigationRef';
import { BRAND } from './src/shared';
import { CrashGuard } from './src/ui/CrashGuard';
import { DirectionRoot } from './src/ui/DirectionRoot';
import { MessageHost } from './src/ui/messages';
import { useTheme, type Palette } from './src/ui/theme';

LogBox.ignoreLogs([
  'The app is running using the Legacy Architecture. The Legacy Architecture is deprecated',
]);

/** Only what the navigator draws by itself: the space behind a page while it slides in. */
function getNavigationTheme(theme: Palette): Theme {
  const base = theme.isNight ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      background: theme.ground,
      border: theme.line,
      card: theme.ground,
      primary: theme.accent,
      text: theme.ink,
    },
  };
}

function Shell() {
  const theme = useTheme();
  const { direction, language } = useLocalization();
  const navigationTheme = React.useMemo(() => getNavigationTheme(theme), [theme]);
  useVisits();

  return (
    <DirectionRoot direction={direction}>
      <DemoBar />
      <NavigationContainer
        ref={navigationRef}
        theme={navigationTheme}
        linking={linking}
        documentTitle={{
          formatter: (options) => [options?.title, BRAND.name[language]].filter(Boolean).join(' | '),
        }}
        direction={direction}
      >
        <CrashGuard>
          <AppNavigator />
        </CrashGuard>
      </NavigationContainer>
      <MessageHost />
    </DirectionRoot>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <LocalizationProvider>
          <PublicConfigProvider>
            <SavedProvider>
              <Shell />
            </SavedProvider>
          </PublicConfigProvider>
        </LocalizationProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
