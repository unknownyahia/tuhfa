import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { formatDistance } from '../../i18n/format';
import type { RootNavigation, RootStackParamList } from '../../navigation/types';
import { formatPastDate, getQualities, publicItemId, type QualityId } from '../../shared';
import { Button, IconButton, TextButton } from '../../ui/Button';
import type { IconName } from '../../ui/icons';
import { Icon } from '../../ui/Icon';
import { EmptyShell } from '../../ui/Mark';
import { SectionTitle } from '../../ui/SectionTitle';
import { useLayout, useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { useNow } from '../../utils/useNow';
import { UpdateRow } from '../discovery/cards';
import { observePlaceUpdates, type ItemView } from '../discovery/discoveryRepository';
import { getArea, getItemBody, joinWords } from '../discovery/itemText';
import { Names } from '../discovery/Names';
import { useDeviceLocation } from '../discovery/useDeviceLocation';
import { SmallMap } from '../map/SmallMap';
import { useBlockedIds } from '../people/useBlockedIds';
import { useSaved } from '../saved/SavedContext';
import { ItemFrame, ItemWaiting, Seal } from './ItemFrame';
import { ReportSheet } from './ReportSheet';
import { useItem, useItemActions } from './useItem';

const QUALITY_ICON: Record<QualityId, IconName> = {
  quiet: 'quiet',
  wifi: 'wifi',
  power: 'plug',
  sunset: 'sunset',
  late: 'late',
  tea: 'tea',
  sea: 'sea',
  sports: 'sports',
};

export function PlaceScreen() {
  const { params } = useRoute<RouteProp<RootStackParamList, 'Place'>>();
  const state = useItem('place', params.id);
  return state.item ? <Place key={params.id} item={state.item} isStale={state.isStale} /> : <ItemWaiting state={state} />;
}

function Place({ item, isStale }: { item: ItemView; isStale: boolean }) {
  const c = useCopy();
  const { language } = useLocalization();
  const { isWide } = useLayout();
  const { origin } = useDeviceLocation();
  const navigation = useNavigation<RootNavigation>();
  const { set, toggle } = useSaved();
  const { openDirections } = useItemActions(item);
  const nowMs = useNow();
  const [isReporting, setIsReporting] = React.useState(false);
  const id = publicItemId('place', item.itemId);
  const body = getItemBody(item, language);
  const share = () => navigation.navigate('Main', { screen: 'Post', params: { placeId: item.itemId } });

  const intro = (
    <View style={styles.intro}>
      <Names en={item.title} ar={item.titleAr} size={isWide ? 42 : 29} isTitle />
      <T size={isWide ? 16 : 15} tone="ink3">
        {joinWords([c(`category.${item.categoryId}`), getArea(item, language), formatDistance(item.point, origin, language)], language)}
      </T>
      {body ? (
        <T kind="lead" size={isWide ? 19 : 17} tone="ink2" dir="own">
          {body}
        </T>
      ) : null}
      {item.verified ? <Seal>{c('place.checked', { date: formatPastDate(item.activityAt, nowMs, language) })}</Seal> : null}
    </View>
  );

  const actions = isWide ? (
    <>
      <Button label={c('item.directions')} icon="directions" full={false} onPress={openDirections} />
      <Button label={c(set.has(id) ? 'item.unsave' : 'item.save')} icon="save" tone="quiet" full={false} onPress={() => toggle(id)} />
    </>
  ) : (
    <View style={styles.actions}>
      <Button label={c('item.directions')} icon="directions" onPress={openDirections} style={styles.grow} />
      <IconButton icon="post" label={c('place.shareFrom')} size={52} onPress={share} />
    </View>
  );

  const map = <SmallMap point={item.point} categoryId={item.categoryId} isApproximate={item.precision === 'area'} height={isWide ? 340 : 148} style={{ borderRadius: isWide ? 28 : 20 }} />;
  const latest = <Latest placeId={item.itemId} onShare={share} />;
  const report = (
    <>
      <TextButton label={c('place.report')} icon="flag" tone="ink3" onPress={() => setIsReporting(true)} style={styles.report} />
      <ReportSheet target={{ targetType: 'place', targetId: item.itemId }} isOpen={isReporting} onClose={() => setIsReporting(false)} />
    </>
  );

  return (
    <ItemFrame item={item} isStale={isStale} intro={intro} actions={actions}>
      {isWide ? (
        <View style={styles.wideRest}>
          <View style={styles.wideMap}>
            <SectionTitle>{c('place.where')}</SectionTitle>
            {map}
            <GoodFor item={item} />
          </View>
          <View style={styles.wideLatest}>
            {latest}
            {report}
          </View>
        </View>
      ) : (
        <>
          <GoodFor item={item} />
          {map}
          {latest}
          {report}
        </>
      )}
    </ItemFrame>
  );
}

function GoodFor({ item }: { item: ItemView }) {
  const theme = useTheme();
  const c = useCopy();
  const qualities = getQualities(item.searchTokens).slice(0, 4);
  if (qualities.length === 0) {
    return null;
  }
  return (
    <View accessibilityLabel={c('quality.title')} role="list" style={styles.qualities}>
      {qualities.map((quality) => (
        <View key={quality} accessible role="listitem" style={styles.quality}>
          <View style={[styles.qualityDisc, { backgroundColor: theme.seaSoft }]}>
            <Icon name={QUALITY_ICON[quality]} size={26} tone="sea" />
          </View>
          <T kind="label" align="center">
            {c(`quality.${quality}`)}
          </T>
        </View>
      ))}
    </View>
  );
}

function Latest({ placeId, onShare }: { placeId: string; onShare: () => void }) {
  const theme = useTheme();
  const c = useCopy();
  const nowMs = useNow();
  const blocked = useBlockedIds();
  const [updates, setUpdates] = React.useState<ItemView[] | null>(null);
  React.useEffect(() => observePlaceUpdates(placeId, setUpdates, () => setUpdates([])), [placeId]);
  const shown = (updates ?? []).filter((item) => !item.authorId || !blocked.has(item.authorId));

  if (updates === null) {
    return null;
  }
  return (
    <View>
      <SectionTitle action={shown.length > 0 ? c('place.addYours') : undefined} onAction={onShare}>
        {c('place.latest')}
      </SectionTitle>
      {shown.map((item, index) => (
        <UpdateRow key={item.itemId} item={item} nowMs={nowMs} isLast={index === shown.length - 1} hidesPlace />
      ))}
      {shown.length === 0 ? (
        <View style={[styles.none, { backgroundColor: theme.shell }]}>
          <EmptyShell size={84} />
          <T kind="lead">{c('place.noNews')}</T>
          <Button label={c('home.share')} tone="line" full={false} height={48} onPress={onShare} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 14 },
  actions: { flexDirection: 'row', gap: 10 },
  grow: { flex: 1 },
  qualities: { flexDirection: 'row', gap: 12 },
  quality: { alignItems: 'center', flex: 1, gap: 8 },
  qualityDisc: { alignItems: 'center', borderRadius: 28, height: 56, justifyContent: 'center', width: 56 },
  report: { alignSelf: 'flex-start' },
  none: { alignItems: 'flex-start', borderRadius: 28, gap: 14, marginTop: 14, padding: 26 },
  wideRest: { flexDirection: 'row', gap: 64, paddingTop: 54 },
  wideMap: { flex: 1.45, gap: 24, minWidth: 0 },
  wideLatest: { flex: 1, gap: 20, minWidth: 0 },
});
