import fs from 'node:fs';
import { createRequire } from 'node:module';

import { esc } from './kit.mjs';

/** The words, points and goals of the app itself, so that the boards cannot say something else than it does. */
const code = fs.readFileSync(new URL('../../mobile/src/i18n/copy.ts', import.meta.url), 'utf8');
const from = code.indexOf('export const COPY = {') + 'export const COPY = '.length;
const COPY = new Function(`return ${code.slice(from, code.indexOf('\n}', from) + 2)}`)();
const shared = createRequire(import.meta.url)('../../functions/shared');

export const POINTS = shared.POINTS;
export const SPACING = shared.SPONSORED_SPACING;
export const GOALS = shared.GOALS;
export const say = (l, key, params = {}) => {
  if (!COPY[key]) throw new Error(`The app has no words "${key}".`);
  const all = { app: l === 'ar' ? 'تحفة' : 'Tuhfa', ...params };
  return esc(COPY[key][l]).replace(/\{(\w+)\}/g, (whole, name) => (name in all ? `<bdi>${esc(String(all[name]))}</bdi>` : whole));
};
