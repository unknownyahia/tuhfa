import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../../context/AuthContext';
import { useCopy } from '../../i18n/copy';
import type { RootNavigation } from '../../navigation/types';
import { daylightAt } from '../../shared';
import { Button } from '../../ui/Button';
import { Brand } from '../../ui/Mark';
import { Frame } from '../../ui/Page';
import { useLayout, useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { useKeyboard } from '../../utils/useKeyboard';
import { Bay } from '../home/Bay';

type AuthFrameProps = React.PropsWithChildren<{
  title: string;
  /** The button that does it, and the way to the other form. */
  actions: React.ReactNode;
  /** Shorter bay, for the longer form. */
  isLong?: boolean;
}>;

/** Signing in and joining: the bay, one form, and always a way to look around without either. */
export function AuthFrame({ title, actions, isLong = false, children }: AuthFrameProps) {
  const theme = useTheme();
  const c = useCopy();
  const { isWide } = useLayout();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavigation>();
  const { isAuthenticated } = useAuth();
  const [light] = React.useState(() => daylightAt(Date.now()));
  // While someone types, the picture makes room. Else the page would scroll its name under the clock.
  const isShort = useKeyboard() || isLong;

  /** Back past both forms, to the page that asked for the sign-in. */
  const leave = React.useCallback(() => {
    const { routes } = navigation.getState();
    const before = routes.filter((route) => route.name !== 'Login' && route.name !== 'Register');
    if (before.length > 0) {
      navigation.pop(routes.length - before.length);
    } else {
      navigation.replace('Main');
    }
  }, [navigation]);

  // That page then finishes what was started, such as saving a place.
  React.useEffect(() => {
    if (isAuthenticated) {
      leave();
    }
  }, [isAuthenticated, leave]);

  const lookAround = <Button label={c('auth.lookAround')} tone="light" full={false} height={44} onPress={leave} />;
  const form = (
    <>
      <T kind="page" heading={1}>
        {title}
      </T>
      <View style={styles.fields}>{children}</View>
      <View style={styles.actions}>{actions}</View>
    </>
  );

  if (isWide) {
    return (
      <View style={[styles.split, { backgroundColor: theme.ground }]}>
        <View style={styles.half}>
          <Bay light={light} isWide at={[58, 90]} style={StyleSheet.absoluteFill} />
          <View style={styles.wideBrand}>
            <Brand size={44} tone="white" />
          </View>
        </View>
        <ScrollView style={styles.half} contentContainerStyle={styles.wideForm} keyboardShouldPersistTaps="handled">
          <View style={styles.wideColumn}>
            <View style={styles.wideLook}>{lookAround}</View>
            {form}
          </View>
        </ScrollView>
      </View>
    );
  }

  const height = insets.top + (isShort ? 140 : 283);
  return (
    <Frame pictureHeight={height}>
      <View>
        {/* The wide picture on phones too: here the sky behind the name, the button and the phone's own signs is calm. */}
        <Bay light={light} isWide at={isShort ? [50, 100] : [96, 100]} shade={isShort ? 0.55 : 0.3} style={{ height }} />
        <View style={[styles.top, { top: insets.top + 9 }]}>
          <Brand tone="white" />
          {lookAround}
        </View>
      </View>
      <View style={[styles.form, { paddingBottom: Math.max(insets.bottom, 20) }]}>{form}</View>
    </Frame>
  );
}

const styles = StyleSheet.create({
  // In two rows for people who read with large letters.
  top: { alignItems: 'center', end: 20, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', position: 'absolute', rowGap: 8, start: 20 },
  form: { flexGrow: 1, gap: 18, paddingHorizontal: 20, paddingTop: 26 },
  fields: { gap: 18 },
  actions: { gap: 10, marginTop: 'auto', paddingTop: 10 },
  split: { flex: 1, flexDirection: 'row' },
  half: { flex: 1 },
  wideBrand: { padding: 36 },
  wideForm: { alignItems: 'center', flexGrow: 1, justifyContent: 'center', padding: 40 },
  wideColumn: { gap: 22, maxWidth: 440, width: '100%' },
  wideLook: { alignItems: 'flex-start', marginBottom: 18 },
});
