import { callApi, createRequestId } from '../repositories/apiClient';
import { subscribeToDecisions, subscribeToOpenReports } from '../repositories/staffRepository';
import type { ContentRule, ReportTargetType, StaffAction } from '../shared';

export { subscribeToDecisions as observeDecisions, subscribeToOpenReports as observeOpenReports };

type Target = { targetType: ReportTargetType; targetId: string; targetPostId: string | null };

/** Changes the item, answers the open reports about it, tells whoever it concerns and logs it, in one step. */
export async function decide(target: Target, decision: { action: StaffAction; rule?: ContentRule; reason: string }) {
  return callApi('moderate', {
    requestId: createRequestId(),
    ...decision,
    targetType: target.targetType,
    targetId: target.targetId,
    ...(target.targetType === 'comment' ? { postId: target.targetPostId ?? '' } : {}),
  });
}

/** Asks staff to look again at something they hid, or at a suspension. Once for each decision. */
export async function askAgain(actionId: string, note: string) {
  return callApi('askAgain', { actionId, note });
}
