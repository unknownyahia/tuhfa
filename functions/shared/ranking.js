// GENERATED from mobile/src/shared/ranking.ts. Edit that file, then run: npm run shared:build
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.POINTS = exports.SPONSORED_SPACING = void 0;
exports.scoreItem = scoreItem;
exports.rankItems = rankItems;
const geo_1 = require("./geo");
const search_1 = require("./search");
const time_1 = require("./time");
const contracts_1 = require("./contracts");
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
exports.SPONSORED_SPACING = 8;
exports.POINTS = {
    name: 30,
    time: 20,
    near: 20,
    kind: 10,
    sponsored: 10,
    talk: 8,
    checked: 6,
    saved: 4,
    photo: 2,
};
function step(value, table, otherwise) {
    for (const [limit, points] of table) {
        if (value <= limit) {
            return points;
        }
    }
    return otherwise;
}
function proximityScore(km) {
    if (km === null) {
        return 0;
    }
    return step(km, [[1, exports.POINTS.near], [3, 16], [5, 12], [10, 8], [25, 4]], 0);
}
function timeScore(item, nowMs) {
    if (item.kind === 'event' && item.startsAt !== null && item.endsAt !== null) {
        if (nowMs >= item.startsAt && nowMs <= item.endsAt) {
            return exports.POINTS.time;
        }
        return step(item.startsAt - nowMs, [[3 * HOUR, 16], [DAY, 12], [3 * DAY, 8], [7 * DAY, 4]], 1);
    }
    if (item.kind === 'place') {
        return 6;
    }
    return step(nowMs - item.activityAt, [[HOUR, 16], [6 * HOUR, 12], [DAY, 8], [3 * DAY, 4], [14 * DAY, 1]], 0);
}
function itemDistanceKm(item, origin) {
    return origin ? (0, geo_1.distanceKm)(origin, item.point) : null;
}
function nameScore(tokens, typed) {
    const found = typed.filter((word) => tokens.has(`w:${word.slice(0, search_1.MAX_PREFIX)}`)).length;
    return typed.length === 0 ? 0 : found === typed.length ? exports.POINTS.name : Math.round((found / typed.length) * 10);
}
function scoreItem(item, context) {
    const tokens = new Set(item.searchTokens);
    const primary = context.query.categories.includes(item.categoryId) ? exports.POINTS.kind : 0;
    const engagement = Math.min(exports.POINTS.talk, item.commentCount * 2 + item.likeCount);
    return (nameScore(tokens, context.query.typed) +
        primary +
        proximityScore(itemDistanceKm(item, context.origin)) +
        timeScore(item, context.nowMs) +
        engagement +
        (item.verified ? exports.POINTS.checked : 0) +
        (item.sponsored ? exports.POINTS.sponsored : 0) +
        (item.imageUrl ? exports.POINTS.photo : 0) +
        (context.savedIds?.has((0, contracts_1.publicItemId)(item.kind, item.itemId)) ? exports.POINTS.saved : 0));
}
function compareIds(left, right) {
    const a = `${left.kind}_${left.itemId}`;
    const b = `${right.kind}_${right.itemId}`;
    return a < b ? -1 : a > b ? 1 : 0;
}
function diversify(items) {
    const remaining = [...items];
    const result = [];
    const perPlace = new Map();
    while (remaining.length > 0) {
        let bestIndex = 0;
        let bestScore = Number.NEGATIVE_INFINITY;
        remaining.forEach(({ item, score }, index) => {
            const seen = item.placeId ? perPlace.get(item.placeId) ?? 0 : 0;
            const adjusted = score - seen * 16;
            if (adjusted > bestScore) {
                bestIndex = index;
                bestScore = adjusted;
            }
        });
        const [{ item }] = remaining.splice(bestIndex, 1);
        result.push(item);
        if (item.placeId) {
            perPlace.set(item.placeId, (perPlace.get(item.placeId) ?? 0) + 1);
        }
    }
    return result;
}
function spaceSponsored(items) {
    const organic = items.filter((item) => !item.sponsored);
    const sponsored = items.filter((item) => item.sponsored);
    if (sponsored.length === 0 || organic.length === 0) {
        return items;
    }
    const result = [];
    let sinceSponsored = exports.SPONSORED_SPACING;
    let organicIndex = 0;
    let sponsoredIndex = 0;
    const position = new Map(items.map((item, index) => [item, index]));
    while (organicIndex < organic.length || sponsoredIndex < sponsored.length) {
        const nextOrganic = organic[organicIndex];
        const nextSponsored = sponsored[sponsoredIndex];
        const sponsoredIsNext = nextSponsored !== undefined &&
            (nextOrganic === undefined ||
                (sinceSponsored >= exports.SPONSORED_SPACING - 1 &&
                    position.get(nextSponsored) < position.get(nextOrganic)));
        if (sponsoredIsNext) {
            result.push(nextSponsored);
            sponsoredIndex += 1;
            sinceSponsored = 0;
        }
        else {
            result.push(nextOrganic);
            organicIndex += 1;
            sinceSponsored += 1;
        }
    }
    return result;
}
function fitsWhen(item, context) {
    const { when } = context.query;
    if (when === null || item.kind !== 'event' || item.startsAt === null || item.endsAt === null) {
        return true;
    }
    const range = when === 'today' ? (0, time_1.todayRange)(context.nowMs) : (0, time_1.weekendRange)(context.nowMs);
    return item.startsAt < range.to && item.endsAt > range.from;
}
function rankItems(items, context, sort = 'recommended') {
    const eligible = items.filter((item) => (0, search_1.matchesQuery)(item, context.query) &&
        fitsWhen(item, context) &&
        item.eventStatus !== 'cancelled' &&
        !(item.kind === 'event' && item.endsAt !== null && item.endsAt <= context.nowMs));
    if (sort === 'recent') {
        return [...eligible].sort((a, b) => b.activityAt - a.activityAt || compareIds(a, b));
    }
    const from = sort === 'nearest' ? context.origin : (0, geo_1.middleOf)(context.query.around);
    if (from) {
        return [...eligible].sort((a, b) => itemDistanceKm(a, from) - itemDistanceKm(b, from) || compareIds(a, b));
    }
    const scored = eligible
        .map((item) => ({ item, score: scoreItem(item, context) }))
        .sort((a, b) => b.score - a.score || compareIds(a.item, b.item));
    return spaceSponsored(diversify(scored));
}
