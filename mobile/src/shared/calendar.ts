import { MARKET } from './catalog';
import type { Point } from './geo';
import { msToWallTime } from './time';

/**
 * Days and times in words, in the venue's time and in both languages, and the light outside.
 *
 * Written out here instead of taken from Intl, because phones disagree about Arabic: some print
 * "م" and others "مساءً", and some switch to other digits.
 */

export type CalendarLanguage = 'en' | 'ar';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** From this hour on, today is "tonight". */
const EVENING_HOUR = 17;
/** Anything longer runs over several days, so its days matter more than its hours. */
const LONG_EVENT = 18 * 60 * MINUTE;

const WEEKDAYS = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
} as const;

const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
} as const;

const HALVES = { en: ['AM', 'PM'], ar: ['صباحًا', 'مساءً'] } as const;

const WORDS = {
  now: { en: 'Now', ar: 'الآن' },
  tonight: { en: 'Tonight', ar: 'الليلة' },
  today: { en: 'Today', ar: 'اليوم' },
  tomorrow: { en: 'Tomorrow', ar: 'غدًا' },
} as const;

function parts(ms: number) {
  const local = new Date(ms + MARKET.utcOffsetMinutes * MINUTE);
  return {
    weekday: local.getUTCDay(),
    day: local.getUTCDate(),
    month: local.getUTCMonth(),
    hour: local.getUTCHours(),
    minute: local.getUTCMinutes(),
  };
}

/** Whole days between two moments, counted by the calendar on the wall. */
function daysBetween(fromMs: number, toMs: number) {
  const midnight = (ms: number) => Date.parse(`${msToWallTime(ms).date}T00:00:00Z`);
  return Math.round((midnight(toMs) - midnight(fromMs)) / DAY);
}

function clockParts(ms: number, language: CalendarLanguage) {
  const { hour, minute } = parts(ms);
  return {
    time: `${hour % 12 || 12}:${String(minute).padStart(2, '0')}`,
    half: HALVES[language][hour < 12 ? 0 : 1],
  };
}

/** "6:00 PM", "6:00 مساءً" */
export function formatClock(ms: number, language: CalendarLanguage): string {
  const { time, half } = clockParts(ms, language);
  return `${time} ${half}`;
}

/** "8:00 to 10:00 PM", "من 8:00 إلى 10:00 مساءً" */
function formatClockRange(startsAt: number, endsAt: number, language: CalendarLanguage): string {
  const [start, end] = [clockParts(startsAt, language), clockParts(endsAt, language)];
  const first = start.half === end.half ? start.time : `${start.time} ${start.half}`;
  return language === 'ar' ? `من ${first} إلى ${end.time} ${end.half}` : `${first} to ${end.time} ${end.half}`;
}

/** "24 December" */
export function formatDate(ms: number, language: CalendarLanguage): string {
  const { day, month } = parts(ms);
  return `${day} ${MONTHS[language][month]}`;
}

/** A day in the past: "24 December", and "24 December 2025" once the year is over. */
export function formatPastDate(ms: number, nowMs: number, language: CalendarLanguage): string {
  const year = (at: number) => msToWallTime(at).date.slice(0, 4);
  return year(ms) === year(nowMs) ? formatDate(ms, language) : `${formatDate(ms, language)} ${year(ms)}`;
}

function formatDateRange(startsAt: number, endsAt: number, language: CalendarLanguage): string {
  const [start, end] = [parts(startsAt), parts(endsAt)];
  const first = start.month === end.month ? String(start.day) : formatDate(startsAt, language);
  return language === 'ar' ? `من ${first} إلى ${formatDate(endsAt, language)}` : `${first} to ${formatDate(endsAt, language)}`;
}

/** "Tonight", "Tomorrow", "Thursday" within a week, then the date. */
function formatDay(ms: number, nowMs: number, language: CalendarLanguage): string {
  const days = daysBetween(nowMs, ms);
  if (days === 0) {
    return WORDS[parts(ms).hour >= EVENING_HOUR ? 'tonight' : 'today'][language];
  }
  if (days === 1) {
    return WORDS.tomorrow[language];
  }
  return days > 1 && days < 7 ? WEEKDAYS[language][parts(ms).weekday] : formatDate(ms, language);
}

/** The two lines of a calendar tile: "Thu" and "24". Arabic has no short form for its weekdays. */
export function getDayTile(ms: number, language: CalendarLanguage): { weekday: string; day: string } {
  const { weekday, day } = parts(ms);
  const name = WEEKDAYS[language][weekday];
  return { weekday: language === 'en' ? name.slice(0, 3) : name, day: String(day) };
}

/** The day and the hours of an event, said the way a person would: "Tonight" and "8:00 to 10:00 PM". */
export function describeEventTime(
  event: { startsAt: number; endsAt: number },
  nowMs: number,
  language: CalendarLanguage
): { day: string; time: string } {
  const { startsAt, endsAt } = event;
  const isLong = endsAt - startsAt >= LONG_EVENT;
  const isArabic = language === 'ar';

  if (nowMs >= startsAt && nowMs < endsAt) {
    const end = isLong && daysBetween(nowMs, endsAt) > 0 ? formatDate(endsAt, language) : formatClock(endsAt, language);
    return { day: WORDS.now[language], time: isArabic ? `حتى ${end}` : `until ${end}` };
  }
  if (isLong) {
    const start = formatClock(startsAt, language);
    return {
      day: formatDateRange(startsAt, endsAt, language),
      time: isArabic ? `ابتداءً من ${start}` : `from ${start}`,
    };
  }
  return { day: formatDay(startsAt, nowMs, language), time: formatClockRange(startsAt, endsAt, language) };
}

export function isToday(ms: number, nowMs: number): boolean {
  return daysBetween(nowMs, ms) === 0;
}

export type Daylight = 'dawn' | 'day' | 'dusk' | 'night';

const J2000 = Date.UTC(2000, 0, 1, 12);
/** Height of the sun, in degrees, between which the sky is neither day nor night. */
const GOLDEN = { above: 10, below: -8 };

/** The light outside at a point, from where the sun stands. Good to about a minute. */
export function daylightAt(nowMs: number, point: Point = MARKET.center): Daylight {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const days = (nowMs - J2000) / DAY;
  const anomaly = radians(357.529 + 0.98560028 * days);
  const longitude = radians(280.459 + 0.98564736 * days + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly));
  const tilt = radians(23.439);
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude));
  const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude));
  const sidereal = radians((18.697374558 + 24.06570982441908 * days) * 15 + point.lng);
  const hourAngle = sidereal - ascension;
  const latitude = radians(point.lat);
  const height =
    (Math.asin(
      Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle)
    ) *
      180) /
    Math.PI;

  if (height > GOLDEN.above) {
    return 'day';
  }
  if (height < GOLDEN.below) {
    return 'night';
  }
  return Math.sin(hourAngle) < 0 ? 'dawn' : 'dusk';
}
