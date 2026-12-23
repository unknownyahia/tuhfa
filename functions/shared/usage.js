// GENERATED from mobile/src/shared/usage.ts. Edit that file, then run: npm run shared:build
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GOALS = exports.ENOUGH_VISITS = exports.PLATFORMS = exports.HAPPENINGS = exports.WANTED_IDS = exports.WANTED = void 0;
exports.sumUsage = sumUsage;
exports.shareOf = shareOf;
exports.checkGoal = checkGoal;
exports.WANTED = {
    mall: ['mall', 'malls', 'shopping', 'shopping mall', 'shop', 'مول', 'مولات', 'مجمع تجاري', 'تسوق', 'محلات'],
    cinema: ['cinema', 'movies', 'movie theater', 'سينما', 'افلام'],
    gym: ['gym', 'fitness', 'جيم', 'نادي رياضي', 'صالة رياضية'],
    pool: ['pool', 'swimming', 'swimming pool', 'مسبح', 'سباحة'],
    hotel: ['hotel', 'resort', 'staycation', 'فندق', 'فنادق', 'منتجع'],
    salon: ['salon', 'spa', 'barber', 'صالون', 'سبا', 'حلاق'],
    health: ['clinic', 'pharmacy', 'hospital', 'dentist', 'عيادة', 'صيدلية', 'مستشفى'],
    mosque: ['mosque', 'masjid', 'prayer room', 'مسجد', 'جامع', 'مصلى'],
    parking: ['parking', 'car park', 'valet', 'موقف', 'مواقف'],
    school: ['school', 'nursery', 'courses', 'مدرسة', 'حضانة', 'دورات'],
};
exports.WANTED_IDS = Object.keys(exports.WANTED);
const STEPS = [
    'visit',
    'results',
    'slow',
    'searched',
    'guessed',
    'foundNothing',
    'opened',
    'acted',
    'crashed',
];
exports.HAPPENINGS = [...STEPS, ...exports.WANTED_IDS.map((id) => `want_${id}`)];
exports.PLATFORMS = ['web', 'ios', 'android'];
function sumUsage(shards, days) {
    const zero = () => Object.fromEntries(exports.HAPPENINGS.map((name) => [name, 0]));
    const total = zero();
    const by = { en: zero(), ar: zero() };
    const visits = new Map(days.map((day) => [day, 0]));
    const visitsBy = { platform: { web: 0, ios: 0, android: 0 }, language: { en: 0, ar: 0 } };
    for (const { day, counts } of shards) {
        if (!visits.has(day)) {
            continue;
        }
        for (const [group, happened] of Object.entries(counts)) {
            const [platform, language] = group.split('_');
            exports.HAPPENINGS.forEach((name) => {
                total[name] += happened?.[name] ?? 0;
                by[language][name] += happened?.[name] ?? 0;
            });
            const came = happened?.visit ?? 0;
            visits.set(day, (visits.get(day) ?? 0) + came);
            visitsBy.platform[platform] += came;
            visitsBy.language[language] += came;
        }
    }
    return { total, by, days: [...visits].map(([day, count]) => ({ day, visits: count })), visitsBy };
}
exports.ENOUGH_VISITS = 100;
function shareOf(count, of) {
    if (of < exports.ENOUGH_VISITS) {
        return null;
    }
    const z = 1.96;
    const share = Math.min(1, count / of);
    const middle = share + (z * z) / (2 * of);
    const spread = z * Math.sqrt((share * (1 - share) + (z * z) / (4 * of)) / of);
    const scale = 1 + (z * z) / of;
    return { share, low: Math.max(0, (middle - spread) / scale), high: Math.min(1, (middle + spread) / scale) };
}
exports.GOALS = {
    acted: { count: 'acted', of: 'results', atLeast: 0.35 },
    foundNothing: { count: 'foundNothing', of: 'searched', atMost: 0.15 },
    slow: { count: 'slow', of: 'visit', atMost: 0.05 },
    crashed: { count: 'crashed', of: 'visit', atMost: 0.01 },
};
function checkGoal(id, counts) {
    const goal = exports.GOALS[id];
    const rate = shareOf(counts[goal.count], counts[goal.of]);
    return rate && { ...rate, isBad: 'atLeast' in goal ? rate.high < goal.atLeast : rate.low > goal.atMost };
}
