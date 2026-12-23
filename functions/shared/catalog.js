// GENERATED from mobile/src/shared/catalog.ts. Edit that file, then run: npm run shared:build
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QUALITY_WORDS = exports.QUALITY_IDS = exports.SPECIFIC_WORDS = exports.CATEGORY_WORDS = exports.CATEGORY_IDS = exports.WIDE_AREAS = exports.AREAS = exports.OTHER_AREA_ID = exports.MARKET = void 0;
exports.isCategoryId = isCategoryId;
exports.getArea = getArea;
exports.isAreaId = isAreaId;
exports.MARKET = {
    id: 'qatar',
    name: { en: 'Qatar', ar: 'قطر' },
    timeZone: 'Asia/Qatar',
    utcOffsetMinutes: 180,
    bounds: { minLat: 24.45, maxLat: 26.25, minLng: 50.7, maxLng: 51.75 },
    center: { lat: 25.2867, lng: 51.5324 },
};
exports.OTHER_AREA_ID = 'qatar-other';
exports.AREAS = [
    {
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
exports.WIDE_AREAS = [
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
exports.CATEGORY_IDS = [
    'food',
    'coffee',
    'study',
    'outdoors',
    'fishing',
    'camping',
    'events',
    'family',
    'sights',
];
exports.CATEGORY_WORDS = {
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
exports.SPECIFIC_WORDS = {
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
exports.QUALITY_IDS = ['quiet', 'wifi', 'power', 'sunset', 'late', 'tea', 'sea', 'sports'];
exports.QUALITY_WORDS = {
    quiet: ['quiet', 'calm', 'peaceful', 'هادئ', 'هادئة', 'هدوء', 'رايق'],
    wifi: ['wifi', 'wi fi', 'internet', 'واي فاي', 'وايفاي', 'إنترنت'],
    power: ['socket', 'outlet', 'plug', 'charging', 'مقبس', 'مقابس', 'شاحن'],
    sunset: ['sunset', 'غروب', 'الغروب'],
    late: ['late', 'midnight', 'متأخر', 'متأخرة', 'سهر', 'سهرة'],
    tea: ['tea', 'شاي'],
    sea: ['sea', 'seafront', 'seaside', 'إطلالة بحرية', 'على البحر'],
    sports: ['sport', 'padel', 'football', 'running', 'gym', 'fitness', 'رياضة', 'بادل', 'كرة', 'جري', 'لياقة', 'نادي رياضي'],
};
function isCategoryId(value) {
    return typeof value === 'string' && exports.CATEGORY_IDS.includes(value);
}
function getArea(areaId) {
    return exports.AREAS.find((area) => area.id === areaId) ?? null;
}
function isAreaId(value) {
    return value === exports.OTHER_AREA_ID || (typeof value === 'string' && getArea(value) !== null);
}
