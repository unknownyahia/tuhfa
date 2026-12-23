import React from 'react';
import { useNavigation } from '@react-navigation/native';

import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { useCopy } from '../../i18n/copy';
import type { RootNavigation } from '../../navigation/types';
import { setPersonBlocked } from '../../services/blockService';
import { submitReport } from '../../services/reportService';
import { LIMITS, REASONS_FOR, type ReportReason, type ReportTargetType } from '../../shared';
import { Button, TextButton } from '../../ui/Button';
import { RadioList } from '../../ui/Choice';
import { Field } from '../../ui/Field';
import { toast } from '../../ui/messages';
import { Notice } from '../../ui/Notice';
import { Sheet } from '../../ui/Sheet';
import { T } from '../../ui/T';
import { getFailureMessage } from '../../utils/failureMessage';

type ReportTarget = { targetType: ReportTargetType; targetId: string; postId?: string };

type ReportSheetProps = {
  target: ReportTarget;
  /** Who wrote it, when a person did. Adds the choice to block them. */
  authorId?: string | null;
  isOpen: boolean;
  onClose: () => void;
  onBlocked?: () => void;
};

/** What is wrong with it, or no more of this person. Both are one step away from any content. */
export function ReportSheet({ target, authorId, isOpen, onClose, onBlocked }: ReportSheetProps) {
  const c = useCopy();
  const { user } = useAuth();
  const { language } = useLocalization();
  const navigation = useNavigation<RootNavigation>();
  const [reason, setReason] = React.useState<ReportReason | null>(null);
  const [note, setNote] = React.useState('');
  const [busy, setBusy] = React.useState<'report' | 'block' | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const run = async (what: 'report' | 'block', work: () => Promise<unknown>, done: string) => {
    setBusy(what);
    setError(null);
    try {
      await work();
      onClose();
      setReason(null);
      setNote('');
      toast(done);
      return true;
    } catch (caught) {
      setError(getFailureMessage(caught, language));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const block = async () => {
    if (authorId && (await run('block', () => setPersonBlocked(authorId, true), c('report.blocked')))) {
      onBlocked?.();
    }
  };

  return (
    <Sheet title={c('report.title')} isOpen={isOpen} onClose={onClose}>
      {user ? (
        <>
          <RadioList
            label={c('report.title')}
            options={REASONS_FOR[target.targetType].map((id) => ({ id, label: c(`report.reason.${id}`) }))}
            value={reason}
            onChange={setReason}
          />
          <Field label={c('report.note')} value={note} onChangeText={setNote} maxLength={LIMITS.reportNote} multiline />
          {error ? <Notice tone="bad">{error}</Notice> : null}
          <Button
            label={c('report.send')}
            disabled={reason === null || busy !== null}
            loading={busy === 'report'}
            onPress={() => reason && void run('report', () => submitReport({ ...target, reason, note }), c('report.sent'))}
          />
          {authorId ? <TextButton label={c('report.block')} icon="block" tone="ink2" disabled={busy !== null} onPress={() => void block()} style={{ alignSelf: 'center' }} /> : null}
        </>
      ) : (
        <>
          <T kind="lead" tone="ink2">
            {c('profile.guestHint')}
          </T>
          <Button
            label={c('auth.signIn')}
            onPress={() => {
              onClose();
              navigation.navigate('Login');
            }}
          />
        </>
      )}
    </Sheet>
  );
}
