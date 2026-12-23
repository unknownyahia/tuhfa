import * as K from './kit.mjs';
import { GOALS, POINTS, SPACING, say } from './words.mjs';
import { explore, place, profile } from './phone.mjs';
const { DISPLAY, TEXT, PLACES, art, icon, mark, note, names, pick, catName, areaOf, h2, tabs, button, chip, field, roundButton, board, esc, ring } = K;

const row = (l) => (l === 'ar' ? 25 : 22);
const heading = (l, text, size = 23) => `<h2 style="margin: 0; font-family: ${DISPLAY}; font-weight: 700; font-size: ${size}px; line-height: ${l === 'ar' ? 34 : 30}px${l === 'ar' ? '' : '; letter-spacing: -0.3px'}">${text}</h2>`;
const lead = (P, l, text) => `<p style="margin: 0; font-size: 17px; line-height: ${l === 'ar' ? 29 : 26}px; color: ${P.ink2}">${text}</p>`;
const notice = (P, l, tone, ic, text) => `<p style="margin: 0; padding: 14px 16px; border-radius: 16px; background: ${P[`${tone}Soft`]}; color: ${P[tone]}; display: flex; gap: 11px; font-size: 15px; line-height: ${row(l)}px; font-weight: 500">${icon(ic, 22)}<span>${text}</span></p>`;
/** Words on one side, a number on the other. */
const lines = (P, l, rows) => `<ul style="list-style: none; margin: 0; padding: 0">${rows.map(([label, value], i) => `<li style="display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 46px; padding: 8px 0; box-sizing: border-box; ${i === rows.length - 1 ? '' : `border-bottom: 1px solid ${P.line}`}"><span style="font-size: 15px; line-height: ${row(l)}px">${label}</span><strong style="flex: none; font-size: 16px; line-height: 24px; font-weight: 600">${value}</strong></li>`).join('')}</ul>`;
/** A page of the app behind a sheet, without what only works once on a page. */
const behind = (html) => `<div aria-hidden="true" style="flex: 1; min-height: 0; display: flex; flex-direction: column">${html.match(/<div(?: dir="rtl")? style="width: 390px[^>]*>\n([\s\S]*)\n<\/div>\n<\/x-dc>/)[1].replace(/ (?:id|for)="[^"]*"/g, '')}</div>`;
const sheet = (P, l, title, to, body, under) => `${behind(under)}<div aria-hidden="true" style="position: absolute; inset: 0; background: #0A1F27; opacity: .58"></div><main role="dialog" aria-modal="true" aria-labelledby="st" style="position: absolute; left: 0; right: 0; bottom: 0; box-sizing: border-box; padding: 26px 20px 30px; border-radius: 32px 32px 0 0; background: ${P.ground}; display: flex; flex-direction: column; gap: 18px"><div style="display: flex; align-items: center; justify-content: space-between"><h1 id="st" style="margin: 0; font-family: ${DISPLAY}; font-weight: 700; font-size: 25px; line-height: ${l === 'ar' ? 38 : 32}px">${title}</h1>${roundButton(P, 'close', say(l, 'common.close'), { href: `${to}.dc.html`, tone: 'shell' })}</div>${body}</main>`;

// ---- A search that finds nothing tries again, and says so -------------------------------------------
const typed = (l) => pick(l, 'pizza in lusail', 'بيتزا في لوسيل');
export const secondTry = (P, l, s) => {
  const p = PLACES.marina;
  const quiet = (id) => `<button type="button" aria-label="${say(l, 'common.close').replace(/<[^>]+>/g, '')}: ${id}"`;
  return board({ title: pick(l, 'Nothing found, so it tried again', 'لا نتائج، فحاول مرة أخرى'), l, P, body: `<header style="flex: none; padding: 56px 20px 14px; display: flex; flex-direction: column; gap: 12px; border-bottom: 1px solid ${P.line}">
<div style="display: flex; align-items: center; gap: 10px; height: 54px; box-sizing: border-box; padding: 0 16px; border-radius: 27px; background: ${P.shell}"><span style="color: ${P.ink3}; display: flex">${icon('search', 22, 'currentColor', { w: 1.9 })}</span><input type="search" aria-label="${say(l, 'common.search')}" value="${typed(l)}" style="flex: 1; min-width: 0; border: 0; padding: 0; background: transparent; font-family: ${TEXT}; font-size: 16px; color: ${P.ink}">${quiet(typed(l))} style="width: 32px; height: 32px; border: 0; padding: 0; border-radius: 16px; background: ${P.ground}; color: ${P.ink3}; display: grid; place-items: center">${icon('close', 15)}</button></div>
<div style="display: flex; gap: 8px; overflow-x: auto">${chip(P, catName('food', l), { on: true, ic: 'food', close: 'x', h: 40 })}${chip(P, areaOf(p, l), { on: true, ic: 'pin', close: 'x', h: 40 })}</div>
</header>
<main style="flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden">
<div style="display: flex; align-items: center; justify-content: space-between; padding: 16px 20px 12px"><h1 style="margin: 0; font-family: ${DISPLAY}; font-weight: 700; font-size: 20px; line-height: 30px">${pick(l, '2 results', 'نتيجتان')}</h1><a href="WhyOrder${s}.dc.html" style="height: 44px; color: ${P.ink}; text-decoration: none; display: flex; align-items: center; gap: 6px; font-size: 15px; font-weight: 500">${icon('sort', 20, P.ink3)}${say(l, 'sort.recommended')}${icon('down', 16, P.ink3)}</a></div>
<div style="padding: 0 20px 18px">${notice(P, l, 'sea', 'search', say(l, 'instead.kind', { typed: l === 'ar' ? 'بيتزا' : 'pizza', kind: l === 'ar' ? 'مأكولات ومشروبات' : 'Food & Drinks' }))}</div>
<div style="padding: 0 20px 6px">${note(P, l, 'ethiopia', { last: true, suffix: s })}</div>
<article style="padding: 0 20px 24px"><a href="Place${s}.dc.html" style="display: flex; flex-direction: column; gap: 12px; text-decoration: none; color: ${P.ink}">${art(p.art[0], '100%', 232, { ...p.art[1], r: 24 })}<span style="display: flex; flex-direction: column; gap: 3px">${names(P, l, p, { size: 19 })}<span style="font-size: 15px; line-height: ${row(l)}px; color: ${P.ink2}">${pick(l, ...p.body)}</span></span></a></article>
</main>
${tabs(P, l, 'Explore', s)}` });
};

const radio = (P, on, text) => `<button type="button" role="radio" aria-checked="${on}" style="height: 52px; border: 0; border-bottom: 1px solid ${P.line}; padding: 0; background: transparent; display: flex; align-items: center; gap: 14px; font-family: ${TEXT}; font-size: 17px; color: ${P.ink}; text-align: start"><span aria-hidden="true" style="width: 24px; height: 24px; box-sizing: border-box; border-radius: 12px; ${on ? `border: 7px solid ${P.fill}` : `border: 2px solid ${P.ink3}`}"></span>${text}</button>`;
export const whyOrder = (P, l, s) => board({ title: say(l, 'sort.how').replace(/<[^>]+>/g, ''), l, P, body: sheet(P, l, say(l, 'sort.title'), `SecondTry${s}`,
  `<div role="radiogroup" aria-labelledby="st" style="display: flex; flex-direction: column">${radio(P, true, say(l, 'sort.recommended'))}${radio(P, false, say(l, 'sort.nearest'))}${radio(P, false, say(l, 'sort.recent'))}</div><a href="HowItWorks${s}.dc.html" style="align-self: flex-start; height: 44px; display: flex; align-items: center; gap: 9px; font-size: 16px; font-weight: 600; text-decoration: none; color: ${P.sea}">${icon('info', 21)}${say(l, 'sort.how')}</a>`, secondTry(P, l, s)) });

// ---- How it works -----------------------------------------------------------------------------------
const GRADUAL = ['time', 'near', 'talk'];
const RULES = ['spam', 'misleading', 'offensive', 'privacy', 'unsafe'];
export const howItWorks = (P, l, s, h) => {
  const part = (title, body, more = '') => `<section style="display: flex; flex-direction: column; gap: 10px">${heading(l, title)}${body ? lead(P, l, body) : ''}${more}</section>`;
  const points = Object.keys(POINTS).map((id) => [say(l, `how.points.${id}`), GRADUAL.includes(id) ? say(l, 'how.upTo', { points: POINTS[id] }) : POINTS[id]]);
  const numbers = [['received', 41], ['answered', 40], ['withinDay', 37], ['hidden', 18], ['corrected', 9], ['kept', 13], ['secondLooks', 4], ['changed', 1]].map(([k, n]) => [say(l, `how.${k}`), n]);
  return board({ title: say(l, 'settings.how').replace(/<[^>]+>/g, ''), l, P, h, body: `<header style="flex: none; padding: 56px 16px 0">${roundButton(P, 'back', say(l, 'common.back'), { href: `WhyOrder${s}.dc.html`, flip: l === 'ar', tone: 'shell' })}</header>
<main style="padding: 14px 20px 48px; display: flex; flex-direction: column; gap: 34px">
<h1 style="margin: 0; font-family: ${DISPLAY}; font-weight: 700; font-size: 30px; line-height: ${l === 'ar' ? 46 : 36}px${l === 'ar' ? '' : '; letter-spacing: -0.5px'}">${say(l, 'settings.how')}</h1>
${part(say(l, 'how.sources'), say(l, 'how.sourcesBody'))}
${part(say(l, 'how.checked'), say(l, 'how.checkedBody'))}
${part(say(l, 'how.order'), say(l, 'how.orderBody', { spacing: SPACING }), lines(P, l, points))}
${part(say(l, 'how.rules'), '', `<ul style="list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px">${RULES.map((id) => `<li style="padding: 12px 16px; border-radius: 18px; background: ${P.shell}"><strong style="display: block; font-size: 16px; line-height: 24px; font-weight: 600">${say(l, `report.reason.${id}`)}</strong><span style="font-size: 15px; line-height: ${row(l)}px; color: ${P.ink2}">${say(l, `rule.${id}`)}</span></li>`).join('')}</ul>`)}
${part(say(l, 'how.reports'), say(l, 'how.reportsBody'), `<div><h3 style="margin: 6px 0 2px; font-size: 15px; line-height: 24px; font-weight: 600">${say(l, 'how.lastDays', { days: 30 })}</h3>${lines(P, l, numbers)}</div>`)}
${part(say(l, 'how.counting'), say(l, 'how.countingBody'))}
<a href="#" style="align-self: flex-start; height: 44px; display: flex; align-items: center; gap: 9px; font-size: 16px; font-weight: 600; text-decoration: none; color: ${P.accent}">${icon('mail', 21)}${say(l, 'how.tellUs')}</a>
</main>` });
};

// ---- What we decided, told to whoever it is about -----------------------------------------------------
const told = (P, l, ic, tone, text, time, { unread = false, to = '' } = {}) => {
  const body = `<span aria-hidden="true" style="flex: none; width: 44px; height: 44px; border-radius: 22px; background: ${P[`${tone}Soft`]}; color: ${P[tone]}; display: grid; place-items: center">${icon(ic, 21, 'currentColor')}</span><span style="flex: 1; min-width: 0; font-size: 15px; line-height: ${row(l)}px; font-weight: ${unread ? 500 : 400}">${text}<br><span style="font-size: 13px; font-weight: 400; color: ${P.ink3}">${time}</span></span>${unread ? `<span role="img" aria-label="${say(l, 'inbox.new')}" style="width: 10px; height: 10px; border-radius: 5px; background: ${P.accent}"></span>` : ''}`;
  const look = `display: flex; align-items: center; gap: 14px; padding: 13px 0; border-bottom: 1px solid ${P.line}; text-decoration: none; color: ${P.ink}`;
  return to ? `<a href="${to}.dc.html" style="${look}">${body}</a>` : `<div style="${look}">${body}</div>`;
};
const HIDDEN = ['Half price today, order now', 'نصف السعر اليوم، اطلب الآن'];
export const decided = (P, l, s) => {
  const when = (en, ar) => pick(l, en, ar);
  return board({ title: pick(l, 'What we decided, told', 'قراراتنا تصل إلى أصحابها'), l, P, body: `<main style="flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden">
<header style="padding: 56px 20px 0"><div style="display: flex; justify-content: flex-end">${roundButton(P, 'settings', pick(l, 'Account and privacy', 'الحساب والخصوصية'), { href: `Settings${s}.dc.html`, tone: 'shell' })}</div>
<div style="display: flex; align-items: center; gap: 18px; margin-top: -10px"><span aria-hidden="true" style="flex: none; width: 88px; height: 88px; border-radius: 44px; background: #8A4B12; color: #FFFFFF; display: grid; place-items: center; font-family: ${DISPLAY}; font-weight: 700; font-size: 38px">${pick(l, 'Y', 'ي')}</span><h1 style="margin: 0; font-family: ${DISPLAY}; font-weight: 700; font-size: 28px; line-height: ${l === 'ar' ? 42 : 34}px">${pick(l, 'Yousef', 'يوسف')}</h1></div></header>
<section style="padding: 34px 20px 28px">${h2(P, l, say(l, 'inbox.title'))}
<div style="padding-top: 6px">${told(P, l, 'shield', 'karak', say(l, 'inbox.hidden.post', { title: pick(l, ...HIDDEN) }), when('Just now', 'الآن'), { unread: true, to: `WhyHidden${s}` })}${told(P, l, 'check', 'sidra', say(l, 'inbox.answer.corrected', { title: pick(l, 'Old Pier', 'الرصيف القديم') }), when('2 hr ago', 'قبل ساعتين'), { unread: true, to: `Place${s}` })}${told(P, l, 'events', 'karak', say(l, 'inbox.eventChanged', { title: pick(l, 'Harbor Night Market', 'سوق الميناء الليلي'), when: pick(l, 'Friday, 7:00 PM', 'الجمعة، 7:00 م'), where: pick(l, 'Bay Steps', 'مدرجات الخليج') }), when('5 hr ago', 'قبل 5 ساعات'), { to: `Event${s}` })}${told(P, l, 'flag', 'sea', say(l, 'inbox.answer.dismissed', { title: pick(l, 'Table by the window', 'طاولة بجانب النافذة') }), when('1 day ago', 'قبل يوم'), {})}</div></section>
</main>
${tabs(P, l, 'Profile', s)}` });
};
export const whyHidden = (P, l, s) => board({ title: say(l, 'decision.hiddenTitle').replace(/<[^>]+>/g, ''), l, P, body: sheet(P, l, say(l, 'decision.hiddenTitle'), `Decided${s}`,
  `<strong style="font-size: 16px; line-height: 24px; font-weight: 600">${pick(l, ...HIDDEN)}</strong><p style="margin: 0; font-size: 15px; line-height: ${row(l)}px; color: ${P.ink2}">${say(l, 'decision.rule')}</p><p style="margin: 0; padding: 14px 18px; border-radius: 20px; background: ${P.karakSoft}; font-size: 17px; line-height: ${l === 'ar' ? 29 : 26}px">${say(l, 'rule.spam')}</p><p style="margin: 0; font-size: 15px; line-height: ${row(l)}px; color: ${P.ink2}">${say(l, 'decision.ask')}</p>${field(P, l, 'dn', say(l, 'decision.note'), pick(l, 'I was there and nobody paid me. It really was half price.', 'كنت هناك ولم يدفع لي أحد. كان بنصف السعر فعلًا.'), { area: 88 })}${button(P, say(l, 'decision.send'))}`, decided(P, l, s)) });

// ---- Staff: what was decided, and whether it is good enough --------------------------------------------
const per = (n, digits = 0) => `${(n * 100).toFixed(digits)}%`;
export const staffNumbers = (P, l, s, h, bar, wrap) => {
  const log = [
    [say(l, 'staff.did.hide'), say(l, 'report.reason.spam'), HIDDEN[0], 'The third time this week', 'Mariam, 1 day ago', true],
    [say(l, 'staff.did.correct'), '', 'Old Pier', 'Moved the pin to the pier', 'Site Admin, 2 days ago', false],
    [say(l, 'staff.did.dismiss'), '', 'Table by the window', 'Nothing against our rules', 'Mariam, 3 days ago', false],
  ];
  const days = [52, 96, 89, 52, 56, 49, 53, 56, 92, 95, 58, 52, 56, 21];
  const most = Math.max(...days);
  const goal = (label, share, low, high, wish, { digits = 0, missed = false } = {}) => `<li style="display: flex; align-items: center; gap: 24px; padding: 11px 0; border-bottom: 1px solid ${P.line}"><span style="flex: 1; min-width: 0"><span style="display: block; font-size: 16px; line-height: 24px">${label}</span><span style="display: block; font-size: 14px; line-height: 20px; color: ${P.ink3}">${wish ? `${wish} ` : ''}${say(l, 'numbers.range', { low, high })}</span>${missed ? `<span style="display: flex; align-items: center; gap: 7px; font-size: 14px; line-height: 21px; font-weight: 500; color: ${P.danger}">${icon('warning', 17)}${say(l, 'numbers.missed')}</span>` : ''}</span><strong style="flex: none; font-family: ${DISPLAY}; font-weight: 700; font-size: 26px; line-height: 34px">${per(share, digits)}</strong></li>`;
  const least = (n) => say(l, 'numbers.goalLeast', { goal: per(n) });
  const at = (n) => say(l, 'numbers.goalMost', { goal: per(n) });
  return board({ title: 'Staff, decisions and goals', l, P, w: 1440, h, fill: true, body: `${bar(P, l, s, 'WebHome').replace(/<nav[\s\S]*?<\/nav>/, `<span style="font-size: 16px; font-weight: 500; color: ${P.ink3}">Staff</span>`)}
<main style="${wrap}; padding-block: 40px 80px; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(440px, 100%), 1fr)); gap: 56px 72px; align-items: start">
<section><h1 style="margin: 0; font-family: ${DISPLAY}; font-weight: 700; font-size: 36px; line-height: 42px; letter-spacing: -0.7px">${say(l, 'staff.decisions')}</h1>
<p style="margin: 8px 0 14px; font-size: 17px; line-height: 26px; color: ${P.ink2}">${say(l, 'staff.decisionsHint')}</p>
<ul style="list-style: none; margin: 0; padding: 0">${log.map(([did, rule, what, why, who, undo], i) => `<li style="display: flex; align-items: center; gap: 20px; padding: 14px 0; ${i === log.length - 1 ? '' : `border-bottom: 1px solid ${P.line}`}"><span style="flex: 1; min-width: 0"><strong style="display: block; font-size: 16px; line-height: 24px; font-weight: 600">${did}${rule ? `, ${rule}` : ''}</strong><span style="display: block; font-size: 16px; line-height: 24px">${what}</span><span style="display: block; font-size: 14px; line-height: 21px; color: ${P.ink3}">${why}<br>${who}</span></span>${undo ? `<button type="button" style="height: 44px; border: 0; padding: 0 4px; background: transparent; font-family: ${TEXT}; font-size: 16px; font-weight: 600; color: ${P.accent}">${say(l, 'staff.undo')}</button>` : ''}</li>`).join('')}</ul>
<h2 style="margin: 34px 0 4px; font-size: 16px; line-height: 24px; font-weight: 600">${say(l, 'how.lastDays', { days: 30 })}</h2>
${lines(P, l, [['received', 41], ['answered', 40], ['withinDay', 37], ['hidden', 18], ['corrected', 9], ['kept', 13], ['secondLooks', 4], ['changed', 1]].map(([k, n]) => [say(l, `how.${k}`), n]))}</section>
<section><h2 style="margin: 0; font-family: ${DISPLAY}; font-weight: 700; font-size: 36px; line-height: 42px; letter-spacing: -0.7px">${say(l, 'numbers.title')}</h2>
<p style="margin: 8px 0 20px; font-size: 17px; line-height: 26px; color: ${P.ink2}">${say(l, 'numbers.hint')}</p>
<strong style="display: block; font-family: ${DISPLAY}; font-weight: 700; font-size: 40px; line-height: 46px">941 visits</strong><span style="font-size: 15px; line-height: 22px; color: ${P.ink3}">${say(l, 'numbers.each')}</span>
<div role="img" aria-label="Visits each day, from 21 to 96" style="display: flex; align-items: flex-end; gap: 14px; height: 120px; margin-top: 12px; padding: 0 8px; border-bottom: 1px solid ${P.line}">${days.map((d) => `<span style="flex: 1; max-width: 24px; margin: 0 auto; height: ${Math.round((d / most) * 116)}px; border-radius: 4px 4px 0 0; background: ${P.sea}"></span>`).join('')}</div>
<div style="display: flex; justify-content: space-between; padding-top: 6px; font-size: 14px; line-height: 20px; color: ${P.ink3}"><span>10 December</span><span>23 December</span></div>
<h3 style="margin: 28px 0 4px; font-size: 16px; line-height: 24px; font-weight: 600">${say(l, 'numbers.rates')}</h3>
<ul style="list-style: none; margin: 0; padding: 0">${goal(say(l, 'numbers.rate.acted'), 0.36, '33%', '39%', least(GOALS.acted.atLeast))}${goal(say(l, 'numbers.rate.nothing.ar'), 0.25, '20%', '31%', at(GOALS.foundNothing.atMost), { missed: true })}${goal(say(l, 'numbers.rate.nothing.en'), 0.02, '1%', '6%', at(GOALS.foundNothing.atMost))}${goal(say(l, 'numbers.rate.guessed'), 0.13, '10%', '17%', '')}${goal(say(l, 'numbers.rate.slow'), 0.03, '2%', '4%', at(GOALS.slow.atMost))}${goal(say(l, 'numbers.rate.crashed'), 0.004, '0.2%', '1.1%', at(GOALS.crashed.atMost), { digits: 1 })}</ul>
<h3 style="margin: 28px 0 4px; font-size: 16px; line-height: 24px; font-weight: 600">${say(l, 'numbers.wanted')}</h3>
${lines(P, l, [[say(l, 'want.mall'), '26 times'], [say(l, 'want.gym'), '2 times']])}</section>
</main>` });
};

export default (H, { DAY, bar, wrap }) => {
  const set = (P, l, s) => ({ [`SecondTry${s}`]: secondTry(P, l, s), [`WhyOrder${s}`]: whyOrder(P, l, s), [`HowItWorks${s}`]: howItWorks(P, l, s, H[`HowItWorks${s}`] ?? 2900), [`Decided${s}`]: decided(P, l, s), [`WhyHidden${s}`]: whyHidden(P, l, s) });
  return { ...set(DAY, 'en', ''), ...set(DAY, 'ar', 'Ar'), StaffNumbers: staffNumbers(DAY, 'en', '', H.StaffNumbers ?? 1100, bar, wrap) };
};
