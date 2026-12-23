import type { ContentRule, ReportTargetType } from '../shared';

type Line = {
  id: string;
  /** The public id of the page to open, such as update_abc. Null when there is none. */
  itemId: string | null;
  itemTitle: string;
  itemTitleAr: string | null;
  isRead: boolean;
  createdAt: number;
};

/** Facts only. The screen builds the sentence in the reader's language. */
export type AppNotification = Line &
  (
    | {
        type: 'comment_on_post' | 'like_on_post';
        /** Null when the person uses privacy mode. */
        actorName: string | null;
      }
    | {
        /** What staff decided about something this person shared, or about their account. */
        type: 'content_hidden' | 'content_restored' | 'account_suspended' | 'account_restored';
        targetType: ReportTargetType;
        actionId: string;
        rule: ContentRule | null;
        /** When they asked for a second look. */
        askedAt: number | null;
      }
    | {
        /** How something they reported, or asked about again, ended. */
        type: 'report_closed';
        targetType: ReportTargetType;
        outcome: 'action_taken' | 'corrected' | 'dismissed';
        isSecondLook: boolean;
      }
    | {
        /** An event they saved. */
        type: 'event_changed' | 'event_cancelled';
        startsAt: number;
        endsAt: number;
        areaId: string;
      }
  );

export type Decision = Extract<AppNotification, { actionId: string }>;
