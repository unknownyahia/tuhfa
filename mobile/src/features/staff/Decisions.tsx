import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { formatAgo } from '../../i18n/format';
import { observeDecisions } from '../../services/moderationService';
import { LIMITS, type StaffAction } from '../../shared';
import type { StaffDecision } from '../../types/report';
import { Button, TextButton } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { toast } from '../../ui/messages';
import { Notice } from '../../ui/Notice';
import { SectionTitle } from '../../ui/SectionTitle';
import { Sheet } from '../../ui/Sheet';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { useNow } from '../../utils/useNow';
import { ReportNumbers } from '../about/ReportNumbers';
import { joinWords } from '../discovery/itemText';
import { useDecision } from './useDecision';

const FIRST = 6;
/** What takes a decision back. The others changed nothing, or are changed again where they were made. */
const UNDO: Partial<Record<StaffDecision['action'], StaffAction>> = { hide: 'restore', suspend_user: 'reinstate_user' };

const HIDES_OR_SHOWS: ReadonlyArray<StaffDecision['action']> = ['hide', 'restore', 'suspend_user', 'reinstate_user'];

const targetOf = ({ targetType, targetPostId, targetId }: StaffDecision) => [targetType, targetPostId, targetId].join('/');

/** The log of what staff did: what, why, who and when. The latest word on each thing can be taken back. */
export function Decisions() {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const nowMs = useNow();
  const [decisions, setDecisions] = React.useState<StaffDecision[]>([]);
  const [showsAll, setShowsAll] = React.useState(false);
  const [undoing, setUndoing] = React.useState<StaffDecision | null>(null);

  React.useEffect(() => observeDecisions(setDecisions, () => undefined), []);

  // Only what hides something or puts it back counts here. "Left as it is" changes nothing.
  const latest = new Map<string, string>();
  for (const decision of decisions) {
    if (HIDES_OR_SHOWS.includes(decision.action) && !latest.has(targetOf(decision))) {
      latest.set(targetOf(decision), decision.id);
    }
  }
  const shown = showsAll ? decisions : decisions.slice(0, FIRST);

  if (decisions.length === 0) {
    return null;
  }
  return (
    <View>
      <SectionTitle action={!showsAll && decisions.length > FIRST ? c('staff.more') : undefined} onAction={() => setShowsAll(true)}>
        {c('staff.decisions')}
      </SectionTitle>
      <T tone="ink3">{c('staff.decisionsHint')}</T>
      <View role="list" style={styles.list}>
        {shown.map((decision, index) => (
          <View key={decision.id} role="listitem" style={[styles.row, index === shown.length - 1 ? null : { borderBottomColor: theme.line, borderBottomWidth: 1 }]}>
            <View style={styles.words}>
              <T kind="label">
                {joinWords([c(`staff.did.${decision.action}`), decision.rule ? c(`report.reason.${decision.rule}`) : null], language)}
              </T>
              <T dir="own" numberOfLines={2}>
                {decision.targetPreview || (decision.action === 'set_config' ? decision.reason : c('staff.wordsGone'))}
              </T>
              {decision.reason !== decision.targetPreview && decision.action !== 'set_config' ? (
                <T kind="caption" tone="ink3" dir="own">
                  {decision.reason}
                </T>
              ) : null}
              <T kind="caption" tone="ink3">
                {joinWords([decision.actorName ?? c('common.member'), formatAgo(decision.createdAt, nowMs, language)], language)}
              </T>
            </View>
            {UNDO[decision.action] && latest.get(targetOf(decision)) === decision.id ? (
              <TextButton label={c('staff.undo')} accessibilityLabel={`${c('staff.undo')}: ${decision.targetPreview}`} onPress={() => setUndoing(decision)} />
            ) : null}
          </View>
        ))}
      </View>
      <View style={styles.numbers}>
        <ReportNumbers />
      </View>
      <Sheet title={c('staff.undoTitle')} isOpen={undoing !== null} onClose={() => setUndoing(null)}>
        {undoing ? <Undo key={undoing.id} decision={undoing} onDone={() => setUndoing(null)} /> : null}
      </Sheet>
    </View>
  );
}

function Undo({ decision, onDone }: { decision: StaffDecision; onDone: () => void }) {
  const c = useCopy();
  const { reason, setReason, busy, error, isReady, run } = useDecision(() => {
    toast(c('common.saved'));
    onDone();
  });
  const action = UNDO[decision.action];
  const { targetType } = decision;
  if (!action || targetType === 'organization' || targetType === 'config') {
    return null;
  }
  return (
    <>
      <T kind="strong" dir="own">
        {decision.targetPreview || c('staff.wordsGone')}
      </T>
      <Field label={c('staff.reason')} value={reason} onChangeText={setReason} maxLength={LIMITS.moderationReason} multiline />
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <Button
        label={c(action === 'restore' ? 'staff.putBack' : 'staff.reinstate')}
        disabled={!isReady}
        loading={busy !== null}
        onPress={() => void run(action, { targetType, targetId: decision.targetId, targetPostId: decision.targetPostId })}
      />
    </>
  );
}

const styles = StyleSheet.create({
  numbers: { paddingTop: 26 },
  list: { paddingTop: 6 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 16, paddingVertical: 12 },
  words: { flex: 1, gap: 1, minWidth: 0 },
});
