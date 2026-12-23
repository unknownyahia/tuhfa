import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { FAILURE_COPY, fill, sayCount, useCopy } from '../../i18n/copy';
import { asLtr, formatAgo } from '../../i18n/format';
import { getStaffStats } from '../../services/analyticsService';
import { observeOpenReports } from '../../services/moderationService';
import { msToWallTime } from '../../shared';
import type { StaffStats } from '../../types/analytics';
import type { ModerationReport } from '../../types/report';
import { Icon } from '../../ui/Icon';
import { EmptyShell, ShutShell } from '../../ui/Mark';
import { Notice } from '../../ui/Notice';
import { Page } from '../../ui/Page';
import { Press } from '../../ui/Press';
import { SectionTitle } from '../../ui/SectionTitle';
import { Sheet } from '../../ui/Sheet';
import { Centre } from '../../ui/States';
import { useLayout, useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { getFailureMessage } from '../../utils/failureMessage';
import { useNow } from '../../utils/useNow';
import { Decisions } from './Decisions';
import { Numbers } from './Numbers';
import { OrganizationForm } from './OrganizationForm';
import { ReportCase } from './ReportCase';
import { SwitchesForm } from './SwitchesForm';
import { TeamForm } from './TeamForm';

/** Reports, organizations and totals. The backend checks the role again on every action. */
export function StaffScreen() {
  const c = useCopy();
  const { account } = useAuth();
  const { language } = useLocalization();
  const { isWide } = useLayout();
  const isStaff = account?.role === 'moderator' || account?.role === 'admin';

  if (!isStaff) {
    return (
      <Page title={c('staff.title')}>
        <Centre picture={<ShutShell />} title={fill(FAILURE_COPY.not_allowed[language], language)} heading={2} />
      </Page>
    );
  }
  return (
    <Page title={c('staff.title')} width={isWide ? 1240 : undefined}>
      <Reports />
      <View style={isWide ? styles.rest : styles.stack}>
        <View style={[styles.stackAll, isWide ? styles.main : null]}>
          <Decisions />
          <Numbers />
          <Totals />
        </View>
        {account.role === 'admin' ? (
          <View style={[styles.stackAll, isWide ? styles.side : null]}>
            <SwitchesForm />
            <OrganizationForm />
            <TeamForm />
          </View>
        ) : null}
      </View>
    </Page>
  );
}

function Reports() {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const { isWide } = useLayout();
  const nowMs = useNow();
  const [reports, setReports] = React.useState<ModerationReport[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [chosenId, setChosenId] = React.useState<string | null>(null);

  React.useEffect(() => observeOpenReports(setReports, (caught) => setError(getFailureMessage(caught, language))), [language]);

  const list = reports ?? [];
  const chosen = list.find((report) => report.id === chosenId) ?? (isWide ? list[0] : undefined);
  const close = () => setChosenId(null);

  return (
    <View style={isWide ? styles.columns : null}>
      <View style={isWide ? styles.main : null}>
        {error ? <Notice tone="bad">{error}</Notice> : null}
        {reports !== null && list.length === 0 ? <Centre picture={<EmptyShell size={96} />} title={c('staff.none')} heading={2} /> : null}
        {list.length > 0 ? (
          <T kind="lead" tone="ink2" style={styles.intro}>
            {sayCount('reports', list.length, language)}. {c('staff.order')}
          </T>
        ) : null}
        <View role="list">
          {list.map((report) => {
            const isChosen = isWide && report === chosen;
            const isSecondLook = report.reason === 'appeal';
            const isUrgent = report.severity === 'high' && !isSecondLook;
            return (
              <View key={report.id} role="listitem">
                <Press onPress={() => setChosenId(report.id)} accessibilityState={{ selected: isChosen }} style={[styles.report, { borderBottomColor: theme.line }, isChosen ? { backgroundColor: theme.shell } : null]}>
                  <View style={styles.what}>
                    <T kind="strong" dir="own" numberOfLines={2}>
                      {report.targetPreview || c('staff.wordsGone')}
                    </T>
                    <T kind="caption" tone="ink3">
                      {c(`staff.target.${report.targetType}`)}
                    </T>
                  </View>
                  <View style={styles.why}>
                    <View style={styles.reason}>
                      {isUrgent ? <Icon name="warning" size={18} tone="danger" /> : null}
                      {isSecondLook ? <Icon name="shield" size={18} tone="karak" /> : null}
                      <T kind="label" tone={isUrgent ? 'danger' : 'ink'} style={styles.reasonWords}>
                        {c(`report.reason.${report.reason}`)}
                      </T>
                    </View>
                    <T kind="caption" tone="ink3">
                      {formatAgo(report.createdAt, nowMs, language)}
                    </T>
                  </View>
                </Press>
              </View>
            );
          })}
        </View>
      </View>
      {isWide && chosen ? (
        <View style={[styles.side, styles.panel, { backgroundColor: theme.shell }]}>
          <ReportCase key={chosen.id} report={chosen} onDone={close} />
        </View>
      ) : null}
      {!isWide ? (
        <Sheet title={chosen ? c(`report.reason.${chosen.reason}`) : ''} isOpen={chosen !== undefined} onClose={close}>
          {chosen ? <ReportCase key={chosen.id} report={chosen} onDone={close} isInSheet /> : null}
        </Sheet>
      ) : null}
    </View>
  );
}

const TOTALS = ['users', 'organizations', 'places', 'posts', 'events', 'comments', 'likes', 'openReports'] as const satisfies ReadonlyArray<keyof StaffStats>;

const GROWTH_DAYS = 30;

/** Counted by the backend every night and kept for every day, so opening this page costs two reads. */
function Totals() {
  const c = useCopy();
  const { language } = useLocalization();
  const [stats, setStats] = React.useState<StaffStats | null>(null);
  const [before, setBefore] = React.useState<StaffStats | null>(null);

  React.useEffect(() => {
    const day = msToWallTime(Date.now() - GROWTH_DAYS * 24 * 60 * 60_000).date;
    getStaffStats('current').then(setStats).catch(() => undefined);
    getStaffStats(day).then(setBefore).catch(() => undefined);
  }, []);
  const changeOf = (key: (typeof TOTALS)[number]) => {
    const change = stats && before ? stats[key] - before[key] : 0;
    return change === 0 ? null : c('staff.since', { change: asLtr(`${change > 0 ? '+' : '−'}${Math.abs(change)}`), days: GROWTH_DAYS });
  };

  if (!stats) {
    return null;
  }
  return (
    <View>
      <SectionTitle>{c('staff.totals')}</SectionTitle>
      <T tone="ink3">{c('staff.counted', { time: formatAgo(stats.generatedAt, Date.now(), language) })}</T>
      <View style={styles.totals}>
        {TOTALS.map((key) => (
          <View key={key} accessible style={styles.total}>
            <T kind="title" size={34} dir="ltr" align={language === 'ar' ? 'end' : 'start'}>
              {stats[key]}
            </T>
            <T kind="caption" tone="ink3">
              {c(`staff.total.${key}`)}
            </T>
            {changeOf(key) ? (
              <T kind="caption" tone="ink2">
                {changeOf(key)}
              </T>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 36, paddingTop: 36 },
  stackAll: { gap: 44 },
  rest: { alignItems: 'flex-start', flexDirection: 'row', gap: 56, paddingTop: 52 },
  columns: { alignItems: 'flex-start', flexDirection: 'row', gap: 56 },
  main: { flex: 1.55, minWidth: 0 },
  side: { flex: 1, minWidth: 0 },
  panel: { borderRadius: 32, padding: 28 },
  intro: { marginBottom: 12, marginTop: -8 },
  report: { borderBottomWidth: 1, flexDirection: 'row', gap: 16, minHeight: 64, paddingHorizontal: 12, paddingVertical: 16 },
  what: { flex: 1.4, minWidth: 0 },
  why: { flex: 1, minWidth: 0 },
  reason: { alignItems: 'center', flexDirection: 'row', gap: 7 },
  reasonWords: { flexShrink: 1 },
  totals: { flexDirection: 'row', flexWrap: 'wrap', paddingTop: 16, rowGap: 22 },
  total: { minWidth: 104, paddingEnd: 12, width: '25%' },
});
