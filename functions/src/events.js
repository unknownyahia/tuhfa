const {LIMITS, SCHEMA_VERSION, publicItemId} = require("../shared");
const {liveSlots, slotLimit} = require("./accounts");
const {fail, failField} = require("./errors");
const {notification} = require("./inbox");
const {dropPhotos, resolvePhoto} = require("./photos");
const {loadPlace} = require("./posts");
const {buildEventItem, resolveLocation} = require("./publicItems");
const {DAY_MS, STAFF_ROLES, Timestamp, db, eachDocument, loadActor, loadFlags, newId, refs, runOnce, takeRateLimit} = require("./store");
const v = require("./validate");

function readInput(data, nowMs) {
  const input = {
    eventId: data.eventId === undefined ? null : v.documentId(data, "eventId"),
    version: data.eventId === undefined ? null : data.version,
    title: v.requiredText(data, "title", LIMITS.title),
    titleAr: v.optionalText(data, "titleAr", LIMITS.title),
    description: v.requiredText(data, "description", LIMITS.eventDescription, {multiline: true}),
    descriptionAr: v.optionalText(data, "descriptionAr", LIMITS.eventDescription, {multiline: true}),
    categoryId: v.categoryId(data),
    location: v.location(data),
    venueName: v.optionalText(data, "venueName", LIMITS.venueName),
    startsAt: v.isoInstant(data, "startsAt"),
    endsAt: v.isoInstant(data, "endsAt"),
    linkUrl: v.optionalHttpsUrl(data, "linkUrl"),
    promoted: v.bool(data, "promoted"),
    photoId: v.photoId(data),
  };

  if (input.endsAt <= input.startsAt || input.endsAt - input.startsAt > LIMITS.eventMaxDays * DAY_MS) {
    failField("endsAt");
  }
  if (input.endsAt <= nowMs) {
    fail("event_ended", {field: "endsAt"});
  }
  if (input.startsAt > nowMs + LIMITS.eventMaxLeadDays * DAY_MS) {
    failField("startsAt");
  }
  return input;
}

/** What someone who planned to go has to know. A better description is not one of these things. */
function whatMoved(before, after) {
  if (after.eventStatus === "cancelled") {
    return before.eventStatus === "cancelled" ? null : "event_cancelled";
  }
  const whenAndWhere = ({startsAt, endsAt, areaId, placeId, venueName, point}) =>
    [startsAt.toMillis(), endsAt.toMillis(), areaId, placeId ?? "", venueName ?? "", point.lat, point.lng].join("|");
  return whenAndWhere(before) === whenAndWhere(after) ? null : "event_changed";
}

/**
 * Everyone who saved an event hears that it moved or was cancelled. The line has the version in its
 * id, so it does not matter how often this runs.
 */
async function tellSavers(eventId, before, after, nowMs) {
  const type = after.state === "published" && after.endsAt.toMillis() > nowMs ? whatMoved(before, after) : null;
  if (!type) {
    return 0;
  }
  const itemId = publicItemId("event", eventId);
  const line = notification(type, {
    itemId, title: after.title, titleAr: after.titleAr ?? null, startsAt: after.startsAt, endsAt: after.endsAt, areaId: after.areaId, nowMs,
  });
  const writer = db.bulkWriter();
  let told = 0;
  await eachDocument(db.collectionGroup("favorites").where("itemId", "==", itemId).orderBy("__name__"), (saved) => {
    writer.set(refs.notification(saved.ref.parent.parent.id, `${itemId}_${after.version}`), line);
    told += 1;
  });
  await writer.close();
  return told;
}

async function loadMembership(transaction, actor) {
  if (!actor.organizationId) {
    fail("not_allowed");
  }
  const snapshot = await transaction.get(refs.organization(actor.organizationId));
  if (!snapshot.exists || !snapshot.data().memberIds.includes(actor.uid)) {
    fail("not_allowed");
  }
  return {ref: snapshot.ref, id: snapshot.id, ...snapshot.data()};
}

/**
 * Creates or changes an event. Every promoted event holds a slot in the organization
 * document, so two publishes at the same moment touch the same document and Firestore
 * makes one of them wait: the limit cannot be passed.
 */
async function saveEvent({data, auth, nowMs}) {
  const requestId = v.requestId(data);
  const input = readInput(data, nowMs);

  const answer = await runOnce({auth, action: "saveEvent", requestId, payload: input, nowMs}, async (transaction) => {
    const actor = await loadActor(transaction, auth, {contribute: true});
    const flags = await loadFlags(transaction);
    if (!flags.events) {
      fail("feature_disabled");
    }
    const commitRateLimit = await takeRateLimit(transaction, auth.uid, "saveEvent", nowMs);
    const organization = await loadMembership(transaction, actor);
    const ref = refs.event(input.eventId ?? newId(auth.uid, requestId));
    const itemId = publicItemId("event", ref.id);
    const current = input.eventId ? await transaction.get(ref) : null;
    const place = await loadPlace(transaction, input.location.placeId);
    if (input.location.type === "place" && !place) {
      failField("location.placeId");
    }

    if (current) {
      const event = current.data();
      if (!current.exists || event.organizationId !== organization.id || event.state !== "published") {
        fail("not_found");
      }
      if (event.version !== input.version) {
        fail("stale_version");
      }
      if (event.eventStatus === "cancelled" || event.endsAt.toMillis() <= nowMs) {
        fail("event_ended");
      }
    }

    const slots = liveSlots(organization, nowMs);
    const limit = slotLimit(organization);
    const hadSlot = ref.id in slots;
    delete slots[ref.id];
    if (input.promoted) {
      // A running event keeps its slot after a downgrade. New ones need room under the current plan.
      if (!hadSlot && limit === 0) {
        fail("plan_inactive");
      }
      if (!hadSlot && Object.keys(slots).length >= limit) {
        fail("no_event_slots");
      }
      slots[ref.id] = input.endsAt;
    } else if (!organization.verified) {
      fail("not_allowed");
    }

    const photo = await resolvePhoto(transaction, input.photoId, itemId, flags);
    const now = Timestamp.fromMillis(nowMs);
    const event = {
      schemaVersion: SCHEMA_VERSION,
      version: current ? input.version + 1 : 1,
      state: "published",
      eventStatus: "scheduled",
      organizationId: organization.id,
      organizerName: organization.name,
      createdBy: current?.data().createdBy ?? auth.uid,
      title: input.title,
      titleAr: input.titleAr,
      description: input.description,
      descriptionAr: input.descriptionAr,
      categoryId: input.categoryId,
      ...resolveLocation(input.location, place),
      venueName: input.venueName,
      startsAt: Timestamp.fromMillis(input.startsAt),
      endsAt: Timestamp.fromMillis(input.endsAt),
      timeZone: "Asia/Qatar",
      linkUrl: input.linkUrl,
      isPromoted: input.promoted,
      imageUrl: current?.data().imageUrl ?? null,
      imageRatio: current?.data().imageRatio ?? null,
      ...photo.changes,
      createdAt: current?.data().createdAt ?? now,
      publishedAt: current?.data().publishedAt ?? now,
      updatedAt: now,
    };

    const hasMoved = current !== null && whatMoved(current.data(), event) !== null;
    event.movedAt = hasMoved ? now : current?.data().movedAt ?? null;

    commitRateLimit();
    photo.commit();
    transaction.set(ref, event);
    transaction.set(refs.item("event", ref.id), buildEventItem(ref.id, event, {organization, place}));
    transaction.update(organization.ref, {activeEvents: slots, updatedAt: now});
    return {
      eventId: ref.id,
      itemId,
      version: event.version,
      slotsUsed: Object.keys(slots).length,
      slotLimit: limit,
    };
  });
  if (input.eventId && input.photoId !== undefined) {
    await dropPhotos(answer.itemId, (await refs.event(answer.eventId).get()).data()?.imageUrl);
  }
  return answer;
}

/**
 * Frees the slot at once. The public copy stays, marked cancelled, until the event would have
 * ended, so a shared link still explains itself. Lists leave cancelled events out, and onEventChanged
 * tells everyone who saved it.
 */
async function cancelEvent({data, auth, nowMs}) {
  const eventId = v.documentId(data, "eventId");

  return db.runTransaction(async (transaction) => {
    const actor = await loadActor(transaction, auth);
    const [event, item] = await Promise.all([
      transaction.get(refs.event(eventId)),
      transaction.get(refs.item("event", eventId)),
    ]);
    if (!event.exists) {
      fail("not_found");
    }
    const organization = await transaction.get(refs.organization(event.data().organizationId));
    const isMember = organization.data()?.memberIds?.includes(auth.uid) === true;
    if (!isMember && !STAFF_ROLES.includes(actor.role)) {
      fail("not_found");
    }

    const slots = liveSlots(organization.data() ?? {}, nowMs);
    delete slots[eventId];
    const answer = {
      eventId,
      slotsUsed: Object.keys(slots).length,
      slotLimit: slotLimit(organization.data() ?? {}),
    };
    if (event.data().eventStatus === "cancelled") {
      return answer;
    }

    const now = Timestamp.fromMillis(nowMs);
    transaction.update(event.ref, {
      eventStatus: "cancelled",
      version: event.data().version + 1,
      updatedAt: now,
    });
    if (item.exists) {
      transaction.update(item.ref, {eventStatus: "cancelled"});
    }
    if (organization.exists) {
      transaction.update(organization.ref, {activeEvents: slots, updatedAt: now});
    }
    return answer;
  });
}

module.exports = {cancelEvent, saveEvent, tellSavers};
