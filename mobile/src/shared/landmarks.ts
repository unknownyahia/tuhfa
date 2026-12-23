import type { LocalizedText } from './catalog';

/**
 * Neighbourhoods and landmarks people name to say where: "cafe near Villaggio", "مطعم في نجمة". A search
 * looks around their middle. Nobody chooses them from a list, and no item has their id: it has one of the AREAS.
 *
 * Neighbourhoods: the official names, from Overture Maps (OpenStreetMap). Malls and the like: the middle of the
 * places there that carry the name. Add a row when a search for a real place goes wrong.
 */
export type Landmark = { id: string; name: LocalizedText; aliases: readonly string[]; center: { lat: number; lng: number }; radiusKm: number };

type Row = readonly [en: string, ar: string, lat: number, lng: number, aliases?: readonly string[], radiusKm?: number];

/** Far enough to find a few things, near enough to walk or drive five minutes. */
const USUAL_KM = 2;

const ROWS: readonly Row[] = [
  // Old Doha and around it
  ['Souq Waqif', 'سوق واقف', 25.2882, 51.5332, ['souq waqif doha', 'souk waqif'], 1.2],
  ['Corniche', 'الكورنيش', 25.299, 51.5215, ['doha corniche', 'cornish', 'كورنيش الدوحة'], 3],
  ['Old Doha Port', 'ميناء الدوحة القديم', 25.3021, 51.5519, ['mina district', 'doha port', 'حي الميناء', 'ميناء الدوحة'], 1.2],
  ['Al Bidda', 'البدع', 25.2931, 51.5194, ['bidda']],
  ['Al Jasra', 'الجسرة', 25.2894, 51.5316, ['jasra'], 1.2],
  ['Rawdat Al Khail', 'روضة الخيل', 25.2716, 51.52],
  ['Al Ghanim', 'الغانم', 25.282, 51.539, ['old al ghanim', 'ghanim', 'الغانم القديم']],
  ['Umm Ghuwailina', 'أم غويلينا', 25.2758, 51.5479, ['umm ghuwalina', 'أم الغويلينة']],
  ['New Doha', 'الدوحة الجديدة', 25.277, 51.5327, ['al doha al jadeeda', 'doha jadeeda']],
  ['Fereej Abdul Aziz', 'فريج عبد العزيز', 25.2782, 51.5242, ['abdul aziz']],
  ['Al Hitmi', 'الهتمي', 25.2851, 51.5467, ['hitmi', 'al rufaa', 'الرفاع']],
  ['Slata', 'السلطة', 25.2882, 51.5432, ['aslata', 'salata']],
  ['Al Khulaifat', 'الخليفات', 25.2851, 51.5527, ['khulaifat']],
  ['Barahat Al Jufairi', 'براحة الجفيري', 25.2829, 51.5337, ['al jufairi'], 1.2],
  // West Bay and the north of the city
  ['Al Dafna', 'الدفنة', 25.322, 51.531, ['dafna']],
  ['City Center', 'سيتي سنتر', 25.3252, 51.5305, ['city centre', 'city center doha'], 1.2],
  ['Onaiza', 'عنيزة', 25.325, 51.519, ['unaiza']],
  ['Diplomatic Area', 'الحي الدبلوماسي', 25.335, 51.52, ['al gassar', 'القصار']],
  ['Lekhwair', 'لخوير', 25.3143, 51.5123, ['al khuwair', 'الخوير']],
  ['Legtaifiya', 'لقطيفية', 25.3565, 51.5132, ['west bay lagoon', 'القطيفية']],
  ['Lagoona Mall', 'لاجونا مول', 25.376, 51.5249, ['lagoona'], 1.2],
  ['Porto Arabia', 'بورتو أرابيا', 25.3704, 51.5402, [], 1.2],
  ['Medina Centrale', 'مدينا سنترال', 25.368, 51.551, [], 1.2],
  ['Qanat Quartier', 'قناة كارتييه', 25.3777, 51.5449, [], 1.2],
  ['Lusail Boulevard', 'درب لوسيل', 25.4157, 51.4966, ['بوليفارد لوسيل'], 1.5],
  ['Lusail Marina', 'لوسيل مارينا', 25.3907, 51.5304, ['lusail promenade', 'lusail marina promenade', 'مرسى لوسيل'], 1.5],
  ['Place Vendôme', 'بلاس فاندوم', 25.4042, 51.5207, ['vendome', 'place vendome mall', 'فاندوم'], 1.2],
  // The middle of the city
  ['Bin Mahmoud', 'بن محمود', 25.284, 51.5123, ['fereej bin mahmoud', 'فريج بن محمود']],
  ['Al Nasr', 'النصر', 25.2718, 51.5032, ['fereej al nasr', 'nasr', 'فريج النصر']],
  ['Bin Omran', 'بن عمران', 25.3008, 51.4947, ['fereej bin omran', 'فريج بن عمران']],
  ['Al Soudan', 'السودان', 25.27, 51.483, ['sudan', 'soudan', 'fereej al soudan', 'فريج السودان']],
  ['Joaan', 'جوعان', 25.2809, 51.4972, ['jawaan', 'joaan street', 'شارع جوعان'], 1.2],
  ['Al Messila', 'المسيلة', 25.3017, 51.4824, ['messila']],
  ['Rumailah', 'الرميلة', 25.2989, 51.5134, ['arumaila', 'al rumaila']],
  ['Wadi Al Sail', 'وادي السيل', 25.3073, 51.5063],
  ['Hamad Medical City', 'مدينة حمد الطبية', 25.2938, 51.5047, ['hamad hospital', 'مستشفى حمد'], 1.2],
  ['Al Mansoura', 'المنصورة', 25.268, 51.532, ['mansoura', 'fereej ibn dirham', 'فريج ابن درهم']],
  ['Najma', 'نجمة', 25.269, 51.5424, ['najma street']],
  ['Nuaija', 'نعيجة', 25.2517, 51.5271, ['nuaijah']],
  ['New Salata', 'السلطة الجديدة', 25.2615, 51.5127, ['new aslata', 'new slata']],
  ['Al Mamoura', 'المعمورة', 25.2487, 51.5, ['mamoura', 'maamoura']],
  ['Al Asiri', 'العسيري', 25.2584, 51.4934, ['asiri']],
  // The west of the city
  ['Villaggio', 'فيلاجيو', 25.2607, 51.4431, ['villagio', 'villaggio mall', 'فيلاجيو مول'], 1.2],
  ['The Torch', 'برج الشعلة', 25.2623, 51.445, ['torch', 'torch doha', 'الشعلة'], 1.2],
  ['Aspire Park', 'حديقة أسباير', 25.2619, 51.4372, [], 1.5],
  ['Hyatt Plaza', 'حياة بلازا', 25.2567, 51.4373, [], 1.2],
  ['Baaya', 'بعيا', 25.2557, 51.434, ['baya']],
  ['Mehairja', 'محيرجة', 25.2695, 51.4592, ['muhairja']],
  ['Al Aziziya', 'العزيزية', 25.2482, 51.4443, ['aziziya', 'azizia']],
  ['Al Ain Gardens', 'حدائق العين', 25.24, 51.4629],
  ['Muaither', 'معيذر', 25.2748, 51.416, ['muaitar']],
  ['New Al Rayyan', 'الريان الجديد', 25.2915, 51.423],
  ['Old Al Rayyan', 'الريان القديم', 25.3149, 51.4482],
  ['Mall of Qatar', 'مول قطر', 25.3269, 51.35, ['قطر مول'], 1.5],
  ['Oxygen Park', 'حديقة الأكسجين', 25.3131, 51.4447, [], 1.2],
  ['Education City Mosque', 'جامع المدينة التعليمية', 25.3174, 51.4469, ['minaretein', 'ذو المنارتين', 'مسجد المدينة التعليمية'], 1.2],
  ['Qatar University', 'جامعة قطر', 25.3753, 51.4905],
  // Khalifa, Duhail and the way north
  ['Al Markhiya', 'المرخية', 25.3282, 51.4936, ['markhiya']],
  ['Umm Lekhba', 'أم لخبا', 25.3409, 51.4711],
  ['Kulaib', 'كليب', 25.315, 51.4921, ['fereej kulaib', 'فريج كليب']],
  ['Dahl Al Hamam', 'دحل الحمام', 25.3335, 51.4802],
  ['Landmark Mall', 'اللاند مارك', 25.3344, 51.4663, ['landmark', 'لاندمارك'], 1.2],
  ['Tawar Mall', 'طوار مول', 25.3378, 51.4809, ['tawar'], 1.2],
  ['Al Tarfa', 'الطرفة', 25.3712, 51.4865, ['tarfa']],
  ['Jelaiah', 'جليعة', 25.3538, 51.4879, ['al jelaiah', 'جيلية']],
  ['Izghawa', 'ازغوى', 25.3565, 51.4374, ['ezghawa']],
  ['Doha Festival City', 'دوحة فستيفال سيتي', 25.3857, 51.4417, ['festival city', 'dfc', 'ikea', 'فستيفال سيتي', 'ايكيا'], 1.5],
  ['Al Kheesa', 'الخيسة', 25.4147, 51.4445, ['kheesa']],
  ['Kharaitiyat', 'الخريطيات', 25.4, 51.4251, ['al kharaitiyat']],
  ['Barzan Towers', 'أبراج برزان', 25.4183, 51.4132, ['barzan', 'برج برزان'], 1.5],
  ['Umm Salal Ali', 'أم صلال علي', 25.4698, 51.3976, [], 4],
  // The south of the city
  ['Al Thumama', 'الثمامة', 25.2349, 51.5615, ['thumama']],
  ['Mesaimeer', 'مسيمير', 25.2164, 51.5104, ['mesaimer'], 3],
  ['Dar Al Salam Mall', 'دار السلام مول', 25.2475, 51.4896, ['dar al salam'], 1.2],
  ['Barwa City', 'مدينة بروة', 25.1956, 51.504, ['barwa'], 2.5],
  ['Al Manaseer', 'المناصير', 25.2306, 51.4156, ['fereej al manaseer', 'فريج المناصير']],
  ['Asian Town', 'المدينة الآسيوية', 25.1894, 51.4648, [], 2.5],
  ['Industrial Area', 'المنطقة الصناعية', 25.19, 51.44, ['الصناعية'], 4],
  ['Abu Nakhla', 'أبو نخلة', 25.1823, 51.3815, [], 5],
  // Out of town
  ['Al Wukair', 'الوكير', 25.156, 51.5477, ['wukair', 'al wukayr'], 4],
  ['Souq Al Wakrah', 'سوق الوكرة', 25.171, 51.6096, ['wakrah souq', 'al wakrah old souq', 'سوق الوكرة القديم'], 1.5],
  ['Sealine', 'سيلين', 24.8549, 51.5106, ['sealine beach', 'شاطئ سيلين'], 10],
  ['Khor Al Adaid', 'خور العديد', 24.63, 51.36, ['inland sea', 'al adaid', 'العديد'], 18],
  ['Purple Island', 'الجزيرة البنفسجية', 25.6866, 51.5546, ['bin ghannam island', 'جزيرة بن غنام'], 4],
  ['Al Thakhira', 'الذخيرة', 25.7347, 51.5433, ['al thakira', 'al dhakira', 'dhakhira'], 6],
  ['Umm Qarn', 'أم قرن', 25.5522, 51.4321, [], 6],
  ['Fuwairit', 'فويرط', 26.025, 51.3724, ['fuwayrit', 'fuwairit beach', 'شاطئ فويرط'], 6],
  ['Jassasiya', 'الجساسية', 25.9632, 51.4041, ['al jassasiya'], 6],
  ['Al Ruwais', 'الرويس', 26.1295, 51.2047, ['ruwais'], 6],
  ['Al Zubarah', 'الزبارة', 25.978, 51.03, ['zubara', 'zubarah', 'al zubara fort', 'قلعة الزبارة'], 8],
  ['Zekreet', 'زكريت', 25.485, 50.8468, ['zikreet', 'ras abrouq', 'رأس بروق'], 12],
  ['Umm Bab', 'أم باب', 25.2091, 50.8011, ['palm tree beach'], 8],
];

export const LANDMARKS: readonly Landmark[] = ROWS.map(([en, ar, lat, lng, aliases = [], radiusKm = USUAL_KM]) => ({
  id: `near-${en.toLowerCase().replace(/ô/g, 'o').replace(/[^a-z]+/g, '-')}`,
  name: { en, ar },
  aliases,
  center: { lat, lng },
  radiusKm,
}));
