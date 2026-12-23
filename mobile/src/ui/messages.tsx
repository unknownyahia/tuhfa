import React from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from './Button';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { floating, useLayout, useTheme } from './theme';
import { T } from './T';

/**
 * Short messages and questions that any code can ask for: `toast('Saved.')`, `await confirm(...)`.
 * `MessageHost` sits once at the root of the app and draws them.
 */

type Toast = { id: number; text: string; tone: 'good' | 'bad' };
type Question = { title: string; body?: string; confirm: string; cancel: string };
type Asked = Question & { answer: (yes: boolean) => void };

const TOAST_MS = 4200;

let showToast: ((toast: Toast) => void) | null = null;
let askQuestion: ((question: Asked) => void) | null = null;
let count = 0;

export function toast(text: string, tone: Toast['tone'] = 'good') {
  showToast?.({ id: (count += 1), text, tone });
  if (Platform.OS === 'ios') {
    // Android and browsers speak live regions, iOS does not.
    AccessibilityInfo.announceForAccessibility(text);
  }
}

/** Asks before something that cannot be undone. */
export function confirm(question: Question): Promise<boolean> {
  return new Promise((resolve) => {
    if (askQuestion) {
      askQuestion({ ...question, answer: resolve });
    } else {
      resolve(false);
    }
  });
}

export function MessageHost() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { isWide } = useLayout();
  const [current, setCurrent] = React.useState<Toast | null>(null);
  const [asked, setAsked] = React.useState<Asked | null>(null);

  React.useEffect(() => {
    showToast = setCurrent;
    askQuestion = setAsked;
    return () => {
      showToast = null;
      askQuestion = null;
    };
  }, []);

  React.useEffect(() => {
    if (!current) {
      return undefined;
    }
    const timer = setTimeout(() => setCurrent(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [current]);

  const answer = (yes: boolean) => {
    asked?.answer(yes);
    setAsked(null);
  };

  return (
    <>
      <View pointerEvents="none" style={[styles.place, { bottom: insets.bottom + (isWide ? 32 : 100) }]}>
        <View accessibilityLiveRegion="polite" style={styles.live}>
          {current ? (
            <View style={[styles.toast, floating(theme), { backgroundColor: theme.isNight ? theme.float : theme.ink }]}>
              <Icon name={current.tone === 'good' ? 'check' : 'warning'} size={20} color={current.tone === 'good' ? '#8FE0B4' : '#FFB3AA'} weight={2.4} />
              <T kind="label" tone="white" style={styles.text}>
                {current.text}
              </T>
            </View>
          ) : null}
        </View>
      </View>
      <Sheet title={asked?.title ?? ''} isOpen={asked !== null} onClose={() => answer(false)}>
        {asked?.body ? (
          <T kind="lead" tone="ink2">
            {asked.body}
          </T>
        ) : null}
        <View style={styles.answers}>
          <Button tone="danger" label={asked?.confirm ?? ''} onPress={() => answer(true)} />
          <Button tone="quiet" label={asked?.cancel ?? ''} onPress={() => answer(false)} />
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  place: { alignItems: 'center', end: 16, position: 'absolute', start: 16, zIndex: 50 },
  live: { maxWidth: 520 },
  toast: { alignItems: 'center', borderRadius: 26, flexDirection: 'row', gap: 10, minHeight: 52, paddingHorizontal: 20, paddingVertical: 12 },
  text: { flexShrink: 1 },
  answers: { gap: 10 },
});
