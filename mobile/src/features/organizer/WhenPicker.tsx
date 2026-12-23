import React from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { describeEventTime, formatClock, formatDate, getDayTile, msToWallTime, wallTimeToMs } from '../../shared';
import { TextButton } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { RadioList } from '../../ui/Choice';
import { Icon } from '../../ui/Icon';
import { Press } from '../../ui/Press';
import { Sheet } from '../../ui/Sheet';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { getEventTimes, type EventForm } from './useEventForm';

const DAY = 24 * 60 * 60_000;
const DAYS_AHEAD = 120;
const STEP_MINUTES = 30;

type When = Pick<EventForm, 'startDay' | 'startTime' | 'endDay' | 'endTime'>;
type WhenPickerProps = { value: When; onChange: (part: Partial<When>) => void };

const TIMES = Array.from({ length: (24 * 60) / STEP_MINUTES }, (_, index) => {
  const minutes = index * STEP_MINUTES;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
});

const atNoon = (day: string) => wallTimeToMs({ date: day, time: '12:00' }) ?? 0;

/** Days as tiles and times as a list: nothing to type, no format to know, the same in both languages. */
export function WhenPicker({ value, onChange }: WhenPickerProps) {
  const c = useCopy();
  const { language } = useLocalization();
  const [open, setOpen] = React.useState<'startTime' | 'endTime' | null>(null);
  const clock = (time: string) => formatClock(wallTimeToMs({ date: value.startDay, time }) ?? 0, language);
  const times = getEventTimes(value);
  const summary = times ? describeEventTime(times, Date.now(), language) : null;

  return (
    <View style={styles.stack}>
      <Days label={c('organizer.day')} from={msToWallTime(Date.now()).date} value={value.startDay} onChange={(startDay) => onChange({ startDay, endDay: value.endDay && value.endDay < startDay ? startDay : value.endDay })} />
      {value.endDay ? <Days label={c('organizer.lastDay')} from={value.startDay} value={value.endDay} onChange={(endDay) => onChange({ endDay })} /> : null}
      <TextButton
        label={c(value.endDay ? 'organizer.oneDay' : 'organizer.severalDays')}
        icon="calendar"
        tone="sea"
        onPress={() => onChange({ endDay: value.endDay ? null : value.startDay })}
        style={styles.toggle}
      />
      <View style={styles.times}>
        {(['startTime', 'endTime'] as const).map((field) => {
          const label = c(field === 'startTime' ? 'organizer.starts' : 'organizer.ends');
          return (
            <View key={field} style={styles.time}>
              <T kind="label">{label}</T>
              <Chip label={clock(value[field])} icon="clock" end="open" accessibilityLabel={`${label}: ${clock(value[field])}`} onPress={() => setOpen(field)} />
              <Sheet title={label} isOpen={open === field} onClose={() => setOpen(null)}>
                <RadioList
                  label={label}
                  options={TIMES.map((id) => ({ id, label: clock(id) }))}
                  value={value[field]}
                  onChange={(time) => {
                    onChange({ [field]: time });
                    setOpen(null);
                  }}
                />
              </Sheet>
            </View>
          );
        })}
      </View>
      {summary ? (
        <View style={styles.summary}>
          <Icon name="clock" size={18} tone="karak" />
          <T kind="caption" tone="karak" accessibilityLiveRegion="polite" style={styles.summaryText}>
            {c('event.qatarTime', { date: `${summary.day}${c('common.listComma')}${summary.time}` })}
          </T>
        </View>
      ) : null}
    </View>
  );
}

function Days({ label, from, value, onChange }: { label: string; from: string; value: string; onChange: (day: string) => void }) {
  const theme = useTheme();
  const { language } = useLocalization();
  const days = React.useMemo(() => Array.from({ length: DAYS_AHEAD }, (_, index) => msToWallTime(atNoon(from) + index * DAY).date), [from]);

  return (
    <View style={styles.days}>
      <T kind="label">{label}</T>
      <FlatList
        horizontal
        data={days}
        keyExtractor={(day) => day}
        initialNumToRender={12}
        showsHorizontalScrollIndicator={false}
        extraData={value}
        style={styles.row}
        contentContainerStyle={styles.tiles}
        renderItem={({ item: day }) => {
          const isOn = day === value;
          const tile = getDayTile(atNoon(day), language);
          return (
            <Press
              accessibilityRole="radio"
              accessibilityLabel={`${tile.weekday} ${formatDate(atNoon(day), language)}`}
              accessibilityState={{ checked: isOn }}
              onPress={() => onChange(day)}
              style={[styles.tile, { backgroundColor: isOn ? theme.karak : theme.karakSoft }]}
            >
              <T kind="label" size={12} tone={isOn ? 'ground' : 'karak'} align="center" maxFontSizeMultiplier={1.2} numberOfLines={1}>
                {tile.weekday}
              </T>
              <T kind="title" size={24} tone={isOn ? 'ground' : 'karak'} align="center" dir="ltr" maxFontSizeMultiplier={1.2} style={styles.day}>
                {tile.day}
              </T>
              <T kind="caption" size={11} tone={isOn ? 'ground' : 'karak'} align="center" maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.month}>
                {formatDate(atNoon(day), language).replace(/^\d+ /, '').slice(0, language === 'en' ? 3 : 8)}
              </T>
            </Press>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexGrow: 0 },
  stack: { gap: 12 },
  days: { gap: 8 },
  tiles: { gap: 8 },
  tile: { alignItems: 'center', borderRadius: 18, justifyContent: 'center', minHeight: 78, paddingHorizontal: 4, width: 66 },
  day: { lineHeight: 28 },
  month: { lineHeight: 15 },
  toggle: { alignSelf: 'flex-start' },
  times: { flexDirection: 'row', gap: 12 },
  time: { alignItems: 'flex-start', flex: 1, gap: 8 },
  summary: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  summaryText: { flex: 1 },
});
