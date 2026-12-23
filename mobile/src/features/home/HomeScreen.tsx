import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLocalization } from '../../context/LocalizationContext';
import { sayCount, useCopy } from '../../i18n/copy';
import { formatMoment } from '../../i18n/format';
import { explorePath, PATHS } from '../../navigation/linking';
import { openItem, type ExploreParams, type RootNavigation } from '../../navigation/types';
import { CATEGORY_IDS, daylightAt, isToday, publicItemId, type Daylight } from '../../shared';
import { Button, IconButton } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { Icon } from '../../ui/Icon';
import { Brand } from '../../ui/Mark';
import { Notice } from '../../ui/Notice';
import { Column, Frame } from '../../ui/Page';
import { Press } from '../../ui/Press';
import { SectionTitle } from '../../ui/SectionTitle';
import { Shelf } from '../../ui/Shelf';
import { CardBone, RowBones } from '../../ui/States';
import { floating, GLASS, useLayout, useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { useNow } from '../../utils/useNow';
import { useUnreadCount } from '../account/useInbox';
import { EventFeature, EventRow, PlaceCard, UpdateRow } from '../discovery/cards';
import type { ItemView } from '../discovery/discoveryRepository';
import { getItemTitle } from '../discovery/itemText';
import { NothingYet } from '../discovery/NothingYet';
import { Scene } from '../discovery/Scene';
import { useDiscoveryFeed } from '../discovery/useDiscoveryFeed';
import { useSavedItems } from '../saved/useSavedItems';
import { Bay } from './Bay';

const GREETING = { dawn: 'home.morning', day: 'home.today', dusk: 'home.tonight', night: 'home.tonight' } as const satisfies Record<Daylight, string>;

/** What is new, what is on, and where to go, for whatever light it is outside. */
export function HomeScreen() {
  const { isWide } = useLayout();
  const insets = useSafeAreaInsets();
  const { language } = useLocalization();
  const c = useCopy();
  const nowMs = useNow();
  const feed = useDiscoveryFeed({});
  const saved = useSavedItems(12);
  const navigation = useNavigation<RootNavigation>();
  const explore = (params: ExploreParams = {}) => navigation.navigate('Main', { screen: 'Explore', params });

  const updates = feed.items.filter((item) => item.kind === 'update').sort((a, b) => b.activityAt - a.activityAt);
  const places = feed.items.filter((item) => item.kind === 'place');
  const events = feed.items.filter((item) => item.kind === 'event');
  const savedPlaces = saved.items.filter((item) => item.kind === 'place');
  const isLoading = feed.status === 'loading';

  const issue =
    feed.staleSince !== null
      ? c('feed.offline', { time: formatMoment(feed.staleSince, nowMs, language) })
      : feed.status === 'offline' && feed.items.length > 0
        ? c('feed.offlineNow')
        : null;

  const fresh = <Fresh items={updates.slice(0, isWide ? 5 : 3)} isLoading={isLoading} nowMs={nowMs} />;
  const week = events.length > 0 ? <Week events={events} nowMs={nowMs} /> : null;
  const trips = <Trips items={places} isLoading={isLoading} origin={feed.origin} />;

  return (
    <Frame pictureHeight={isWide ? 0 : insets.top + BAY_HEIGHT} onRefresh={feed.retry} isRefreshing={isLoading}>
      <Hero light={daylightAt(nowMs)} />
      <Categories onChoose={(categoryId) => explore({ categoryId })} />
      {issue ? (
        <Column style={styles.issue}>
          <Notice tone="time" icon="offline">
            {issue}
          </Notice>
        </Column>
      ) : null}
      {feed.status === 'offline' && feed.items.length === 0 ? (
        <Column style={styles.unreachable}>
          <T kind="lead">{c('feed.unreachable')}</T>
          <T tone="ink2">{c('feed.unreachableHint')}</T>
          <Button label={c('common.tryAgain')} full={false} onPress={feed.retry} />
        </Column>
      ) : feed.status === 'ready' && feed.items.length === 0 ? (
        <NothingYet />
      ) : isWide ? (
        <Column style={styles.columns}>
          <View style={styles.main}>
            {trips}
            {week}
          </View>
          <View style={styles.side}>
            {fresh}
            <Button label={c('home.share')} tone="quiet" icon="post" to={PATHS.post} onPress={() => navigation.navigate('Main', { screen: 'Post' })} />
          </View>
        </Column>
      ) : (
        <View style={styles.stack}>
          <Column>{fresh}</Column>
          {week ? <Column>{week}</Column> : null}
          {trips}
          {savedPlaces.length > 0 ? <SavedPlaces items={savedPlaces} total={saved.total} /> : null}
        </View>
      )}
    </Frame>
  );
}

/** On phones, below the clock. The search box lies half over its lower edge. */
const BAY_HEIGHT = 357;

function Hero({ light }: { light: Daylight }) {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const { isWide, width } = useLayout();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavigation>();
  const unread = useUnreadCount();
  const search: ExploreParams = { focus: true };

  const pill = (
    <Press
      to={explorePath({})}
      onPress={() => navigation.navigate('Main', { screen: 'Explore', params: search })}
      style={[styles.pill, isWide ? styles.pillWide : null, floating(theme), { backgroundColor: theme.float }]}
    >
      <View style={styles.pillWords}>
        <T kind="label" size={isWide ? 18 : 16}>
          {c('home.searchExample')}
        </T>
        <T kind="caption" tone="ink3" style={isWide ? null : styles.tight}>
          {c('home.searchHint')}
        </T>
      </View>
      <View style={[styles.pillButton, { backgroundColor: theme.fill }]}>
        <Icon name="search" size={isWide ? 24 : 22} tone="white" weight={2} />
      </View>
    </Press>
  );

  if (isWide) {
    return (
      <View style={[styles.heroWide, { minHeight: Math.max(420, Math.round(width * 0.29)) }]}>
        <Bay light={light} isWide at={[50, 88]} style={StyleSheet.absoluteFill} />
        <Column style={styles.heroWideWords}>
          <T kind="display" heading={1} size={64} tone="white">
            {c(GREETING[light])}
          </T>
          {pill}
        </Column>
      </View>
    );
  }

  return (
    <View style={{ height: insets.top + BAY_HEIGHT + 32 }}>
      <Bay light={light} isWide={width >= 600} shade={0.5} style={[styles.bay, { height: insets.top + BAY_HEIGHT }]} />
      <View style={[styles.heroTop, { paddingTop: insets.top + 9 }]}>
        <Brand tone="white" />
        <IconButton
          icon="bell"
          label={unread > 0 ? sayCount('newNotifications', unread, language) : c('inbox.title')}
          look="plain"
          tone="white"
          to={PATHS.profile}
          onPress={() => navigation.navigate('Main', { screen: 'Profile' })}
          style={styles.bell}
        />
        {unread > 0 ? <View pointerEvents="none" style={[styles.unread, { top: insets.top + 17 }]} /> : null}
      </View>
      <View style={styles.greeting}>
        <T kind="display" heading={1} tone="white">
          {c(GREETING[light])}
        </T>
      </View>
      <View style={styles.pillPlace}>{pill}</View>
    </View>
  );
}

function Categories({ onChoose }: { onChoose: (categoryId: (typeof CATEGORY_IDS)[number]) => void }) {
  const c = useCopy();
  const { isWide } = useLayout();
  const chips = CATEGORY_IDS_BY_USE.map((id) => (
    <Chip key={id} icon={id} label={c(`category.${id}`)} to={explorePath({ categoryId: id })} onPress={() => onChoose(id)} />
  ));

  return isWide ? (
    <Column style={styles.categoriesWide}>{chips}</Column>
  ) : (
    <Shelf contentContainerStyle={styles.categories}>
      {chips}
    </Shelf>
  );
}

/** What people open a city guide for most, first. */
const CATEGORY_IDS_BY_USE = ['coffee', 'food', 'study', 'outdoors', 'fishing', 'camping', 'events', 'family', 'sights'] as const satisfies ReadonlyArray<(typeof CATEGORY_IDS)[number]>;

function Fresh({ items, isLoading, nowMs }: { items: ItemView[]; isLoading: boolean; nowMs: number }) {
  const c = useCopy();
  const navigation = useNavigation<RootNavigation>();
  const params: ExploreParams = { sort: 'recent' };

  return (
    <View>
      <SectionTitle
        action={items.length > 0 ? c('common.seeAll') : undefined}
        to={explorePath(params)}
        onAction={() => navigation.navigate('Main', { screen: 'Explore', params })}
      >
        {c('home.fresh')}
      </SectionTitle>
      {isLoading ? <RowBones count={3} label={c('home.freshLoading')} /> : null}
      {!isLoading && items.length === 0 ? (
        <T kind="lead" tone="ink2" style={styles.nothing}>
          {c('home.freshEmpty')}
        </T>
      ) : null}
      {items.map((item, index) => (
        <UpdateRow key={item.itemId} item={item} nowMs={nowMs} isLast={index === items.length - 1} />
      ))}
    </View>
  );
}

/** By the calendar, not by rank: the next one large, then the days that follow. */
function Week({ events, nowMs }: { events: ItemView[]; nowMs: number }) {
  const c = useCopy();
  const { isWide } = useLayout();
  const [first, ...next] = [...events].sort((a, b) => (a.startsAt ?? 0) - (b.startsAt ?? 0)).slice(0, 4);
  const isTonight = isToday(first.startsAt ?? 0, nowMs) || (first.startsAt ?? 0) < nowMs;

  return (
    <View>
      <SectionTitle>{c(isTonight ? 'home.tonightAndWeek' : 'home.comingUp')}</SectionTitle>
      <View style={isWide ? styles.weekWide : styles.week}>
        <EventFeature item={first} nowMs={nowMs} height={isWide ? 240 : 236} style={isWide ? styles.half : null} />
        {next.length > 0 ? (
          <View style={isWide ? styles.half : null}>
            {next.map((item, index) => (
              <EventRow key={item.itemId} item={item} isLast={index === next.length - 1} />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

function Trips({ items, isLoading, origin }: { items: ItemView[]; isLoading: boolean; origin: ReturnType<typeof useDiscoveryFeed>['origin'] }) {
  const c = useCopy();
  const { isWide } = useLayout();
  const navigation = useNavigation<RootNavigation>();
  if (!isLoading && items.length === 0) {
    return null;
  }
  const title = (
    <SectionTitle action={c('common.seeAll')} to={PATHS.explore} onAction={() => navigation.navigate('Main', { screen: 'Explore', params: {} })}>
      {c('home.places')}
    </SectionTitle>
  );

  if (isWide) {
    return (
      <View>
        {title}
        <View style={styles.grid}>
          {isLoading
            ? [1, 2, 3].map((key) => (
                <View key={key} style={styles.cell}>
                  <CardBone height={330} />
                </View>
              ))
            : items.slice(0, 3).map((item) => <PlaceCard key={item.itemId} item={item} origin={origin} height={330} size={18} corner={24} style={styles.cell} />)}
        </View>
      </View>
    );
  }

  return (
    <View>
      <Column>{title}</Column>
      <Shelf contentContainerStyle={styles.shelf}>
        {isLoading
          ? [1, 2].map((key) => (
              <View key={key} style={styles.card}>
                <CardBone height={292} />
              </View>
            ))
          : items.slice(0, 8).map((item) => <PlaceCard key={item.itemId} item={item} origin={origin} height={292} style={styles.card} />)}
      </Shelf>
    </View>
  );
}

function SavedPlaces({ items, total }: { items: ItemView[]; total: number }) {
  const c = useCopy();
  const { language } = useLocalization();
  const navigation = useNavigation<RootNavigation>();
  return (
    <View>
      <Column>
        <SectionTitle
          action={total > items.length ? c('common.seeAll') : undefined}
          to={PATHS.profile}
          onAction={() => navigation.navigate('Main', { screen: 'Profile' })}
        >
          {c('home.saved')}
        </SectionTitle>
      </Column>
      <Shelf contentContainerStyle={[styles.shelf, styles.savedShelf]}>
        {items.map((item) => (
          <Press key={item.itemId} onPress={() => openItem(navigation, publicItemId('place', item.itemId))} accessibilityRole="link" style={styles.savedPlace}>
            <Scene id={item.itemId} categoryId={item.categoryId} imageUrl={item.imageUrl} style={styles.savedPicture} />
            <T kind="label" size={13} align="center" numberOfLines={2}>
              {getItemTitle(item, language)}
            </T>
          </Press>
        ))}
      </Shelf>
    </View>
  );
}

const styles = StyleSheet.create({
  bay: { end: 0, position: 'absolute', start: 0, top: 0 },
  heroTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20 },
  bell: { backgroundColor: GLASS },
  unread: { backgroundColor: '#FFFFFF', borderColor: '#C2185B', borderRadius: 8, borderWidth: 3, end: 26, height: 16, position: 'absolute', width: 16 },
  greeting: { marginHorizontal: 20, marginTop: 22, maxWidth: 262 },
  pillPlace: { bottom: 0, end: 16, position: 'absolute', start: 16 },
  pill: { alignItems: 'center', borderRadius: 32, flexDirection: 'row', gap: 12, minHeight: 64, paddingEnd: 8, paddingStart: 22, paddingVertical: 8 },
  pillWide: { borderRadius: 36, maxWidth: 560, minHeight: 72, paddingEnd: 10, paddingStart: 28, width: '100%' },
  pillWords: { flex: 1, minWidth: 0 },
  tight: { lineHeight: 18 },
  pillButton: { alignItems: 'center', borderRadius: 26, height: 48, justifyContent: 'center', width: 48 },
  heroWide: { backgroundColor: '#0F424D', overflow: 'hidden' },
  heroWideWords: { gap: 28, paddingTop: 74 },
  categories: { gap: 8, paddingBottom: 4, paddingHorizontal: 16, paddingTop: 20 },
  categoriesWide: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 28 },
  issue: { paddingTop: 20 },
  unreachable: { gap: 8, paddingVertical: 48 },
  stack: { gap: 28, paddingBottom: 32, paddingTop: 24 },
  columns: { alignItems: 'flex-start', flexDirection: 'row', gap: 72, paddingBottom: 80, paddingTop: 52 },
  main: { flex: 1, gap: 60, minWidth: 0 },
  side: { flexShrink: 0, gap: 16, width: 360 },
  nothing: { paddingVertical: 20 },
  week: { gap: 6, paddingTop: 16 },
  weekWide: { flexDirection: 'row', gap: 36, paddingTop: 20 },
  half: { flex: 1, minWidth: 0 },
  shelf: { gap: 14, paddingBottom: 4, paddingHorizontal: 20, paddingTop: 16 },
  card: { width: 264 },
  grid: { flexDirection: 'row', gap: 22, paddingTop: 20 },
  cell: { flex: 1, minWidth: 0 },
  savedShelf: { gap: 18 },
  savedPlace: { alignItems: 'center', gap: 8, width: 88 },
  savedPicture: { borderRadius: 42, height: 84, width: 84 },
});
