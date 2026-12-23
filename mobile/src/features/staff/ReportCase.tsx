import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { sayCount, useCopy } from '../../i18n/copy';
import { openItem, type RootNavigation } from '../../navigation/types';
import { CONTENT_RULES, LIMITS, publicItemId, type ContentRule, type StaffAction } from '../../shared';
import type { ModerationReport } from '../../types/report';
import { Button, TextButton } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Icon } from '../../ui/Icon';
import { toast } from '../../ui/messages';
import { Notice } from '../../ui/Notice';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { RulePicker } from './RulePicker';
import { useDecision } from './useDecision';

/** The page people see for what was reported. Null for a person, and for what is hidden already. */
function getPublicId(report: ModerationReport): string | null {
  if (report.reason === 'appeal') {
    return null;
  }
  switch (report.targetType) {
    case 'post':
      return publicItemId('update', report.targetId);
    case 'comment':
      return report.targetPostId ? publicItemId('update', report.targetPostId) : null;
    case 'user':
      return null;
    default:
      return publicItemId(report.targetType, report.targetId);
  }
}

const findRule = (reason: string) => CONTENT_RULES.find((rule) => rule === reason) ?? null;

type ReportCaseProps = {
  report: ModerationReport;
  onDone: () => void;
  /** In a sheet, whose title says what was reported. Otherwise it stands in a quiet box beside the list. */
  isInSheet?: boolean;
};

/** One report: what it is about, why, and what staff can do. Every decision needs a reason. */
export function ReportCase({ report, onDone, isInSheet = false }: ReportCaseProps) {
  const theme = useTheme();
  const c = useCopy();
  const { user } = useAuth();
  const { language } = useLocalization();
  const navigation = useNavigation<RootNavigation>();
  const [rule, setRule] = React.useState<ContentRule | null>(findRule(report.reason));
  const { reason, setReason, busy, error, isReady, run } = useDecision((closed) => {
    toast(sayCount('closedReports', closed, language));
    onDone();
  });

  const isSecondLook = report.reason === 'appeal';
  const isUrgent = report.severity === 'high' && !isSecondLook;
  const isPerson = report.targetType === 'user';
  const isPlace = report.targetType === 'place';
  const hasFacts = isPlace || report.targetType === 'event';
  const publicId = getPublicId(report);
  const person = report.targetUserId ? { targetType: 'user' as const, targetId: report.targetUserId, targetPostId: null } : null;

  const button = (action: StaffAction, label: string, extra: Partial<React.ComponentProps<typeof Button>> & { target?: typeof person } = {}) => {
    const { target = report, ...props } = extra;
    const needsRule = action === 'suspend_user' || (action === 'hide' && !isPlace);
    return target ? (
      <Button
        label={label}
        disabled={!isReady || (needsRule && rule === null)}
        loading={busy === action}
        onPress={() => void run(action, target, needsRule && rule ? rule : undefined)}
        {...props}
      />
    ) : null;
  };

  return (
    <View style={styles.case}>
      {isInSheet ? null : (
        <View style={[styles.reason, { backgroundColor: isUrgent ? theme.dangerSoft : theme.ground }]}>
          {isUrgent ? <Icon name="warning" size={19} tone="danger" /> : null}
          <T kind="strong" size={15} tone={isUrgent ? 'danger' : 'ink'}>
            {c(`report.reason.${report.reason}`)}
          </T>
        </View>
      )}
      <T kind="heading" dir="own" heading={2}>
        {report.targetPreview || c('staff.wordsGone')}
      </T>
      {report.note ? (
        <T kind="body" size={16} tone="ink2">
          {c(isSecondLook ? 'staff.authorSaid' : 'staff.said', { note: report.note })}
        </T>
      ) : null}
      {publicId ? (
        <TextButton
          label={c('staff.view')}
          icon="eye"
          tone="sea"
          accessibilityRole="link"
          onPress={() => {
            onDone();
            openItem(navigation, publicId);
          }}
          style={styles.view}
        />
      ) : null}
      {report.decision ? (
        <T tone="ink2">
          {c('staff.decidedBefore', {
            name: report.decision.actorName ?? c('common.member'),
            rule: report.decision.rule ? c(`rule.${report.decision.rule}`) : '',
            reason: report.decision.reason,
          })}
        </T>
      ) : null}
      {report.decision?.actorUserId === user?.id ? <Notice tone="time">{c('staff.yourOwn')}</Notice> : null}
      {isSecondLook || isPlace ? null : <RulePicker value={rule} onChange={setRule} />}
      <Field label={c('staff.reason')} value={reason} onChangeText={setReason} maxLength={LIMITS.moderationReason} multiline onShell={!isInSheet} />
      {error ? <Notice tone="bad">{error}</Notice> : null}
      {isSecondLook ? (
        <View style={styles.others}>
          {button(isPerson ? 'reinstate_user' : 'restore', c(isPerson ? 'staff.reinstate' : 'staff.putBack'), { style: styles.half })}
          {button('dismiss', c(isPerson ? 'staff.keepSuspended' : 'staff.keepHidden'), { tone: 'line', style: styles.half })}
        </View>
      ) : (
        <>
          {isPerson ? null : button('hide', c('staff.hide'))}
          <View style={styles.others}>
            {button('dismiss', c('staff.dismiss'), { tone: 'line', style: styles.half })}
            {hasFacts ? button('correct', c('staff.correct'), { tone: 'line', style: styles.half }) : null}
            {button('suspend_user', c('staff.suspend'), { target: person, tone: 'danger', style: styles.half })}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  case: { gap: 16 },
  reason: { alignItems: 'center', alignSelf: 'flex-start', borderRadius: 18, flexDirection: 'row', gap: 8, paddingHorizontal: 14, paddingVertical: 6 },
  view: { alignSelf: 'flex-start', marginVertical: -8 },
  others: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  half: { flexBasis: 150, flexGrow: 1 },
});
