import type { CategoryId, LocalizedText } from './catalog';
import type { Point } from './geo';
import type { Happening, Platform } from './usage';

/**
 * Every request, response, limit and error the app and the backend share.
 * docs/specs/API.md explains the behaviour; this file is what the code compiles against.
 */

export const SCHEMA_VERSION = 1;

/** Raise when the terms change. People must accept the new version before they can contribute. */
export const CURRENT_TERMS_VERSION = 1;

export const LIMITS = {
  title: 80,
  updateText: 280,
  commentText: 500,
  eventDescription: 1000,
  placeSummary: 500,
  reportNote: 300,
  moderationReason: 300,
  usernameMin: 2,
  username: 30,
  bio: 160,
  venueName: 80,
  organizationName: 60,
  url: 500,
  eventMaxDays: 31,
  eventMaxLeadDays: 365,
  /** Largest page a client may read from the public feed. Also enforced by the rules. */
  feedPage: 60,
  commentsPage: 50,
} as const;

/** Per account. `windowSeconds` starts at the first call in the window. */
export const RATE_LIMITS = {
  publishPost: { max: 10, windowSeconds: 3600 },
  preparePhoto: { max: 20, windowSeconds: 3600 },
  addComment: { max: 30, windowSeconds: 3600 },
  setReaction: { max: 120, windowSeconds: 3600 },
  submitReport: { max: 20, windowSeconds: 3600 },
  setBlock: { max: 60, windowSeconds: 3600 },
  updateProfile: { max: 20, windowSeconds: 3600 },
  saveEvent: { max: 20, windowSeconds: 3600 },
  exportMyData: { max: 3, windowSeconds: 86400 },
  getAreaSummary: { max: 30, windowSeconds: 3600 },
} as const;

/** Organizer plan -> promoted events that can be live or upcoming at once. */
export const EVENT_SLOTS = { free: 0, organization_basic: 1, organization_premium: 5 } as const;

export type PlanLevel = keyof typeof EVENT_SLOTS;
export type PlanStatus = 'active' | 'trial' | 'inactive';
export type AccountRole = 'user' | 'organization' | 'moderator' | 'admin';
export type AccountStatus = 'active' | 'suspended' | 'deleting';

export const REPORT_TARGETS = ['post', 'comment', 'event', 'place', 'user'] as const;
export type ReportTargetType = (typeof REPORT_TARGETS)[number];

/**
 * What nobody may share here. Whoever wrote something that staff hide is told which of these it was.
 * `privacy` is a photo or words about someone who did not agree. In Qatar that can be a crime.
 */
export const CONTENT_RULES = ['spam', 'misleading', 'offensive', 'privacy', 'unsafe'] as const;
export type ContentRule = (typeof CONTENT_RULES)[number];

/** What people can say is wrong. A place that has closed breaks no rule, it needs a correction. */
export type ReportReason = ContentRule | 'closed' | 'wrong_spot' | 'not_happening' | 'other';
export const REASONS_FOR: Record<ReportTargetType, readonly ReportReason[]> = {
  post: [...CONTENT_RULES, 'other'],
  comment: [...CONTENT_RULES, 'other'],
  user: [...CONTENT_RULES, 'other'],
  event: ['not_happening', 'wrong_spot', ...CONTENT_RULES, 'other'],
  place: ['closed', 'wrong_spot', 'misleading', 'privacy', 'other'],
};

/** What staff can do. `correct` closes the reports because the facts are right now, for example after an import. */
export const STAFF_ACTIONS = ['hide', 'correct', 'restore', 'dismiss', 'suspend_user', 'reinstate_user'] as const;
export type StaffAction = (typeof STAFF_ACTIONS)[number];

/** `error.details.reason` on every refused call. The app shows `error.<reason>` from the translation catalog. */
export const ERROR_REASONS = [
  'sign_in_required',
  'account_missing',
  'email_unverified',
  'terms_required',
  'account_suspended',
  'account_deleting',
  'not_allowed',
  'invalid_field',
  'not_found',
  'blocked',
  'rate_limited',
  'request_id_reused',
  'stale_version',
  'plan_inactive',
  'no_event_slots',
  'event_ended',
  'reauth_required',
  'feature_disabled',
  'app_check_failed',
] as const;
export type ErrorReason = (typeof ERROR_REASONS)[number];

export type ErrorDetails = {
  reason: ErrorReason;
  /** Set with `invalid_field`. A path such as `location.placeId`. */
  field?: string;
  /** Set with `rate_limited`. */
  retryAfterSeconds?: number;
};

/** Same value on every retry of the same action: 16 to 64 characters of [A-Za-z0-9_-]. */
export type RequestId = string;

export type ItemKind = 'place' | 'update' | 'event';

/** Left out: as it is. Null: no photo. An id: the prepared photo with that id. */
export type PhotoChange = string | null;

/** config/public. Read by the app and enforced by the backend, so a feature can be turned off without a release. */
export type PublicConfig = {
  flags: {
    posting: boolean;
    comments: boolean;
    events: boolean;
    /** Off until someone has decided how photos are checked. See docs/TASKS.md, C-08. */
    photos: boolean;
    summaries: boolean;
    leaderboard: boolean;
    xp: boolean;
    /** Counts visits, without any trace of who they were. See shared/usage. */
    usage: boolean;
  };
  /** The areas people can choose from. Empty means every named area. */
  launchAreaIds: string[];
  /** The oldest version that still works, such as 1.2.0. Older ones ask people to update. Null: all of them. */
  oldestRelease: string | null;
};

/** 1.10.0 is newer than 1.9.2. What follows a "+", such as a commit, does not count. */
export function isOlderRelease(release: string, than: string): boolean {
  const parts = (value: string) => value.split('+')[0].split('.').map((part) => Number.parseInt(part, 10) || 0);
  const [left, right] = [parts(release), parts(than)];
  const at = [0, 1, 2].find((index) => (left[index] ?? 0) !== (right[index] ?? 0));
  return at !== undefined && (left[at] ?? 0) < (right[at] ?? 0);
}

/**
 * config/numbers: the open book. What is in the app, and how reports were answered in the last days.
 * Written every night and shown on the page that says how the product works.
 */
export type OpenNumbers<T = unknown> = {
  days: number;
  places: number;
  updates: number;
  events: number;
  reports: {
    received: number;
    answered: number;
    withinDay: number;
    /** Null when nothing was answered. */
    medianHours: number | null;
    hidden: number;
    corrected: number;
    kept: number;
  };
  /** Authors who asked staff to look again, and how often the answer changed. */
  secondLooks: { asked: number; changed: number };
  generatedAt: T;
};

export const DEFAULT_PUBLIC_CONFIG: PublicConfig = {
  flags: {
    posting: true,
    comments: true,
    events: true,
    photos: false,
    summaries: false,
    leaderboard: false,
    xp: false,
    usage: true,
  },
  launchAreaIds: [],
  oldestRelease: null,
};

/**
 * How a person says where something is. The device position is never one of the options:
 * a pin is a point they chose on the map and it is stored about 110 m coarse.
 */
export type LocationInput =
  | { type: 'place'; placeId: string }
  | { type: 'area'; areaId: string }
  | { type: 'pin'; point: Point };

export type PointPrecision = 'venue' | 'area' | 'pin';

/**
 * discoverableItems/{kind}_{itemId}. Contains public content only: hiding or deleting the
 * source deletes this document. T is the timestamp type (Firestore on the wire, number in views).
 */
export type PublicItem<T = unknown> = {
  schemaVersion: number;
  searchVersion: number;
  kind: ItemKind;
  itemId: string;
  areaId: string;
  placeId: string | null;
  placeName: LocalizedText | null;
  categoryId: CategoryId;
  title: string;
  titleAr: string | null;
  body: string;
  bodyAr: string | null;
  point: Point;
  precision: PointPrecision;
  /** Updates only. */
  authorId: string | null;
  /** Null when the author turned privacy mode on. Show COPY['common.member']. */
  authorName: string | null;
  /** Events only. */
  organizationId: string | null;
  organizerName: string | null;
  startsAt: T | null;
  endsAt: T | null;
  eventStatus: 'scheduled' | 'cancelled' | null;
  linkUrl: string | null;
  sponsored: boolean;
  /** A verified place, or an event from a verified organizer. */
  verified: boolean;
  imageUrl: string | null;
  /** Width divided by height, so that a page can leave room for the picture. Null when unknown. */
  imageRatio: number | null;
  likeCount: number;
  commentCount: number;
  /** Update: published. Event: published. Place: last checked by an editor. */
  activityAt: T;
  /** Update: edited after it was published. Event: the time or place moved. Otherwise null. */
  changedAt: T | null;
  searchTokens: string[];
};

/** discoverableItems/{id}/comments/{commentId} */
export type PublicComment<T = unknown> = {
  commentId: string;
  postId: string;
  authorId: string;
  authorName: string | null;
  text: string;
  createdAt: T;
};

export function publicItemId(kind: ItemKind, itemId: string): string {
  return `${kind}_${itemId}`;
}

export type AccountView = {
  userId: string;
  username: string;
  role: AccountRole;
  status: AccountStatus;
  emailVerified: boolean;
  termsAccepted: boolean;
  organization: {
    organizationId: string;
    name: string;
    verified: boolean;
    planLevel: PlanLevel;
    planStatus: PlanStatus;
    slotLimit: number;
    slotsUsed: number;
  } | null;
};

export type ApiContract = {
  bootstrapAccount: {
    request: { username?: string; language?: 'en' | 'ar'; acceptTermsVersion?: number };
    response: { account: AccountView };
  };
  updateProfile: {
    request: {
      username?: string;
      bio?: string;
      privacyMode?: boolean;
      leaderboardOptIn?: boolean;
      acceptTermsVersion?: number;
    };
    response: { account: AccountView };
  };
  publishPost: {
    request: {
      requestId: RequestId;
      title: string;
      text: string;
      categoryId: CategoryId;
      location: LocationInput;
      photoId?: PhotoChange;
    };
    response: { postId: string; itemId: string };
  };
  updatePost: {
    request: {
      requestId: RequestId;
      postId: string;
      version: number;
      title: string;
      text: string;
      categoryId: CategoryId;
      photoId?: PhotoChange;
    };
    response: { postId: string; version: number };
  };
  deletePost: { request: { postId: string }; response: { postId: string } };
  /**
   * Cleans an upload so that it can be shown. Send the `requestId` of the draft for something new,
   * or the id of what exists. Afterwards pass the same `photoId` to publishPost or saveEvent.
   */
  preparePhoto: {
    request: { photoId: string } & (
      | { kind: 'update' | 'event'; requestId: RequestId }
      | { kind: 'update'; postId: string }
      | { kind: 'event'; eventId: string }
    );
    response: { photoId: string };
  };
  addComment: {
    request: { requestId: RequestId; postId: string; text: string };
    response: { commentId: string };
  };
  deleteComment: {
    request: { postId: string; commentId: string };
    response: { commentId: string };
  };
  setReaction: {
    request: { postId: string; liked: boolean };
    response: { liked: boolean; likeCount: number };
  };
  submitReport: {
    request: {
      targetType: ReportTargetType;
      targetId: string;
      /** Required when targetType is `comment`. */
      postId?: string;
      reason: ReportReason;
      note?: string;
    };
    response: { reportId: string };
  };
  setBlock: {
    request: { userId: string; blocked: boolean };
    response: { userId: string; blocked: boolean };
  };
  moderate: {
    request: {
      requestId: RequestId;
      action: StaffAction;
      targetType: ReportTargetType;
      targetId: string;
      postId?: string;
      /** Needed to suspend someone or hide what they wrote. They are told. Not used for places. */
      rule?: ContentRule;
      /** For the staff only. */
      reason: string;
    };
    response: { actionId: string; closedReports: number };
  };
  /** Whoever wrote something that was hidden, or was suspended, asks staff to look once more. Once per decision. */
  askAgain: { request: { actionId: string; note: string }; response: { reportId: string } };
  /** Creates an event, or changes one when `eventId` and `version` are sent. */
  saveEvent: {
    request: {
      requestId: RequestId;
      eventId?: string;
      version?: number;
      title: string;
      titleAr?: string;
      description: string;
      descriptionAr?: string;
      categoryId: CategoryId;
      location: LocationInput;
      venueName?: string;
      /** ISO 8601 with an offset or Z. */
      startsAt: string;
      endsAt: string;
      linkUrl?: string;
      promoted: boolean;
      photoId?: PhotoChange;
    };
    response: {
      eventId: string;
      itemId: string;
      version: number;
      slotsUsed: number;
      slotLimit: number;
    };
  };
  cancelEvent: {
    request: { eventId: string };
    response: { eventId: string; slotsUsed: number; slotLimit: number };
  };
  /** Makes the account with this email an organizer, or changes its plan. */
  setOrganization: {
    request: {
      requestId: RequestId;
      email: string;
      name: string;
      verified: boolean;
      planLevel: PlanLevel;
      planStatus: PlanStatus;
    };
    response: { organizationId: string };
  };
  setUserRole: {
    request: { requestId: RequestId; email: string; role: Exclude<AccountRole, 'organization'>; reason: string };
    response: { userId: string; role: AccountRole };
  };
  /** Only what is sent changes. */
  setPublicConfig: {
    request: {
      requestId: RequestId;
      flags?: Partial<PublicConfig['flags']>;
      launchAreaIds?: string[];
      /** Never newer than the backend itself, so that a typing mistake cannot lock everyone out. */
      oldestRelease?: string | null;
      reason: string;
    };
    response: { config: PublicConfig };
  };
  getAreaSummary: {
    request: { areaId: string; categoryId?: CategoryId; locale: 'en' | 'ar' };
    response: {
      summary: string;
      mode: 'generated' | 'digest';
      sourceItemIds: string[];
      generatedAt: string;
    };
  };
  /** Needs no account. Adds one to a counter for each name. */
  recordVisit: { request: { platform: Platform; language: 'en' | 'ar'; happened: Happening[] }; response: Record<string, never> };
  /** Needs no account. The same mistake is counted, not stored twice. */
  reportCrash: {
    request: { platform: Platform; release: string; screen: string; message: string; stack?: string };
    response: Record<string, never>;
  };
  getLeaderboard: {
    request: { limit?: number };
    response: {
      entries: Array<{
        rank: number;
        displayName: string;
        xp: number;
        isCurrentUser: boolean;
      }>;
    };
  };
  requestAccountDeletion: { request: Record<string, never>; response: { status: 'queued' } };
  exportMyData: { request: Record<string, never>; response: { json: string } };
};

export type ApiName = keyof ApiContract;
export type ApiRequest<N extends ApiName> = ApiContract[N]['request'];
export type ApiResponse<N extends ApiName> = ApiContract[N]['response'];
