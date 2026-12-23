// GENERATED from mobile/src/shared/time.ts. Edit that file, then run: npm run shared:build
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.wallTimeToMs = wallTimeToMs;
exports.msToWallTime = msToWallTime;
exports.defaultEventWindow = defaultEventWindow;
exports.todayRange = todayRange;
exports.weekendRange = weekendRange;
const catalog_1 = require("./catalog");
const MINUTE = 60_000;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^(\d{2}):(\d{2})$/;
function pad(value) {
    return String(value).padStart(2, '0');
}
function wallTimeToMs(wall, utcOffsetMinutes = catalog_1.MARKET.utcOffsetMinutes) {
    const date = DATE_PATTERN.exec(wall.date.trim());
    const time = TIME_PATTERN.exec(wall.time.trim());
    if (!date || !time) {
        return null;
    }
    const [year, month, day] = date.slice(1).map(Number);
    const [hour, minute] = time.slice(1).map(Number);
    const utc = Date.UTC(year, month - 1, day, hour, minute);
    const check = new Date(utc);
    const isReal = check.getUTCFullYear() === year &&
        check.getUTCMonth() === month - 1 &&
        check.getUTCDate() === day &&
        check.getUTCHours() === hour &&
        check.getUTCMinutes() === minute;
    return isReal ? utc - utcOffsetMinutes * MINUTE : null;
}
function msToWallTime(ms, utcOffsetMinutes = catalog_1.MARKET.utcOffsetMinutes) {
    const local = new Date(ms + utcOffsetMinutes * MINUTE);
    return {
        date: `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`,
        time: `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`,
    };
}
function defaultEventWindow(nowMs) {
    const tomorrow = msToWallTime(nowMs + 24 * 60 * MINUTE).date;
    const startsAt = wallTimeToMs({ date: tomorrow, time: '18:00' });
    return { startsAt, endsAt: startsAt + 120 * MINUTE };
}
const DAY = 24 * 60 * MINUTE;
function startOfMarketDay(nowMs) {
    return wallTimeToMs({ date: msToWallTime(nowMs).date, time: '00:00' });
}
function todayRange(nowMs) {
    const start = startOfMarketDay(nowMs);
    return { from: nowMs, to: start + DAY + 180 * MINUTE };
}
function weekendRange(nowMs) {
    const start = startOfMarketDay(nowMs);
    const weekday = new Date(start + catalog_1.MARKET.utcOffsetMinutes * MINUTE).getUTCDay();
    const daysUntilFriday = weekday === 6 ? -1 : 5 - weekday;
    const friday = start + daysUntilFriday * DAY;
    return { from: Math.max(nowMs, friday), to: friday + 2 * DAY };
}
