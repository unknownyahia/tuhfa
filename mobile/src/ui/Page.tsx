import React from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, type ViewStyle } from 'react-native';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCopy } from '../i18n/copy';
import type { RootNavigation } from '../navigation/types';
import { IconButton } from './Button';
import { StatusStyle } from './StatusStyle';
import { PAGE_MAX, space, useLayout, useTheme } from './theme';
import { T } from './T';

/** Back to where the person came from, or Home when they arrived through a link. */
export function useGoBack() {
  const navigation = useNavigation<RootNavigation>();
  return React.useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Main', { screen: 'Home' });
    }
  }, [navigation]);
}

/** How a scrolling page and the phone's keyboard get along. Browsers move pages by themselves, and must not close it. */
export const WITH_KEYBOARD = { keyboardShouldPersistTaps: 'handled', keyboardDismissMode: Platform.OS === 'web' ? 'none' : 'on-drag' } as const;

type Part = React.RefObject<React.ComponentRef<typeof View> | null>;
const Reveal = React.createContext<(part: Part) => void>(() => undefined);

/** Moves the page just as far as it takes to see a part of it, above the keyboard and the bar at the bottom. */
export const useReveal = () => React.useContext(Reveal);

type FrameProps = React.PropsWithChildren<{
  /** How far down the picture reaches that the page opens with. The phone's clock lies on it. */
  pictureHeight?: number;
  /** Stays at the bottom while the page scrolls: the one or two things to do here. */
  footer?: React.ReactNode;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}>;

/**
 * A scrolling screen with an optional bar at the bottom. Keeps both clear of the keyboard, and the phone's clock clear
 * of what scrolls past it.
 */
export function Frame({ pictureHeight = 0, footer, onRefresh, isRefreshing = false, contentStyle, children }: FrameProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // Inside the tabs, the tab bar already keeps clear of the phone's own bar.
  const isInTabs = React.useContext(BottomTabBarHeightContext) !== undefined;
  const [isPastPicture, setIsPastPicture] = React.useState(false);
  const isOnPicture = pictureHeight > 0 && !isPastPicture;
  const page = React.useRef<ScrollView>(null);
  const scrolled = React.useRef(0);

  const onScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrolled.current = nativeEvent.contentOffset.y;
    setIsPastPicture(pictureHeight > 0 && insets.top > 0 && scrolled.current > pictureHeight - insets.top);
  };

  const reveal = React.useCallback(
    (part: Part) => {
      // A frame later, when what has just been added has its size.
      requestAnimationFrame(() => {
        page.current?.getNativeScrollRef()?.measureInWindow((_x, top, _width, height) => {
          part.current?.measureInWindow((_partX, partTop, _partWidth, partHeight) => {
            const hidden = partTop + partHeight + space.md - (top + height);
            const room = partTop - space.md - (top + insets.top);
            if (Math.min(hidden, room) > 0) {
              page.current?.scrollTo({ y: scrolled.current + Math.min(hidden, room), animated: true });
            }
          });
        });
      });
    },
    [insets.top]
  );

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.fill, { backgroundColor: theme.ground }]}>
      <ScrollView
        ref={page}
        style={styles.fill}
        contentContainerStyle={[styles.scroll, contentStyle]}
        {...WITH_KEYBOARD}
        onScroll={onScroll}
        scrollEventThrottle={32}
        refreshControl={onRefresh && Platform.OS !== 'web' ? <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={theme.accent} colors={[theme.accent]} /> : undefined}
      >
        <Reveal.Provider value={reveal}>{children}</Reveal.Provider>
      </ScrollView>
      <StatusStyle onPicture={isOnPicture} />
      {isOnPicture ? null : <View pointerEvents="none" style={[styles.behindClock, { backgroundColor: theme.ground, height: insets.top }]} />}
      {footer ? (
        <View style={[styles.footer, { backgroundColor: theme.ground, borderTopColor: theme.line, paddingBottom: isInTabs ? 12 : Math.max(insets.bottom, 12) }]}>
          <View style={styles.footerInner}>{footer}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

/** The column every page sits in. */
export function Column({ width = PAGE_MAX, style, children }: React.PropsWithChildren<{ width?: number; style?: StyleProp<ViewStyle> }>) {
  const { gutter } = useLayout();
  return <View style={[styles.column, { maxWidth: width, paddingHorizontal: gutter }, style]}>{children}</View>;
}

type PageProps = FrameProps & {
  title: string;
  /** Buttons across from the way back. */
  actions?: React.ReactNode;
  width?: number;
};

/** A page with a way back and a title: settings and the pages behind it. */
export function Page({ title, actions, width = 640, children, ...frame }: PageProps) {
  const c = useCopy();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { isWide } = useLayout();

  return (
    <Frame {...frame}>
      <Column width={width} style={[styles.page, { paddingTop: insets.top + (isWide ? 28 : 12) }]}>
        <View style={styles.bar}>
          <IconButton icon="back" label={c('common.back')} onPress={goBack} style={styles.back} />
          {actions}
        </View>
        <T kind="page" heading={1}>
          {title}
        </T>
        <View style={styles.body}>{children}</View>
      </Column>
    </Frame>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flexGrow: 1 },
  behindClock: { end: 0, position: 'absolute', start: 0, top: 0 },
  footer: { borderTopWidth: 1, paddingHorizontal: space.xl, paddingTop: 12 },
  footerInner: { alignSelf: 'center', maxWidth: 640, width: '100%' },
  column: { alignSelf: 'center', width: '100%' },
  page: { flexGrow: 1, paddingBottom: 40 },
  bar: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  back: { marginStart: -4 },
  body: { flexGrow: 1, marginTop: 20 },
});
