/**
 * What the team learns about use, without learning anything about a person.
 *
 * A visit sends the names below, each at most once. The backend adds one to a counter for the day.
 * No account, address, position, search text or item goes with it, so there is nothing to look up.
 */
/**
 * General things that have no category here. When a search for one of them finds nothing, a counter
 * goes up. So we learn what is missing, and still never keep a word that someone typed.
 */
export const WANTED = {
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
} as const satisfies Record<string, readonly string[]>;
export type WantedId = keyof typeof WANTED;
export const WANTED_IDS = Object.keys(WANTED) as WantedId[];

const STEPS = [
  /** The app was opened, or came back after half an hour. */
  'visit',
  /** A list showed something. */
  'results',
  /** The first list took more than three seconds. */
  'slow',
  /** Something was searched for. It was found only after a second try, or not at all. */
  'searched',
  'guessed',
  'foundNothing',
  /** A place, an update or an event was opened, and led to directions, a website or a save. */
  'opened',
  'acted',
  'crashed',
] as const;
export type Happening = (typeof STEPS)[number] | `want_${WantedId}`;
export const HAPPENINGS: readonly Happening[] = [...STEPS, ...WANTED_IDS.map((id) => `want_${id}` as const)];

export const PLATFORMS = ['web', 'ios', 'android'] as const;
export type Platform = (typeof PLATFORMS)[number];
export type UsageGroup = `${Platform}_${'en' | 'ar'}`;

/** usage/{day}_{shard}. Several documents for a day, because one can only be written about once a second. */
export type UsageShard = { day: string; counts: Partial<Record<UsageGroup, Partial<Record<Happening, number>>>> };

export type UsageSummary = {
  total: Record<Happening, number>;
  /** The same by language: a search that only works in one of them must not hide behind the other. */
  by: Record<'en' | 'ar', Record<Happening, number>>;
  /** In the order they were asked for, also when nobody came. */
  days: Array<{ day: string; visits: number }>;
  visitsBy: { platform: Record<Platform, number>; language: Record<'en' | 'ar', number> };
};

export function sumUsage(shards: readonly UsageShard[], days: readonly string[]): UsageSummary {
  const zero = () => Object.fromEntries(HAPPENINGS.map((name) => [name, 0])) as Record<Happening, number>;
  const total = zero();
  const by = { en: zero(), ar: zero() };
  const visits = new Map(days.map((day) => [day, 0]));
  const visitsBy = { platform: { web: 0, ios: 0, android: 0 }, language: { en: 0, ar: 0 } };

  for (const { day, counts } of shards) {
    if (!visits.has(day)) {
      continue;
    }
    for (const [group, happened] of Object.entries(counts)) {
      const [platform, language] = group.split('_') as [Platform, 'en' | 'ar'];
      HAPPENINGS.forEach((name) => {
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

export type Share = { share: number; low: number; high: number };

/** Fewer visits than this say too little about a share to show one. */
export const ENOUGH_VISITS = 100;

/**
 * A share, and the range it is really in 95 times out of 100 (Wilson). With 100 visits that range
 * is about 19 points wide, so two weeks that look different may well be the same.
 */
export function shareOf(count: number, of: number): Share | null {
  if (of < ENOUGH_VISITS) {
    return null;
  }
  const z = 1.96;
  const share = Math.min(1, count / of);
  const middle = share + (z * z) / (2 * of);
  const spread = z * Math.sqrt((share * (1 - share) + (z * z) / (4 * of)) / of);
  const scale = 1 + (z * z) / of;
  return { share, low: Math.max(0, (middle - spread) / scale), high: Math.min(1, (middle + spread) / scale) };
}

/**
 * What is good enough. docs/PRODUCTION_ROADMAP.md says the same numbers to people, and
 * `npm run docs:check` compares the two. A share counts as bad only when all of the range it can
 * really be in is.
 */
export const GOALS = {
  /** Of the visits that saw something: how many used it. */
  acted: { count: 'acted', of: 'results', atLeast: 0.35 },
  foundNothing: { count: 'foundNothing', of: 'searched', atMost: 0.15 },
  slow: { count: 'slow', of: 'visit', atMost: 0.05 },
  crashed: { count: 'crashed', of: 'visit', atMost: 0.01 },
} as const satisfies Record<string, { count: Happening; of: Happening } & ({ atLeast: number } | { atMost: number })>;
export type GoalId = keyof typeof GOALS;

/** Null when too little happened to say. */
export function checkGoal(id: GoalId, counts: Record<Happening, number>): (Share & { isBad: boolean }) | null {
  const goal = GOALS[id];
  const rate = shareOf(counts[goal.count], counts[goal.of]);
  return rate && { ...rate, isBad: 'atLeast' in goal ? rate.high < goal.atLeast : rate.low > goal.atMost };
}
