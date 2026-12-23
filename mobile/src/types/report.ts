import type { ContentRule, ReportReason, ReportTargetType, StaffAction } from '../shared';

export type { ReportReason, ReportTargetType };

export type ModerationReport = {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  targetPostId: string | null;
  /** The person behind the content, when there is one. */
  targetUserId: string | null;
  targetPreview: string;
  /** `appeal`: whoever wrote it asks for a second look at `decision`. */
  reason: ReportReason | 'appeal';
  note: string;
  severity: 'high' | 'normal';
  createdAt: number;
  decision?: { actionId: string; rule: ContentRule | null; reason: string; actorUserId: string; actorName: string | null };
};

/** One line of the log of what staff did. */
export type StaffDecision = {
  id: string;
  action: StaffAction | 'set_role' | 'set_organization' | 'set_config';
  actorUserId: string;
  actorName: string | null;
  targetType: ReportTargetType | 'organization' | 'config';
  targetId: string;
  targetPostId: string | null;
  /** Empty after half a year, or when the person deleted their account. */
  targetPreview: string;
  rule: ContentRule | null;
  reason: string;
  createdAt: number;
};
