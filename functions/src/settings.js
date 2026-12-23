const {version: RELEASE} = require("../package.json");
const {DEFAULT_PUBLIC_CONFIG, LIMITS, isAreaId, isOlderRelease} = require("../shared");
const {failField} = require("./errors");
const {Timestamp, loadActor, logDecision, refs, runOnce} = require("./store");
const v = require("./validate");

const FLAGS = Object.keys(DEFAULT_PUBLIC_CONFIG.flags);

/**
 * Turns parts of the product on or off for everyone, at once and without a release. Only what is
 * sent changes. The reason stays in the audit log, next to what the staff did to content.
 */
async function setPublicConfig({data, auth, nowMs}) {
  const requestId = v.requestId(data);
  const reason = v.requiredText(data, "reason", LIMITS.moderationReason, {min: 3});
  const flags = data.flags ?? {};
  if (typeof flags !== "object" || Array.isArray(flags)) {
    failField("flags");
  }
  for (const [name, value] of Object.entries(flags)) {
    if (!FLAGS.includes(name) || typeof value !== "boolean") {
      failField(`flags.${name}`);
    }
  }
  const launchAreaIds = data.launchAreaIds === undefined ? null : data.launchAreaIds;
  if (launchAreaIds !== null && (!Array.isArray(launchAreaIds) || !launchAreaIds.every(isAreaId))) {
    failField("launchAreaIds");
  }

  const {oldestRelease} = data;
  if (oldestRelease !== undefined && oldestRelease !== null) {
    // The backend goes out before the app does, so a number above its own is a typing mistake.
    const isRelease = typeof oldestRelease === "string" && /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(oldestRelease);
    if (!isRelease || isOlderRelease(RELEASE, oldestRelease)) {
      failField("oldestRelease");
    }
  }

  const input = {flags, launchAreaIds, oldestRelease, reason};
  return runOnce({auth, action: "setPublicConfig", requestId, payload: input, nowMs}, async (transaction) => {
    const actor = await loadActor(transaction, auth, {admin: true});
    const stored = (await transaction.get(refs.publicConfig())).data() ?? {};
    const before = {
      flags: {...DEFAULT_PUBLIC_CONFIG.flags, ...stored.flags},
      launchAreaIds: stored.launchAreaIds ?? [],
      oldestRelease: stored.oldestRelease ?? null,
    };
    const after = {
      flags: {...before.flags, ...flags},
      launchAreaIds: launchAreaIds ?? before.launchAreaIds,
      oldestRelease: oldestRelease === undefined ? before.oldestRelease : oldestRelease,
    };

    transaction.set(refs.publicConfig(), {...after, updatedAt: Timestamp.fromMillis(nowMs)});
    logDecision(transaction, actor, {
      action: "set_config",
      targetType: "config",
      targetId: "public",
      before: JSON.stringify(before),
      after: JSON.stringify(after),
      reason,
      nowMs,
    });
    return {config: after};
  });
}

module.exports = {setPublicConfig};
