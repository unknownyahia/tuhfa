import { C, dhow, glints, n, rng, scene, skyline, stars } from './lib.mjs';

/** Doha Bay in the light of the hour. The upper left stays calm: the headline sits there. The upper right corner too: the bell. */
const LIGHT = {
  dawn: { sky: [[0, '#1C5566'], [0.46, '#3B7082'], [0.72, '#94838A'], [0.89, '#F0C3A6'], [1, '#FDEBCB']], sea: [[0, '#F4D2B2'], [0.2, '#B9C2B2'], [0.55, '#4B9294'], [1, '#1D6470']], tower: ['#6D8790', '#CFAE9F'], far: '#DDBBA8', windows: '#FFF4DC', lit: 0.16, sun: ['#FFF7E6', 62, 0.86, 0.7], sail: ['#FFF8EA', '#E2B7A4'], stars: 0 },
  day: { sky: [[0, '#0F6072'], [0.46, '#237B86'], [0.74, '#419396'], [0.9, '#A9D8CB'], [1, '#F2EED3']], sea: [[0, '#A9DACB'], [0.16, '#62BAB3'], [0.5, '#23848C'], [1, '#10566A']], tower: ['#3F7F8A', '#93BDB6'], far: '#A3CCC2', windows: '#E9F7EE', lit: 0.4, sun: ['#FFFDF2', 50, 0.84, 0.5], sail: ['#FFFBF0', '#B9CBC4'], stars: 0 },
  dusk: { sky: [[0, '#10303D'], [0.36, '#38596A'], [0.64, '#94798A'], [0.84, '#EDAE93'], [1, '#FBD8AC']], sea: [[0, '#EDB79A'], [0.18, '#A39C98'], [0.5, '#2F6E77'], [1, '#0F424D']], tower: ['#46495F', '#A67B86'], far: '#D09A96', windows: '#FFE2A8', lit: 0.5, sun: ['#FFF4DF', 70, 0.86, 0.86], sail: ['#FFF1DE', '#D99C90'], stars: 0 },
  night: { sky: [[0, '#07202B'], [0.45, '#0F3A47'], [0.8, '#1F5C67'], [1, '#4E8C8C']], sea: [[0, '#3E7C80'], [0.22, '#1C5763'], [0.6, '#0F3C49'], [1, '#08242F']], tower: ['#0F3643', '#1B5160'], far: '#2C6A73', windows: '#FFD98A', lit: 0.72, sun: ['#FFF6E4', 46, 0.82, 0.5], sail: ['#F7E8D2', '#5F8088'], stars: 110 },
};

export function bay(light, { W = 1170, H = 1212, horizon = 0.665, city = { x: 560, k: 1 }, boat = { x: 330, y: 0.835, k: 1.28 }, second = null, calm = false, lights = {} } = {}) {
  // On wide screens a paragraph sits under the headline, so the glow stays closer to the water.
  const L = calm ? { ...LIGHT[light], sky: LIGHT[light].sky.map(([o, c]) => [o === 0 || o === 1 ? o : Math.min(0.93, o + 0.13 * Math.sin(o * Math.PI)), c]) } : LIGHT[light];
  const s = scene(W, H, 17);
  const Y = H * horizon;
  const [sunFill, sunR] = L.sun;
  const [sunX, sunY] = lights[light] ?? L.sun.slice(2);
  const sx = W * sunX;
  const sy = Y * sunY;
  s.add(s.rect(0, 0, W, Y + 2, s.lin(L.sky, 0, 0, 0, Y)));
  if (L.stars) s.add(stars(s, 27, L.stars, 0, 0, W, Y * 0.72));
  if (light !== 'night') s.add(s.bloom(sunFill, sx, sy, sunR * 5.4, 0.8));
  else s.add(s.circle(sx, sy, sunR * 4.4, s.rad([[0, '#BFE0D6', 0.36], [1, '#BFE0D6', 0]], sx, sy, sunR * 4.4)));
  s.add(s.circle(sx, sy, sunR, sunFill));
  const cloud = light === 'night' ? '#2C6A73' : light === 'day' ? '#F4FBF0' : '#F6C7A6';
  const c0 = calm ? 0.64 : 0.42;
  s.add(s.path(`M${n(W * c0)} ${n(Y * 0.62)}C${n(W * (c0 + 0.14))} ${n(Y * 0.585)} ${n(W * 0.84)} ${n(Y * 0.63)} ${n(W * 1.04)} ${n(Y * 0.6)}V${n(Y * 0.632)}C${n(W * 0.88)} ${n(Y * 0.655)} ${n(W * (c0 + 0.16))} ${n(Y * 0.65)} ${n(W * c0)} ${n(Y * 0.62)}Z`, cloud, 'opacity=".4"'));
  s.add(s.path(`M${n(-W * 0.04)} ${n(Y * 0.79)}C${n(W * 0.12)} ${n(Y * 0.765)} ${n(W * 0.28)} ${n(Y * 0.8)} ${n(W * 0.46)} ${n(Y * 0.782)}C${n(W * 0.34)} ${n(Y * 0.822)} ${n(W * 0.12)} ${n(Y * 0.822)} ${n(-W * 0.04)} ${n(Y * 0.812)}Z`, cloud, 'opacity=".45"'));
  // Far shore, then the towers
  const r = rng(6);
  let far = `M-10 ${n(Y + 2)}V${n(Y - 52)}`;
  for (let x = -10; x < W + 60;) { const w = 26 + r() * 44; const h = 40 + r() * 118 * city.k; far += `H${n(x)}V${n(Y - h)}H${n(x + w)}`; x += w + 4; far += `V${n(Y - 30 - r() * 24)}`; }
  s.add(s.path(`${far}V${n(Y + 2)}Z`, L.far, 'opacity=".62"'));
  const fill = s.lin([[0, L.tower[0]], [0.45, L.tower[0]], [1, L.tower[1]]], 0, -330, 0, 0);
  const town = skyline(s, Y + 1, city.k, city.x, fill, L.windows, 9, L.lit);
  s.add(town.svg, s.within(town.clip, s.shade(light === 'night' ? '#07202B' : L.tower[0], city.x - 60, Y - 120, city.x + 760 * city.k, Y - 200, 0.6)), town.windows);
  // Water, with the city upside down in it
  s.add(s.rect(0, Y, W, H - Y, s.lin(L.sea, 0, Y, 0, H)));
  s.add(s.group(`translate(0 ${n(2 * Y)}) scale(1 -1)`, s.blur(5, `<g opacity="${light === 'night' ? 0.55 : 0.32}">${town.svg}${light === 'night' || light === 'dusk' ? town.windows : ''}</g>`)));
  if (light === 'night') for (let i = 0; i < 26; i += 1) { const x = city.x + r() * 820 * city.k; s.add(s.rect(x, Y + 6, 5 + r() * 8, 40 + r() * (H - Y) * 0.42, s.lin([[0, '#FFD98A', 0.5], [1, '#FFD98A', 0]], 0, Y, 0, Y + (H - Y) * 0.5), 'rx="4"')); }
  s.add(glints(s, 23, sx, Y + 8, Y + (H - Y) * 0.72, W * 0.13, W * 0.24, sunFill, 17));
  for (let i = 0; i < 30; i += 1) { const y = Y + (H - Y) * (0.12 + 0.86 * r()); const w = W * (0.02 + r() * 0.09); s.add(`<rect x="${n(r() * W)}" y="${n(y)}" width="${n(w)}" height="${n(3 + ((y - Y) / (H - Y)) * 4)}" rx="3" fill="#D6EEE4" opacity="${n(0.1 + r() * 0.16)}"/>`); }
  if (second) s.add(dhow(s, second.x, H * second.y, second.k, { lit: L.sail[0], shaded: L.sail[1] }));
  // Dhow and its reflection
  const by = H * boat.y;
  const mirror = s.lin([[0, '#0B3640', 0.62], [1, '#0B3640', 0]], 0, by + 10, 0, by + 190 * boat.k);
  s.add(s.path(`M${n(boat.x - 90 * boat.k)} ${n(by + 12 * boat.k)}C${n(boat.x - 40 * boat.k)} ${n(by + 30 * boat.k)} ${n(boat.x + 50 * boat.k)} ${n(by + 30 * boat.k)} ${n(boat.x + 100 * boat.k)} ${n(by - 2 * boat.k)}C${n(boat.x + 70 * boat.k)} ${n(by + 70 * boat.k)} ${n(boat.x + 10 * boat.k)} ${n(by + 150 * boat.k)} ${n(boat.x - 34 * boat.k)} ${n(by + 188 * boat.k)}C${n(boat.x - 60 * boat.k)} ${n(by + 130 * boat.k)} ${n(boat.x - 86 * boat.k)} ${n(by + 60 * boat.k)} ${n(boat.x - 90 * boat.k)} ${n(by + 12 * boat.k)}Z`, mirror));
  s.add(dhow(s, boat.x, by, boat.k, { lit: L.sail[0], shaded: L.sail[1], hull: light === 'night' ? '#1F1A22' : '#3A2529', rail: light === 'night' ? '#7A4A3A' : '#B5684A' }));
  for (const [dx, dy, w] of [[-120, 26, 110], [10, 34, 150], [-60, 48, 90], [60, 60, 120]]) s.add(`<rect x="${n(boat.x + dx * boat.k)}" y="${n(by + dy * boat.k)}" width="${n(w * boat.k)}" height="${n(4 * boat.k)}" rx="3" fill="#E6F4EC" opacity=".3"/>`);
  return s;
}

const WIDE = { W: 2400, H: 1200, horizon: 0.79, city: { x: 1480, k: 1.12 }, boat: { x: 1270, y: 0.925, k: 1.42 }, second: { x: 560, y: 0.83, k: 0.34 }, calm: true,
  // A wide window shows little more than the lower half, so the sun and the moon stand lower.
  lights: { day: [0.66, 0.54], night: [0.655, 0.55] } };
export const scenes = {
  'bay-dawn': () => bay('dawn'), 'bay-day': () => bay('day'), 'bay-dusk': () => bay('dusk'), 'bay-night': () => bay('night'),
  'bay-dusk-wide': () => bay('dusk', WIDE), 'bay-night-wide': () => bay('night', WIDE), 'bay-day-wide': () => bay('day', WIDE), 'bay-dawn-wide': () => bay('dawn', WIDE),
};
