import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '../src/context/AuthContext';
import { useLocalization } from '../src/context/LocalizationContext';
import { useCopy, type CopyKey } from '../src/i18n/copy';
import { navigationRef } from '../src/navigation/navigationRef';
import { loginUser, logoutUser } from '../src/services/authService';
import { Press } from '../src/ui/Press';
import { T } from '../src/ui/T';
import { useLayout, useTheme } from '../src/ui/theme';
import { speak } from './town';

/** The people of scripts/fixtures/local-sample.json who see the most different pages. */
const ROLES: readonly { label: CopyKey; email: string | null; open: () => void }[] = [
  { label: 'demo.guest', email: null, open: () => navigationRef.navigate('Main', { screen: 'Home' }) },
  { label: 'demo.member', email: 'member@example.test', open: () => navigationRef.navigate('Main', { screen: 'Post' }) },
  { label: 'demo.organizer', email: 'organizer@example.test', open: () => navigationRef.navigate('Organizer') },
  { label: 'demo.staff', email: 'admin@example.test', open: () => navigationRef.navigate('Staff') },
];

/** One touch to be somebody else. Whoever opens the demo from a CV will not make an account first. */
export function DemoBar() {
  const theme = useTheme();
  const c = useCopy();
  const { isWide } = useLayout();
  const { isInitializing, user } = useAuth();
  const { language } = useLocalization();
  const [isBusy, setIsBusy] = React.useState(false);

  const become = async ({ email, open }: (typeof ROLES)[number]) => {
    setIsBusy(true);
    await logoutUser();
    if (email) {
      await speak(email, language);
      await loginUser({ email, password: 'local-only' });
    }
    setIsBusy(false);
    open();
  };

  return (
    <View style={[styles.bar, { backgroundColor: theme.shell, borderBottomColor: theme.line }]}>
      <T kind="strong" size={13}>
        {c('demo.name')}
      </T>
      {isWide ? (
        <T kind="caption" tone="ink3">
          {c('demo.about')}
        </T>
      ) : null}
      <View accessibilityLabel={c('demo.as')} accessibilityRole="radiogroup" style={styles.roles}>
        {ROLES.map((role) => {
          const isOn = !isInitializing && (user?.email ?? null) === role.email;
          return (
            <Press
              key={role.label}
              disabled={isBusy}
              hitSlop={8}
              accessibilityLabel={c(role.label)}
              accessibilityRole="radio"
              accessibilityState={{ checked: isOn }}
              onPress={() => void become(role)}
              style={[styles.role, isOn ? { backgroundColor: theme.ink } : null]}
            >
              <T kind="label" size={13} tone={isOn ? 'ground' : 'ink2'} numberOfLines={1}>
                {c(role.label)}
              </T>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { alignItems: 'center', borderBottomWidth: 1, flexDirection: 'row', gap: 10, minHeight: 44, paddingHorizontal: 14, paddingVertical: 6 },
  roles: { flexDirection: 'row', flexGrow: 1, gap: 2, justifyContent: 'flex-end' },
  role: { borderRadius: 14, justifyContent: 'center', minHeight: 28, paddingHorizontal: 10 },
});
