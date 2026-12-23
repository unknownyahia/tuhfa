/**
 * Areas and categories for the Qatar market.
 *
 * Source of truth for the app AND the backend. `npm run shared:build` copies it
 * to functions/shared. Never edit the copy.
 *
 * IDs are permanent: they are stored on every item. Names and aliases can change.
 */

export type LocalizedText = { en: string; ar: string };

export type Area = {
  id: string;
  name: LocalizedText;
  /** Other spellings people type. Normalized by search.ts, so case, diacritics and "ال" do not matter. Parts of an area are in landmarks.ts. */
  aliases: readonly string[];
  center: { lat: number; lng: number };
  /** Used only to suggest an area from a device position or a dropped pin. */
  radiusKm: number;
  /** Shown first in the area picker during the pilot. */
  launch: boolean;
};

export const MARKET = {
  id: 'qatar',
  name: { en: 'Qatar', ar: 'قطر' } as LocalizedText,
  timeZone: 'Asia/Qatar',
  /** Qatar has no daylight saving time. A market that does needs a real time zone library. */
  utcOffsetMinutes: 180,
  bounds: { minLat: 24.45, maxLat: 26.25, minLng: 50.7, maxLng: 51.75 },
  center: { lat: 25.2867, lng: 51.5324 },
} as const;

/** For pins outside every named area. Not offered in the picker. */
export const OTHER_AREA_ID = 'qatar-other';

export const AREAS: readonly Area[] = [
  {
    // The old middle of the city. "Doha" alone means all of it: see WIDE_AREAS.
    id: 'doha',
    name: { en: 'Central Doha', ar: 'وسط الدوحة' },
    aliases: ['doha centre', 'downtown doha', 'قلب الدوحة'],
    center: { lat: 25.2867, lng: 51.5324 },
    radiusKm: 4,
    launch: true,
  },
  {
    id: 'west-bay',
    name: { en: 'West Bay', ar: 'الخليج الغربي' },
    aliases: ['westbay', 'ويست باي'],
    center: { lat: 25.3273, lng: 51.5321 },
    radiusKm: 2.5,
    launch: false,
  },
  {
    id: 'the-pearl',
    name: { en: 'The Pearl', ar: 'اللؤلؤة' },
    aliases: ['pearl', 'pearl qatar', 'the pearl island', 'لؤلؤة قطر', 'جزيرة اللؤلؤة'],
    center: { lat: 25.3666, lng: 51.5538 },
    radiusKm: 2.5,
    launch: false,
  },
  {
    id: 'lusail',
    name: { en: 'Lusail', ar: 'لوسيل' },
    aliases: ['lusail city', 'مدينة لوسيل'],
    center: { lat: 25.4166, lng: 51.5104 },
    radiusKm: 5,
    launch: false,
  },
  {
    id: 'msheireb',
    name: { en: 'Msheireb', ar: 'مشيرب' },
    aliases: ['msheireb downtown', 'downtown msheireb', 'mushaireb', 'musheireb', 'mushayrib', 'مشيرب قلب الدوحة'],
    center: { lat: 25.2856, lng: 51.5267 },
    radiusKm: 0.4,
    launch: false,
  },
  {
    id: 'katara',
    name: { en: 'Katara', ar: 'كتارا' },
    aliases: ['katara cultural village', 'الحي الثقافي', 'الحي الثقافي كتارا'],
    center: { lat: 25.3548, lng: 51.5233 },
    radiusKm: 2.6,
    launch: false,
  },
  {
    id: 'education-city',
    name: { en: 'Education City', ar: 'المدينة التعليمية' },
    aliases: ['qatar foundation', 'qf', 'مؤسسة قطر'],
    center: { lat: 25.3160, lng: 51.4425 },
    radiusKm: 3,
    launch: true,
  },
  {
    id: 'aspire-zone',
    name: { en: 'Aspire Zone', ar: 'أسباير زون' },
    aliases: ['aspire', 'أسباير'],
    center: { lat: 25.2622, lng: 51.4484 },
    radiusKm: 2,
    launch: false,
  },
  {
    id: 'al-sadd',
    name: { en: 'Al Sadd', ar: 'السد' },
    aliases: ['sadd'],
    center: { lat: 25.2857, lng: 51.5050 },
    radiusKm: 3,
    launch: false,
  },
  {
    id: 'al-waab',
    name: { en: 'Al Waab', ar: 'الوعب' },
    aliases: ['waab', 'waab city'],
    center: { lat: 25.2471, lng: 51.4560 },
    radiusKm: 3,
    launch: false,
  },
  {
    id: 'al-wakrah',
    name: { en: 'Al Wakrah', ar: 'الوكرة' },
    aliases: ['wakrah', 'al wakra', 'wakra'],
    center: { lat: 25.1712, lng: 51.6036 },
    radiusKm: 6,
    launch: false,
  },
  {
    id: 'al-khor',
    name: { en: 'Al Khor', ar: 'الخور' },
    aliases: ['khor', 'khawr'],
    center: { lat: 25.6838, lng: 51.5057 },
    radiusKm: 8,
    launch: false,
  },
  {
    id: 'mesaieed',
    name: { en: 'Mesaieed & Sealine', ar: 'مسيعيد وسيلين' },
    aliases: ['mesaieed', 'messaied', 'مسيعيد'],
    center: { lat: 24.88, lng: 51.5 },
    radiusKm: 32,
    launch: false,
  },
  {
    id: 'umm-salal',
    name: { en: 'Umm Salal', ar: 'أم صلال' },
    aliases: ['um salal', 'umm slal', 'umm salal mohammed', 'أم صلال محمد'],
    center: { lat: 25.4149, lng: 51.4066 },
    radiusKm: 7.5,
    launch: false,
  },
  {
    id: 'dukhan',
    name: { en: 'Dukhan', ar: 'دخان' },
    aliases: [],
    center: { lat: 25.4246, lng: 50.7821 },
    radiusKm: 24,
    launch: false,
  },
  {
    id: 'al-rayyan',
    name: { en: 'Al Rayyan', ar: 'الريان' },
    aliases: ['rayyan', 'al rayan', 'rayan'],
    center: { lat: 25.2916, lng: 51.4245 },
    radiusKm: 4,
    launch: false,
  },
  {
    id: 'al-gharrafa',
    name: { en: 'Al Gharrafa', ar: 'الغرافة' },
    aliases: ['gharrafa', 'gharafa', 'al gharafa'],
    center: { lat: 25.3292, lng: 51.4464 },
    radiusKm: 2.5,
    launch: false,
  },
  // From here on: added on 23 December 2026, when an open map showed that a quarter of the real
  // places lay in no area at all. Names as signs and people write them there. See docs/PROBLEMS.md.
  {
    id: 'old-airport',
    name: { en: 'Old Airport', ar: 'المطار القديم' },
    aliases: ['matar qadeem', 'al matar al qadeem'],
    center: { lat: 25.246, lng: 51.558 },
    radiusKm: 2.6,
    launch: false,
  },
  {
    id: 'al-hilal',
    name: { en: 'Al Hilal', ar: 'الهلال' },
    aliases: ['hilal'],
    center: { lat: 25.252, lng: 51.534 },
    radiusKm: 2.7,
    launch: false,
  },
  {
    id: 'abu-hamour',
    name: { en: 'Abu Hamour', ar: 'أبو هامور' },
    aliases: ['hamour'],
    center: { lat: 25.238, lng: 51.492 },
    radiusKm: 2.6,
    launch: false,
  },
  {
    id: 'ain-khaled',
    name: { en: 'Ain Khaled', ar: 'عين خالد' },
    aliases: ['ain khalid'],
    center: { lat: 25.213, lng: 51.465 },
    radiusKm: 4.2,
    launch: false,
  },
  {
    id: 'madinat-khalifa',
    name: { en: 'Madinat Khalifa', ar: 'مدينة خليفة' },
    aliases: ['madinath khalifa', 'khalifa town', 'madinat khalifa north', 'madinat khalifa south'],
    center: { lat: 25.325, lng: 51.482 },
    radiusKm: 2.6,
    launch: false,
  },
  {
    id: 'al-duhail',
    name: { en: 'Al Duhail', ar: 'الدحيل' },
    aliases: ['duhail', 'leabaib', 'لعبيب'],
    center: { lat: 25.368, lng: 51.462 },
    radiusKm: 3,
    launch: false,
  },
  {
    id: 'hamad-airport',
    name: { en: 'Hamad Airport', ar: 'مطار حمد' },
    aliases: ['hamad international airport', 'doha airport', 'doha international airport', 'مطار حمد الدولي', 'مطار الدوحة', 'مطار الدوحة الدولي'],
    center: { lat: 25.265, lng: 51.613 },
    radiusKm: 2.5,
    launch: false,
  },
  {
    id: 'al-wajba',
    name: { en: 'Al Wajba', ar: 'الوجبة' },
    aliases: ['wajba', 'wajbah'],
    center: { lat: 25.31, lng: 51.365 },
    radiusKm: 4.5,
    launch: false,
  },
  {
    id: 'al-shahaniya',
    name: { en: 'Al Shahaniya', ar: 'الشحانية' },
    aliases: ['shahaniya', 'shahaniyah', 'sheehaniya', 'samriya', 'السامرية'],
    center: { lat: 25.371, lng: 51.229 },
    radiusKm: 6,
    launch: false,
  },
  {
    id: 'simaisma',
    name: { en: 'Simaisma', ar: 'سميسمة' },
    aliases: ['semaisma'],
    center: { lat: 25.577, lng: 51.487 },
    radiusKm: 5,
    launch: false,
  },
  {
    id: 'al-shamal',
    name: { en: 'Al Shamal', ar: 'الشمال' },
    aliases: ['shamal', 'madinat al shamal', 'madinat ash shamal', 'مدينة الشمال'],
    center: { lat: 26.05, lng: 51.25 },
    radiusKm: 20,
    launch: false,
  },
  {
    id: 'salwa',
    name: { en: 'Salwa', ar: 'سلوى' },
    aliases: ['salwa beach', 'abu samra', 'bu samra', 'أبو سمرة', 'شاطئ سلوى'],
    center: { lat: 24.8, lng: 50.85 },
    radiusKm: 12,
    launch: false,
  },
];

export type WideArea = { id: string; name: LocalizedText; aliases: readonly string[]; areaIds: readonly string[] };

/**
 * What people mean by "Doha": the whole city. Cafes in West Bay, Katara and Lusail call themselves
 * "Doha" as often as those in the old middle. Only a search can be this wide. An item has one of the areas inside.
 */
export const WIDE_AREAS: readonly WideArea[] = [
  {
    id: 'doha-city',
    name: { en: 'Doha', ar: 'الدوحة' },
    aliases: ['doha city', 'مدينة الدوحة'],
    areaIds: [
      'doha', 'west-bay', 'the-pearl', 'lusail', 'msheireb', 'katara', 'education-city', 'aspire-zone', 'al-sadd', 'al-waab', 'al-rayyan', 'al-gharrafa',
      'old-airport', 'al-hilal', 'abu-hamour', 'ain-khaled', 'madinat-khalifa', 'al-duhail', 'hamad-airport',
    ],
  },
];

export const CATEGORY_IDS = [
  'food',
  'coffee',
  'study',
  'outdoors',
  'fishing',
  'camping',
  'events',
  'family',
  'sights',
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

/**
 * Words that mean a category. A query made only of these becomes a filter, not a text search.
 * Arabic broken plurals (مطاعم, مقاهي, عوائل) are listed because no light stemmer can find them.
 */
export const CATEGORY_WORDS: Record<CategoryId, readonly string[]> = {
  food: [
    'food', 'drinks', 'eat', 'restaurant', 'dining', 'lunch', 'dinner', 'breakfast', 'dessert', 'sweets',
    'طعام', 'أكل', 'مأكولات', 'مطعم', 'مطاعم', 'غداء', 'عشاء', 'فطور', 'حلويات', 'حلى',
  ],
  coffee: [
    'coffee', 'cafe', 'café', 'caffe', 'espresso', 'latte', 'roastery', 'karak',
    'قهوة', 'قهاوي', 'مقهى', 'مقاهي', 'كافيه', 'كافيهات', 'كوفي', 'إسبريسو', 'كرك',
  ],
  study: [
    'study', 'studying', 'work', 'library', 'coworking',
    'دراسة', 'مذاكرة', 'عمل', 'مكتبة',
  ],
  outdoors: [
    'outdoor', 'park', 'garden', 'walk', 'walking', 'beach', 'promenade', 'waterfront',
    'خارجي', 'حديقة', 'حدائق', 'ممشى', 'مشي', 'شاطئ', 'شواطئ', 'بحر',
  ],
  fishing: ['fishing', 'fish', 'pier', 'صيد', 'سمك', 'حداق'],
  camping: ['camping', 'camp', 'tent', 'desert', 'تخييم', 'مخيم', 'مخيمات', 'خيمة', 'صحراء', 'كشتة'],
  events: [
    'event', 'festival', 'concert', 'activity', 'activities',
    'فعالية', 'فعاليات', 'مهرجان', 'مهرجانات', 'حفل', 'حفلات', 'نشاط', 'أنشطة',
  ],
  family: [
    'family', 'kid', 'kids', 'children', 'child', 'playground',
    'عائلة', 'عائلات', 'عوائل', 'عائلي', 'أسرة', 'أطفال', 'طفل', 'ألعاب',
  ],
  sights: [
    'sight', 'sightseeing', 'landmark', 'museum', 'gallery', 'culture', 'art',
    'معالم', 'معلم', 'متحف', 'متاحف', 'معرض', 'معارض', 'ثقافة', 'ثقافي', 'سياحة',
  ],
};

/**
 * Kinds of food and places that are looked for by name. They stay plain words, so "pizza" finds what says
 * pizza. Only when nothing does, the search falls back to the category. Mostly from the names of real places here.
 */
export const SPECIFIC_WORDS: Partial<Record<CategoryId, readonly string[]>> = {
  food: [
    'pizza', 'burger', 'shawarma', 'sushi', 'grill', 'bbq', 'steak', 'steakhouse', 'kebab', 'kabab', 'chicken', 'mandi', 'biryani', 'sandwich', 'pasta',
    'noodles', 'falafel', 'seafood', 'salad', 'pancake', 'bakery', 'cake', 'donuts', 'ice cream', 'juice', 'cafeteria', 'kitchen', 'cuisine', 'buffet',
    'turkish', 'indian', 'lebanese', 'afghan', 'italian', 'chinese', 'persian', 'filipino', 'moroccan', 'yemeni', 'syrian', 'egyptian', 'thai', 'japanese',
    'بيتزا', 'برجر', 'برغر', 'شاورما', 'سوشي', 'مشاوي', 'مشويات', 'ستيك', 'كباب', 'دجاج', 'مندي', 'برياني', 'ساندويتش', 'باستا', 'فلافل', 'سلطة', 'مخبز',
    'مخابز', 'كيك', 'دونات', 'آيس كريم', 'عصير', 'عصائر', 'كافتيريا', 'مطبخ', 'مطابخ', 'بوفيه', 'فطاير', 'مناقيش', 'تركي', 'هندي', 'لبناني', 'أفغاني',
    'إيطالي', 'صيني', 'إيراني', 'مغربي', 'يمني', 'سوري', 'مصري', 'ياباني',
  ],
  coffee: ['matcha', 'cappuccino', 'v60', 'cold brew', 'ماتشا', 'كابتشينو', 'محمصة'],
  outdoors: ['swimming', 'picnic', 'cycling', 'kayak', 'mangroves', 'سباحة', 'نزهة', 'دراجات', 'كاياك', 'قرم'],
  sights: ['mosque', 'fort', 'tower', 'souq', 'heritage', 'مسجد', 'قلعة', 'برج', 'سوق', 'تراث'],
};

/** Qualities people search for that are not categories. Indexed from tags and text in either language. */
export const QUALITY_IDS = ['quiet', 'wifi', 'power', 'sunset', 'late', 'tea', 'sea', 'sports'] as const;

export type QualityId = (typeof QUALITY_IDS)[number];

export const QUALITY_WORDS: Record<QualityId, readonly string[]> = {
  quiet: ['quiet', 'calm', 'peaceful', 'هادئ', 'هادئة', 'هدوء', 'رايق'],
  wifi: ['wifi', 'wi fi', 'internet', 'واي فاي', 'وايفاي', 'إنترنت'],
  power: ['socket', 'outlet', 'plug', 'charging', 'مقبس', 'مقابس', 'شاحن'],
  sunset: ['sunset', 'غروب', 'الغروب'],
  late: ['late', 'midnight', 'متأخر', 'متأخرة', 'سهر', 'سهرة'],
  tea: ['tea', 'شاي'],
  sea: ['sea', 'seafront', 'seaside', 'إطلالة بحرية', 'على البحر'],
  sports: ['sport', 'padel', 'football', 'running', 'gym', 'fitness', 'رياضة', 'بادل', 'كرة', 'جري', 'لياقة', 'نادي رياضي'],
};

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === 'string' && (CATEGORY_IDS as readonly string[]).includes(value);
}

export function getArea(areaId: string | null | undefined): Area | null {
  return AREAS.find((area) => area.id === areaId) ?? null;
}

export function isAreaId(value: unknown): value is string {
  return value === OTHER_AREA_ID || (typeof value === 'string' && getArea(value) !== null);
}
