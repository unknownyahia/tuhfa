const {HttpsError} = require("firebase-functions/v2/https");

/** Every reason in shared/contracts ERROR_REASONS, with its transport code and a message for logs. */
const REASONS = {
  sign_in_required: ["unauthenticated", "Sign in first."],
  account_missing: ["failed-precondition", "Call bootstrapAccount first."],
  email_unverified: ["failed-precondition", "Verify your email first."],
  terms_required: ["failed-precondition", "Accept the current terms first."],
  account_suspended: ["permission-denied", "This account is suspended."],
  account_deleting: ["permission-denied", "This account is being deleted."],
  not_allowed: ["permission-denied", "This account cannot do that."],
  invalid_field: ["invalid-argument", "A field is missing or not valid."],
  not_found: ["not-found", "That item does not exist or is not public."],
  blocked: ["permission-denied", "One of these accounts blocked the other."],
  rate_limited: ["resource-exhausted", "Too many attempts. Try again later."],
  request_id_reused: ["already-exists", "This requestId was used for something else."],
  stale_version: ["aborted", "This changed since it was loaded."],
  plan_inactive: ["failed-precondition", "The plan does not include this."],
  no_event_slots: ["failed-precondition", "Every promoted event slot is in use."],
  event_ended: ["failed-precondition", "This event is already over."],
  reauth_required: ["failed-precondition", "Sign in again to confirm this."],
  feature_disabled: ["failed-precondition", "This feature is turned off."],
  app_check_failed: ["failed-precondition", "The app could not be verified."],
};

function fail(reason, extra = {}) {
  const [code, message] = REASONS[reason];
  throw new HttpsError(code, message, {reason, ...extra});
}

function failField(field) {
  return fail("invalid_field", {field});
}

module.exports = {fail, failField};
