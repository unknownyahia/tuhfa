// GENERATED from mobile/src/shared/contracts.ts. Edit that file, then run: npm run shared:build
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_PUBLIC_CONFIG = exports.ERROR_REASONS = exports.STAFF_ACTIONS = exports.REASONS_FOR = exports.CONTENT_RULES = exports.REPORT_TARGETS = exports.EVENT_SLOTS = exports.RATE_LIMITS = exports.LIMITS = exports.CURRENT_TERMS_VERSION = exports.SCHEMA_VERSION = void 0;
exports.isOlderRelease = isOlderRelease;
exports.publicItemId = publicItemId;
exports.SCHEMA_VERSION = 1;
exports.CURRENT_TERMS_VERSION = 1;
exports.LIMITS = {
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
    feedPage: 60,
    commentsPage: 50,
};
exports.RATE_LIMITS = {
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
};
exports.EVENT_SLOTS = { free: 0, organization_basic: 1, organization_premium: 5 };
exports.REPORT_TARGETS = ['post', 'comment', 'event', 'place', 'user'];
exports.CONTENT_RULES = ['spam', 'misleading', 'offensive', 'privacy', 'unsafe'];
exports.REASONS_FOR = {
    post: [...exports.CONTENT_RULES, 'other'],
    comment: [...exports.CONTENT_RULES, 'other'],
    user: [...exports.CONTENT_RULES, 'other'],
    event: ['not_happening', 'wrong_spot', ...exports.CONTENT_RULES, 'other'],
    place: ['closed', 'wrong_spot', 'misleading', 'privacy', 'other'],
};
exports.STAFF_ACTIONS = ['hide', 'correct', 'restore', 'dismiss', 'suspend_user', 'reinstate_user'];
exports.ERROR_REASONS = [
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
];
function isOlderRelease(release, than) {
    const parts = (value) => value.split('+')[0].split('.').map((part) => Number.parseInt(part, 10) || 0);
    const [left, right] = [parts(release), parts(than)];
    const at = [0, 1, 2].find((index) => (left[index] ?? 0) !== (right[index] ?? 0));
    return at !== undefined && (left[at] ?? 0) < (right[at] ?? 0);
}
exports.DEFAULT_PUBLIC_CONFIG = {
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
function publicItemId(kind, itemId) {
    return `${kind}_${itemId}`;
}
