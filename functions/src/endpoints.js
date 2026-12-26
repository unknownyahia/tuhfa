const logger = require("firebase-functions/logger");
const {HttpsError, onCall} = require("firebase-functions/v2/https");
const {onDocumentCreated, onDocumentUpdated, onDocumentWritten} = require("firebase-functions/v2/firestore");
const {onSchedule} = require("firebase-functions/v2/scheduler");
const accounts = require("./accounts");
const {OPENAI_API_KEY, REGION, REQUIRE_APP_CHECK} = require("./config");
const engagement = require("./engagement");
const {fail} = require("./errors");
const events = require("./events");
const insights = require("./insights");
const maintenance = require("./maintenance");
const moderation = require("./moderation");
const photos = require("./photos");
const posts = require("./posts");
const privacy = require("./privacy");
const safety = require("./safety");
const settings = require("./settings");
const usage = require("./usage");

/**
 * Registers a handler as a callable. Handlers receive plain values and a clock, so tests can
 * run them without a request. An unexpected error is logged here and leaves as "internal":
 * its details never reach the caller.
 */
function callable(name, handler, options = {}) {
  return onCall({region: REGION, maxInstances: 20, ...options}, async (request) => {
    if (REQUIRE_APP_CHECK.value() && !request.app) {
      fail("app_check_failed");
    }
    try {
      const data = request.data !== null && typeof request.data === "object" ? request.data : {};
      return await handler({data, auth: request.auth, nowMs: Date.now()});
    } catch (error) {
      if (error instanceof HttpsError) {
        logger.info("call refused", {name, code: error.code, reason: error.details?.reason ?? null});
        throw error;
      }
      logger.error("call failed", {name, error: error?.message, stack: error?.stack});
      throw new HttpsError("internal", "Something went wrong.");
    }
  });
}

exports.bootstrapAccount = callable("bootstrapAccount", accounts.bootstrapAccount);
exports.updateProfile = callable("updateProfile", accounts.updateProfile);
exports.setUserRole = callable("setUserRole", accounts.setUserRole);
exports.setOrganization = callable("setOrganization", accounts.setOrganization);
exports.setPublicConfig = callable("setPublicConfig", settings.setPublicConfig);

exports.publishPost = callable("publishPost", posts.publishPost);
exports.updatePost = callable("updatePost", posts.updatePost);
exports.deletePost = callable("deletePost", posts.deletePost);

// Drawing a picture again takes memory, so few run in one instance.
exports.preparePhoto = callable("preparePhoto", photos.preparePhoto, {memory: "1GiB", concurrency: 4});

exports.addComment = callable("addComment", engagement.addComment);
exports.deleteComment = callable("deleteComment", engagement.deleteComment);
exports.setReaction = callable("setReaction", engagement.setReaction);

exports.saveEvent = callable("saveEvent", events.saveEvent);
exports.cancelEvent = callable("cancelEvent", events.cancelEvent);

exports.submitReport = callable("submitReport", safety.submitReport);
exports.setBlock = callable("setBlock", safety.setBlock);
exports.askAgain = callable("askAgain", safety.askAgain);
exports.moderate = callable("moderate", moderation.moderate);

exports.requestAccountDeletion = callable("requestAccountDeletion", privacy.requestAccountDeletion);
exports.exportMyData = callable("exportMyData", privacy.exportMyData, {timeoutSeconds: 120});

exports.getLeaderboard = callable("getLeaderboard", insights.getLeaderboard);
exports.getAreaSummary = callable("getAreaSummary", insights.getAreaSummary, {secrets: [OPENAI_API_KEY]});

// Open to everyone and worth nothing to anyone else, so they stay small if someone floods them.
exports.recordVisit = callable("recordVisit", usage.recordVisit, {maxInstances: 2});
exports.reportCrash = callable("reportCrash", usage.reportCrash, {maxInstances: 2});

/** Background work. Each one can be delivered twice or late, so each one can be repeated safely. */
exports.onUserChanged = onDocumentWritten(
  {document: "users/{uid}", region: REGION, retry: true, timeoutSeconds: 540},
  async (event) => {
    const before = event.data.before.data();
    const after = event.data.after.data();
    if (!before || !after || after.status === "deleting") {
      return;
    }
    if (maintenance.hasLentChanged("users", before, after)) {
      await maintenance.refreshAuthor(event.params.uid);
    }
  }
);

exports.onPlaceChanged = onDocumentUpdated(
  {document: "places/{placeId}", region: REGION, retry: true, timeoutSeconds: 540},
  async (event) => {
    if (maintenance.hasLentChanged("places", event.data.before.data(), event.data.after.data())) {
      await maintenance.refreshBorrowers("placeId", event.params.placeId);
    }
  }
);

exports.onOrganizationChanged = onDocumentUpdated(
  {document: "organizations/{organizationId}", region: REGION, retry: true, timeoutSeconds: 540},
  async (event) => {
    if (maintenance.hasLentChanged("organizations", event.data.before.data(), event.data.after.data())) {
      await maintenance.refreshBorrowers("organizationId", event.params.organizationId);
    }
  }
);

exports.onEventChanged = onDocumentUpdated(
  {document: "events/{eventId}", region: REGION, retry: true, timeoutSeconds: 540},
  async (event) => {
    await events.tellSavers(event.params.eventId, event.data.before.data(), event.data.after.data(), Date.now());
  }
);

exports.onDeletionRequested = onDocumentCreated(
  {document: "deletionJobs/{uid}", region: REGION, retry: true, timeoutSeconds: 540},
  async (event) => {
    // The emulator also sends this event when a job that is already gone is deleted. Without
    // this check the last step of runDeletion would start it again, forever.
    if (event.data?.exists) {
      await privacy.runDeletion(event.params.uid, Date.now());
    }
  }
);

exports.sweepEvents = onSchedule(
  {schedule: "5 * * * *", timeZone: "Asia/Qatar", region: REGION},
  async () => {
    await maintenance.sweepEvents(Date.now());
  }
);

exports.nightly = onSchedule(
  {schedule: "0 3 * * *", timeZone: "Asia/Qatar", region: REGION, timeoutSeconds: 1800},
  async () => {
    await maintenance.nightly(Date.now());
  }
);
