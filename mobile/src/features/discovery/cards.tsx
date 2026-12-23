import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { formatAgo, formatDistance } from '../../i18n/format';
import { itemPath } from '../../navigation/linking';
import { openItem, type RootNavigation } from '../../navigation/types';
import { describeEventTime, formatClock, getDayTile, publicItemId, type Point } from '../../shared';
import { Press } from '../../ui/Press';
import { radius, useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { FreshRing } from '../people/Avatar';
import { SaveButton } from '../saved/SaveButton';
import type { ItemView } from './discoveryRepository';
import { getArea, getItemBody, getItemPlace, getItemTitle, joinWords } from './itemText';
import { Names } from './Names';
import { Photo } from './Photo';
import { Scene } from './Scene';

/** How a place, an update and an event look in lists. Each opens its own page. */

function useOpen(item: ItemView) {
  const navigation = useNavigation<RootNavigation>();
  return {
    to: itemPath(item.kind, item.itemId),
    onPress: () => openItem(navigation, publicItemId(item.kind, item.itemId)),
  };
}

const eventColors = { ink: '#FFFFFF', time: '#FFD27A', quiet: '#C6D8D6', back: '#0A2430' };

type UpdateRowProps = { item: ItemView; nowMs: number; isLast?: boolean; hidesPlace?: boolean };

/** What someone saw, in the language they wrote it in. */
export function UpdateRow({ item, nowMs, isLast = false, hidesPlace = false }: UpdateRowProps) {
  const theme = useTheme();
  const { language } = useLocalization();
  const open = useOpen(item);

  return (
    <Press {...open} style={[styles.update, isLast ? null : { borderBottomColor: theme.line, borderBottomWidth: 1 }]}>
      <FreshRing name={item.authorName} seed={item.authorId} sharedAt={item.activityAt} nowMs={nowMs} />
      <View style={styles.words}>
        <T kind="name" dir="own">
          {item.title}
        </T>
        {item.body ? (
          <T tone="ink2" dir="own" numberOfLines={3}>
            {item.body}
          </T>
        ) : null}
        <View style={styles.small}>
          <T kind="caption" tone="ink3" style={styles.grow}>
            {hidesPlace ? '' : getItemPlace(item, language)}
          </T>
          <T kind="caption" tone="ink3">
            {formatAgo(item.activityAt, nowMs, language)}
          </T>
        </View>
      </View>
      {item.imageUrl ? <Photo url={item.imageUrl} ratio={item.imageRatio} style={styles.updatePhoto} /> : null}
    </Press>
  );
}

type PlaceCardProps = {
  item: ItemView;
  origin: Point | null;
  /** Height of the picture. */
  height: number;
  size?: number;
  /** Adds the line about it, for lists where there is room to read. */
  showsBody?: boolean;
  corner?: number;
  style?: StyleProp<ViewStyle>;
};

export function PlaceCard({ item, origin, height, size, showsBody = false, corner = radius.md, style }: PlaceCardProps) {
  const { language } = useLocalization();
  const c = useCopy();
  const open = useOpen(item);
  const kindAndArea = joinWords([showsBody ? null : c(`category.${item.categoryId}`), getArea(item, language)], language);

  return (
    <View style={style}>
      <Press {...open} style={styles.card}>
        <Scene id={item.itemId} categoryId={item.categoryId} imageUrl={item.imageUrl} style={{ borderRadius: corner, height }} />
        <View style={styles.cardWords}>
          <Names en={item.title} ar={item.titleAr} size={size} />
          {showsBody && getItemBody(item, language) ? (
            <T tone="ink2" dir="own" numberOfLines={3}>
              {getItemBody(item, language)}
            </T>
          ) : null}
          <View style={styles.small}>
            <T kind="caption" tone="ink3" style={styles.grow}>
              {kindAndArea}
            </T>
            <T kind="caption" tone="ink3">
              {formatDistance(item.point, origin, language)}
            </T>
          </View>
        </View>
      </Press>
      <SaveButton itemId={publicItemId('place', item.itemId)} name={getItemTitle(item, language)} style={styles.save} />
    </View>
  );
}

type WideRowProps = { item: ItemView; origin: Point | null; isSelected: boolean; onHover?: () => void };

/** A place or an event beside the map on a wide window. */
export function WideRow({ item, origin, isSelected, onHover }: WideRowProps) {
  const theme = useTheme();
  const { language } = useLocalization();
  const c = useCopy();
  const open = useOpen(item);
  const time = item.startsAt !== null && item.endsAt !== null ? describeEventTime({ startsAt: item.startsAt, endsAt: item.endsAt }, Date.now(), language) : null;

  return (
    <Press {...open} onHoverIn={onHover} onFocus={onHover} style={[styles.wide, isSelected ? { backgroundColor: theme.shell } : null]}>
      <Scene id={item.itemId} categoryId={item.categoryId} imageUrl={item.imageUrl} style={styles.widePicture} />
      <View style={styles.wideWords}>
        <Names en={item.title} ar={item.titleAr} size={19} />
        {time ? (
          <T kind="label" tone="karak">
            {joinWords([time.day, time.time], language)}
          </T>
        ) : null}
        <T kind="body" size={16} tone="ink2" dir="own" numberOfLines={2}>
          {getItemBody(item, language)}
        </T>
        <View style={[styles.small, styles.bottom]}>
          <T kind="caption" size={14} tone="ink3" style={styles.grow}>
            {joinWords([c(`category.${item.categoryId}`), getItemPlace(item, language), item.sponsored ? c('event.sponsored') : null], language)}
          </T>
          <T kind="caption" size={14} tone="ink3">
            {formatDistance(item.point, origin, language)}
          </T>
        </View>
      </View>
    </Press>
  );
}

/** The next thing to go to, with its scene. */
export function EventFeature({ item, nowMs, height = 236, style }: { item: ItemView; nowMs: number; height?: number; style?: StyleProp<ViewStyle> }) {
  const { language } = useLocalization();
  const c = useCopy();
  const open = useOpen(item);
  const when = describeEventTime({ startsAt: item.startsAt ?? 0, endsAt: item.endsAt ?? 0 }, nowMs, language);

  return (
    <Press {...open} style={[styles.feature, { backgroundColor: eventColors.back }, style]}>
      <Scene id={item.itemId} categoryId={item.categoryId} imageUrl={item.imageUrl} isWhole style={{ height }} />
      <View style={styles.featureWords}>
        <T kind="strong" size={15} style={{ color: eventColors.time }}>
          {joinWords([when.day, when.time], language)}
        </T>
        <T kind="heading" dir="name" tone="white">
          {getItemTitle(item, language)}
        </T>
        <T style={{ color: eventColors.quiet }}>
          {joinWords([getItemPlace(item, language), item.sponsored ? c('event.sponsored') : null], language)}
        </T>
      </View>
    </Press>
  );
}

type EventRowProps = { item: ItemView; isLast?: boolean };

/** One line of the week. The date is the picture. */
export function EventRow({ item, isLast = false }: EventRowProps) {
  const theme = useTheme();
  const { language } = useLocalization();
  const c = useCopy();
  const open = useOpen(item);
  const tile = getDayTile(item.startsAt ?? 0, language);

  return (
    <Press {...open} style={[styles.event, isLast ? null : { borderBottomColor: theme.line, borderBottomWidth: 1 }]}>
      <DayTile weekday={tile.weekday} day={tile.day} />
      <View style={styles.words}>
        <T kind="name" dir="name">
          {getItemTitle(item, language)}
        </T>
        <T kind="caption" tone="ink3">
          {joinWords([formatClock(item.startsAt ?? 0, language), item.placeName ? item.placeName[language] || item.placeName.en : getArea(item, language)], language)}
        </T>
        {item.sponsored ? (
          <T kind="caption" tone="ink3" style={styles.sponsored}>
            {c('event.sponsored')}
          </T>
        ) : null}
      </View>
      <Scene id={item.itemId} categoryId={item.categoryId} imageUrl={item.imageUrl} style={styles.eventPicture} />
    </Press>
  );
}

export function DayTile({ weekday, day }: { weekday: string; day: string }) {
  return (
    <View style={styles.tile}>
      <T kind="label" size={13} tone="karak" align="center" maxFontSizeMultiplier={1.2}>
        {weekday}
      </T>
      <T kind="title" size={30} align="center" dir="ltr" maxFontSizeMultiplier={1.2} style={styles.day}>
        {day}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  update: { flexDirection: 'row', gap: 14, paddingVertical: 16 },
  updatePhoto: { borderRadius: 16, height: 84, width: 84 },
  words: { flex: 1, gap: 3, minWidth: 0 },
  small: { columnGap: 12, flexDirection: 'row', justifyContent: 'space-between' },
  grow: { flex: 1, minWidth: 0 },
  card: { gap: 12 },
  cardWords: { gap: 2 },
  save: { end: 10, position: 'absolute', top: 10 },
  wide: { borderRadius: 26, flexDirection: 'row', gap: 18, padding: 14 },
  widePicture: { borderRadius: 18, height: 148, width: 148 },
  wideWords: { flex: 1, gap: 4, minWidth: 0, paddingVertical: 4 },
  bottom: { marginTop: 'auto' },
  feature: { borderRadius: radius.lg, overflow: 'hidden' },
  featureWords: { gap: 4, paddingBottom: 18, paddingHorizontal: 18, paddingTop: 14 },
  event: { alignItems: 'center', flexDirection: 'row', gap: 16, paddingVertical: 14 },
  sponsored: { opacity: 0.95 },
  eventPicture: { borderRadius: 16, height: 64, width: 64 },
  tile: { alignItems: 'center', width: 62 },
  day: { lineHeight: 32 },
});
