const {defineBoolean, defineInt, defineSecret, defineString} = require("firebase-functions/params");

/**
 * Deploy-time settings. Put values in functions/.env.<project-id> (see .env.example).
 * Nothing here is read at import time, so the file loads without a project.
 */
module.exports = {
  /** Must be the region next to the Firestore database. Doha is me-central1. */
  REGION: defineString("APP_REGION", {default: "me-central1"}),
  REQUIRE_APP_CHECK: defineBoolean("REQUIRE_APP_CHECK", {default: false}),
  /** Named so that a missing value is the strict one. */
  ALLOW_UNVERIFIED_EMAIL: defineBoolean("ALLOW_UNVERIFIED_EMAIL", {default: false}),
  /** "off" keeps the built-in digest and never calls a provider. */
  SUMMARY_MODEL: defineString("SUMMARY_MODEL", {default: "off"}),
  SUMMARY_DAILY_LIMIT: defineInt("SUMMARY_DAILY_LIMIT", {default: 200}),
  OPENAI_API_KEY: defineSecret("OPENAI_API_KEY"),
};
