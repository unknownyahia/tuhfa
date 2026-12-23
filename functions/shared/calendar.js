// GENERATED from mobile/src/shared/calendar.ts. Edit that file, then run: npm run shared:build
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatClock = formatClock;
exports.formatDate = formatDate;
exports.formatPastDate = formatPastDate;
exports.getDayTile = getDayTile;
exports.describeEventTime = describeEventTime;
exports.isToday = isToday;
exports.daylightAt = daylightAt;
const catalog_1 = require("./catalog");
const time_1 = require("./time");
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const EVENING_HOUR = 17;
const LONG_EVENT = 18 * 60 * MINUTE;
const WEEKDAYS = {
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
};
const MONTHS = {
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
};
const HALVES = { en: ['AM', 'PM'], ar: ['صباحًا', 'مساءً'] };
const WORDS = {
    now: { en: 'Now', ar: 'الآن' },
    tonight: { en: 'Tonight', ar: 'الليلة' },
    today: { en: 'Today', ar: 'اليوم' },
    tomorrow: { en: 'Tomorrow', ar: 'غدًا' },
};
function parts(ms) {
    const local = new Date(ms + catalog_1.MARKET.utcOffsetMinutes * MINUTE);
    return {
        weekday: local.getUTCDay(),
        day: local.getUTCDate(),
        month: local.getUTCMonth(),
        hour: local.getUTCHours(),
        minute: local.getUTCMinutes(),
    };
}
function daysBetween(fromMs, toMs) {
    const midnight = (ms) => Date.parse(`${(0, time_1.msToWallTime)(ms).date}T00:00:00Z`);
    return Math.round((midnight(toMs) - midnight(fromMs)) / DAY);
}
function clockParts(ms, language) {
    const { hour, minute } = parts(ms);
    return {
        time: `${hour % 12 || 12}:${String(minute).padStart(2, '0')}`,
        half: HALVES[language][hour < 12 ? 0 : 1],
    };
}
function formatClock(ms, language) {
    const { time, half } = clockParts(ms, language);
    return `${time} ${half}`;
}
function formatClockRange(startsAt, endsAt, language) {
    const [start, end] = [clockParts(startsAt, language), clockParts(endsAt, language)];
    const first = start.half === end.half ? start.time : `${start.time} ${start.half}`;
    return language === 'ar' ? `من ${first} إلى ${end.time} ${end.half}` : `${first} to ${end.time} ${end.half}`;
}
function formatDate(ms, language) {
    const { day, month } = parts(ms);
    return `${day} ${MONTHS[language][month]}`;
}
function formatPastDate(ms, nowMs, language) {
    const year = (at) => (0, time_1.msToWallTime)(at).date.slice(0, 4);
    return year(ms) === year(nowMs) ? formatDate(ms, language) : `${formatDate(ms, language)} ${year(ms)}`;
}
function formatDateRange(startsAt, endsAt, language) {
    const [start, end] = [parts(startsAt), parts(endsAt)];
    const first = start.month === end.month ? String(start.day) : formatDate(startsAt, language);
    return language === 'ar' ? `من ${first} إلى ${formatDate(endsAt, language)}` : `${first} to ${formatDate(endsAt, language)}`;
}
function formatDay(ms, nowMs, language) {
    const days = daysBetween(nowMs, ms);
    if (days === 0) {
        return WORDS[parts(ms).hour >= EVENING_HOUR ? 'tonight' : 'today'][language];
    }
    if (days === 1) {
        return WORDS.tomorrow[language];
    }
    return days > 1 && days < 7 ? WEEKDAYS[language][parts(ms).weekday] : formatDate(ms, language);
}
function getDayTile(ms, language) {
    const { weekday, day } = parts(ms);
    const name = WEEKDAYS[language][weekday];
    return { weekday: language === 'en' ? name.slice(0, 3) : name, day: String(day) };
}
function describeEventTime(event, nowMs, language) {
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
function isToday(ms, nowMs) {
    return daysBetween(nowMs, ms) === 0;
}
const J2000 = Date.UTC(2000, 0, 1, 12);
const GOLDEN = { above: 10, below: -8 };
function daylightAt(nowMs, point = catalog_1.MARKET.center) {
    const radians = (degrees) => (degrees * Math.PI) / 180;
    const days = (nowMs - J2000) / DAY;
    const anomaly = radians(357.529 + 0.98560028 * days);
    const longitude = radians(280.459 + 0.98564736 * days + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly));
    const tilt = radians(23.439);
    const ascension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude));
    const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude));
    const sidereal = radians((18.697374558 + 24.06570982441908 * days) * 15 + point.lng);
    const hourAngle = sidereal - ascension;
    const latitude = radians(point.lat);
    const height = (Math.asin(Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle)) *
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
