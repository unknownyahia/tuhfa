import React from 'react';

import { useLocalization } from '../../context/LocalizationContext';
import { decide } from '../../services/moderationService';
import type { ContentRule, ReportTargetType, StaffAction } from '../../shared';
import { getFailureMessage } from '../../utils/failureMessage';

type Target = { targetType: ReportTargetType; targetId: string; targetPostId: string | null };

/** One decision by staff: its reason, what is being done, and why it did not work. */
export function useDecision(onDone: (closedReports: number) => void) {
  const { language } = useLocalization();
  const [reason, setReason] = React.useState('');
  const [busy, setBusy] = React.useState<StaffAction | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const run = async (action: StaffAction, target: Target, rule?: ContentRule) => {
    setBusy(action);
    setError(null);
    try {
      const { closedReports } = await decide(target, { action, reason: reason.trim(), rule });
      onDone(closedReports);
    } catch (caught) {
      setError(getFailureMessage(caught, language));
      setBusy(null);
    }
  };
  return { reason, setReason, busy, error, isReady: reason.trim().length >= 3 && busy === null, run };
}
