import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLocalization } from '../context/LocalizationContext';
import { useCopy } from '../i18n/copy';
import { DirectionRoot } from './DirectionRoot';
import { IconButton } from './Button';
import { radius, useLayout, useTheme } from './theme';
import { H } from './T';

type SheetProps = React.PropsWithChildren<{ title: string; isOpen: boolean; onClose: () => void }>;

/** Rises from the bottom on a phone, sits in the middle of a wide window. */
export function Sheet({ title, isOpen, onClose, children }: SheetProps) {
  const theme = useTheme();
  const c = useCopy();
  const { isWide, height } = useLayout();
  const insets = useSafeAreaInsets();
  const { direction } = useLocalization();
  const panel = React.useRef<View>(null);

  // In browsers the library makes the dialog and has no way to pass on its name.
  React.useEffect(() => {
    if (Platform.OS === 'web' && isOpen) {
      (panel.current as unknown as HTMLElement | null)?.closest('[role=dialog]')?.setAttribute('aria-label', title);
    }
  }, [isOpen, title]);

  return (
    <Modal visible={isOpen} transparent animationType={isWide ? 'fade' : 'slide'} onRequestClose={onClose} statusBarTranslucent>
      <DirectionRoot direction={direction}>
        <KeyboardAvoidingView
          behavior="padding"
          style={[styles.frame, isWide ? styles.middle : styles.bottom, { backgroundColor: theme.scrim }]}
        >
          <Pressable accessible={false} importantForAccessibility="no" tabIndex={-1} onPress={onClose} style={StyleSheet.absoluteFill} />
          <View
            ref={panel}
            accessibilityViewIsModal
            style={[
              styles.panel,
              // Below the clock, also when the keyboard takes half of the room: the panel gives way, and its list scrolls.
              isWide ? styles.dialog : [styles.sheet, { marginTop: insets.top + 12 }],
              { backgroundColor: theme.ground, maxHeight: height * 0.9, paddingBottom: isWide ? 26 : Math.max(insets.bottom, 20) },
            ]}
          >
            <View style={styles.head}>
              <H size={25} style={styles.title}>
                {title}
              </H>
              <IconButton icon="close" label={c('common.close')} onPress={onClose} />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
              {children}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </DirectionRoot>
    </Modal>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  bottom: { justifyContent: 'flex-end' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  panel: { flexShrink: 1, paddingTop: 24 },
  sheet: { borderTopEndRadius: radius.xl, borderTopStartRadius: radius.xl },
  dialog: { borderRadius: radius.xl, marginVertical: 12, maxWidth: 480, width: '92%' },
  head: { alignItems: 'center', flexDirection: 'row', gap: 12, justifyContent: 'space-between', paddingHorizontal: 20 },
  title: { flex: 1 },
  content: { gap: 18, paddingHorizontal: 20, paddingTop: 16 },
});
