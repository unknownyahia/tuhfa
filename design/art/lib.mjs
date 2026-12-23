// Small drawing kit for the plates: flat gouache shapes, one light, grain in the shadows.
export const n = (v) => Math.round(v * 10) / 10;
export function rng(seed) {
  let s = seed % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export const C = {
  ink: '#14262F', night: '#0C2B36', deep: '#123C48', teal: '#1B4F5A', sea: '#2C6A73', shoal: '#4E8C90', haze: '#8FA6A6', mist: '#C9D8D2',
  rose: '#C98A92', blush: '#E3A59C', peach: '#F2C2A8', apricot: '#F6B98A', honey: '#FBD7A8', pearl: '#FFF1DA',
  sand: '#E8C49A', dune: '#D6A678', clay: '#B57F55', bark: '#7A4A35', bougain: '#C2185B', petal: '#E0558A', wine: '#8E1145',
  palm: '#1F5147', leaf: '#2F6E58', sage: '#5E9470', reed: '#A9C08A', brass: '#E2A23B', amber: '#F0A93B', lamp: '#FFD27A', glow: '#FFF1CE',
};

export function scene(W, H, seed = 7) {
  const defs = [];
  const body = [];
  let id = 0;
  const uid = (p) => `${p}${(id += 1)}`;
  const s = {
    W, H,
    def: (x) => defs.push(x),
    add: (...x) => body.push(...x),
    /** Linear gradient; stops are [offset, colour, opacity?]. */
    lin(stops, x1 = 0, y1 = 0, x2 = 0, y2 = H) {
      const g = uid('g');
      defs.push(`<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`);
      return `url(#${g})`;
    },
    rad(stops, cx, cy, r) {
      const g = uid('g');
      defs.push(`<radialGradient id="${g}" gradientUnits="userSpaceOnUse" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</radialGradient>`);
      return `url(#${g})`;
    },
    rect: (x, y, w, h, fill, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`,
    path: (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`,
    line: (d, stroke, w, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`,
    circle: (x, y, r, fill, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`,
    ellipse: (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra}/>`,
    clip(inner) {
      const c = uid('c');
      defs.push(`<clipPath id="${c}">${inner}</clipPath>`);
      return c;
    },
    within: (clipId, ...inner) => `<g clip-path="url(#${clipId})">${inner.join('')}</g>`,
    /** Grainy shade: full strength at (x1,y1), gone at (x2,y2). Always used inside a clip. */
    shade(colour, x1, y1, x2, y2, strength = 1, fine = true) {
      const g = uid('g');
      const m = uid('m');
      defs.push(`<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>`);
      defs.push(`<mask id="${m}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${g})" filter="url(#${fine ? 'stipple' : 'stippleSoft'})"/></mask>`);
      return `<rect width="${W}" height="${H}" fill="${colour}" opacity="${strength}" mask="url(#${m})"/>`;
    },
    /** Grainy light around a point. */
    bloom(colour, cx, cy, r, strength = 1) {
      const g = uid('g');
      const m = uid('m');
      defs.push(`<radialGradient id="${g}" gradientUnits="userSpaceOnUse" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#999"/><stop offset="1" stop-color="#000"/></radialGradient>`);
      defs.push(`<mask id="${m}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${g})" filter="url(#stipple)"/></mask>`);
      return `<rect width="${W}" height="${H}" fill="${colour}" opacity="${strength}" mask="url(#${m})"/>`;
    },
    blur(amount, ...inner) {
      const b = uid('b');
      defs.push(`<filter id="${b}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${amount}"/></filter>`);
      return `<g filter="url(#${b})">${inner.join('')}</g>`;
    },
    group: (transform, ...inner) => `<g transform="${transform}">${inner.join('')}</g>`,
    svg() {
      const stipple = (name, spread, slope, f) => `<filter id="${name}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="2" seed="${seed}" result="t"/><feColorMatrix in="t" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="n"/><feComposite in="SourceGraphic" in2="n" operator="arithmetic" k1="0" k2="1.6" k3="${spread}" k4="${n(-spread / 2 - 0.3)}"/><feComponentTransfer><feFuncR type="linear" slope="${slope}" intercept="${0.5 - 0.5 * slope}"/><feFuncG type="linear" slope="${slope}" intercept="${0.5 - 0.5 * slope}"/><feFuncB type="linear" slope="${slope}" intercept="${0.5 - 0.5 * slope}"/></feComponentTransfer></filter>`;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${stipple('stipple', 2.6, 3.2, 0.62)}${stipple('stippleSoft', 1.2, 1.4, 0.4)}<filter id="paper" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="${seed + 4}"/><feColorMatrix type="matrix" values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  .9 0 0 0 -.33"/></filter>${defs.join('')}</defs>${body.join('')}<rect width="${W}" height="${H}" filter="url(#paper)" opacity=".16" style="mix-blend-mode:overlay"/></svg>`;
    },
  };
  return s;
}

// ---- Things that appear in more than one plate -------------------------------------------------

/** A date palm. (x, y) is the foot of the trunk. */
export function palm(s, x, y, h, { lean = 0, trunk = C.bark, dark = C.palm, light = C.sage, seed = 3, size = 1, dates = false } = {}) {
  const r = rng(seed);
  const tx = x + lean;
  const ty = y - h;
  const w = h * 0.035 * size;
  const out = [];
  out.push(s.path(`M${n(x - w)} ${n(y)}C${n(x - w * 0.6)} ${n(y - h * 0.45)} ${n(tx - w * 0.7)} ${n(ty + h * 0.3)} ${n(tx - w * 0.55)} ${n(ty)}L${n(tx + w * 0.55)} ${n(ty)}C${n(tx + w * 0.7)} ${n(ty + h * 0.3)} ${n(x + w * 0.9)} ${n(y - h * 0.45)} ${n(x + w * 1.1)} ${n(y)}z`, trunk));
  const L = h * 0.46 * size;
  const fronds = [];
  const count = 13;
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const a = Math.PI * (1.1 - 1.2 * t);
    const len = L * (0.86 + r() * 0.24);
    const dx = Math.cos(a) * len;
    const up = Math.sin(a) * len * 0.62;
    const ex = tx + dx;
    const ey = ty - up + Math.abs(dx) * 0.42 + len * 0.1;
    const cx = tx + dx * 0.5;
    const cy = ty - up - len * 0.3;
    const wd = len * 0.12;
    const nx = -(ey - ty);
    const ny = ex - tx;
    const m = Math.hypot(nx, ny) || 1;
    const ox = (nx / m) * wd;
    const oy = (ny / m) * wd;
    const isLight = i > count * 0.5;
    fronds.push([Math.abs(t - 0.5), s.path(`M${n(tx)} ${n(ty)}Q${n(cx + ox)} ${n(cy + oy)} ${n(ex)} ${n(ey)}Q${n(cx - ox)} ${n(cy - oy)} ${n(tx)} ${n(ty)}z`, isLight ? light : dark)]);
  }
  fronds.sort((a, b) => b[0] - a[0]).forEach(([, f]) => out.push(f));
  if (dates) {
    for (let i = 0; i < 3; i += 1) out.push(s.ellipse(tx - w * 1.6 + i * w * 1.6, ty + h * 0.07, w * 0.8, h * 0.05, C.clay));
  }
  return out.join('');
}

/** A sailing dhow, bow to the right. (x, y) is the middle of the waterline, k the scale. */
export function dhow(s, x, y, k, { lit = C.pearl, shaded = C.blush, hull = '#3A2529', rail = '#A5654A', spar = '#5B3A35' } = {}) {
  const sail = 'M66 -28C40 -78 4 -152 -34 -206C-58 -150 -70 -84 -62 -22C-18 -10 30 -12 66 -28Z';
  const jib = 'M118 -40C104 -70 90 -100 74 -128C70 -96 74 -62 82 -34C94 -32 108 -34 118 -40Z';
  const clipSail = s.clip(`<path d="${sail}" transform="translate(${n(x)} ${n(y)}) scale(${k})"/>`);
  return [
    s.group(`translate(${n(x)} ${n(y)}) scale(${k})`,
      s.line('M6 4L18 -132', spar, 4.5),
      s.path(sail, lit), s.path(jib, lit)),
    s.within(clipSail, s.shade(shaded, x - 70 * k, y - 60 * k, x + 22 * k, y - 96 * k, 0.95)),
    s.group(`translate(${n(x)} ${n(y)}) scale(${k})`,
      s.line('M-38 -214L72 -26', spar, 4.5),
      s.path('M-96 -20L-84 14C-54 30 42 30 74 12C94 0 110 -24 122 -58C100 -34 66 -22 14 -18C-26 -15 -66 -14 -96 -20Z', hull),
      s.path('M-96 -20C-66 -14 -26 -15 14 -18C66 -22 100 -34 122 -58L117 -44C92 -22 62 -11 14 -7C-26 -4 -64 -4 -92 -9Z', rail),
      s.line('M-96 -20L-108 -40', hull, 5)),
  ].join('');
}

export function stars(s, seed, count, x0, y0, x1, y1, colour = C.glow) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const y = y0 + (y1 - y0) * r() ** 1.35;
    const big = r();
    out += s.circle(x0 + (x1 - x0) * r(), y, big > 0.94 ? 3.6 : big > 0.7 ? 2.2 : 1.3, colour, `opacity="${n(0.45 + r() * 0.55)}"`);
  }
  return out;
}

/** Broken light on water under (cx). */
export function glints(s, seed, cx, y0, y1, w0, w1, colour, count = 16) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const y = y0 + (y1 - y0) * t ** 1.25;
    const w = (w0 + (w1 - w0) * t) * (0.45 + r() * 0.75);
    const x = cx + (r() - 0.5) * (w0 + (w1 - w0) * t) * 0.55 - w / 2;
    const h = 3 + t * 6;
    out += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(h / 2)}" fill="${colour}" opacity="${n(0.95 - t * 0.6)}"/>`;
  }
  return out;
}

/** Doha-like towers on a baseline. Returns the shapes and a clip id for lighting them together. */
export function skyline(s, y, k, x, fill, lights, seed = 5, lit = 0.55) {
  const shapes = [
    'M0 0V-150H46V0Z', 'M58 0V-214L104 -236V0Z', 'M116 0V-120H150V0Z',
    'M166 0V-250C166 -286 184 -306 198 -311V-352H202V-311C216 -306 234 -286 234 -250V0Z',
    'M250 0C266 -86 266 -150 250 -232H322C306 -150 306 -86 322 0Z',
    'M336 0V-176L382 -210V0Z', 'M394 0V-132H416V-160H446V0Z',
    'M462 0V-286L494 -262V0Z', 'M504 0V-262L536 -286V0Z',
    'M552 0V-168H604V0Z', 'M618 0V-226Q642 -258 666 -226V0Z', 'M680 0V-128L734 -154V0Z', 'M748 0V-196H786V0Z', 'M800 0V-96H856V0Z',
  ];
  const t = `translate(${n(x)} ${n(y)}) scale(${k})`;
  const all = shapes.map((d) => `<path d="${d}"/>`).join('');
  const clip = s.clip(shapes.map((d) => `<path d="${d}" transform="${t}"/>`).join(''));
  const r = rng(seed);
  let windows = '';
  for (let cx = 6; cx < 860; cx += 13) {
    for (let cy = -340; cy < -8; cy += 17) {
      if (r() < lit) windows += `<rect x="${cx}" y="${cy}" width="5" height="8" opacity="${n(0.35 + r() * 0.65)}"/>`;
    }
  }
  return { clip, svg: `<g transform="${t}" fill="${fill}">${all}</g>`, windows: s.within(clip, `<g transform="${t}" fill="${lights}">${windows}</g>`) };
}
