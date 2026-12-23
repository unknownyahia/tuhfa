import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import { askAgain } from '../../services/moderationService';
import { formatDate, LIMITS } from '../../shared';
import type { Decision } from '../../types/notification';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Notice } from '../../ui/Notice';
import { Sheet } from '../../ui/Sheet';
import { useTheme } from '../../ui/theme';
import { T } from '../../ui/T';
import { getFailureMessage } from '../../utils/failureMessage';

/** Which rule it was, and the one chance to say that we got it wrong. */
export function DecisionSheet({ decision, onClose }: { decision: Decision | null; onClose: () => void }) {
  const c = useCopy();
  const isAccount = decision?.type === 'account_suspended';
  return (
    <Sheet title={c(isAccount ? 'decision.suspendedTitle' : 'decision.hiddenTitle')} isOpen={decision !== null} onClose={onClose}>
      {decision ? <Reasons key={decision.id} decision={decision} isAccount={isAccount} /> : null}
    </Sheet>
  );
}

function Reasons({ decision, isAccount }: { decision: Decision; isAccount: boolean }) {
  const theme = useTheme();
  const c = useCopy();
  const { language } = useLocalization();
  const [note, setNote] = React.useState('');
  const [isBusy, setIsBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const title = (language === 'ar' && decision.itemTitleAr) || decision.itemTitle;

  const ask = async () => {
    setIsBusy(true);
    setError(null);
    try {
      // The inbox hears of it by itself, and this sheet with it.
      await askAgain(decision.actionId, note.trim());
    } catch (caught) {
      setError(getFailureMessage(caught, language));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <>
      {isAccount ? null : (
        <T kind="strong" dir="own">
          {title}
        </T>
      )}
      {decision.rule ? (
        <>
          <T tone="ink2">{c('decision.rule')}</T>
          <View style={[styles.rule, { backgroundColor: theme.karakSoft }]}>
            <T kind="lead">{c(`rule.${decision.rule}`)}</T>
          </View>
        </>
      ) : null}
      {isAccount ? <T tone="ink2">{c('decision.stillReads')}</T> : null}
      {decision.askedAt ? (
        <Notice tone="good">{c('decision.asked', { date: formatDate(decision.askedAt, language) })}</Notice>
      ) : (
        <>
          <T tone="ink2">{c('decision.ask')}</T>
          <Field label={c('decision.note')} value={note} onChangeText={setNote} maxLength={LIMITS.reportNote} multiline />
          {error ? <Notice tone="bad">{error}</Notice> : null}
          <Button label={c('decision.send')} disabled={note.trim().length < 3} loading={isBusy} onPress={() => void ask()} />
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  rule: { borderRadius: 20, paddingHorizontal: 18, paddingVertical: 14 },
});
