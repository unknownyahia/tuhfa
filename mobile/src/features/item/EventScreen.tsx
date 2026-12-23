import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { explorePath } from '../../navigation/linking';
import type { RootNavigation, RootStackParamList } from '../../navigation/types';
import { describeEventTime, formatDate, formatPastDate, getDayTile, isToday, publicItemId } from '../../shared';
import { Button, TextButton } from '../../ui/Button';
import { Notice } from '../../ui/Notice';
import { useLayout, useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { useNow } from '../../utils/useNow';
import type { ItemView } from '../discovery/discoveryRepository';
import { getItemBody, joinWords } from '../discovery/itemText';
import { Names } from '../discovery/Names';
import { SmallMap } from '../map/SmallMap';
import { Avatar } from '../people/Avatar';
import { useSaved } from '../saved/SavedContext';
import { ItemFrame, ItemWaiting, Seal } from './ItemFrame';
import { PlaceLink } from './PlaceLink';
import { ReportSheet } from './ReportSheet';
import { useItem, useItemActions } from './useItem';

const DAY = 24 * 60 * 60_000;

export function EventScreen() {
  const { params } = useRoute<RouteProp<RootStackParamList, 'Event'>>();
  const state = useItem('event', params.id);
  return state.item ? <Event key={params.id} item={state.item} isStale={state.isStale} /> : <ItemWaiting state={state} />;
}

function Event({ item, isStale }: { item: ItemView; isStale: boolean }) {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const { isWide } = useLayout();
  const nowMs = useNow();
  const navigation = useNavigation<RootNavigation>();
  const { set, toggle } = useSaved();
  const { openDirections, openWebsite } = useItemActions(item);
  const [isReporting, setIsReporting] = React.useState(false);

  const id = publicItemId('event', item.itemId);
  const isSaved = set.has(id);
  const startsAt = item.startsAt ?? 0;
  const endsAt = item.endsAt ?? 0;
  const isCancelled = item.eventStatus === 'cancelled';
  const isOver = !isCancelled && endsAt <= nowMs;
  const isOff = isCancelled || isOver;
  const tile = getDayTile(startsAt, language);
  const when = describeEventTime({ startsAt, endsAt }, nowMs, language);
  // The tile already says "Thu 24", so the day is only repeated when it says more: "Tonight", "Now".
  const isClose = startsAt < nowMs || isToday(startsAt, nowMs) || isToday(startsAt, nowMs + DAY);
  const body = getItemBody(item, language);

  const intro = (
    <View style={styles.intro}>
      {isCancelled ? (
        <Notice tone="bad" icon="close">
          {c('event.cancelled')}
        </Notice>
      ) : null}
      {isOver ? <Notice tone="time">{c('event.over')}</Notice> : null}
      {item.changedAt !== null && !isOff ? <Notice tone="time">{c('event.moved', { date: formatPastDate(item.changedAt, nowMs, language) })}</Notice> : null}
      <View style={styles.when}>
        <View style={[styles.tile, { backgroundColor: theme.karakSoft }]}>
          <T kind="label" size={14} tone="karak" align="center" maxFontSizeMultiplier={1.2}>
            {tile.weekday}
          </T>
          <T kind="title" size={34} tone="karak" align="center" dir="ltr" maxFontSizeMultiplier={1.2} style={styles.tileDay}>
            {tile.day}
          </T>
        </View>
        <View style={styles.grow}>
          <T kind="heading" size={20} style={isCancelled ? styles.struck : null}>
            {isOver ? formatDate(startsAt, language) : joinWords([isClose ? when.day : null, when.time], language)}
          </T>
          <T tone="ink3">{c('event.qatarTime', { date: formatDate(startsAt, language) })}</T>
        </View>
      </View>
      <View style={isOff ? styles.off : null}>
        <Names en={item.title} ar={item.titleAr} size={isWide ? 40 : 27} isTitle />
      </View>
      {body ? (
        <T kind="lead" size={isWide ? 19 : 17} tone="ink2" dir="own">
          {body}
        </T>
      ) : null}
      <PlaceLink item={item} />
      {item.organizerName ? (
        <View style={styles.line}>
          <Avatar name={item.organizerName} seed={item.organizationId} size={56} />
          <View style={styles.grow}>
            <T kind="strong" dir="name">
              {item.organizerName}
            </T>
            {item.verified ? <Seal>{c('event.verified')}</Seal> : <T tone="ink3">{c('event.organizer')}</T>}
          </View>
          {item.sponsored ? (
            <T kind="label" size={13} tone="ink3">
              {c('event.sponsored')}
            </T>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  const actions = isOff ? (
    <Button label={c('event.others')} full={!isWide} to={explorePath({ categoryId: 'events' })} onPress={() => navigation.navigate('Main', { screen: 'Explore', params: { categoryId: 'events' } })} />
  ) : isWide ? (
    <>
      <Button label={c(isSaved ? 'item.unsave' : 'item.save')} icon="save" tone={isSaved ? 'quiet' : 'primary'} full={false} onPress={() => toggle(id)} />
      <Button label={c('item.directions')} icon="directions" tone="quiet" full={false} onPress={openDirections} />
    </>
  ) : (
    <View style={styles.actions}>
      <Button label={c(isSaved ? 'item.unsave' : 'item.save')} icon="save" tone={isSaved ? 'quiet' : 'primary'} onPress={() => toggle(id)} style={styles.grow} />
      <Button label={c('item.directions')} icon="directions" tone="quiet" onPress={openDirections} style={styles.grow} />
    </View>
  );

  return (
    <ItemFrame item={item} isStale={isStale} isFaded={isOff} intro={intro} actions={actions}>
      <View style={isWide ? styles.wideRest : styles.rest}>
        <SmallMap point={item.point} categoryId={item.categoryId} isApproximate={item.precision === 'area'} height={isWide ? 320 : 148} style={{ borderRadius: isWide ? 28 : 20 }} />
        <View style={styles.links}>
          {item.linkUrl ? <TextButton label={c('item.website')} icon="external" tone="sea" accessibilityRole="link" onPress={openWebsite} /> : null}
          <TextButton label={c('place.report')} icon="flag" tone="ink3" onPress={() => setIsReporting(true)} />
        </View>
      </View>
      <ReportSheet target={{ targetType: 'event', targetId: item.itemId }} isOpen={isReporting} onClose={() => setIsReporting(false)} />
    </ItemFrame>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 18 },
  when: { alignItems: 'center', flexDirection: 'row', gap: 16 },
  tile: { alignItems: 'center', borderRadius: 20, justifyContent: 'center', minHeight: 84, minWidth: 76, paddingHorizontal: 8 },
  tileDay: { lineHeight: 38 },
  struck: { textDecorationLine: 'line-through' },
  off: { opacity: 0.75 },
  line: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  grow: { flex: 1, minWidth: 0 },
  actions: { flexDirection: 'row', gap: 10 },
  rest: { gap: 16 },
  wideRest: { gap: 20, paddingTop: 54 },
  links: { alignItems: 'flex-start' },
});
