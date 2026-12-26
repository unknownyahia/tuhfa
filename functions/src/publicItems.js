const {
  LIMITS,
  SCHEMA_VERSION,
  SEARCH_VERSION,
  areaIdForPoint,
  buildSearchTokens,
  coarsenPin,
  getArea,
  getAreaName,
} = require("../shared");
const {Timestamp} = require("./store");

/**
 * Builds the public copy of a post, event or place. Pure functions: the callables, the import
 * and the nightly repair all use them, so a public copy can always be rebuilt from its source
 * and never drifts by design.
 */

const BLANK = {
  schemaVersion: SCHEMA_VERSION,
  searchVersion: SEARCH_VERSION,
  titleAr: null,
  bodyAr: null,
  authorId: null,
  authorName: null,
  organizationId: null,
  organizerName: null,
  startsAt: null,
  endsAt: null,
  eventStatus: null,
  linkUrl: null,
  sponsored: false,
  verified: false,
  imageUrl: null,
  imageRatio: null,
  likeCount: 0,
  commentCount: 0,
  changedAt: null,
};

function placeSummary(place) {
  return place ? {en: place.name.en, ar: place.name.ar ?? place.name.en} : null;
}

/** What a place is filed under. The first one is its label. */
function categoriesOf(place) {
  return place ? [place.categoryId, ...place.extraCategoryIds] : [];
}

/** Where something is. At a place, that is where the place is now: a pin gets corrected, and what was shared there with it. */
function whereItIs(source, place) {
  const {areaId, point} = place ?? source;
  return {areaId, point};
}

/** Turns a checked LocationInput into the fields stored on a post or event. */
function resolveLocation(location, place) {
  if (location.type === "place") {
    return {
      placeId: location.placeId,
      areaId: place.areaId,
      point: place.point,
      precision: "venue",
      locationName: `${place.name.en}, ${getAreaName(place.areaId).en}`,
    };
  }
  if (location.type === "area") {
    const area = getArea(location.areaId);
    return {
      placeId: null,
      areaId: area.id,
      point: area.center,
      precision: "area",
      locationName: area.name.en,
    };
  }
  const point = coarsenPin(location.point);
  const areaId = areaIdForPoint(point);
  return {placeId: null, areaId, point, precision: "pin", locationName: getAreaName(areaId).en};
}

function buildUpdateItem(postId, post, {authorName, place = null}) {
  const {areaId, point} = whereItIs(post, place);
  return {
    ...BLANK,
    kind: "update",
    itemId: postId,
    areaId,
    placeId: post.placeId ?? null,
    placeName: placeSummary(place),
    categoryId: post.categoryId,
    title: post.title,
    body: post.text,
    point,
    precision: post.precision,
    authorId: post.userId,
    authorName,
    imageUrl: post.imageUrl ?? null,
    imageRatio: post.imageRatio ?? null,
    likeCount: post.likeCount ?? 0,
    commentCount: post.commentCount ?? 0,
    activityAt: post.publishedAt,
    changedAt: post.editedAt ?? null,
    searchTokens: buildSearchTokens({
      names: [post.title, place?.name],
      texts: [post.text, ...(place?.tags ?? [])],
      areaId,
      categories: [post.categoryId, ...categoriesOf(place)],
    }),
  };
}

function buildEventItem(eventId, event, {organization = null, place = null}) {
  const {areaId, point} = whereItIs(event, place);
  return {
    ...BLANK,
    kind: "event",
    itemId: eventId,
    areaId,
    placeId: event.placeId ?? null,
    placeName: event.venueName ?
      {en: event.venueName, ar: event.venueName} :
      placeSummary(place),
    categoryId: event.categoryId,
    title: event.title,
    titleAr: event.titleAr ?? null,
    body: event.description,
    bodyAr: event.descriptionAr ?? null,
    point,
    precision: event.precision,
    organizationId: event.organizationId ?? null,
    organizerName: organization?.name ?? event.organizerName ?? null,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    eventStatus: event.eventStatus ?? "scheduled",
    linkUrl: event.linkUrl ?? null,
    sponsored: event.isPromoted === true,
    verified: organization?.verified === true,
    imageUrl: event.imageUrl ?? null,
    imageRatio: event.imageRatio ?? null,
    activityAt: event.publishedAt,
    changedAt: event.movedAt ?? null,
    searchTokens: buildSearchTokens({
      names: [{en: event.title, ar: event.titleAr ?? ""}, place?.name, event.venueName],
      texts: [organization?.name ?? event.organizerName, event.description, event.descriptionAr],
      areaId,
      categories: ["events", event.categoryId],
    }),
  };
}

function buildPlaceItem(placeId, place) {
  return {
    ...BLANK,
    kind: "place",
    itemId: placeId,
    areaId: place.areaId,
    placeId,
    placeName: placeSummary(place),
    categoryId: place.categoryId,
    title: place.name.en,
    titleAr: place.name.ar ?? null,
    body: (place.summary?.en ?? "").slice(0, LIMITS.placeSummary),
    bodyAr: place.summary?.ar ? place.summary.ar.slice(0, LIMITS.placeSummary) : null,
    point: place.point,
    precision: "venue",
    linkUrl: place.linkUrl ?? null,
    verified: place.verifiedAt instanceof Timestamp,
    imageUrl: place.imageUrl ?? null,
    activityAt: place.verifiedAt ?? place.updatedAt,
    searchTokens: buildSearchTokens({
      names: [place.name],
      texts: [...(place.tags ?? []), place.summary?.en, place.summary?.ar],
      areaId: place.areaId,
      categories: categoriesOf(place),
    }),
  };
}

function buildPublicComment(postId, commentId, comment, authorName) {
  return {
    commentId,
    postId,
    authorId: comment.userId,
    authorName,
    text: comment.text,
    createdAt: comment.createdAt,
  };
}

module.exports = {
  buildEventItem,
  buildPlaceItem,
  buildPublicComment,
  buildUpdateItem,
  resolveLocation,
};
