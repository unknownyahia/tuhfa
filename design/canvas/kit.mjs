import fs from 'node:fs';

/** Shared pieces of the canvas: colours, type, icons, art, and the parts that repeat on every screen. */

export const DISPLAY = "Kufam, 'IBM Plex Sans Arabic', sans-serif";
export const TEXT = "'IBM Plex Sans Arabic', system-ui, sans-serif";

export const DAY = {
  name: 'day', ground: '#FFFFFF', shell: '#EEF4F3', line: '#D9E4E2', ink: '#0F2A2E', ink2: '#35504F', ink3: '#50686A',
  accent: '#C2185B', fill: '#C2185B', accentSoft: '#FCE8EF', sea: '#0E6B75', seaSoft: '#E0F0EF', karak: '#8A5200', karakSoft: '#FDF0D8',
  sidra: '#23694A', sidraSoft: '#E2F2E8', danger: '#B3261E', dangerSoft: '#FCEAE8', float: '#FFFFFF', floatInk: '#0F2A2E', shadow: 'rgba(11,55,63,.18)',
  land: '#F6EFE2', landEdge: '#E6D8BF', water: '#CFE7E6', shoal1: '#DDF0EE', shoal2: '#C2E0DF', onMap: '#35504F',
};
export const NIGHT = {
  name: 'night', ground: '#0A1F27', shell: '#12303A', line: '#23454F', ink: '#F0F7F5', ink2: '#C6D8D6', ink3: '#9AB3B4',
  accent: '#FF7FAE', fill: '#CF1F63', accentSoft: '#3A1B31', sea: '#7CCFCF', seaSoft: '#123F47', karak: '#F5BD63', karakSoft: '#3A2D18',
  sidra: '#86D3A8', sidraSoft: '#15392F', danger: '#FF9B8F', dangerSoft: '#3D2022', float: '#183B46', floatInk: '#F0F7F5', shadow: 'rgba(0,0,0,.45)',
  land: '#1B3F49', landEdge: '#2C5661', water: '#0C2832', shoal1: '#14343F', shoal2: '#102E38', onMap: '#C6D8D6',
};

/** The pictures as they are called on the canvas. */
const ASSET = {
  'bay-dawn': '25271068e3bf25efc794135b5f037619', 'bay-day': '89515c56fc3117665ca34912933cc990', 'bay-dusk': 'f802d6c7c0c8a59c39a9a30053068be2', 'bay-night': '6c05caaa3c46b35e7645ad6f18c01272',
  'bay-dawn-wide': '3e9bd8ce5675c8871b2b1dc176e79c0e', 'bay-day-wide': '74ddd52dab9cd29b8d91e09af69c1d85', 'bay-dusk-wide': '9fa7e2511d951fc0caba427fef0ac921', 'bay-night-wide': '75760f6c572ddd1bd8553aaa0a39c6b4',
  coffee: 'b1d4a40043ab17dd4461e7d9c179b9a7', food: '26c3532d48284468b6c16cfdb0486db9', study: 'e31c669a09a177bb46eb6fbff152fb3b', outdoors: 'cb4b6a4fa61b40492ed242e2908e7af7',
  fishing: '740d6165a33ab1bae3c09a4bbf1f433e', camping: '79c0e373db42dc326fa090fe269999e5', events: '038743dd030e3535796a2faad901b599', family: 'e6f924dc77e7b7908c0fb98476f67f6b', sights: '9ea26f558592849153acdf68ca11a16b',
};
export const src = (name) => (process.argv.includes('--here') ? `../../../mobile/assets/art/${name}.webp` : `/_blob/${ASSET[name]}`);

/** A plate, cropped. `zoom` and `at` give two coffee places different pictures from one drawing. */
export function art(name, w, h, { r = 20, at = '50% 50%', zoom = 1, flip = false, extra = '' } = {}) {
  const size = typeof w === 'number' ? `${w}px` : w;
  const tall = typeof h === 'number' ? `${h}px` : h;
  const t = [zoom !== 1 ? `scale(${zoom})` : '', flip ? 'scaleX(-1)' : ''].filter(Boolean).join(' ');
  return `<span aria-hidden="true" style="display: block; overflow: hidden; width: ${size}; height: ${tall}; border-radius: ${r}px; ${extra}"><img alt="" src="${src(name)}" style="display: block; width: 100%; height: 100%; object-fit: cover; object-position: ${at}${t ? `; transform: ${t}; transform-origin: ${at}` : ''}"></span>`;
}

// ---- Icons: 24 x 24, one stroke, drawn from things found here ------------------------------------
export const ICONS = {
  home: ['M4 11.2L12 4l8 7.200V20h-5.400v-5.600H9.400V20H4z'],
  explore: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M15.800 8.200l-2.300 5.300-5.300 2.300 2.300-5.300z'],
  post: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M12 7.800v8.400M7.800 12h8.400'],
  person: ['M12 4.500a3.800 3.800 0 1 0 0 7.600a3.800 3.800 0 1 0 0-7.600z', 'M4.700 20.200c.8-4 3.700-5.700 7.300-5.700s6.500 1.700 7.300 5.700'],
  bell: ['M6.200 16.500V11a5.800 5.800 0 0 1 11.600 0v5.500l1.500 2H4.700z', 'M10.200 21.300h3.600'],
  search: ['M11 4.500a6.500 6.500 0 1 0 0 13a6.500 6.500 0 1 0 0-13z', 'M16 16l4.300 4.300'],
  pin: ['M12 21c-4.500-4.600-6.800-8-6.800-11a6.800 6.800 0 0 1 13.600 0c0 3-2.300 6.400-6.800 11z', 'M12 7.700a2.400 2.400 0 1 0 0 4.800a2.400 2.400 0 1 0 0-4.800z'],
  save: ['M7 4h10v16.200l-5-3.900-5 3.900z'],
  heart: ['M12 20C6.500 16 3.800 12.800 3.800 9.300A4.300 4.300 0 0 1 12 7.600a4.300 4.300 0 0 1 8.200 1.700C20.200 12.800 17.500 16 12 20z'],
  comment: ['M4.500 5.500h15v10.800h-8.300L7 20v-3.700H4.500z'],
  share: ['M12 14.500V4M8 7.600l4-3.800 4 3.800', 'M5 12.500V20h14v-7.500'],
  directions: ['M12 3.200l8.800 8.800-8.800 8.800L3.200 12z', 'M9.300 14.500V12h5.400M12.700 9.800l2.200 2.200-2.200 2.200'],
  clock: ['M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 1 0 0-17z', 'M12 7.300V12l3.200 2'],
  calendar: ['M4.500 6.500h15V20h-15z', 'M4.500 10.700h15M8.500 4v4M15.500 4v4'],
  check: ['M5 12.500l4.500 4.500L19 7.500'],
  flag: ['M6 21V4.500h12l-2.700 4 2.700 4H6'],
  block: ['M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 1 0 0-17z', 'M6 6l12 12'],
  trash: ['M5 7h14M9.500 7V4.500h5V7M7 7l.8 13h8.400L17 7M10.300 11v5.500M13.700 11v5.500'],
  globe: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M3.200 12h17.600M12 3c2.600 2.600 3.800 5.600 3.800 9s-1.200 6.400-3.800 9c-2.600-2.600-3.800-5.600-3.800-9S9.400 5.600 12 3z'],
  back: ['M14.500 5l-7 7 7 7'],
  next: ['M9.500 5l7 7-7 7'],
  down: ['M6 9.500l6 6 6-6'],
  close: ['M6 6l12 12M18 6L6 18'],
  sort: ['M4 7h16M7 12h10M10 17h4'],
  list: ['M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01'],
  map: ['M4 6.500l5-2 6 2 5-2v13l-5 2-6-2-5 2z', 'M9 4.500v13M15 6.500v13'],
  locate: ['M12 6.500a5.500 5.500 0 1 0 0 11a5.500 5.500 0 1 0 0-11z', 'M12 3v3.500M12 17.500V21M3 12h3.500M17.500 12H21M12 12h.01'],
  offline: ['M4 4l16 16M8.500 15.500a5 5 0 0 1 7 0M5.300 12.300A9.500 9.500 0 0 1 9 10M13.300 9.200a9.500 9.500 0 0 1 5.400 3.100M12 19h.01'],
  lock: ['M6 10.500h12V20H6z', 'M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500'],
  mail: ['M3.500 6h17v12.500h-17z', 'M3.500 7.200l8.500 6.300 8.500-6.300'],
  eye: ['M2.800 12C5 7.800 8.200 5.800 12 5.800s7 2 9.200 6.200c-2.200 4.200-5.400 6.200-9.200 6.200S5 16.200 2.800 12z', 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z'],
  settings: ['M12 3.200l1.500 2.600 2.900-.7.700 2.900 2.600 1.300-1.200 2.700 1.200 2.700-2.600 1.300-.7 2.900-2.900-.7-1.500 2.600-1.500-2.600-2.900.7-.7-2.900-2.600-1.300 1.200-2.700-1.200-2.700 2.600-1.300.7-2.900 2.900.7z', 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z'],
  download: ['M12 4v10.500M8 11l4 4 4-4M5 19.500h14'],
  external: ['M13.500 5H19v5.500M19 5l-8.500 8.500M16.500 14v5H5V7.500h5'],
  info: ['M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 1 0 0-17z', 'M12 11v5.300M12 7.700h.01'],
  warning: ['M12 4.200l9 15.600H3z', 'M12 10.300v4.500M12 17.200h.01'],
  building: ['M5 20.500V5.500L13 3v17.500M13 9h6v11.500M3 20.500h18M8 9h2M8 13h2M8 17h2M16 13h.01M16 17h.01'],
  shield: ['M12 3.500l7.500 2.700v5.500c0 4.300-2.900 7.400-7.500 8.800-4.600-1.400-7.500-4.500-7.500-8.800V6.200z'],
  edit: ['M5 19h3.500L19 8.500 15.500 5 5 15.500zM13.500 7l3.500 3.500'],
  more: ['M6 12h.01M12 12h.01M18 12h.01'],
  wifi: ['M4 10.500a11.500 11.500 0 0 1 16 0M7 14a7.200 7.200 0 0 1 10 0M12 18.500h.01'],
  plug: ['M8.500 3.500V8M15.500 3.500V8M6 8h12v3a6 6 0 0 1-12 0zM12 17v3.500'],
  quiet: ['M4.500 9.500v5h3l4.500 4V5.500l-4.500 4zM16 9.700l4.500 4.600M20.500 9.700L16 14.300'],
  // Categories
  coffee: ['M9 8.500h5.600c-.3 2 .2 3 1 4.300 1.200 2 .9 4.700-1 6.900H9c-1.900-2.200-2.200-4.900-1-6.900.8-1.300 1.300-2.300 1-4.300z', 'M9 8.500c0-2 1.200-3.100 2.800-3.100s2.800 1.100 2.800 3.100M11.800 5.400V3.700M15.700 12.800c2.300-.3 3-2.600 4.800-5.500M8.800 9.500C5.500 8.700 3.900 10.400 3.900 12.500s1.300 3.600 3.300 4.100'],
  food: ['M3.500 12.500h17c0 4-3.500 7-8.500 7s-8.500-3-8.500-7z', 'M8.500 9c-1-1.200 1-2 0-3.500M12 9c-1-1.200 1-2 0-3.500M15.500 9c-1-1.200 1-2 0-3.500'],
  study: ['M12 7.500C10 5.800 7 5.200 3.500 5.500v12.200c3.500-.3 6.500.3 8.500 2 2-1.700 5-2.300 8.500-2V5.500C17 5.200 14 5.800 12 7.500zM12 7.500v12.200'],
  outdoors: ['M12.400 20.500c-.6-4-.4-7.500.4-11', 'M12.800 9.500C10.800 6.500 7.300 6.200 5 8M12.800 9.500c-2.800-.8-5.700.5-6.800 3.500M12.800 9.500c.3-3.200 3-5 6-4.500M12.800 9.500c2.800-1.200 5.800 0 7 3M12.800 9.500C12.500 7 11 4.800 8.800 4M8.500 20.500h8'],
  fishing: ['M3.500 12c2.500-4 6-5.500 9.500-5.500 2.500 0 4.500 1 6 2.700l2-1.700v9l-2-1.700c-1.500 1.700-3.500 2.700-6 2.700-3.500 0-7-1.500-9.500-5.500z', 'M8 11h.01M12 9c1 2 1 4 0 6'],
  camping: ['M3 19.500L12 5l9 14.500z', 'M12 5V3.300M12 12l-4.200 7.500M12 12l4.200 7.500'],
  events: ['M9 8h6l2.500 4-1.800 6H8.300l-1.800-6z', 'M9 8c0-1.600 1.200-2.700 3-2.700s3 1.100 3 2.700M12 5.300V3M8.300 18l1.200 2.500h5l1.200-2.500M6.500 12h11M12 8v10'],
  family: ['M13 3.500l7 6-9 7.500-4-8.500z', 'M13 3.500l-2 13.500M20 9.500l-13-1M11 17c-1 1.200-3 .8-3.500 2.200-.3 1 .5 1.600 0 2.300'],
  sights: ['M4 20.500V8h1.800v1.800h1.700V8h1.800v5h5.400V8h1.800v1.800h1.700V8H20v12.500z', 'M10 20.500v-3a2 2 0 0 1 4 0v3'],
};
export function icon(name, size = 24, colour = 'currentColor', { w = 1.75, fill = 'none', flip = false, label = '' } = {}) {
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg ${a11y} width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" style="flex: none${flip ? '; transform: scaleX(-1)' : ''}">${ICONS[name].map((d) => `<path d="${d}"></path>`).join('')}</svg>`;
}

/** The mark: the letter ت, a shell holding two pearls. */
export function mark(size, colour = 'currentColor', pearl = colour) {
  return `<svg aria-hidden="true" width="${size}" height="${Math.round(size * 0.8 * 10) / 10}" viewBox="0 0 40 32" fill="none" style="flex: none"><path d="M5 13c0 10.500 6.500 15 15 15s15-4.500 15-15" stroke="${colour}" stroke-width="5.500" stroke-linecap="round"></path><circle cx="14.500" cy="6.500" r="3.700" fill="${pearl}"></circle><circle cx="25.500" cy="6.500" r="3.700" fill="${pearl}"></circle></svg>`;
}

// ---- Words -----------------------------------------------------------------------------------------
export const PLACES = {
  quiet: { en: 'Quiet Page Cafe', ar: 'مقهى الصفحة الهادئة', cat: 'coffee', area: ['Msheireb', 'مشيرب'], km: '1.2', art: ['coffee', {}], body: ['Long tables, soft light and plenty of sockets.', 'طاولات طويلة وإضاءة هادئة ومقابس كثيرة.'], at: [25.2868, 51.5262] },
  marina: { en: 'Marina Roasters', ar: 'محمصة المارينا', cat: 'coffee', area: ['Lusail', 'لوسيل'], km: '15', art: ['coffee', { zoom: 1.9, at: '82% 78%' }], body: ['Small-batch coffee beside the water.', 'قهوة محمصة بكميات صغيرة بجانب الماء.'], at: [25.4181, 51.5219] },
  hall: { en: 'North Reading Hall', ar: 'قاعة القراءة الشمالية', cat: 'study', area: ['Education City', 'المدينة التعليمية'], km: '9.5', art: ['study', {}], body: ['A silent hall that stays open late in exam season.', 'قاعة صامتة تفتح حتى وقت متأخر في موسم الاختبارات.'], at: [25.3182, 51.4381] },
  dates: { en: 'Date Court Sweets', ar: 'حلويات ساحة التمر', cat: 'food', area: ['Al Sadd', 'السد'], km: '3', art: ['coffee', { zoom: 2.1, at: '8% 86%' }], body: ['Warm date cake and karak until late.', 'كيك التمر الدافئ والكرك حتى وقت متأخر.'], at: [25.2822, 51.4968] },
  loop: { en: 'Shaded Loop', ar: 'الممشى المظلل', cat: 'outdoors', area: ['Aspire Zone', 'أسباير زون'], km: '9.1', art: ['outdoors', {}], body: ['A flat two-kilometre loop with trees and water taps.', 'مسار مستوٍ بطول كيلومترين مع أشجار ومياه شرب.'], at: [25.2614, 51.4402] },
  stage: { en: 'Lantern Stage', ar: 'مسرح الفانوس', cat: 'sights', area: ['Katara', 'كتارا'], km: '8.2', art: ['events', {}], body: ['An open-air stage with free evenings on weekends.', 'مسرح مفتوح بأمسيات مجانية في عطلة نهاية الأسبوع.'], at: [25.3602, 51.5263] },
  table: { en: 'Pearl Family Table', ar: 'مائدة اللؤلؤة العائلية', cat: 'food', area: ['The Pearl', 'اللؤلؤة'], km: '9.5', art: ['food', {}], body: ['Big sharing plates and a play corner for children.', 'أطباق كبيرة للمشاركة وركن لعب للأطفال.'], at: [25.3691, 51.5512] },
  pier: { en: 'Old Pier', ar: 'الرصيف القديم', cat: 'fishing', area: ['Al Wakrah', 'الوكرة'], km: '15', art: ['fishing', {}], body: ['A calm pier for an evening with a rod.', 'رصيف هادئ لأمسية صيد.'], at: [25.1712, 51.6101] },
  camp: { en: 'Dune Edge Camp', ar: 'مخيم حافة الكثبان', cat: 'camping', area: ['Mesaieed & Sealine', 'مسيعيد وسيلين'], km: '48', art: ['camping', {}], body: ['Flat ground for tents close to the dunes.', 'أرض مستوية للخيام بالقرب من الكثبان.'], at: [24.8601, 51.4702] },
  steps: { en: 'Bay Steps', ar: 'درجات الخليج', cat: 'outdoors', area: ['West Bay', 'الخليج الغربي'], km: '3.8', art: ['bay-dusk', { at: '70% 60%' }], body: ['Wide steps by the water with the skyline behind you.', 'درجات واسعة بجانب الماء وخلفها أفق المدينة.'], at: [25.3211, 51.5302] },
};
export const CATS = [
  ['coffee', 'Coffee', 'قهوة'], ['food', 'Food & Drinks', 'مأكولات ومشروبات'], ['study', 'Study & Work', 'دراسة وعمل'], ['outdoors', 'Outdoors', 'خارجي'], ['fishing', 'Fishing', 'الصيد'],
  ['camping', 'Camping', 'التخييم'], ['events', 'Events', 'فعاليات'], ['family', 'Family', 'عائلة'], ['sights', 'Sights', 'معالم'],
];
export const catName = (id, l) => esc(CATS.find(([c]) => c === id)[l === 'ar' ? 2 : 1]);
export const esc = (t) => t.replace(/&(?!amp;|lt;|gt;|#)/g, '&amp;');
export const pick = (l, en, ar) => esc(l === 'ar' ? ar : en);
export const areaOf = (p, l) => esc(p.area[l === 'ar' ? 1 : 0]);
export const away = (p, l) => (l === 'ar' ? `يبعد ${p.km} كم` : `${p.km} km away`);

// ---- Parts -----------------------------------------------------------------------------------------
export const h2 = (P, l, text, more = '', href = 'Explore', suffix = '') => `<div style="display: flex; align-items: baseline; justify-content: space-between; gap: 16px"><h2 style="margin: 0; font-family: ${DISPLAY}; font-weight: 700; font-size: 23px; line-height: ${l === 'ar' ? 34 : 30}px${l === 'ar' ? '' : '; letter-spacing: -0.3px'}">${text}</h2>${more ? `<a href="${href}${suffix}.dc.html" style="flex: none; font-size: 15px; line-height: 24px; font-weight: 500; color: ${P.accent}">${more}</a>` : ''}</div>`;

const AVATARS = ['#0E6B75', '#8A4B12', '#8E1145', '#2F6E58', '#46495F'];
/** A person, and how fresh their news is: the ring empties over a day. */
export function ring(P, l, name, hours, size = 46, colour = 0) {
  const c = 2 * Math.PI * 21;
  const left = Math.max(0.03, 1 - hours / 24);
  const spoken = pick(l, `${name}, ${hours < 1 ? `${Math.round(hours * 60)} minutes` : `${hours} hours`} ago`, `${name}`);
  return `<svg role="img" aria-label="${spoken}" width="${size}" height="${size}" viewBox="0 0 46 46" style="flex: none"><circle cx="23" cy="23" r="21" fill="none" stroke="${P.line}" stroke-width="2.500"></circle><circle cx="23" cy="23" r="21" fill="none" stroke="${P.accent}" stroke-width="2.500" stroke-linecap="round" stroke-dasharray="${(c * left).toFixed(1)} ${c.toFixed(1)}" transform="${l === 'ar' ? 'matrix(-1 0 0 1 46 0) ' : ''}rotate(-90 23 23)"></circle><circle cx="23" cy="23" r="17" fill="${AVATARS[colour]}"></circle><text x="23" y="${l === 'ar' ? 26.5 : 29}" text-anchor="middle" font-family="Kufam, sans-serif" font-size="17" font-weight="600" fill="#FFFFFF">${name.trim()[0]}</text></svg>`;
}

export const NOTES = {
  seats: { by: ['Noor', 'نور'], h: 0.42, col: 0, dir: 'ltr', title: 'Plenty of seats right now', body: 'Half the long table is free and the wifi is quick.', place: 'quiet', time: ['25 min ago', 'قبل 25 دقيقة'] },
  ethiopia: { by: ['Yousef', 'يوسف'], h: 1.2, col: 1, dir: 'rtl', title: 'قهوة اليوم من إثيوبيا', body: 'حمصوها أمس، والمكان هادئ الآن.', place: 'marina', time: ['1 hr ago', 'قبل ساعة'] },
  breeze: { by: ['Yousef', 'يوسف'], h: 3, col: 1, dir: 'ltr', title: 'Lovely breeze on the loop', body: 'Cool enough to walk now. The east side is quieter.', place: 'loop', time: ['3 hr ago', 'قبل 3 ساعات'] },
  fountain: { by: ['Noor', 'نور'], h: 5, col: 0, dir: 'rtl', title: 'نافورة تعمل الآن للأطفال', body: 'النافورة قرب الممشى تعمل، والأطفال مستمتعون. أحضروا ملابس إضافية.', place: null, area: ['Lusail', 'لوسيل'], time: ['5 hr ago', 'قبل 5 ساعات'] },
  cake: { by: ['Tuhfa member', 'عضو في تحفة'], h: 7, col: 4, dir: 'ltr', title: 'Date cake is back', body: 'They only bake it in winter. Go before eight.', place: 'dates', time: ['7 hr ago', 'قبل 7 ساعات'] },
};
/** What someone saw, in the language they wrote it in. */
export function note(P, l, id, { last = false, suffix = '' } = {}) {
  const x = NOTES[id];
  const p = x.place ? PLACES[x.place] : null;
  const where = p ? `${esc(p[l])}${l === 'ar' ? '، ' : ', '}${areaOf(p, l)}` : pick(l, ...x.area);
  const rtl = x.dir === 'rtl';
  return `<a href="Update${suffix}.dc.html" style="display: flex; gap: 14px; padding: 16px 0; ${last ? '' : `border-bottom: 1px solid ${P.line}; `}text-decoration: none; color: ${P.ink}">
${ring(P, l, pick(l, ...x.by), x.h, 46, x.col)}
<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px">
<span dir="${x.dir}" style="font-family: ${DISPLAY}; font-weight: 600; font-size: 17px; line-height: ${rtl ? 28 : 23}px">${x.title}</span>
<span dir="${x.dir}" style="font-size: 15px; line-height: ${rtl ? 25 : 22}px; color: ${P.ink2}">${x.body}</span>
<span style="display: flex; justify-content: space-between; gap: 12px; font-size: 13px; line-height: 20px; color: ${P.ink3}"><span>${where}</span><span style="flex: none">${pick(l, ...x.time)}</span></span>
</span>
</a>`;
}

/** Both names, facing each other, the way signs are written here. The reader's language leads. `wide` gives each its own line. */
export function names(P, l, p, { size = 17, wide = false, second = P.ink3 } = {}) {
  const lead = `min-width: 0; font-family: ${DISPLAY}; font-weight: ${wide ? 700 : 600}`;
  const en = (c, k) => `<span dir="ltr" lang="en" style="${lead}; font-size: ${k}px; line-height: ${Math.round(k * (wide ? 1.2 : 1.35))}px; text-align: left; color: ${c}${wide ? '; letter-spacing: -0.4px' : ''}">${p.en}</span>`;
  const ar = (c, k) => `<span dir="rtl" lang="ar" style="${lead}; font-size: ${k}px; line-height: ${Math.round(k * (wide ? 1.5 : 1.6))}px; text-align: right; color: ${c}">${p.ar}</span>`;
  const small = wide ? size - 4 : Math.max(15, size - 3);
  const row = l === 'ar' ? `${ar(P.ink, size)}${en(second, small)}` : `${en(P.ink, size)}${ar(second, small)}`;
  return `<span style="display: flex; ${wide ? 'flex-direction: column; gap: 2px' : 'align-items: baseline; justify-content: space-between; gap: 14px'}">${row}</span>`;
}

export const roundButton = (P, name, label, { href = '', on = false, flip = false, tone = 'float' } = {}) => {
  const style = `width: 44px; height: 44px; box-sizing: border-box; border: 0; padding: 0; border-radius: 22px; background: ${tone === 'float' ? P.float : P.shell}; color: ${on ? P.accent : P.floatInk}; display: grid; place-items: center; ${tone === 'float' ? 'box-shadow: 0 2px 10px rgba(11,55,63,.16)' : ''}`;
  const inner = icon(name, 22, 'currentColor', { flip, fill: on ? 'currentColor' : 'none', w: name === 'more' ? 3.2 : 1.75 });
  return href ? `<a href="${href}" aria-label="${label}" style="${style}">${inner}</a>` : `<button type="button" aria-label="${label}"${on ? ' aria-pressed="true"' : ''} style="${style}">${inner}</button>`;
};

export function placeCard(P, l, id, { w = 264, h = 292, saved = false, suffix = '' } = {}) {
  const p = PLACES[id];
  return `<article style="flex: none; width: ${typeof w === 'number' ? `${w}px` : w}; position: relative">
<a href="Place${suffix}.dc.html" style="display: flex; flex-direction: column; gap: 12px; text-decoration: none; color: ${P.ink}">
${art(p.art[0], '100%', h, p.art[1])}
<span style="display: flex; flex-direction: column; gap: 2px">
${names(P, l, p)}
<span style="display: flex; justify-content: space-between; gap: 12px; font-size: 13px; line-height: 20px; color: ${P.ink3}"><span>${catName(p.cat, l)}${l === 'ar' ? '، ' : ', '}${areaOf(p, l)}</span><span>${away(p, l)}</span></span>
</span>
</a>
<span style="position: absolute; top: 10px; inset-inline-end: 10px">${roundButton(P, 'save', `${pick(l, saved ? 'Remove from saved' : 'Save', saved ? 'إزالة من المحفوظات' : 'حفظ')}: ${esc(p[l])}`, { on: saved })}</span>
</article>`;
}

export const EVENTS = {
  poetry: { en: 'Open Poetry Evening', ar: 'أمسية شعر مفتوحة', place: 'stage', day: ['Tonight', 'الليلة'], num: ['22', 'Tue', 'الثلاثاء'], time: ['8:00 to 10:00 PM', 'من 8:00 إلى 10:00 مساءً'], short: ['8:00 PM', '8:00 مساءً'], art: ['events', {}] },
  market: { en: 'Harbor Night Market', ar: 'سوق الميناء الليلي', place: 'steps', day: ['Thursday', 'الخميس'], num: ['24', 'Thu', 'الخميس'], time: ['6:00 to 10:00 PM', 'من 6:00 إلى 10:00 مساءً'], short: ['6:00 PM', '6:00 مساءً'], art: ['events', { at: '50% 92%', zoom: 1.5 }], sponsored: true },
  stars: { en: 'Beginner Star Walk', ar: 'جولة النجوم للمبتدئين', place: 'camp', day: ['Friday', 'الجمعة'], num: ['25', 'Fri', 'الجمعة'], time: ['7:30 to 10:30 PM', 'من 7:30 إلى 10:30 مساءً'], short: ['7:30 PM', '7:30 مساءً'], art: ['camping', {}] },
};
/** One line in the week: the date is the picture. */
export function agenda(P, l, id, { last = false, suffix = '' } = {}) {
  const e = EVENTS[id];
  const p = PLACES[e.place];
  return `<a href="Event${suffix}.dc.html" style="display: flex; align-items: center; gap: 16px; padding: 14px 0; ${last ? '' : `border-bottom: 1px solid ${P.line}; `}text-decoration: none; color: ${P.ink}">
<span style="flex: none; width: 58px; display: flex; flex-direction: column; align-items: center"><span style="font-size: 13px; line-height: 18px; font-weight: 500; color: ${P.karak}">${pick(l, e.num[1], e.num[2])}</span><span style="font-family: ${DISPLAY}; font-weight: 700; font-size: 30px; line-height: 32px">${e.num[0]}</span></span>
<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px"><span style="font-family: ${DISPLAY}; font-weight: 600; font-size: 17px; line-height: ${l === 'ar' ? 28 : 23}px">${e[l]}</span><span style="font-size: 13px; line-height: 20px; color: ${P.ink3}">${pick(l, ...e.short)}${l === 'ar' ? '، ' : ', '}${esc(p[l])}${e.sponsored ? `<br><span style="color: ${P.ink3}; font-weight: 500">${pick(l, 'Sponsored', 'ممول')}</span>` : ''}</span></span>
${art(e.art[0], 64, 64, { ...e.art[1], r: 16, extra: 'flex: none' })}
</a>`;
}

/** The two pearls of the mark sit over the tab you are on. */
export function tabs(P, l, active, suffix = '') {
  const items = [['Main', 'home', 'Home', 'الرئيسية'], ['Explore', 'explore', 'Explore', 'الاستكشاف'], ['Post', 'post', 'Post', 'نشر'], ['Profile', 'person', 'Profile', 'الحساب']];
  return `<nav aria-label="${pick(l, 'Main', 'القائمة الرئيسية')}" style="flex: none; height: 84px; box-sizing: border-box; padding: 6px 8px 24px; border-top: 1px solid ${P.line}; background: ${P.ground}; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); font-size: 12px; font-weight: 500">
${items.map(([file, ic, en, ar]) => {
    const on = file === active;
    const to = `${file}${suffix}.dc.html`;
    return `<a href="${to}"${on ? ' aria-current="page"' : ''} style="display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 2px; text-decoration: none; color: ${on ? P.ink : P.ink3}"><span aria-hidden="true" style="display: flex; gap: 4px; height: 5px">${on ? `<span style="width: 5px; height: 5px; border-radius: 3px; background: ${P.accent}"></span><span style="width: 5px; height: 5px; border-radius: 3px; background: ${P.accent}"></span>` : ''}</span>${icon(ic, 26, 'currentColor', { w: on ? 2.2 : 1.75 })}${pick(l, en, ar)}</a>`;
  }).join('\n')}
</nav>`;
}

export const button = (P, label, { tone = 'primary', ic = '', href = '', full = true, h = 52, flip = false } = {}) => {
  const looks = { primary: `background: ${P.fill}; color: #FFFFFF`, quiet: `background: ${P.shell}; color: ${P.ink}`, line: `background: transparent; color: ${P.ink}; box-shadow: inset 0 0 0 1.500px ${P.line}`, text: `background: transparent; color: ${P.accent}`, danger: `background: ${P.dangerSoft}; color: ${P.danger}` };
  const style = `height: ${h}px; box-sizing: border-box; padding: 0 ${tone === 'text' ? 8 : 22}px; border: 0; border-radius: ${h / 2}px; ${looks[tone]}; ${full ? 'width: 100%; ' : ''}display: flex; align-items: center; justify-content: center; gap: 10px; font-family: ${TEXT}; font-size: 16px; font-weight: 600; text-decoration: none`;
  const inner = `${ic ? icon(ic, 21, 'currentColor', { flip }) : ''}${label}`;
  return href ? `<a href="${href}" style="${style}">${inner}</a>` : `<button type="button" style="${style}">${inner}</button>`;
};
export const chip = (P, label, { on = false, ic = '', close = '', h = 44 } = {}) => `<button type="button"${on ? ' aria-pressed="true"' : ''} style="flex: none; height: ${h}px; padding-block: 0; padding-inline: ${ic ? 12 : 18}px ${close ? 12 : 18}px; border: 0; border-radius: ${h / 2}px; background: ${on ? P.ink : P.shell}; color: ${on ? P.ground : P.ink}; display: flex; align-items: center; gap: 8px; font-family: ${TEXT}; font-size: 15px; font-weight: 500">${ic ? icon(ic, 22, on ? 'currentColor' : P.sea, { w: 1.7 }) : ''}${label}${close ? icon('close', 16, 'currentColor') : ''}</button>`;

export const field = (P, l, id, label, value, { type = 'text', ic = '', hint = '', area = 0, placeholder = '', dir = '' } = {}) => `<div style="display: flex; flex-direction: column; gap: 6px"><label for="${id}" style="font-size: 15px; line-height: 22px; font-weight: 500; color: ${P.ink}">${label}</label><span style="display: flex; align-items: ${area ? 'flex-start' : 'center'}; gap: 10px; ${area ? `padding: 14px 16px; min-height: ${area}px` : 'height: 52px; padding: 0 16px'}; box-sizing: border-box; border-radius: 14px; background: ${P.shell}; color: ${P.ink3}">${ic ? icon(ic, 21, 'currentColor') : ''}${area ? `<textarea id="${id}" rows="${Math.max(2, Math.round((area - 28) / 24))}" ${dir ? `dir="${dir}" ` : ''}style="flex: 1; min-width: 0; border: 0; padding: 0; background: transparent; resize: none; font-family: ${TEXT}; font-size: 16px; line-height: 24px; color: ${P.ink}">${value}</textarea>` : `<input id="${id}" type="${type}" value="${value}"${placeholder ? ` placeholder="${placeholder}"` : ''}${dir ? ` dir="${dir}"` : ''} style="flex: 1; min-width: 0; border: 0; padding: 0; background: transparent; font-family: ${TEXT}; font-size: 16px; color: ${P.ink}">`}</span>${hint ? `<span style="font-size: 13px; line-height: ${l === 'ar' ? 21 : 19}px; color: ${P.ink3}">${hint}</span>` : ''}</div>`;

// ---- The map: Qatar's real coast (OpenStreetMap), and the water getting deeper --------------------
const COAST = JSON.parse(fs.readFileSync(new URL('../../mobile/assets/map/qatar.json', import.meta.url)));
const KX = Math.cos((25.3 * Math.PI) / 180);
export function mapView(w, h, { lat, lng, scale }) {
  const x = (o) => (o - lng) * KX * scale + w / 2;
  const y = (a) => (lat - a) * scale + h / 2;
  return { w, h, x, y, scale, at: ([a, o]) => [x(o), y(a)] };
}
function clip(poly, x0, y0, x1, y1) {
  const cut = (pts, inside, cross) => { const out = []; pts.forEach((e, i) => { const s = pts[(i + pts.length - 1) % pts.length]; if (inside(e)) { if (!inside(s)) out.push(cross(s, e)); out.push(e); } else if (inside(s)) out.push(cross(s, e)); }); return out; };
  const at = (k, v) => (a, b) => { const t = (v - a[k]) / (b[k] - a[k]); return k ? [a[0] + t * (b[0] - a[0]), v] : [v, a[1] + t * (b[1] - a[1])]; };
  let p = cut(poly, (q) => q[0] >= x0, at(0, x0)); p = p.length ? cut(p, (q) => q[0] <= x1, at(0, x1)) : p; p = p.length ? cut(p, (q) => q[1] >= y0, at(1, y0)) : p; return p.length ? cut(p, (q) => q[1] <= y1, at(1, y1)) : p;
}
export function mapSvg(P, view, { labels = [], l = 'en', style = '' } = {}) {
  const m = 60;
  const d = COAST.map((rings) => rings.map((r) => clip(r.map(([o, a]) => [view.x(o), view.y(a)]), -m, -m, view.w + m, view.h + m)).filter((r) => r.length > 2).map((r) => `M${r.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L')}Z`).join('')).join('');
  const depth = [[74, P.shoal2], [44, P.shoal1]].map(([k, c]) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${k}" stroke-linejoin="round"></path>`).join('');
  const text = labels.map(([en, ar, a, o, size = 13, dx = 0, dy = 0, anchor = 'middle']) => `<text x="${(view.x(o) + dx).toFixed(1)}" y="${(view.y(a) + dy).toFixed(1)}" text-anchor="${anchor}" font-family="'IBM Plex Sans Arabic', sans-serif" font-size="${size}" font-weight="500" fill="${P.onMap}" stroke="${P.land}" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${pick(l, en, ar)}</text>`).join('');
  return `<svg role="img" aria-label="${pick(l, 'Map of Doha and the coast around it', 'خريطة الدوحة والساحل حولها')}" viewBox="0 0 ${view.w} ${view.h}" width="${view.w}" height="${view.h}" style="display: block; ${style}"><rect width="${view.w}" height="${view.h}" fill="${P.water}"></rect>${depth}<path d="${d}" fill="${P.land}" stroke="${P.landEdge}" stroke-width="1.500" stroke-linejoin="round"></path>${text}</svg>`;
}
/** A pearl in its shell. The chosen one opens up. */
export function pin(P, [x, y], cat, { on = false, label = '' } = {}) {
  const s = on ? 58 : 40;
  const shell = on ? P.fill : P.sea;
  return `<button type="button" aria-label="${label}"${on ? ' aria-pressed="true"' : ''} style="position: absolute; left: ${(x - s / 2).toFixed(1)}px; top: ${(y - s * 1.12).toFixed(1)}px; width: ${s}px; height: ${Math.round(s * 1.16)}px; padding: 0; border: 0; background: transparent${on ? '; z-index: 2' : ''}"><svg aria-hidden="true" width="${s}" height="${Math.round(s * 1.16)}" viewBox="0 0 50 58" style="display: block; overflow: visible; filter: drop-shadow(0 3px 5px ${P.shadow})"><path d="M25 57l-6.500-8.500h13z" fill="${shell}"></path><circle cx="25" cy="25" r="25" fill="${shell}"></circle><circle cx="25" cy="22.500" r="19.500" fill="${P.name === 'night' ? '#F0F7F5' : '#FFFFFF'}"></circle><g transform="translate(12.500 10) scale(1.040)" fill="none" stroke="${on ? '#C2185B' : '#0F2A2E'}" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round">${ICONS[cat].map((d) => `<path d="${d}"></path>`).join('')}</g></svg></button>`;
}

// ---- One artboard ----------------------------------------------------------------------------------
export function board({ title, l = 'en', P = DAY, w = 390, h = 844, body, fill = false, head = '', bg = P.ground, css = '' }) {
  const root = fill
    ? `min-height: ${h}px; box-sizing: border-box; position: relative; background: ${bg}; color: ${P.ink}; font-family: ${TEXT}`
    : `width: ${w}px; height: ${h}px; box-sizing: border-box; position: relative; overflow: hidden; display: flex; flex-direction: column; background: ${bg}; color: ${P.ink}; font-family: ${TEXT}`;
  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=Kufam:wght@600;700&display=swap">
<style>
body{margin:0;background:${bg}}
a{color:${P.accent}}a:hover{color:${P.name === 'night' ? '#FFB0CC' : '#9C0F46'}}
input::placeholder,textarea::placeholder{color:${P.ink3};opacity:1}
${fill ? '' : '*{scrollbar-width:none}*::-webkit-scrollbar{display:none}\n'}${css}</style>
${head}</helmet>
<div${l === 'ar' ? ' dir="rtl"' : ''} style="${root}">
${body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
}
