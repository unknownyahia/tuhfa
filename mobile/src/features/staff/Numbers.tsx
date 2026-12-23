import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import { sayCount, useCopy } from '../../i18n/copy';
import { formatShare } from '../../i18n/format';
import { getUsage } from '../../services/analyticsService';
import { checkGoal, formatDate, GOALS, msToWallTime, shareOf, sumUsage, wallTimeToMs, WANTED_IDS, type GoalId, type UsageSummary } from '../../shared';
import { Icon } from '../../ui/Icon';
import { Press } from '../../ui/Press';
import { SectionTitle } from '../../ui/SectionTitle';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { Lines } from '../about/ReportNumbers';
import { Crashes } from './Crashes';

const DAYS = 14;
const DAY_MS = 24 * 60 * 60_000;

/** Today and the days before it, oldest first, by the calendar in Qatar. */
function lastDays(): string[] {
  const nowMs = Date.now();
  return Array.from({ length: DAYS }, (_, index) => msToWallTime(nowMs - (DAYS - 1 - index) * DAY_MS).date);
}

/** Whether people come, and whether they find something. Counted by the backend in `usage`. */
export function Numbers() {
  const c = useCopy();
  const [summary, setSummary] = React.useState<UsageSummary | null>(null);

  React.useEffect(() => {
    const days = lastDays();
    getUsage(days[0])
      .then((shards) => setSummary(sumUsage(shards, days)))
      .catch(() => undefined);
  }, []);

  if (!summary) {
    return null;
  }
  return (
    <View style={styles.stack}>
      <View>
        <SectionTitle>{c('numbers.title')}</SectionTitle>
        <T tone="ink3">{c('numbers.hint')}</T>
      </View>
      {summary.total.visit > 0 ? <Visits summary={summary} /> : <T tone="ink2">{c('numbers.none')}</T>}
      <Crashes />
    </View>
  );
}

function Visits({ summary }: { summary: UsageSummary }) {
  const c = useCopy();
  const { total, by, visitsBy } = summary;
  const { language, platform } = visitsBy;
  const part = (count: number) => formatShare(count / total.visit);

  return (
    <>
      <EachDay days={summary.days} total={total.visit} />
      <T kind="caption" tone="ink3">
        {c('numbers.who', { ar: part(language.ar), en: part(language.en), web: part(platform.web), ios: part(platform.ios), android: part(platform.android) })}
      </T>
      <View style={styles.block}>
        <T kind="label" heading={3}>
          {c('numbers.led')}
        </T>
        <Meter label={c('numbers.results')} count={total.results} of={total.visit} />
        <Meter label={c('numbers.opened')} count={total.opened} of={total.visit} />
        <Meter label={c('numbers.acted')} count={total.acted} of={total.visit} />
      </View>
      <View>
        <T kind="label" heading={3} style={styles.subtitle}>
          {c('numbers.rates')}
        </T>
        <Goal label={c('numbers.rate.acted')} id="acted" counts={total} />
        <Goal label={c('numbers.rate.nothing.ar')} id="foundNothing" counts={by.ar} />
        <Goal label={c('numbers.rate.nothing.en')} id="foundNothing" counts={by.en} />
        <Rate label={c('numbers.rate.guessed')} count={total.guessed} of={total.searched} />
        <Goal label={c('numbers.rate.slow')} id="slow" counts={total} />
        <Goal label={c('numbers.rate.crashed')} id="crashed" counts={total} digits={1} isLast />
      </View>
      <Wanted counts={total} />
    </>
  );
}

/** What people looked for and we do not have, the most wanted first. */
function Wanted({ counts }: { counts: UsageSummary['total'] }) {
  const c = useCopy();
  const { language } = useLocalization();
  const found = WANTED_IDS.map((id) => ({ id, count: counts[`want_${id}`] }))
    .filter(({ count }) => count > 0)
    .sort((left, right) => right.count - left.count)
    .slice(0, 5);
  if (found.length === 0) {
    return null;
  }
  return (
    <View>
      <T kind="label" heading={3}>
        {c('numbers.wanted')}
      </T>
      <Lines rows={found.map(({ id, count }) => ({ key: id, label: c(`want.${id}`), value: sayCount('times', count, language) }))} />
    </View>
  );
}

/** A column for each day. Pointing at one, or pressing it, reads it out above. */
function EachDay({ days, total }: { days: UsageSummary['days']; total: number }) {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const [chosen, setChosen] = React.useState<string | null>(null);
  const most = Math.max(...days.map(({ visits }) => visits), 1);
  const nameOf = (day: string) => formatDate(wallTimeToMs({ date: day, time: '12:00' }) ?? 0, language);
  const shown = days.find(({ day }) => day === chosen);

  return (
    <View>
      <View accessibilityLiveRegion="polite" style={styles.readout}>
        <T kind="title" size={34}>
          {sayCount('visits', shown?.visits ?? total, language)}
        </T>
        <T tone="ink3">{shown ? nameOf(shown.day) : c('numbers.each')}</T>
      </View>
      <View style={[styles.columns, { borderBottomColor: theme.line }]}>
        {days.map(({ day, visits }) => (
          <Press
            key={day}
            accessibilityLabel={`${nameOf(day)}: ${sayCount('visits', visits, language)}`}
            onPress={() => setChosen(day === chosen ? null : day)}
            onHoverIn={() => setChosen(day)}
            onHoverOut={() => setChosen(null)}
            style={styles.slot}
          >
            <View style={[styles.column, { backgroundColor: theme.sea, height: `${(visits / most) * 100}%`, opacity: chosen === null || chosen === day ? 1 : 0.45 }]} />
          </Press>
        ))}
      </View>
      <View style={styles.ends}>
        <T kind="caption" tone="ink3">
          {nameOf(days[0].day)}
        </T>
        <T kind="caption" tone="ink3">
          {nameOf(days[days.length - 1].day)}
        </T>
      </View>
    </View>
  );
}

/** How many visits got this far. */
function Meter({ label, count, of }: { label: string; count: number; of: number }) {
  const theme = useTheme();
  return (
    <View accessible accessibilityLabel={`${label}: ${count}`} style={styles.meter}>
      <View style={styles.meterWords}>
        <T style={styles.grow}>{label}</T>
        <T kind="strong">{count}</T>
      </View>
      <View style={[styles.track, { backgroundColor: theme.seaSoft }]}>
        <View style={[styles.fill, { backgroundColor: theme.sea, width: `${Math.min(100, (count / of) * 100)}%` }]} />
      </View>
    </View>
  );
}

/** A share we have a goal for. It is marked only when it is surely worse, and not by chance. */
function Goal({ label, id, counts, digits = 0, isLast }: { label: string; id: GoalId; counts: UsageSummary['total']; digits?: number; isLast?: boolean }) {
  const c = useCopy();
  const goal = GOALS[id];
  const hint = 'atLeast' in goal ? c('numbers.goalLeast', { goal: formatShare(goal.atLeast) }) : c('numbers.goalMost', { goal: formatShare(goal.atMost) });
  return <Rate label={label} count={counts[goal.count]} of={counts[goal.of]} goal={hint} isBad={checkGoal(id, counts)?.isBad} digits={digits} isLast={isLast} />;
}

type RateProps = { label: string; count: number; of: number; goal?: string; isBad?: boolean; digits?: number; isLast?: boolean };

/** A share, with how sure it is. A small number of visits gets no percentage at all. */
function Rate({ label, count, of, goal, isBad = false, digits = 0, isLast = false }: RateProps) {
  const theme = useTheme();
  const c = useCopy();
  const rate = shareOf(count, of);
  return (
    <View style={[styles.rate, isLast ? null : { borderBottomColor: theme.line, borderBottomWidth: 1 }]}>
      <View style={styles.grow}>
        <T>{label}</T>
        <T kind="caption" tone="ink3">
          {[goal, rate ? c('numbers.range', { low: formatShare(rate.low, digits), high: formatShare(rate.high, digits) }) : c('numbers.tooFew', { count, of })].filter(Boolean).join(' ')}
        </T>
        {isBad ? (
          <View style={styles.missed}>
            <Icon name="warning" size={17} tone="danger" />
            <T kind="caption" tone="danger">
              {c('numbers.missed')}
            </T>
          </View>
        ) : null}
      </View>
      {rate ? (
        <T kind="title" size={24} dir="ltr">
          {formatShare(rate.share, digits)}
        </T>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 22 },
  block: { gap: 12 },
  subtitle: { marginBottom: 2 },
  grow: { flex: 1, minWidth: 0 },
  readout: { gap: 0, marginBottom: 12 },
  columns: { borderBottomWidth: 1, flexDirection: 'row', height: 112 },
  slot: { alignItems: 'center', flex: 1, justifyContent: 'flex-end' },
  column: { borderTopLeftRadius: 4, borderTopRightRadius: 4, maxWidth: 24, width: '68%' },
  ends: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 6 },
  meter: { gap: 6 },
  meterWords: { alignItems: 'baseline', flexDirection: 'row', gap: 12 },
  track: { borderRadius: 4, height: 8, overflow: 'hidden' },
  fill: { borderRadius: 4, height: 8 },
  missed: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  rate: { alignItems: 'center', flexDirection: 'row', gap: 16, minHeight: 60, paddingVertical: 8 },
});
