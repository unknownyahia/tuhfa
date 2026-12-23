import { MARKET } from './catalog';

/**
 * Events are entered and shown in the venue's time, whatever the phone is set to.
 * On the wire and at rest they are UTC.
 */

const MINUTE = 60_000;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^(\d{2}):(\d{2})$/;

export type WallTime = { date: string; time: string };

function pad(value: number) {
  return String(value).padStart(2, '0');
}

/** '2026-12-24' + '18:00' in Qatar -> epoch milliseconds. Null when either part is not a real date or time. */
export function wallTimeToMs(
  wall: WallTime,
  utcOffsetMinutes: number = MARKET.utcOffsetMinutes
): number | null {
  const date = DATE_PATTERN.exec(wall.date.trim());
  const time = TIME_PATTERN.exec(wall.time.trim());
  if (!date || !time) {
    return null;
  }

  const [year, month, day] = date.slice(1).map(Number);
  const [hour, minute] = time.slice(1).map(Number);
  const utc = Date.UTC(year, month - 1, day, hour, minute);
  const check = new Date(utc);
  const isReal =
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day &&
    check.getUTCHours() === hour &&
    check.getUTCMinutes() === minute;

  return isReal ? utc - utcOffsetMinutes * MINUTE : null;
}

export function msToWallTime(
  ms: number,
  utcOffsetMinutes: number = MARKET.utcOffsetMinutes
): WallTime {
  const local = new Date(ms + utcOffsetMinutes * MINUTE);
  return {
    date: `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`,
    time: `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`,
  };
}

/** Tomorrow 18:00 to 20:00 in the market. */
export function defaultEventWindow(nowMs: number): { startsAt: number; endsAt: number } {
  const tomorrow = msToWallTime(nowMs + 24 * 60 * MINUTE).date;
  const startsAt = wallTimeToMs({ date: tomorrow, time: '18:00' }) as number;
  return { startsAt, endsAt: startsAt + 120 * MINUTE };
}

const DAY = 24 * 60 * MINUTE;

function startOfMarketDay(nowMs: number) {
  return wallTimeToMs({ date: msToWallTime(nowMs).date, time: '00:00' }) as number;
}

/** The market's calendar day. Runs to 03:00 so that "tonight" still means tonight after midnight starts. */
export function todayRange(nowMs: number): { from: number; to: number } {
  const start = startOfMarketDay(nowMs);
  return { from: nowMs, to: start + DAY + 180 * MINUTE };
}

/** Friday and Saturday. During the weekend it means the one in progress. */
export function weekendRange(nowMs: number): { from: number; to: number } {
  const start = startOfMarketDay(nowMs);
  const weekday = new Date(start + MARKET.utcOffsetMinutes * MINUTE).getUTCDay();
  const daysUntilFriday = weekday === 6 ? -1 : 5 - weekday;
  const friday = start + daysUntilFriday * DAY;
  return { from: Math.max(nowMs, friday), to: friday + 2 * DAY };
}
