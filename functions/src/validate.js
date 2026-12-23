const {
  LIMITS,
  isAreaId,
  isCategoryId,
  isInsideMarket,
  isPoint,
  OTHER_AREA_ID,
} = require("../shared");
const {failField} = require("./errors");

const DOCUMENT_ID = /^[A-Za-z0-9_-]{1,128}$/;
const REQUEST_ID = /^[A-Za-z0-9_-]{16,64}$/;
// Control characters, plus the invisible marks that can reverse or hide text.
// eslint-disable-next-line no-control-regex
const UNSAFE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069\ufeff]/g;

function cleanText(value, {multiline = false} = {}) {
  const text = value.normalize("NFC").replace(UNSAFE, "");
  return multiline ?
    text.replace(/\r\n?/g, "\n").replace(/[^\S\n]+/g, " ").replace(/\n{3,}/g, "\n\n").trim() :
    text.replace(/\s+/g, " ").trim();
}

/** Counts what a person sees as characters, so an emoji or an Arabic letter is one. */
function lengthOf(text) {
  return [...text].length;
}

function requiredText(data, field, max, {min = 1, multiline = false} = {}) {
  if (typeof data[field] !== "string") {
    failField(field);
  }
  const text = cleanText(data[field], {multiline});
  const size = lengthOf(text);
  if (size < min || size > max) {
    failField(field);
  }
  return text;
}

function optionalText(data, field, max, options) {
  if (data[field] === undefined || data[field] === null || data[field] === "") {
    return null;
  }
  return requiredText(data, field, max, options);
}

function oneOf(data, field, values) {
  if (!values.includes(data[field])) {
    failField(field);
  }
  return data[field];
}

function bool(data, field) {
  if (typeof data[field] !== "boolean") {
    failField(field);
  }
  return data[field];
}

function documentId(data, field) {
  if (typeof data[field] !== "string" || !DOCUMENT_ID.test(data[field])) {
    failField(field);
  }
  return data[field];
}

function email(data, field) {
  const value = typeof data[field] === "string" ? data[field].trim() : "";
  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    failField(field);
  }
  return value;
}

function requestId(data) {
  if (typeof data.requestId !== "string" || !REQUEST_ID.test(data.requestId)) {
    failField("requestId");
  }
  return data.requestId;
}

/** undefined: leave it. null: no photo. Otherwise the id the app chose for its upload. */
function photoId(data) {
  if (data.photoId === undefined || data.photoId === null) {
    return data.photoId;
  }
  if (typeof data.photoId !== "string" || !REQUEST_ID.test(data.photoId)) {
    failField("photoId");
  }
  return data.photoId;
}

function categoryId(data) {
  if (!isCategoryId(data.categoryId)) {
    failField("categoryId");
  }
  return data.categoryId;
}

function areaId(data, field = "areaId") {
  if (!isAreaId(data[field]) || data[field] === OTHER_AREA_ID) {
    failField(field);
  }
  return data[field];
}

/** Needs an explicit offset, so a phone's own time zone can never shift an event. */
function isoInstant(data, field) {
  const value = data[field];
  const hasOffset = typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(value);
  const ms = hasOffset ? Date.parse(value) : NaN;
  if (Number.isNaN(ms)) {
    failField(field);
  }
  return ms;
}

function optionalHttpsUrl(data, field) {
  const value = optionalText(data, field, LIMITS.url);
  if (value === null) {
    return null;
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    failField(field);
  }
  if (url.protocol !== "https:" || url.username || url.password || !url.hostname.includes(".")) {
    failField(field);
  }
  return url.toString();
}

/** Shape only. Whether a place exists is checked inside the transaction. */
function location(data) {
  const input = data.location;
  if (typeof input !== "object" || input === null) {
    failField("location");
  }
  switch (input.type) {
    case "place":
      if (typeof input.placeId !== "string" || !DOCUMENT_ID.test(input.placeId)) {
        failField("location.placeId");
      }
      return {type: "place", placeId: input.placeId};
    case "area":
      if (!isAreaId(input.areaId) || input.areaId === OTHER_AREA_ID) {
        failField("location.areaId");
      }
      return {type: "area", areaId: input.areaId};
    case "pin":
      if (!isPoint(input.point) || !isInsideMarket(input.point)) {
        failField("location.point");
      }
      return {type: "pin", point: {lat: input.point.lat, lng: input.point.lng}};
    default:
      return failField("location.type");
  }
}

module.exports = {
  areaId,
  bool,
  categoryId,
  documentId,
  email,
  isoInstant,
  location,
  oneOf,
  optionalHttpsUrl,
  optionalText,
  photoId,
  requestId,
  requiredText,
};
