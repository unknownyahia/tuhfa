import { distanceKm, formatClock, formatDate, isToday, type Point } from '../shared';
import type { AppLanguage } from '../types/profile';
import { say, sayCount } from './copy';

/** How long ago, how far away, and since when: the small print on every card. */

const MINUTE = 60_000;
const DAYS_IN_WORDS = 7;

export function formatAgo(ms: number, nowMs: number, language: AppLanguage): string {
  const minutes = Math.round((nowMs - ms) / MINUTE);
  if (minutes < 1) {
    return say('time.justNow', language);
  }
  if (minutes < 60) {
    return sayCount('minutesAgo', minutes, language);
  }
  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return sayCount('hoursAgo', hours, language);
  }
  const days = Math.round(hours / 24);
  return days < DAYS_IN_WORDS ? sayCount('daysAgo', days, language) : formatDate(ms, language);
}

/** Empty without a position: "unknown distance" helps nobody. */
export function formatDistance(point: Point, origin: Point | null, language: AppLanguage): string {
  if (!origin) {
    return '';
  }
  const km = distanceKm(origin, point);
  return km < 0.95
    ? say('distance.meters', language, { value: Math.max(50, Math.round(km * 20) * 50) })
    : say('distance.km', language, { value: km < 10 ? Number(km.toFixed(1)) : Math.round(km) });
}

/** Keeps codes such as "1.0.0+ab12" and "38%" in this order inside an Arabic sentence. */
export function asLtr(text: string): string {
  return `\u2066${text}\u2069`;
}

/** "38%". A share just under all of them never reads as 100%. */
export function formatShare(share: number, digits = 0): string {
  const step = 10 ** -digits;
  const percent = Math.round((share * 100) / step) * step;
  return asLtr(`${Math.min(percent, share < 1 ? 100 - step : 100).toFixed(digits)}%`);
}

/** "7:40 PM", or "7:40 PM, 21 December" when that was not today. */
export function formatMoment(ms: number, nowMs: number, language: AppLanguage): string {
  const clock = formatClock(ms, language);
  const time = language === 'ar' ? `الساعة ${clock}` : clock;
  return isToday(ms, nowMs) ? time : `${time}${say('common.listComma', language)}${formatDate(ms, language)}`;
}
