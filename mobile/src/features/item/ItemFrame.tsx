import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import type { RootNavigation } from '../../navigation/types';
import { publicItemId } from '../../shared';
import { Button, IconButton, TextButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { ShutShell } from '../../ui/Mark';
import { Notice } from '../../ui/Notice';
import { Column, Frame, useGoBack } from '../../ui/Page';
import { CardBone, Centre, RowBones } from '../../ui/States';
import { useLayout, useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import type { ItemView } from '../discovery/discoveryRepository';
import { getItemTitle } from '../discovery/itemText';
import { Scene } from '../discovery/Scene';
import { SaveButton } from '../saved/SaveButton';
import { useItemActions, type ItemState } from './useItem';

/** Everything an item page shows before there is an item, and when there will not be one. */
export function ItemWaiting({ state }: { state: ItemState }) {
  const c = useCopy();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavigation>();

  return (
    <Frame>
      <Column width={720} style={[styles.waiting, { paddingTop: insets.top + 12 }]}>
        <IconButton icon="back" label={c('common.back')} onPress={goBack} />
        {state.status === 'loading' ? (
          <View style={styles.bones}>
            <CardBone height={260} />
            <RowBones label={c('common.loading')} />
          </View>
        ) : state.status === 'offline' ? (
          <Centre picture={<ShutShell />} title={c('feed.unreachable')} body={c('feed.unreachableHint')}>
            <Button label={c('common.tryAgain')} onPress={state.retry} />
          </Centre>
        ) : (
          <Centre picture={<ShutShell />} title={c('item.gone')} body={c('item.goneHint')}>
            <Button label={c('item.goneAction')} onPress={() => navigation.navigate('Main', { screen: 'Explore' })} />
          </Centre>
        )}
      </Column>
    </Frame>
  );
}

/** Any address the app does not know. */
export function NotFoundScreen() {
  const navigation = useNavigation<RootNavigation>();
  const c = useCopy();
  const title = c('item.gone');
  React.useEffect(() => navigation.setOptions({ title }), [navigation, title]);
  return <ItemWaiting state={GONE} />;
}

const GONE: ItemState = { status: 'gone', item: null, isStale: false, retry: () => undefined };

type ItemFrameProps = React.PropsWithChildren<{
  item: ItemView;
  isStale: boolean;
  isFaded?: boolean;
  /** Beside the picture on wide windows, under it on phones. */
  intro: React.ReactNode;
  /** The one or two main things to do. At the bottom on phones, under the intro on wide windows. */
  actions: React.ReactNode;
}>;

/** The page of a place or an event: a picture that fills the top, and what to do always in reach. */
export function ItemFrame({ item, isStale, isFaded, intro, actions, children }: ItemFrameProps) {
  const c = useCopy();
  const { language } = useLocalization();
  const { isWide, width } = useLayout();
  const insets = useSafeAreaInsets();
  const goBack = useGoBack();
  const { share } = useItemActions(item);
  const id = publicItemId(item.kind, item.itemId);
  const title = getItemTitle(item, language);
  const notice = isStale ? (
    <Notice tone="time" icon="offline">
      {c('feed.offlineNow')}
    </Notice>
  ) : null;

  if (isWide) {
    return (
      <Frame>
        <Column style={styles.wide}>
          <TextButton label={c('common.back')} icon="back" tone="ink" onPress={goBack} style={styles.wideBack} />
          {notice}
          <View style={styles.wideTop}>
            <Scene id={item.itemId} categoryId={item.categoryId} imageUrl={item.imageUrl} isWhole isFirst isFaded={isFaded} style={styles.widePicture} />
            <View style={styles.wideIntro}>
              {intro}
              <View style={styles.wideActions}>
                {actions}
                <Button label={c('item.share')} icon="share" tone="quiet" full={false} onPress={() => void share()} />
              </View>
            </View>
          </View>
          {children}
        </Column>
      </Frame>
    );
  }

  const height = insets.top + Math.round(width * (item.kind === 'event' ? 0.72 : 0.83));
  return (
    <Frame pictureHeight={height} footer={actions}>
      <View>
        <Scene id={item.itemId} categoryId={item.categoryId} imageUrl={item.imageUrl} isWhole isFirst isFaded={isFaded} style={{ height }} />
        <View style={[styles.over, { top: insets.top + 9 }]}>
          <IconButton icon="back" label={c('common.back')} look="float" onPress={goBack} />
          <View style={styles.overEnd}>
            <IconButton icon="share" label={c('item.share')} look="float" onPress={() => void share()} />
            <SaveButton itemId={id} name={title} />
          </View>
        </View>
      </View>
      <View style={styles.body}>
        {notice}
        {intro}
        {children}
      </View>
    </Frame>
  );
}

/** "Checked": the one sign of trust, for places an editor visited and organizers we know. */
export function Seal({ children }: { children: string }) {
  const theme = useTheme();
  return (
    <View style={styles.seal}>
      <View style={[styles.sealDisc, { backgroundColor: theme.sidra }]}>
        <Icon name="check" size={13} tone="ground" weight={3} />
      </View>
      <T kind="label" tone="sidra" style={styles.sealText}>
        {children}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  waiting: { flexGrow: 1, gap: 14 },
  bones: { gap: 20, paddingTop: 8 },
  over: { end: 16, flexDirection: 'row', justifyContent: 'space-between', position: 'absolute', start: 16 },
  overEnd: { flexDirection: 'row', gap: 10 },
  body: { gap: 28, paddingBottom: 28, paddingHorizontal: 20, paddingTop: 22 },
  wide: { gap: 10, paddingBottom: 80, paddingTop: 24 },
  wideBack: { alignSelf: 'flex-start' },
  wideTop: { alignItems: 'center', flexDirection: 'row', gap: 64 },
  widePicture: { borderRadius: 32, flex: 1.45, height: 560 },
  wideIntro: { flex: 1, gap: 20, minWidth: 0 },
  wideActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 8 },
  seal: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  sealDisc: { alignItems: 'center', borderRadius: 10, height: 20, justifyContent: 'center', width: 20 },
  sealText: { flexShrink: 1 },
});
