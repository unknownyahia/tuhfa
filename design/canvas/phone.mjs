import * as K from './kit.mjs';
const { DAY, NIGHT, DISPLAY, TEXT, PLACES, EVENTS, CATS, NOTES, art, icon, mark, note, names, pick, catName, areaOf, away, h2, ring, placeCard, agenda, tabs, button, chip, field, roundButton, board, esc, src } = K;

const comma = (l) => (l === 'ar' ? '، ' : ', ');
const scroll = 'flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden';

// ---- Home ------------------------------------------------------------------------------------------
function hero(P, l, s, light) {
  return `<section style="position: relative; height: 436px">
<img alt="" src="${src(`bay-${light}`)}" style="position: absolute; top: 0; left: 0; width: 100%; height: 404px; object-fit: cover; object-position: 50% 100%${l === 'ar' ? '; transform: scaleX(-1)' : ''}">
<div style="position: relative; display: flex; align-items: center; justify-content: space-between; padding: 56px 20px 0">
<span style="display: inline-flex; align-items: center; gap: 10px; color: #FFFFFF">${mark(34)}<span style="font-family: ${DISPLAY}; font-weight: 700; font-size: 23px; line-height: 32px">${pick(l, 'Tuhfa', 'تحفة')}</span></span>
<a href="Profile${s}.dc.html" aria-label="${pick(l, 'Notifications, 2 new', 'الإشعارات، 2 جديدة')}" style="position: relative; width: 44px; height: 44px; border-radius: 22px; background: rgba(255,255,255,.18); display: grid; place-items: center; color: #FFFFFF">${icon('bell', 22)}<span style="position: absolute; top: 8px; inset-inline-end: 9px; width: 10px; height: 10px; border-radius: 5px; background: #FFFFFF; box-shadow: 0 0 0 3px #C2185B"></span></a>
</div>
<h1 style="position: relative; margin: 22px 20px 0; max-width: ${l === 'ar' ? 250 : 260}px; font-family: ${DISPLAY}; font-weight: 700; font-size: ${l === 'ar' ? 40 : 42}px; line-height: ${l === 'ar' ? 58 : 46}px${l === 'ar' ? '' : '; letter-spacing: -0.9px'}; color: #FFFFFF">${pick(l, 'Where to tonight?', 'إلى أين الليلة؟')}</h1>
<a href="Explore${s}.dc.html" style="position: absolute; left: 16px; right: 16px; bottom: 0; height: 64px; box-sizing: border-box; padding-block: 0; padding-inline: 22px 8px; border-radius: 32px; background: ${P.float}; box-shadow: 0 10px 30px ${P.shadow}; display: flex; align-items: center; gap: 12px; text-decoration: none; color: ${P.ink}">
<span style="flex: 1; min-width: 0; display: flex; flex-direction: column"><span style="font-size: 16px; line-height: 23px; font-weight: 500">${pick(l, 'Quiet cafe in Lusail', 'مقهى هادئ في لوسيل')}</span><span style="font-size: 13px; line-height: 18px; color: ${P.ink3}">${pick(l, 'Search in English or Arabic', 'ابحث بالعربية أو الإنجليزية')}</span></span>
<span style="width: 48px; height: 48px; border-radius: 24px; background: ${P.fill}; color: #FFFFFF; display: grid; place-items: center">${icon('search', 22, 'currentColor', { w: 2 })}</span>
</a>
</section>`;
}
const categoryRow = (P, l, s) => `<nav aria-label="${pick(l, 'Categories', 'الفئات')}" style="display: flex; gap: 8px; overflow-x: auto; padding: 20px 16px 4px">
${CATS.slice(0, 5).map(([c]) => `<a href="Explore${s}.dc.html" style="flex: none; height: 44px; padding-block: 0; padding-inline: 12px 16px; border-radius: 22px; background: ${P.shell}; display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 500; text-decoration: none; color: ${P.ink}">${icon(c, 23, P.sea, { w: 1.7 })}${catName(c, l)}</a>`).join('\n')}
</nav>`;
const justShared = (P, l, s, ids) => `<section style="padding: 24px 20px 0">
${h2(P, l, pick(l, 'Just shared', 'وصلنا للتو'), pick(l, 'See all', 'عرض الكل'), 'Explore', s)}
${ids.map((id, i) => note(P, l, id, { last: i === ids.length - 1, suffix: s })).join('\n')}
</section>`;
const tonight = (P, l, s) => {
  const e = EVENTS.poetry;
  const p = PLACES[e.place];
  return `<section style="padding: 28px 20px 0">
${h2(P, l, pick(l, 'Tonight and this week', 'الليلة وهذا الأسبوع'))}
<a href="Event${s}.dc.html" style="display: block; position: relative; margin-top: 16px; border-radius: 24px; overflow: hidden; text-decoration: none; color: #FFFFFF; background: #0A2430">
<img alt="" src="${src('events')}" style="display: block; width: 100%; height: 236px; object-fit: cover; object-position: 50% 28%">
<span style="display: flex; flex-direction: column; gap: 4px; padding: 14px 18px 18px"><span style="font-size: 15px; line-height: 22px; font-weight: 600; color: #FFD27A">${pick(l, ...e.day)}${comma(l)}${pick(l, ...e.time)}</span><span style="font-family: ${DISPLAY}; font-weight: 700; font-size: 23px; line-height: ${l === 'ar' ? 36 : 29}px">${e[l]}</span><span style="font-size: 15px; line-height: 22px; color: #C6D8D6">${esc(p[l])}${comma(l)}${areaOf(p, l)}</span></span>
</a>
<div style="padding-top: 6px">${agenda(P, l, 'market', { suffix: s })}
${agenda(P, l, 'stars', { last: true, suffix: s })}</div>
</section>`;
};
const worthTheTrip = (P, l, s) => `<section style="padding: 24px 0 0">
<div style="padding: 0 20px">${h2(P, l, pick(l, 'Worth the trip', 'تستحق المشوار'), pick(l, 'See all', 'عرض الكل'), 'Explore', s)}</div>
<div style="display: flex; gap: 14px; overflow-x: auto; padding: 16px 20px 4px">
${['pier', 'camp', 'table'].map((id) => placeCard(P, l, id, { saved: id === 'pier', suffix: s })).join('\n')}
</div>
</section>`;
const savedRow = (P, l, s) => `<section style="padding: 28px 0 0">
<div style="padding: 0 20px">${h2(P, l, pick(l, 'Your saved places', 'أماكنك المحفوظة'), pick(l, 'See all', 'عرض الكل'), 'Profile', s)}</div>
<div style="display: flex; gap: 18px; overflow-x: auto; padding: 16px 20px 4px">
${['quiet', 'loop', 'hall', 'stage'].map((id) => `<a href="Place${s}.dc.html" style="flex: none; width: 88px; display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; font-size: 13px; line-height: ${l === 'ar' ? 21 : 18}px; font-weight: 500; text-decoration: none; color: ${P.ink}">${art(PLACES[id].art[0], 84, 84, { ...PLACES[id].art[1], r: 42 })}${esc(PLACES[id][l])}</a>`).join('\n')}
</div>
</section>`;

const homeNotes = (l) => (l === 'ar' ? ['ethiopia', 'seats', 'fountain'] : ['seats', 'ethiopia', 'breeze']);
export const home = (P, l, s, light) => board({ title: pick(l, 'Home', 'الرئيسية'), l, P, body: `<main style="${scroll}">
${hero(P, l, s, light)}
${categoryRow(P, l, s)}
${justShared(P, l, s, homeNotes(l))}
${tonight(P, l, s)}
${worthTheTrip(P, l, s)}
${savedRow(P, l, s)}
<div style="height: 32px"></div>
</main>
${tabs(P, l, 'Main', s)}` });
export const homeWhole = (P, l, s, light, h) => board({ title: pick(l, 'Home, the whole page', 'الرئيسية، الصفحة كاملة'), l, P, h, body: `<main style="flex: 1">
${hero(P, l, s, light)}
${categoryRow(P, l, s)}
${justShared(P, l, s, homeNotes(l))}
${tonight(P, l, s)}
${worthTheTrip(P, l, s)}
${savedRow(P, l, s)}
</main>
${tabs(P, l, 'Main', s)}` });

// ---- Explore ---------------------------------------------------------------------------------------
const searchTop = (P, l, text, { floating = false } = {}) => `<div style="display: flex; align-items: center; gap: 10px; height: 54px; box-sizing: border-box; padding: 0 16px; border-radius: 27px; background: ${floating ? P.float : P.shell}${floating ? `; box-shadow: 0 6px 20px ${P.shadow}` : ''}"><span style="color: ${P.ink3}; display: flex">${icon('search', 22, 'currentColor', { w: 1.9 })}</span><label for="q" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">${pick(l, 'Search', 'بحث')}</label><input id="q" type="search" value="${text}" style="flex: 1; min-width: 0; border: 0; padding: 0; background: transparent; font-family: ${TEXT}; font-size: 16px; color: ${P.ink}"><button type="button" aria-label="${pick(l, 'Clear search', 'مسح البحث')}" style="width: 32px; height: 32px; border: 0; padding: 0; border-radius: 16px; background: ${floating ? P.shell : P.ground}; color: ${P.ink3}; display: grid; place-items: center">${icon('close', 15)}</button></div>`;
const understood = (P, l) => `<div aria-label="${pick(l, 'What we searched for', 'ما بحثنا عنه')}" style="display: flex; gap: 8px; overflow-x: auto">
${chip(P, pick(l, 'Coffee', 'قهوة'), { on: true, ic: 'coffee', close: 'x', h: 40 })}
${chip(P, pick(l, 'Quiet', 'هادئ'), { on: true, close: 'x', h: 40 })}
<button type="button" style="flex: none; height: 40px; padding: 0 14px; border: 0; border-radius: 20px; background: ${P.shell}; color: ${P.ink}; display: flex; align-items: center; gap: 6px; font-family: ${TEXT}; font-size: 15px; font-weight: 500">${icon('pin', 20, P.sea)}${pick(l, 'All of Qatar', 'كل قطر')}${icon('down', 16, P.ink3)}</button>
</div>`;
const bigPlace = (P, l, id, s, h = 232, saved = false) => { const p = PLACES[id]; return `<article style="position: relative; padding: 0 20px"><a href="Place${s}.dc.html" style="display: flex; flex-direction: column; gap: 12px; text-decoration: none; color: ${P.ink}">${art(p.art[0], '100%', h, { ...p.art[1], r: 24 })}<span style="display: flex; flex-direction: column; gap: 3px">${names(P, l, p, { size: 19 })}<span style="font-size: 15px; line-height: ${l === 'ar' ? 25 : 22}px; color: ${P.ink2}">${pick(l, ...p.body)}</span><span style="display: flex; justify-content: space-between; font-size: 13px; line-height: 20px; color: ${P.ink3}"><span>${areaOf(p, l)}</span><span>${away(p, l)}</span></span></span></a><span style="position: absolute; top: 12px; inset-inline-end: 32px">${roundButton(P, 'save', `${pick(l, saved ? 'Remove from saved' : 'Save', saved ? 'إزالة من المحفوظات' : 'حفظ')}: ${p[l]}`, { on: saved })}</span></article>`; };
const viewSwitch = (P, l, to, ic, label) => `<a href="${to}" style="height: 48px; padding: 0 20px; border-radius: 24px; background: ${P.name === 'night' ? '#F0F7F5' : P.ink}; color: ${P.name === 'night' ? '#0F2A2E' : '#FFFFFF'}; display: flex; align-items: center; gap: 9px; font-size: 16px; font-weight: 600; text-decoration: none; box-shadow: 0 8px 22px ${P.shadow}">${icon(ic, 21)}${label}</a>`;
export const explore = (P, l, s) => board({ title: pick(l, 'Explore, list', 'الاستكشاف، قائمة'), l, P, body: `<header style="position: relative; flex: none; padding: 56px 20px 14px; display: flex; flex-direction: column; gap: 12px; border-bottom: 1px solid ${P.line}">
${searchTop(P, l, pick(l, 'quiet coffee', 'قهوة هادئة'))}
${understood(P, l)}
</header>
<main style="${scroll}">
<div style="display: flex; align-items: center; justify-content: space-between; padding: 16px 20px 14px"><h1 style="margin: 0; font-family: ${DISPLAY}; font-weight: 700; font-size: 20px; line-height: 30px">${pick(l, '4 results', '4 نتائج')}</h1><button type="button" style="height: 44px; border: 0; padding: 0; background: transparent; color: ${P.ink}; display: flex; align-items: center; gap: 6px; font-family: ${TEXT}; font-size: 15px; font-weight: 500">${icon('sort', 20, P.ink3)}${pick(l, 'Recommended', 'موصى به')}${icon('down', 16, P.ink3)}</button></div>
${bigPlace(P, l, 'quiet', s, 232, true)}
<div style="padding: 10px 20px 14px">${note(P, l, l === 'ar' ? 'ethiopia' : 'seats', { last: true, suffix: s })}</div>
${bigPlace(P, l, 'marina', s)}
<div style="height: 96px"></div>
</main>
<div style="position: absolute; left: 0; right: 0; bottom: 100px; display: flex; justify-content: center">${viewSwitch(P, l, `Map${s}.dc.html`, 'map', pick(l, 'Map', 'الخريطة'))}</div>
${tabs(P, l, 'Explore', s)}` });

const AREA_LABELS = [['Lusail', 'لوسيل', 25.4166, 51.5104, 14, -40, 6], ['The Pearl', 'اللؤلؤة', 25.3666, 51.5538, 13, 48, -10], ['Katara', 'كتارا', 25.3548, 51.5233, 13, -34, 6], ['West Bay', 'الخليج الغربي', 25.3273, 51.5321, 13, 46, 10], ['Doha', 'الدوحة', 25.2867, 51.5324, 19, 34, 30], ['Education City', 'المدينة التعليمية', 25.316, 51.4425, 13, 4, 22], ['Aspire Zone', 'أسباير زون', 25.2622, 51.4484, 13, 64, -10], ['Al Wakrah', 'الوكرة', 25.1712, 51.6036, 14, -52, 2]];
export const map = (P, l, s) => {
  const view = K.mapView(390, 844, { lat: 25.3139, lng: 51.507, scale: 1650 });
  const at = (id) => view.at(PLACES[id].at);
  const p = PLACES.marina;
  return board({ title: pick(l, 'Explore, map', 'الاستكشاف، خريطة'), l, P, body: `<main style="flex: 1; min-height: 0; position: relative; overflow: hidden">
<div dir="ltr" style="position: absolute; inset: 0">${K.mapSvg(P, view, { labels: AREA_LABELS, l })}
${['hall', 'loop', 'stage', 'table', 'steps', 'dates'].map((id) => K.pin(P, at(id), PLACES[id].cat, { label: esc(PLACES[id][l]) })).join('\n')}
${K.pin(P, at('quiet'), 'coffee', { label: esc(PLACES.quiet[l]) })}
${K.pin(P, at('marina'), 'coffee', { on: true, label: esc(p[l]) })}
</div>
<h1 style="position: absolute; width: 1px; height: 1px; margin: 0; overflow: hidden; clip-path: inset(50%)">${pick(l, 'Map', 'الخريطة')}</h1>
<div style="position: absolute; top: 56px; left: 16px; right: 16px; display: flex; flex-direction: column; gap: 10px">
${searchTop(P, l, pick(l, 'coffee', 'قهوة'), { floating: true })}
<div style="display: flex; justify-content: center"><button type="button" style="height: 44px; padding: 0 18px; border: 0; border-radius: 22px; background: ${P.float}; color: ${P.accent}; font-family: ${TEXT}; font-size: 15px; font-weight: 600; display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 14px ${P.shadow}">${icon('search', 18, 'currentColor', { w: 2 })}${pick(l, 'Search this area', 'ابحث في هذه المنطقة')}</button></div>
</div>
<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 0 16px 10px; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; align-items: center; justify-content: space-between">${viewSwitch(P, l, `Explore${s}.dc.html`, 'list', pick(l, 'List', 'القائمة'))}<button type="button" aria-label="${pick(l, 'Use my location', 'استخدم موقعي')}" style="width: 48px; height: 48px; border: 0; padding: 0; border-radius: 24px; background: ${P.float}; color: ${P.sea}; display: grid; place-items: center; box-shadow: 0 4px 14px ${P.shadow}">${icon('locate', 24)}</button></div>
<a href="Place${s}.dc.html" style="display: flex; gap: 14px; padding: 12px; border-radius: 26px; background: ${P.ground}; box-shadow: 0 10px 30px ${P.shadow}; text-decoration: none; color: ${P.ink}">
${art('coffee', 108, 116, { ...p.art[1], r: 16, extra: 'flex: none' })}
<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; padding-block: 2px"><span dir="ltr" style="font-family: ${DISPLAY}; font-weight: 600; font-size: 18px; line-height: 24px; text-align: ${l === 'ar' ? 'right' : 'left'}; color: ${l === 'ar' ? P.ink3 : P.ink}; order: ${l === 'ar' ? 2 : 1}">${p.en}</span><span dir="rtl" style="font-family: ${DISPLAY}; font-weight: 600; font-size: ${l === 'ar' ? 18 : 17}px; line-height: 28px; text-align: ${l === 'ar' ? 'right' : 'left'}; color: ${l === 'ar' ? P.ink : P.ink3}; order: ${l === 'ar' ? 1 : 2}">${p.ar}</span><span style="order: 3; font-size: 15px; line-height: 22px; color: ${P.ink2}">${pick(l, 'Coffee, Lusail', 'قهوة، لوسيل')}</span><span style="order: 4; margin-top: auto; font-size: 13px; line-height: 20px; color: ${P.ink3}">${away(p, l)}</span></span>
</a>
<span dir="ltr" style="align-self: flex-start; margin-top: -2px; padding: 0 8px; border-radius: 8px; background: ${P.float}; font-size: 12px; line-height: 24px; color: ${P.ink3}">© OpenStreetMap contributors</span>
</div>
</main>
${tabs(P, l, 'Explore', s)}` });
};

// ---- Place, event, update ----------------------------------------------------------------------------
const topButtons = (P, l, s, saved, to = 'Explore') => `<div style="position: absolute; top: 56px; left: 16px; right: 16px; display: flex; justify-content: space-between">${roundButton(P, 'back', pick(l, 'Back', 'رجوع'), { href: `${to}${s}.dc.html`, flip: l === 'ar' })}<span style="display: flex; gap: 10px">${roundButton(P, 'share', pick(l, 'Share', 'مشاركة'))}${roundButton(P, 'save', pick(l, saved ? 'Remove from saved' : 'Save', saved ? 'إزالة من المحفوظات' : 'حفظ'), { on: saved })}</span></div>`;
const seal = (P, text) => `<span style="display: flex; align-items: center; gap: 8px; font-size: 15px; line-height: 22px; font-weight: 500; color: ${P.sidra}"><span aria-hidden="true" style="width: 20px; height: 20px; border-radius: 10px; background: ${P.sidra}; color: ${P.ground}; display: grid; place-items: center">${icon('check', 13, 'currentColor', { w: 3 })}</span>${text}</span>`;
const miniMap = (P, l, id, h = 148) => { const v = K.mapView(350, h, { lat: PLACES[id].at[0] + 0.004, lng: PLACES[id].at[1], scale: 2600 }); return `<div dir="ltr" style="position: relative; height: ${h}px; border-radius: 20px; overflow: hidden">${K.mapSvg(P, v, { l, labels: [['Doha', 'الدوحة', 25.2867, 51.5324, 15, 26, 30], ['Al Sadd', 'السد', 25.2857, 51.505, 13, -4, 4]] })}${K.pin(P, v.at(PLACES[id].at), PLACES[id].cat, { on: true, label: esc(PLACES[id][l]) })}</div>`; };

const placeTop = (P, l, s) => `<div style="position: relative">${art('coffee', '100%', 372, { r: 0, at: '50% 40%' })}${topButtons(P, l, s, true)}</div>
<div style="padding: 22px 20px 0; display: flex; flex-direction: column; gap: 14px">
<h1 style="margin: 0">${names(P, l, PLACES.quiet, { size: 29, wide: true })}</h1>
<p style="margin: 0; font-size: 15px; line-height: 22px; color: ${P.ink3}">${pick(l, 'Coffee, Msheireb, 1.2 km away', 'قهوة، مشيرب، يبعد 1.2 كم')}</p>
<p style="margin: 0; font-size: 17px; line-height: ${l === 'ar' ? 29 : 26}px; color: ${P.ink2}">${pick(l, ...PLACES.quiet.body)}</p>
${seal(P, pick(l, 'Details checked by Tuhfa on 14 December', 'تم التحقق من التفاصيل بواسطة تحفة في 14 ديسمبر'))}
</div>`;
const placeActions = (P, l) => `<div style="display: grid; grid-template-columns: minmax(0, 1fr) 52px; gap: 10px">${button(P, pick(l, 'Directions', 'الاتجاهات'), { ic: 'directions', flip: l === 'ar' })}<button type="button" aria-label="${pick(l, 'Share an update from here', 'شارك تحديثًا من هنا')}" style="width: 52px; height: 52px; border: 0; padding: 0; border-radius: 26px; background: ${P.shell}; color: ${P.ink}; display: grid; place-items: center">${icon('post', 24)}</button></div>`;
export const place = (P, l, s) => board({ title: pick(l, 'Place', 'المكان'), l, P, body: `<main style="${scroll}">
${placeTop(P, l, s)}
<div style="padding: 26px 20px 28px; display: flex; flex-direction: column; gap: 26px">${miniMap(P, l, 'quiet')}</div>
</main>
<footer style="flex: none; padding: 12px 20px 30px; border-top: 1px solid ${P.line}; background: ${P.ground}">${placeActions(P, l)}</footer>` });
const good = (P, l) => `<ul style="list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; text-align: center; font-size: 15px; line-height: 22px; font-weight: 500">${[['quiet', 'Quiet', 'هادئ'], ['wifi', 'Good wifi', 'إنترنت جيد'], ['plug', 'Sockets', 'مقابس']].map(([ic, en, ar]) => `<li style="display: flex; flex-direction: column; align-items: center; gap: 8px"><span style="width: 56px; height: 56px; border-radius: 28px; background: ${P.seaSoft}; color: ${P.sea}; display: grid; place-items: center">${icon(ic, 26)}</span>${pick(l, en, ar)}</li>`).join('')}</ul>`;
export const placeWhole = (P, l, s, h) => board({ title: pick(l, 'Place, the whole page', 'المكان، الصفحة كاملة'), l, P, h, body: `<main style="flex: 1">
${placeTop(P, l, s)}
<div style="padding: 24px 20px 28px; display: flex; flex-direction: column; gap: 28px">
${good(P, l)}
${miniMap(P, l, 'quiet')}
<section>${h2(P, l, pick(l, 'Latest from here', 'آخر الأخبار من هنا'), pick(l, 'Add yours', 'أضف خبرك'), 'Post', s)}${note(P, l, 'seats', { last: true, suffix: s })}</section>
<button type="button" style="align-self: flex-start; height: 44px; border: 0; padding: 0; background: transparent; color: ${P.ink3}; display: flex; align-items: center; gap: 8px; font-family: ${TEXT}; font-size: 15px; font-weight: 500">${icon('flag', 19)}${pick(l, 'Something wrong here? Report it', 'هل من خطأ هنا؟ أبلغنا')}</button>
</div>
</main>
<footer style="flex: none; padding: 12px 20px 30px; border-top: 1px solid ${P.line}; background: ${P.ground}">${placeActions(P, l)}</footer>` });

export const event = (P, l, s) => {
  const e = EVENTS.market;
  const p = PLACES.steps;
  return board({ title: pick(l, 'Event', 'الفعالية'), l, P, body: `<main style="${scroll}">
<div style="position: relative">${art('events', '100%', 330, { r: 0, at: '50% 34%' })}${topButtons(P, l, s, false, 'Main')}</div>
<div style="padding: 20px 20px 24px; display: flex; flex-direction: column; gap: 18px">
<div style="display: flex; align-items: center; gap: 16px">
<span style="flex: none; width: 76px; height: 84px; border-radius: 20px; background: ${P.karakSoft}; color: ${P.karak}; display: flex; flex-direction: column; align-items: center; justify-content: center"><span style="font-size: 14px; line-height: 18px; font-weight: 600">${pick(l, 'Thu', 'الخميس')}</span><span style="font-family: ${DISPLAY}; font-weight: 700; font-size: 34px; line-height: 38px">24</span></span>
<span style="display: flex; flex-direction: column; gap: 2px"><span style="font-family: ${DISPLAY}; font-weight: 700; font-size: 20px; line-height: ${l === 'ar' ? 32 : 26}px">${pick(l, ...e.time)}</span><span style="font-size: 15px; line-height: 22px; color: ${P.ink3}">${pick(l, '24 December, Qatar time', '24 ديسمبر، بتوقيت قطر')}</span></span>
</div>
<h1 style="margin: 0">${names(P, l, e, { size: 27, wide: true })}</h1>
<p style="margin: 0; font-size: 17px; line-height: ${l === 'ar' ? 29 : 26}px; color: ${P.ink2}">${pick(l, 'Food stalls, crafts and live oud by the water.', 'أكشاك طعام وحرف وعزف عود بجانب الماء.')}</p>
<a href="Place${s}.dc.html" style="display: flex; align-items: center; gap: 14px; text-decoration: none; color: ${P.ink}">${art(p.art[0], 56, 56, { ...p.art[1], r: 16, extra: 'flex: none' })}<span style="flex: 1; min-width: 0"><span style="display: block; font-weight: 600; font-size: 16px; line-height: 24px">${p[l]}</span><span style="display: block; font-size: 15px; line-height: 22px; color: ${P.ink3}">${areaOf(p, l)}${comma(l)}${away(p, l)}</span></span>${icon('next', 20, P.ink3, { flip: l === 'ar' })}</a>
<div style="display: flex; align-items: center; gap: 14px"><span aria-hidden="true" style="flex: none; width: 56px; height: 56px; border-radius: 28px; background: #46495F; color: #FFFFFF; display: grid; place-items: center; font-family: ${DISPLAY}; font-weight: 600; font-size: 22px">H</span><span style="flex: 1; min-width: 0"><span style="display: block; font-weight: 600; font-size: 16px; line-height: 24px">Harbor House</span><span style="display: block; font-size: 15px; line-height: 22px; color: ${P.sidra}; font-weight: 500">${pick(l, 'Verified organizer', 'منظم موثّق')}</span></span><span style="font-size: 13px; line-height: 20px; font-weight: 500; color: ${P.ink3}">${pick(l, 'Sponsored', 'ممول')}</span></div>
</div>
</main>
<footer style="flex: none; padding: 12px 20px 30px; border-top: 1px solid ${P.line}; background: ${P.ground}; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">${button(P, pick(l, 'Save', 'حفظ'), { ic: 'save' })}${button(P, pick(l, 'Directions', 'الاتجاهات'), { tone: 'quiet', ic: 'directions', flip: l === 'ar' })}</footer>` });
};

const reply = (P, l, name, col, text, time, dir) => `<li style="display: flex; gap: 12px; padding: 14px 0; border-top: 1px solid ${P.line}"><span aria-hidden="true" style="flex: none; width: 36px; height: 36px; border-radius: 18px; background: ${col}; color: #FFFFFF; display: grid; place-items: center; font-family: ${DISPLAY}; font-weight: 600; font-size: 15px">${name[0]}</span><span style="flex: 1; min-width: 0"><span style="display: flex; justify-content: space-between; font-size: 13px; line-height: 20px; color: ${P.ink3}"><strong style="font-weight: 600; color: ${P.ink}">${name}</strong>${time}</span><span dir="${dir}" style="display: block; font-size: 16px; line-height: 24px">${text}</span></span></li>`;
export const update = (P, l, s) => {
  const x = l === 'ar' ? NOTES.ethiopia : NOTES.seats;
  const p = PLACES[x.place];
  return board({ title: pick(l, 'Update', 'التحديث'), l, P, body: `<header style="flex: none; padding: 56px 16px 6px; display: flex; justify-content: space-between">${roundButton(P, 'back', pick(l, 'Back', 'رجوع'), { href: `Main${s}.dc.html`, flip: l === 'ar', tone: 'shell' })}<span style="display: flex; gap: 10px">${roundButton(P, 'share', pick(l, 'Share', 'مشاركة'), { tone: 'shell' })}${roundButton(P, 'more', pick(l, 'Report or block', 'إبلاغ أو حظر'), { tone: 'shell' })}</span></header>
<main style="${scroll}; padding: 14px 20px 20px; box-sizing: border-box">
<div style="display: flex; align-items: center; gap: 14px">${ring(P, l, pick(l, ...x.by), x.h, 60, x.col)}<span><span style="display: block; font-weight: 600; font-size: 17px; line-height: 24px">${pick(l, ...x.by)}</span><span style="display: block; font-size: 15px; line-height: 22px; color: ${P.accent}; font-weight: 500">${pick(l, ...x.time)}</span></span></div>
<h1 dir="${x.dir}" style="margin: 20px 0 0; font-family: ${DISPLAY}; font-weight: 700; font-size: 32px; line-height: ${x.dir === 'rtl' ? 48 : 38}px${x.dir === 'rtl' ? '' : '; letter-spacing: -0.6px'}">${x.title}</h1>
<p dir="${x.dir}" style="margin: 10px 0 0; font-size: 19px; line-height: ${x.dir === 'rtl' ? 32 : 29}px; color: ${P.ink2}">${x.body}</p>
<a href="Place${s}.dc.html" style="margin-top: 22px; display: flex; align-items: center; gap: 14px; padding: 10px; border-radius: 22px; background: ${P.shell}; text-decoration: none; color: ${P.ink}">${art(p.art[0], 72, 72, { ...p.art[1], r: 14, extra: 'flex: none' })}<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px">${`<span style="font-family: ${DISPLAY}; font-weight: 600; font-size: 17px; line-height: 26px">${p[l]}</span>`}<span style="font-size: 15px; line-height: 22px; color: ${P.ink3}">${areaOf(p, l)}${comma(l)}${away(p, l)}</span></span>${icon('next', 20, P.ink3, { flip: l === 'ar' })}</a>
<div style="display: flex; align-items: center; gap: 10px; padding: 20px 0 14px"><button type="button" aria-pressed="true" style="height: 44px; padding: 0 16px; border: 0; border-radius: 22px; background: ${P.accentSoft}; color: ${P.accent}; display: flex; align-items: center; gap: 8px; font-family: ${TEXT}; font-size: 16px; font-weight: 600">${icon('heart', 21, 'currentColor', { fill: 'currentColor' })}${pick(l, '3 likes', '3 إعجابات')}</button><h2 style="margin: 0; margin-inline-start: auto; font-size: 15px; line-height: 22px; font-weight: 500; color: ${P.ink3}">${pick(l, '2 comments', 'تعليقان')}</h2></div>
<ul style="list-style: none; margin: 0; padding: 0">${l === 'ar' ? reply(P, l, 'نور', '#0E6B75', 'تستحق التجربة.', 'قبل 40 دقيقة', 'rtl') + reply(P, l, 'عضو في تحفة', '#46495F', 'هل المواقف متوفرة؟', 'قبل 12 دقيقة', 'rtl') : reply(P, l, 'Yousef', '#8A4B12', 'Thanks, heading there now.', '10 min ago', 'ltr') + reply(P, l, 'Tuhfa member', '#46495F', 'Is the back room open?', '6 min ago', 'ltr')}</ul>
</main>
<footer style="flex: none; padding: 10px 16px 30px; border-top: 1px solid ${P.line}; background: ${P.ground}; display: flex; gap: 10px"><label for="reply" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">${pick(l, 'Write a comment', 'اكتب تعليقًا')}</label><input id="reply" type="text" placeholder="${pick(l, 'Write a comment', 'اكتب تعليقًا')}" style="flex: 1; min-width: 0; height: 48px; box-sizing: border-box; border: 0; border-radius: 24px; padding: 0 20px; background: ${P.shell}; font-family: ${TEXT}; font-size: 16px; color: ${P.ink}"><button type="button" aria-label="${pick(l, 'Send', 'إرسال')}" style="width: 48px; height: 48px; border: 0; padding: 0; border-radius: 24px; background: ${P.fill}; color: #FFFFFF; display: grid; place-items: center"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${l === 'ar' ? ' style="transform: scaleX(-1)"' : ''}><path d="M4 12h15M13 6l6 6-6 6"></path></svg></button></footer>` });
};

// ---- Post --------------------------------------------------------------------------------------------
export const post = (P, l, s) => board({ title: pick(l, 'Post', 'نشر'), l, P, body: `<main style="${scroll}">
<header style="padding: 60px 20px 0"><h1 style="margin: 0; font-family: ${DISPLAY}; font-weight: 700; font-size: 30px; line-height: ${l === 'ar' ? 46 : 36}px${l === 'ar' ? '' : '; letter-spacing: -0.5px'}">${pick(l, 'What did you find?', 'ماذا وجدت؟')}</h1></header>
<form style="padding: 18px 20px 24px; display: flex; flex-direction: column; gap: 22px">
<div style="display: flex; gap: 14px">${ring(P, l, pick(l, 'Noor', 'نور'), 0.1, 46, 0)}<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; padding-bottom: 14px; border-bottom: 1px solid ${P.line}"><label for="t" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">${pick(l, 'Title', 'العنوان')}</label><input id="t" type="text" value="${pick(l, 'Table by the window is free', 'الطاولة بجانب النافذة متاحة')}" style="border: 0; padding: 0; height: 32px; background: transparent; font-family: ${DISPLAY}; font-weight: 600; font-size: 20px; color: ${P.ink}"><label for="b" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">${pick(l, 'What should people know?', 'ماذا ينبغي أن يعرف الناس؟')}</label><textarea id="b" rows="3" style="border: 0; padding: 0; background: transparent; resize: none; font-family: ${TEXT}; font-size: 17px; line-height: ${l === 'ar' ? 29 : 26}px; color: ${P.ink2}">${pick(l, 'Good light, one socket, and nobody is on a call.', 'إضاءة جيدة ومقبس واحد، ولا أحد يتحدث في الهاتف.')}</textarea><span style="align-self: flex-end; font-size: 13px; line-height: 18px; color: ${P.ink3}">${pick(l, '48 of 280', '49 من 280')}</span></div></div>
<div style="display: flex; flex-direction: column; gap: 10px">${field(P, l, 'w', pick(l, 'Where is this?', 'أين هذا؟'), l === 'ar' ? 'مقهى الصفحة الهادئة، مشيرب' : 'Quiet Page Cafe, Msheireb', { ic: 'pin' })}<button type="button" style="align-self: flex-start; height: 44px; border: 0; padding: 0; background: transparent; color: ${P.sea}; display: flex; align-items: center; gap: 8px; font-family: ${TEXT}; font-size: 15px; font-weight: 600">${icon('locate', 20)}${pick(l, 'Use the area I am in', 'استخدم المنطقة التي أنا فيها')}</button></div>
<fieldset style="border: 0; margin: 0; padding: 0; min-width: 0"><legend style="padding: 0 0 10px; font-size: 15px; line-height: 22px; font-weight: 500">${pick(l, 'What kind of update?', 'ما نوع التحديث؟')}</legend><div style="display: flex; flex-wrap: wrap; gap: 8px">${CATS.slice(0, 6).map(([c]) => chip(P, catName(c, l), { ic: c, on: c === 'study' })).join('')}</div></fieldset>
</form>
</main>
<footer style="flex: none; padding: 12px 20px 12px; border-top: 1px solid ${P.line}; background: ${P.ground}; display: flex; flex-direction: column; gap: 10px"><span style="display: flex; gap: 10px; align-items: flex-start; font-size: 13px; line-height: ${l === 'ar' ? 21 : 19}px; color: ${P.ink3}">${icon('lock', 18, P.sidra)}${pick(l, 'People will see Quiet Page Cafe, Msheireb. Your exact position is never shared.', 'سيظهر للناس: مقهى الصفحة الهادئة، مشيرب. لا نشارك موقعك الدقيق أبدًا.')}</span>${button(P, pick(l, 'Publish', 'نشر'))}</footer>
${tabs(P, l, 'Post', s)}` });

// ---- Profile -----------------------------------------------------------------------------------------
const inbox = (P, l, ic, tone, text, time, unread) => `<a href="Update${l === 'ar' ? 'Ar' : ''}.dc.html" style="display: flex; align-items: center; gap: 14px; padding: 13px 0; border-bottom: 1px solid ${P.line}; text-decoration: none; color: ${P.ink}"><span aria-hidden="true" style="flex: none; width: 44px; height: 44px; border-radius: 22px; background: ${P[`${tone}Soft`]}; color: ${P[tone]}; display: grid; place-items: center">${icon(ic, 21, 'currentColor', { fill: ic === 'heart' ? 'currentColor' : 'none' })}</span><span style="flex: 1; min-width: 0; font-size: 15px; line-height: ${l === 'ar' ? 25 : 22}px; font-weight: ${unread ? 500 : 400}">${text}<br><span style="font-size: 13px; font-weight: 400; color: ${P.ink3}">${time}</span></span>${unread ? `<span role="img" aria-label="${pick(l, 'New', 'جديد')}" style="width: 10px; height: 10px; border-radius: 5px; background: ${P.accent}"></span>` : ''}</a>`;
export const profile = (P, l, s) => board({ title: pick(l, 'Profile', 'الحساب'), l, P, body: `<main style="${scroll}">
<header style="position: relative; padding: 56px 20px 0">
<div style="display: flex; justify-content: flex-end">${roundButton(P, 'settings', pick(l, 'Account and privacy', 'الحساب والخصوصية'), { href: `Settings${s}.dc.html`, tone: 'shell' })}</div>
<div style="display: flex; align-items: center; gap: 18px; margin-top: -10px"><span aria-hidden="true" style="flex: none; width: 88px; height: 88px; border-radius: 44px; background: #0E6B75; color: #FFFFFF; display: grid; place-items: center; font-family: ${DISPLAY}; font-weight: 700; font-size: 38px">${pick(l, 'N', 'ن')}</span><span style="flex: 1; min-width: 0"><h1 style="margin: 0; font-family: ${DISPLAY}; font-weight: 700; font-size: 28px; line-height: ${l === 'ar' ? 42 : 34}px">${pick(l, 'Noor', 'نور')}</h1><span style="display: block; font-size: 15px; line-height: ${l === 'ar' ? 25 : 22}px; color: ${P.ink2}">${pick(l, 'Always looking for a quiet table.', 'أبحث دائمًا عن طاولة هادئة.')}</span></span></div>
</header>
<section style="padding: 28px 0 0">
<div style="padding: 0 20px">${h2(P, l, pick(l, 'Saved', 'المحفوظات'), pick(l, 'See all 6', 'عرض الكل (6)'), 'Explore', s)}</div>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 14px; padding: 16px 20px 0">${['pier', 'loop'].map((id) => `<a href="Place${s}.dc.html" style="display: flex; flex-direction: column; gap: 8px; text-decoration: none; color: ${P.ink}">${art(PLACES[id].art[0], '100%', 168, PLACES[id].art[1])}<span><span style="display: block; font-family: ${DISPLAY}; font-weight: 600; font-size: 16px; line-height: ${l === 'ar' ? 27 : 22}px">${PLACES[id][l]}</span><span style="display: block; font-size: 13px; line-height: 20px; color: ${P.ink3}">${areaOf(PLACES[id], l)}</span></span></a>`).join('')}</div>
</section>
<section style="padding: 26px 20px 28px">
${h2(P, l, pick(l, 'Notifications', 'الإشعارات'))}
<div style="padding-top: 6px">${l === 'ar' ? inbox(P, l, 'comment', 'sea', 'علّق يوسف على «نافورة تعمل الآن للأطفال».', 'قبل 10 دقائق', true) + inbox(P, l, 'heart', 'accent', 'أعجب يوسف بـ«نافورة تعمل الآن للأطفال».', 'قبل 18 دقيقة', true) : inbox(P, l, 'comment', 'sea', 'Yousef commented on “Plenty of seats right now”.', '10 min ago', true) + inbox(P, l, 'heart', 'accent', 'Yousef liked “Plenty of seats right now”.', '18 min ago', true)}</div>
</section>
</main>
${tabs(P, l, 'Profile', s)}` });

// ---- Sign in, settings, organizer ------------------------------------------------------------------
export const signIn = (P, l, s, light) => board({ title: pick(l, 'Sign in', 'تسجيل الدخول'), l, P, body: `<main style="flex: 1; min-height: 0; display: flex; flex-direction: column">
<div style="position: relative; flex: none; height: 330px"><img alt="" src="${src(`bay-${light}`)}" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 78%${l === 'ar' ? '; transform: scaleX(-1)' : ''}"><div style="position: relative; padding: 56px 20px 0; display: flex; justify-content: space-between; align-items: center"><span style="display: inline-flex; align-items: center; gap: 10px; color: #FFFFFF">${mark(34)}<span style="font-family: ${DISPLAY}; font-weight: 700; font-size: 23px; line-height: 32px">${pick(l, 'Tuhfa', 'تحفة')}</span></span><a href="Main${s}.dc.html" style="height: 44px; padding: 0 16px; border-radius: 22px; background: ${P.float}; color: ${P.ink}; display: flex; align-items: center; font-size: 15px; font-weight: 600; text-decoration: none; box-shadow: 0 4px 14px ${P.shadow}">${pick(l, 'Look around first', 'تصفّح أولًا')}</a></div></div>
<form style="flex: 1; padding: 26px 20px 28px; display: flex; flex-direction: column; gap: 18px">
<h1 style="margin: 0; font-family: ${DISPLAY}; font-weight: 700; font-size: 30px; line-height: ${l === 'ar' ? 46 : 36}px${l === 'ar' ? '' : '; letter-spacing: -0.5px'}">${pick(l, 'Welcome back', 'مرحبًا بعودتك')}</h1>
${field(P, l, 'em', pick(l, 'Email', 'البريد الإلكتروني'), 'noor@example.test', { type: 'email', ic: 'mail', dir: 'ltr' })}
${field(P, l, 'pw', pick(l, 'Password', 'كلمة المرور'), 'local-only', { type: 'password', ic: 'lock', dir: 'ltr' })}
<a href="#em" style="align-self: flex-start; font-size: 15px; line-height: 24px; font-weight: 500; color: ${P.accent}">${pick(l, 'Forgot your password?', 'نسيت كلمة المرور؟')}</a>
<div style="margin-top: auto; display: flex; flex-direction: column; gap: 10px">${button(P, pick(l, 'Sign in', 'تسجيل الدخول'), { href: `Main${s}.dc.html` })}${button(P, pick(l, 'Create an account', 'إنشاء حساب'), { tone: 'text', h: 44, href: s ? '' : 'Register.dc.html' })}</div>
</form>
</main>` });

const toggle = (P, on, label) => `<button type="button" role="switch" aria-checked="${on}" aria-label="${label}" style="flex: none; width: 56px; height: 34px; border: 0; padding: 4px; border-radius: 17px; background: ${on ? P.sea : P.line}; display: flex; justify-content: ${on ? 'flex-end' : 'flex-start'}"><span style="width: 26px; height: 26px; border-radius: 13px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(11,55,63,.3)"></span></button>`;
const line = (P, l, label, hint, end, last = false) => `<div style="display: flex; align-items: center; gap: 14px; min-height: 60px; padding: 10px 0; box-sizing: border-box; ${last ? '' : `border-bottom: 1px solid ${P.line}`}"><span style="flex: 1; min-width: 0"><span style="display: block; font-size: 16px; line-height: 24px; font-weight: 500">${label}</span>${hint ? `<span style="display: block; font-size: 13px; line-height: ${l === 'ar' ? 21 : 19}px; color: ${P.ink3}">${hint}</span>` : ''}</span>${end}</div>`;
export const settings = (P, l, s) => { const go = icon('next', 20, P.ink3, { flip: l === 'ar' }); return board({ title: pick(l, 'Account and privacy', 'الحساب والخصوصية'), l, P, body: `<header style="flex: none; padding: 56px 16px 0; display: flex; align-items: center; gap: 14px">${roundButton(P, 'back', pick(l, 'Back', 'رجوع'), { href: `Profile${s}.dc.html`, flip: l === 'ar', tone: 'shell' })}</header>
<main style="${scroll}; padding: 14px 20px 30px; box-sizing: border-box">
<h1 style="margin: 0; font-family: ${DISPLAY}; font-weight: 700; font-size: 30px; line-height: ${l === 'ar' ? 46 : 36}px${l === 'ar' ? '' : '; letter-spacing: -0.5px'}">${pick(l, 'Account and privacy', 'الحساب والخصوصية')}</h1>
<div role="radiogroup" aria-label="${pick(l, 'Language', 'اللغة')}" style="margin-top: 20px; padding: 4px; border-radius: 28px; background: ${P.shell}; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px">${[['en', 'English'], ['ar', 'العربية']].map(([id, t]) => `<button type="button" role="radio" aria-checked="${id === l}" style="height: 48px; border: 0; border-radius: 24px; background: ${id === l ? P.float : 'transparent'}; color: ${id === l ? P.ink : P.ink3}; font-family: ${TEXT}; font-size: 16px; font-weight: 600${id === l ? `; box-shadow: 0 2px 8px ${P.shadow}` : ''}">${t}</button>`).join('')}</div>
<div style="padding-top: 14px">
${line(P, l, pick(l, 'Your details', 'بياناتك'), pick(l, 'Your name and a few words about you', 'اسمك ونبذة عنك'), go)}
${line(P, l, pick(l, 'Hide my name', 'إخفاء اسمي'), pick(l, 'Updates and comments show “Tuhfa member”.', 'يظهر «عضو في تحفة» على تحديثاتك وتعليقاتك.'), toggle(P, true, pick(l, 'Hide my name', 'إخفاء اسمي')))}
${line(P, l, pick(l, 'Show me on the leaderboard', 'إظهاري في لوحة المتصدرين'), '', toggle(P, false, pick(l, 'Show me on the leaderboard', 'إظهاري في لوحة المتصدرين')))}
${line(P, l, pick(l, 'Blocked people', 'الأشخاص المحظورون'), pick(l, '1 person', 'شخص واحد'), go)}
${line(P, l, pick(l, 'Download my data', 'تنزيل بياناتي'), pick(l, 'Everything Tuhfa holds about you, as one file.', 'كل ما نحتفظ به عنك في ملف واحد.'), icon('download', 22, P.sea))}
${line(P, l, pick(l, 'Help and terms', 'المساعدة والشروط'), '', go, true)}
</div>
<div style="display: flex; flex-direction: column; gap: 10px; padding-top: 14px">${button(P, pick(l, 'Sign out', 'تسجيل الخروج'), { tone: 'quiet' })}${button(P, pick(l, 'Delete my account', 'حذف حسابي'), { tone: 'danger' })}</div>
</main>` }); };

export const organizer = (P, l, s) => board({ title: pick(l, 'Organizer', 'المنظم'), l, P, body: `<header style="flex: none; padding: 56px 16px 0">${roundButton(P, 'back', pick(l, 'Back', 'رجوع'), { href: `Profile${s}.dc.html`, flip: l === 'ar', tone: 'shell' })}</header>
<main style="${scroll}; padding: 14px 20px 20px; box-sizing: border-box">
<h1 style="margin: 0; font-family: ${DISPLAY}; font-weight: 700; font-size: 30px; line-height: ${l === 'ar' ? 46 : 36}px${l === 'ar' ? '' : '; letter-spacing: -0.5px'}">Harbor House</h1>
<div style="margin-top: 16px; padding: 18px 20px; border-radius: 24px; background: ${P.karakSoft}; color: ${P.ink}"><span aria-hidden="true" style="display: flex; gap: 10px">${[1, 1, 0, 0, 0].map((f) => `<span style="width: 22px; height: 22px; box-sizing: border-box; border-radius: 11px; ${f ? `background: ${P.karak}` : `border: 2.500px solid ${P.karak}`}"></span>`).join('')}</span><span style="display: block; margin-top: 12px; font-size: 16px; line-height: 24px; font-weight: 500">${pick(l, '2 of 5 promoted events in use', '2 من 5 فعاليات مروّجة مستخدمة')}</span></div>
<div style="padding-top: 24px">${h2(P, l, pick(l, 'Your events', 'فعالياتك'))}<div style="padding-top: 4px">${agenda(P, l, 'market', { suffix: s })}${agenda(P, l, 'stars', { last: true, suffix: s })}</div></div>
<form style="padding-top: 22px; display: flex; flex-direction: column; gap: 18px">${h2(P, l, pick(l, 'New event', 'فعالية جديدة'))}${field(P, l, 'et', pick(l, 'Title', 'العنوان'), '', { placeholder: pick(l, 'What is happening?', 'ما الذي سيحدث؟') })}
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">${field(P, l, 'es', pick(l, 'Starts', 'البداية'), pick(l, 'Thu 31 Dec, 6 PM', '31 ديسمبر، 6 م'))}${field(P, l, 'ee', pick(l, 'Ends', 'النهاية'), pick(l, 'Thu 31 Dec, 9 PM', '31 ديسمبر، 9 م'))}</div></form>
</main>
<footer style="flex: none; padding: 12px 20px 30px; border-top: 1px solid ${P.line}; background: ${P.ground}">${button(P, pick(l, 'Publish event', 'نشر الفعالية'))}</footer>` });
