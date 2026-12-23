import { C, dhow, glints, n, palm, rng, scene, skyline, stars } from './lib.mjs';

/** An evening on the pier. */
function fishing() {
  const s = scene(1200, 1200, 11);
  const H = 640;
  s.add(s.rect(0, 0, 1200, H, s.lin([[0, '#2F6472'], [0.34, '#7E8F93'], [0.6, '#DB9F92'], [0.84, '#F6B98A'], [1, '#FCE0B0']], 0, 0, 0, H)));
  s.add(s.bloom('#FFF3DA', 790, 520, 420, 0.75));
  s.add(s.circle(790, 520, 104, '#FFF6E4'));
  // Low cloud bands
  s.add(s.path('M-20 300C160 270 300 312 470 292C560 282 640 262 760 280C640 306 520 330 380 328C240 326 120 340 -20 330Z', '#E3A59C', 'opacity=".55"'));
  s.add(s.path('M700 392C840 366 980 398 1220 372V404C1060 420 880 424 700 392Z', '#F9CFA2', 'opacity=".7"'));
  s.add(s.path(`M-10 ${H}V612C80 604 140 618 230 610C300 604 340 622 420 618L470 ${H}Z`, '#A97F86', 'opacity=".7"'));
  // Sea
  s.add(s.rect(0, H, 1200, 560, s.lin([[0, '#F0B894'], [0.16, '#A9A79B'], [0.45, '#3F7C82'], [1, '#164B57']], 0, H, 0, 1200)));
  s.add(glints(s, 21, 790, H + 10, 1010, 190, 330, '#FFF1D6', 20));
  const r = rng(9);
  for (let i = 0; i < 26; i += 1) {
    const y = 700 + r() * 470;
    const w = 40 + r() * 120;
    s.add(`<rect x="${n(r() * 1200)}" y="${n(y)}" width="${n(w)}" height="${n(3 + (y - 640) / 120)}" rx="3" fill="#9CC4BF" opacity="${n(0.12 + r() * 0.16)}"/>`);
  }
  // Pier
  for (const [x, y, h, w] of [[60, 905, 210, 26], [250, 858, 160, 22], [420, 818, 122, 18], [566, 784, 96, 15], [690, 756, 74, 12]]) {
    s.add(s.rect(x, y, w, h, '#26414A'), s.rect(x + w * 0.62, y, w * 0.38, h, '#B57F62'));
    s.add(s.rect(x - 4, y + h, w + 8, h * 0.72, s.lin([[0, '#0E3742', 0.55], [1, '#0E3742', 0]], 0, y + h, 0, y + h * 1.72)));
  }
  s.add(s.path('M-20 884L742 726L800 738L-20 960Z', '#D9A27C'));
  const deck = s.clip('<path d="M-20 884L742 726L800 738L-20 960Z"/>');
  s.add(s.within(deck, s.shade('#7A4A45', -20, 900, 640, 760, 0.85)));
  for (let i = 1; i < 15; i += 1) {
    const t = (i / 15) ** 1.6;
    const x = 760 - 800 * t;
    s.add(s.line(`M${n(x)} ${n(727 + (884 - 727) * t * 1.02)}L${n(x + 44 + 12 * t)} ${n(739 + (960 - 738) * t * 0.94)}`, '#5E3B3A', n(1.6 + 2 * t), 'opacity=".55"'));
  }
  s.add(s.path('M800 738L800 758L-20 990V960Z', '#3A2B33'));
  // Standing angler with a long rod, seated friend, cooler
  const ink = '#1B2E37';
  s.add(s.path('M640 742C636 690 640 640 652 610C648 596 652 580 666 578C682 577 690 590 687 606C704 620 712 660 710 700L712 736Z', ink));
  s.add(s.path('M687 606C704 620 712 660 710 700L712 736L700 738C702 690 698 640 680 612Z', '#F0A98A'));
  s.add(s.path('M650 584C652 566 690 564 692 586C680 580 664 580 650 584Z', '#F7E3CC'));
  s.add(s.line('M690 650C716 640 730 628 742 616', ink, 13));
  s.add(s.line('M716 648C790 520 880 440 1010 404', '#3A2B33', 5));
  s.add(s.line('M1010 404C1016 560 1012 700 1004 820', '#FFF6E4', 1.8, 'opacity=".8"'));
  s.add(s.ellipse(1004, 824, 36, 9, 'none', 'stroke="#FFF1D6" stroke-width="3" opacity=".8"'), s.ellipse(1004, 824, 70, 18, 'none', 'stroke="#FFF1D6" stroke-width="2.500" opacity=".4"'));
  s.add(s.path('M486 778C482 744 490 716 502 704C498 690 504 678 516 678C530 678 536 690 533 702C548 714 556 736 566 748L608 752L612 806L598 808L590 770L520 782Z', '#6E2440'));
  s.add(s.path('M533 702C548 714 556 736 566 748L608 752L609 760L560 758C546 740 536 722 526 708Z', '#F0A98A'));
  s.add(s.path('M500 688C500 670 536 668 536 688C526 682 512 682 500 688Z', ink));
  s.add(s.line('M556 744C640 640 720 590 846 570', '#3A2B33', 4), s.line('M846 570C850 680 846 780 838 880', '#FFF6E4', 1.6, 'opacity=".6"'));
  s.add(s.ellipse(838, 884, 30, 8, 'none', 'stroke="#FFF1D6" stroke-width="2.500" opacity=".6"'));
  s.add(s.path('M396 802L452 790V744L396 754Z', C.bougain), s.path('M452 790L470 794V748L452 744Z', '#F08AA6'), s.path('M396 754L452 744L470 748L414 758Z', '#FFE9D6'));
  // Gulls
  for (const [x, y, k] of [[300, 210, 1], [372, 246, 0.7], [240, 262, 0.55]]) s.add(s.group(`translate(${x} ${y}) scale(${k})`, s.line('M-34 0Q-16 -20 0 0Q16 -20 34 0', '#FFF6E4', 6)));
  return s;
}

/** A tent, a fire and too many stars to count. */
function camping() {
  const s = scene(1200, 1200, 5);
  s.add(s.rect(0, 0, 1200, 900, s.lin([[0, '#0A2430'], [0.5, '#143F4C'], [0.82, '#3B6E74'], [1, '#C79283']], 0, 0, 0, 860)));
  s.add(s.group('rotate(-32 600 380)', s.blur(46, s.ellipse(600, 360, 760, 70, '#5E8E94', 'opacity=".5"'), s.ellipse(640, 372, 560, 28, '#E9C9B4', 'opacity=".45"'))));
  s.add(stars(s, 31, 230, 0, 0, 1200, 640));
  const band = rng(77);
  for (let i = 0; i < 190; i += 1) {
    const t = band() * 1500 - 150;
    const off = (band() + band() + band() - 1.5) * 90;
    const x = 600 + (t - 600) * 0.848 + off * 0.53;
    const y = 372 - (t - 600) * 0.53 + off * 0.848;
    if (y < 600) s.add(s.circle(x, y, 0.8 + band() * 1.7, C.glow, `opacity="${n(0.4 + band() * 0.6)}"`));
  }
  s.add(s.path('M900 170A74 74 0 1 0 952 292A60 60 0 1 1 900 170Z', '#FFF1DA'));
  // Far dunes
  s.add(s.path('M-10 742C160 660 300 700 430 716C600 660 760 640 900 700C1020 676 1120 690 1210 720V1200H-10Z', '#5C6F77'));
  s.add(s.path('M-10 800C120 762 240 720 380 748C520 700 640 734 760 770C900 716 1060 730 1210 790V1200H-10Z', '#37555F'));
  // Big dune with a lit and a dark side, then the flat ground the camp stands on
  s.add(s.path('M-10 880C220 800 420 770 640 690C800 740 980 810 1210 850V1200H-10Z', '#C58A63'));
  const dune = s.clip('<path d="M-10 880C220 800 420 770 640 690C800 740 980 810 1210 850V1200H-10Z"/>');
  s.add(s.within(dune, s.path('M640 690C590 780 700 830 610 1210H-20V880C220 800 420 770 640 690Z', '#3E4C57'), s.shade('#1C3A45', 0, 860, 640, 960, 0.95), s.shade('#2B444E', 1210, 780, 760, 960, 0.95)));
  s.add(s.path('M-10 968C260 930 560 944 760 952C940 958 1090 966 1210 982V1210H-10Z', '#8E6450'));
  const ground = s.clip('<path d="M-10 968C260 930 560 944 760 952C940 958 1090 966 1210 982V1210H-10Z"/>');
  s.add(s.within(ground, s.shade('#1F3640', 0, 1100, 640, 1040, 1), s.shade('#2A3F48', 1210, 1180, 900, 1040, 0.95), s.bloom('#F6B06C', 850, 1040, 440, 0.95), s.bloom('#FFE0A0', 850, 1060, 180, 0.9)));
  // Tent: low, wide, woven bands
  const tent = 'M214 1010L270 872C330 838 380 868 420 846C470 818 530 866 590 842C610 836 628 850 640 868L712 1010Z';
  s.add(s.ellipse(470, 1014, 300, 22, '#142D37', 'opacity=".55"'));
  s.add(s.path(tent, '#20262C'));
  const tc = s.clip(`<path d="${tent}"/>`);
  let bandShapes = '';
  for (const [y, h, a, b] of [[884, 20, C.bougain, '#FFF1DA'], [930, 26, '#FFF1DA', C.bougain], [980, 16, C.amber, '#20262C']]) {
    bandShapes += s.rect(180, y, 560, h, a);
    for (let x = 184; x < 740; x += h) bandShapes += s.path(`M${x} ${y + h}L${n(x + h / 2)} ${y}L${x + h} ${y + h}Z`, b);
  }
  s.add(s.within(tc, bandShapes, s.shade('#0E2029', 200, 900, 560, 940, 0.75)));
  s.add(s.path('M470 1010C476 960 500 916 524 900C560 916 596 962 606 1010Z', '#FFCE7A'), s.path('M500 1010C506 972 520 944 534 930C558 946 574 978 580 1010Z', '#FFF1CE'));
  for (const [x, y] of [[270, 872], [420, 846], [590, 842]]) s.add(s.line(`M${x} ${y + 6}V${y - 26}`, '#B57F55', 6));
  s.add(s.line('M270 860L170 1010M640 868L770 1006', '#E8C49A', 2.4, 'opacity=".8"'));
  // Fire and friends
  s.add(s.path('M820 1064C792 1040 800 1004 822 986C820 1004 832 1006 834 992C840 966 832 950 846 928C858 952 884 974 882 1010C890 1004 892 996 892 988C908 1012 904 1046 880 1064Z', '#F2902F'));
  s.add(s.path('M832 1064C816 1046 824 1026 838 1012C842 1022 850 1016 852 996C868 1014 878 1040 866 1064Z', '#FFE39A'));
  s.add(s.line('M806 1072L896 1058M810 1056L892 1074', '#5B3A30', 11));
  const seat = (x, y, k, body, rim, flip) => s.group(`translate(${x} ${y}) scale(${flip ? -k : k} ${k})`, s.path('M-42 0C-46 -34 -36 -62 -18 -74C-24 -92 -12 -108 4 -106C20 -104 26 -88 18 -74C34 -64 40 -42 44 -26L70 -14C74 -4 66 2 58 0Z', body), s.path('M18 -74C34 -64 40 -42 44 -26L70 -14C74 -8 70 -2 64 0L36 -14C32 -40 26 -60 10 -72Z', rim));
  s.add(seat(716, 1078, 1, '#1E2C35', '#F2A25E', false), seat(990, 1082, 1.02, '#7B2747', '#FFB871', true), seat(1064, 1068, 0.86, '#E9DCC8', '#FFD9A0', true));
  return s;
}

/** Arabic coffee, dates, and light through steam. */
function coffee() {
  const s = scene(1200, 1200, 8);
  s.add(s.rect(0, 0, 1200, 1200, '#B51C56'));
  s.add(s.rect(0, 0, 1200, 1200, s.lin([[0, '#C9276A'], [1, '#96124A']], 1200, 0, 0, 900)));
  s.add(s.circle(700, 520, 372, '#F7B58A'), s.within(s.clip('<circle cx="700" cy="520" r="372"/>'), s.shade('#E37D7C', 330, 760, 860, 380, 0.9), s.bloom('#FFE7C4', 880, 340, 360, 0.8)));
  // Table
  s.add(s.path('M-10 890C300 868 900 868 1210 890V1210H-10Z', '#134450'));
  const table = s.clip('<path d="M-10 890C300 868 900 868 1210 890V1210H-10Z"/>');
  s.add(s.within(table, s.shade('#0A2A34', 0, 1210, 420, 860, 0.95), s.bloom('#2F7C84', 980, 920, 460, 0.7)));
  // Tray
  s.add(s.ellipse(620, 1010, 440, 92, '#0A2A34', 'opacity=".6"'), s.ellipse(620, 990, 440, 92, '#8C5423'), s.ellipse(620, 978, 440, 92, '#E2A23B'), s.ellipse(620, 976, 404, 78, '#F3BE5C'));
  const tray = s.clip('<ellipse cx="620" cy="976" rx="404" ry="78"/>');
  s.add(s.within(tray, s.shade('#B06B22', 200, 1000, 620, 960, 0.9), s.ellipse(560, 1000, 210, 40, '#8C5423', 'opacity=".5"'), s.ellipse(900, 1006, 100, 22, '#8C5423', 'opacity=".45"')));
  // Dallah
  const handle = 'M452 560C330 540 262 620 270 716C276 800 340 852 414 850';
  s.add(s.line(handle, '#8C5423', 40), s.line(handle, '#D7922F', 28), s.line('M446 552C336 536 272 612 278 704', '#FFD98A', 7, 'opacity=".9"'));
  const spout = 'M596 700C664 700 712 640 742 560C762 508 800 470 868 452C838 486 822 520 812 566C792 664 744 770 640 800Z';
  s.add(s.path(spout, '#E2A23B'), s.within(s.clip(`<path d="${spout}"/>`), s.shade('#96551C', 640, 830, 760, 560, 0.95)), s.line('M742 560C762 508 800 470 868 452', '#FFE7B0', 6));
  const body = 'M410 566H638C632 640 642 684 676 736C716 800 712 884 656 948C600 976 452 976 394 948C338 884 334 800 374 736C408 684 416 640 410 566Z';
  s.add(s.path(body, '#E9A93F'));
  const bc = s.clip(`<path d="${body}"/>`);
  s.add(s.within(bc, s.shade('#8C4E1C', 330, 800, 590, 760, 1), s.bloom('#FFF0C2', 634, 812, 86, 0.95), s.path('M340 860C420 896 630 896 716 860V884C630 920 420 920 340 884Z', '#8C5423', 'opacity=".55"')));
  let zig = '';
  for (let x = 392; x < 660; x += 24) zig += s.path(`M${x} 676L${x + 12} 652L${x + 24} 676Z`, '#8C4E1C', 'opacity=".65"');
  s.add(s.within(bc, zig, s.rect(330, 640, 390, 7, '#8C4E1C', 'opacity=".6"'), s.rect(330, 682, 390, 7, '#8C4E1C', 'opacity=".6"')));
  const collar = 'M384 520H664L638 570H410Z';
  s.add(s.path(collar, '#F3BE5C'), s.within(s.clip(`<path d="${collar}"/>`), s.shade('#9A5A20', 384, 540, 580, 540, 0.95)));
  const lid = 'M398 520C404 430 462 394 524 390C586 394 644 430 650 520Z';
  s.add(s.path(lid, '#E9A93F'), s.within(s.clip(`<path d="${lid}"/>`), s.shade('#8C4E1C', 392, 500, 566, 430, 1), s.bloom('#FFF0C2', 586, 452, 60, 0.95)));
  s.add(s.path('M506 392C510 366 500 350 512 330C518 316 530 316 536 330C548 350 538 366 542 392Z', '#E9A93F'), s.circle(524, 312, 17, '#F9CF7C'), s.circle(530, 306, 6, '#FFF6E4'));
  // Cups
  const cup = (x, y, k) => {
    const d = `M${x - 62 * k} ${y - 92 * k}H${x + 62 * k}C${x + 60 * k} ${y - 40 * k} ${x + 44 * k} ${y - 10 * k} ${x + 30 * k} ${y}H${x - 30 * k}C${x - 44 * k} ${y - 10 * k} ${x - 60 * k} ${y - 40 * k} ${x - 62 * k} ${y - 92 * k}Z`;
    const c = s.clip(`<path d="${d}"/>`);
    let tri = '';
    for (let i = -5; i < 5; i += 1) tri += s.path(`M${n(x + i * 14 * k)} ${n(y - 44 * k)}l${n(7 * k)} ${n(-18 * k)}l${n(7 * k)} ${n(18 * k)}Z`, C.bougain);
    return s.ellipse(x - 14 * k, y + 2, 60 * k, 12 * k, '#7A4318', 'opacity=".6"') + s.path(d, '#FFF6E8') + s.within(c, s.rect(x - 80 * k, y - 42 * k, 160 * k, 5 * k, '#134450'), tri, s.shade('#C99A94', x - 70 * k, y, x + 30 * k, y - 20 * k, 0.9)) + s.ellipse(x, y - 92 * k, 62 * k, 15 * k, '#FFFDF7') + s.ellipse(x, y - 90 * k, 52 * k, 11 * k, '#A8621F') + s.ellipse(x + 8 * k, y - 91 * k, 30 * k, 5 * k, '#D9923A');
  };
  s.add(cup(852, 1010, 1.12), cup(1000, 976, 0.92));
  // Steam
  s.add(s.blur(5, s.line('M838 880C800 820 884 780 846 712C822 668 860 640 852 604', '#FFF6E4', 15, 'opacity=".75"'), s.line('M880 872C912 826 860 792 892 738', '#FFF6E4', 11, 'opacity=".6"')));
  // Dates
  s.add(s.path('M112 964H336C332 1022 292 1054 224 1054C156 1054 116 1022 112 964Z', '#F6E5CF'), s.within(s.clip('<path d="M112 964H336C332 1022 292 1054 224 1054C156 1054 116 1022 112 964Z"/>'), s.shade('#B98A86', 100, 1050, 280, 980, 0.9)));
  for (const [x, y, a] of [[150, 946, -20], [196, 930, 12], [244, 936, -8], [292, 948, 24], [176, 960, 6], [224, 962, -14], [268, 966, 10], [218, 908, 30], [262, 910, -26]]) s.add(s.group(`translate(${x} ${y}) rotate(${a})`, s.ellipse(0, 0, 34, 18, '#5A2A1E'), s.ellipse(6, -6, 20, 5, '#B0643C')));
  return s;
}

export const scenes = { fishing, camping, coffee };

/** A shared table seen from above, on a palm-leaf mat. */
function food() {
  const s = scene(1200, 1200, 14);
  s.add(s.rect(0, 0, 1200, 1200, s.lin([[0, '#1D5C66'], [1, '#0F3E4A']], 1200, 0, 0, 1200)));
  s.add(s.shade('#0A2A34', 0, 1200, 560, 520, 0.9));
  const cx = 600;
  const cy = 600;
  const ring = (r, fill) => s.circle(cx, cy, r, fill);
  const teeth = (r0, r1, count, fill) => {
    let out = '';
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      const b = ((i + 0.5) / count) * Math.PI * 2;
      const e = ((i + 1) / count) * Math.PI * 2;
      out += s.path(`M${n(cx + Math.cos(a) * r0)} ${n(cy + Math.sin(a) * r0)}L${n(cx + Math.cos(b) * r1)} ${n(cy + Math.sin(b) * r1)}L${n(cx + Math.cos(e) * r0)} ${n(cy + Math.sin(e) * r0)}Z`, fill);
    }
    return out;
  };
  s.add(s.circle(cx - 20, cy + 26, 566, '#08222B', 'opacity=".5"'));
  s.add(ring(560, '#E9C08A'), ring(544, '#D9A66C'), ring(530, '#EFCB98'), teeth(470, 528, 56, C.bougain), ring(470, '#E9C08A'), ring(458, '#EFCB98'), teeth(396, 452, 44, '#1F6A62'), ring(396, '#D9A66C'), ring(384, '#EFCB98'), teeth(330, 382, 36, '#F0902F'), ring(330, '#E9C08A'));
  const mat = s.clip(`<circle cx="${cx}" cy="${cy}" r="560"/>`);
  let weave = '';
  for (let i = 0; i < 120; i += 1) {
    const a = (i / 120) * Math.PI * 2;
    weave += `M${n(cx + Math.cos(a) * 300)} ${n(cy + Math.sin(a) * 300)}L${n(cx + Math.cos(a) * 560)} ${n(cy + Math.sin(a) * 560)}`;
  }
  s.add(s.line(weave, '#9A6636', 1.6, 'opacity=".4"'), s.within(mat, s.shade('#7A4A35', 60, 1140, 620, 520, 0.75)));
  const drop = (x, y, r) => s.circle(x - r * 0.09, y + r * 0.13, r * 1.02, '#3A2020', 'opacity=".34"');
  const plate = (x, y, r, rim = '#FFF6E8', well = '#F3E3D2') => {
    const c = s.clip(`<circle cx="${x}" cy="${y}" r="${r}"/>`);
    return drop(x, y, r) + s.circle(x, y, r, rim) + s.circle(x, y, r * 0.82, well) + s.within(c, s.shade('#C99A94', x - r, y + r, x + r * 0.2, y - r * 0.1, 0.75));
  };
  // Platter of rice with a grilled fish
  s.add(plate(cx, cy, 300));
  const r = rng(4);
  let rice = '';
  s.add(s.path('M600 372C700 366 806 440 822 548C838 664 770 790 656 824C536 852 404 786 378 668C356 540 440 382 600 372Z', '#EFB23E'));
  const heap = s.clip('<path d="M600 372C700 366 806 440 822 548C838 664 770 790 656 824C536 852 404 786 378 668C356 540 440 382 600 372Z"/>');
  for (let i = 0; i < 620; i += 1) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 236;
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    const t = r() * Math.PI;
    rice += s.line(`M${n(x)} ${n(y)}l${n(Math.cos(t) * 13)} ${n(Math.sin(t) * 13)}`, ['#FBDD8C', '#FFF1C4', '#D98F2B', '#F6C75A'][Math.floor(r() * 4)], 5);
  }
  s.add(s.within(heap, rice, s.shade('#B8621E', 380, 830, 640, 560, 0.85)));
  s.add(s.group('rotate(-28 600 600)',
    s.path('M392 612C440 536 560 500 668 528C708 538 742 556 768 580L842 528C834 566 834 634 848 676L768 628C730 666 684 690 624 698C530 708 436 682 392 612Z', '#5B2A1E', 'opacity=".45" transform="translate(-8 16)"'),
    s.path('M392 612C440 536 560 500 668 528C708 538 742 556 768 580L842 528C834 566 834 634 848 676L768 628C730 666 684 690 624 698C530 708 436 682 392 612Z', '#D9853B')));
  const fish = s.clip('<path transform="rotate(-28 600 600)" d="M392 612C440 536 560 500 668 528C708 538 742 556 768 580L842 528C834 566 834 634 848 676L768 628C730 666 684 690 624 698C530 708 436 682 392 612Z"/>');
  let marks = '';
  for (let i = 0; i < 6; i += 1) marks += s.line(`M${510 + i * 44} 520L${486 + i * 44} 706`, '#7A3418', 9, 'opacity=".75"');
  s.add(s.within(fish, s.shade('#8A3F1B', 420, 820, 660, 540, 0.95), s.bloom('#FFD98F', 690, 500, 120, 0.9), s.group('rotate(-28 600 600)', marks, s.line('M470 566C486 600 486 632 470 664', '#7A3418', 7, 'opacity=".8"'))));
  s.add(s.group('rotate(-28 600 600)', s.circle(436, 598, 11, '#FFF6E4'), s.circle(434, 598, 5.500, '#2A1512')));
  const slice = (x, y, k, a, skin, flesh, line) => {
    let seg = '';
    for (let i = 0; i < 8; i += 1) { const t = (i / 8) * Math.PI * 2; seg += `M0 0L${n(Math.cos(t) * 30)} ${n(Math.sin(t) * 30)}`; }
    return s.group(`translate(${x} ${y}) rotate(${a}) scale(${k})`, s.circle(-4, 6, 41, '#5B2A1E', 'opacity=".35"'), s.circle(0, 0, 40, skin), s.circle(0, 0, 34, '#FFFBEA'), s.circle(0, 0, 30, flesh), s.line(seg, line, 4));
  };
  s.add(slice(520, 462, 1, 10, '#F2C22E', '#FBE27A', '#FFFBEA'), slice(702, 746, 0.92, 40, '#F2C22E', '#FBE27A', '#FFFBEA'), slice(760, 700, 0.74, 0, '#F2C22E', '#FBE27A', '#FFFBEA'));
  const sprig = (x, y, a, k) => s.group(`translate(${x} ${y}) rotate(${a}) scale(${k})`, s.line('M0 0Q30 -10 64 0', '#1F5147', 4), ...[[14, -10, -50], [30, 8, 40], [38, -14, -40], [56, 8, 30], [66, -4, -10]].map(([px, py, pa]) => s.group(`translate(${px} ${py}) rotate(${pa})`, s.ellipse(8, 0, 17, 9, '#2F7A55'), s.ellipse(10, -2, 9, 3, '#8CC08A'))));
  s.add(sprig(442, 520, -60, 1), sprig(640, 420, 20, 0.9), sprig(560, 780, 160, 0.95), sprig(790, 600, 100, 0.8));
  // Around the platter
  const bowl = (x, y, rr, rim, fill, extra = '') => plate(x, y, rr, rim, fill) + s.circle(x, y, rr * 0.8, fill) + s.within(s.clip(`<circle cx="${x}" cy="${y}" r="${rr * 0.8}"/>`), extra, s.shade('#1A1414', x - rr * 0.8, y + rr * 0.8, x + rr * 0.1, y - rr * 0.1, 0.4));
  s.add(bowl(226, 330, 104, '#FFF6E8', '#B3202F', s.line('M176 330C190 290 260 290 268 330C272 362 220 366 220 336', '#E2574C', 10, 'opacity=".9"') + [[200, 300], [252, 356], [212, 372], [270, 312]].map(([x, y]) => s.ellipse(x, y, 5, 3, '#FBDD8C')).join('')));
  const veg = rng(15);
  let salad = '';
  for (let i = 0; i < 34; i += 1) {
    const x = 962 + (veg() - 0.5) * 210;
    const y = 316 + (veg() - 0.5) * 210;
    const k = veg();
    salad += k < 0.4 ? s.group(`translate(${n(x)} ${n(y)}) rotate(${n(veg() * 180)})`, s.ellipse(0, 0, 30, 15, k < 0.2 ? '#4F9A5E' : '#2F7A55')) : k < 0.7 ? s.circle(x, y, 22, '#D43A3F') + s.circle(x, y, 13, '#F28A7A') : s.circle(x, y, 23, '#4F9A5E') + s.circle(x, y, 19, '#E4F0C4');
  }
  s.add(bowl(962, 316, 126, '#134450', '#3F8A5A', salad));
  const crust = rng(6);
  let toasted = '';
  for (let i = 0; i < 26; i += 1) toasted += s.ellipse(236 + (crust() - 0.5) * 220, 888 + (crust() - 0.5) * 220, 8 + crust() * 15, 6 + crust() * 9, '#A9602C', `opacity="${n(0.35 + crust() * 0.45)}"`);
  s.add(drop(248, 900, 140), s.circle(252, 896, 138, '#D9A05E'), s.circle(236, 888, 136, '#F2CC91'), s.within(s.clip('<circle cx="236" cy="888" r="136"/>'), toasted, s.shade('#B06B35', 100, 1020, 280, 850, 0.8)));
  const glass = (x, y, k) => drop(x, y, 82 * k) + s.circle(x, y, 82 * k, '#FFF6E8') + s.circle(x, y, 58 * k, '#8A4A1F') + s.circle(x, y, 50 * k, '#D98A3D') + s.within(s.clip(`<circle cx="${x}" cy="${y}" r="${50 * k}"/>`), s.shade('#8A4215', x - 50 * k, y + 50 * k, x + 20 * k, y - 20 * k, 0.8), s.bloom('#FFE0A8', x + 20 * k, y - 20 * k, 40 * k, 0.9));
  s.add(glass(926, 862, 1.08), glass(1038, 730, 0.88));
  s.add(bowl(620, 1052, 92, C.bougain, '#FFF9EE', s.line('M580 1052C590 1022 646 1020 654 1050C658 1078 614 1082 612 1056', '#E9DCCB', 9)), sprig(606, 1046, -20, 0.7));
  s.add(bowl(604, 150, 88, '#F2C22E', '#5A2A1E', [[570, 130, 20], [618, 120, -30], [640, 160, 50], [590, 172, 0], [556, 166, 70], [610, 150, 10]].map(([x, y, a]) => s.group(`translate(${x} ${y}) rotate(${a})`, s.ellipse(0, 0, 27, 14, '#6E3423'), s.ellipse(5, -5, 15, 4, '#C27A4A'))).join('')));
  return s;
}

/** A reading hall after dark. */
function study() {
  const s = scene(1200, 1200, 19);
  s.add(s.rect(0, 0, 1200, 1200, '#17505B'));
  const r = rng(12);
  const tints = ['#2F7C84', '#E3A59C', '#F2C2A8', '#D6A678', '#8E1145', '#5E9470', '#FFF1DA', '#8FA6A6', '#C2185B', '#B57F55', '#3E8C8C', '#E9C9A4'];
  const shelf = (x0, x1) => {
    let out = s.rect(x0, 0, x1 - x0, 830, '#0F3A45');
    for (let row = 0; row < 7; row += 1) {
      const base = 108 + row * 118;
      let x = x0 + 14;
      while (x < x1 - 20) {
        const w = 15 + r() * 22;
        const h = 62 + r() * 32;
        if (r() < 0.07) { x += 26; continue; }
        const lean = r() < 0.06 ? 9 : 0;
        const fill = tints[Math.floor(r() ** 1.15 * tints.length)];
        out += `<g transform="rotate(${lean} ${n(x)} ${base})">${s.rect(x, base - h, Math.min(w, x1 - 16 - x), h, fill)}${s.rect(x, base - h + 12, Math.min(w, x1 - 16 - x), 5, '#FFF1DA', 'opacity=".45"')}</g>`;
        x += w + 2 + (lean ? 12 : 0);
      }
      out += s.rect(x0, base, x1 - x0, 13, '#B57F55') + s.rect(x0, base + 13, x1 - x0, 9, '#08262F', 'opacity=".8"');
    }
    return out + s.rect(x0 - 8, 0, 16, 830, '#8A5A3E') + s.rect(x1 - 8, 0, 16, 830, '#8A5A3E');
  };
  s.add(shelf(-30, 386), shelf(814, 1230));
  // Window
  const arch = 'M430 836V330C430 220 500 140 600 110C700 140 770 220 770 330V836Z';
  s.add(s.path('M404 836V326C404 206 482 116 600 80C718 116 796 206 796 326V836Z', '#B57F55'), s.path(arch, s.lin([[0, '#12303F'], [0.4, '#4B6F7E'], [0.72, '#DB9F92'], [1, '#FCE0B0']], 0, 110, 0, 800)));
  const ac = s.clip(`<path d="${arch}"/>`);
  const far = skyline(s, 800, 0.62, 372, '#6B5A70', '#FFE2A8', 8, 0.5);
  s.add(s.within(ac, stars(s, 14, 40, 430, 120, 770, 420), s.circle(676, 300, 38, '#FFF6E4'), far.svg, far.windows, s.rect(430, 796, 340, 50, '#3E7C82')));
  s.add(s.line('M600 112V836M430 420H770M430 610H770', '#B57F55', 13), s.line('M600 112V836M430 420H770M430 610H770', '#E8C49A', 4, 'transform="translate(4 -3)" opacity=".8"'));
  s.add(s.shade('#0A2A34', 0, 0, 460, 420, 0.85), s.shade('#0A2A34', 1200, 0, 760, 420, 0.85));
  // Table
  s.add(s.path('M236 836H964L1330 1210H-130Z', '#8A4F34'));
  const table = s.clip('<path d="M236 836H964L1330 1210H-130Z"/>');
  s.add(s.within(table, s.shade('#3A1F1C', 0, 1210, 560, 820, 0.95), s.shade('#3A1F1C', 1210, 1210, 700, 820, 0.85), s.bloom('#FFC877', 356, 936, 250, 1), s.bloom('#FFC877', 846, 936, 250, 1), s.bloom('#FFF1CE', 356, 930, 120, 0.9), s.bloom('#FFF1CE', 846, 930, 120, 0.9)));
  s.add(s.path('M236 836H964L974 846H226Z', '#E8B27A'));
  const lampAt = (x) => s.path(`M${x - 84} 742L${x - 176} 944C${x - 110} 976 ${x + 110} 976 ${x + 176} 944L${x + 84} 742Z`, '#FFE2A0', 'opacity=".22"') + s.ellipse(x, 918, 46, 12, '#5B3A20') + s.ellipse(x, 912, 46, 12, '#E2A23B') + s.line(`M${x} 910V728`, '#C98A2E', 11) + s.line(`M${x + 3} 906V728`, '#FFE2A0', 3) + s.path(`M${x - 96} 744C${x - 92} 690 ${x - 56} 660 ${x} 658C${x + 56} 660 ${x + 92} 690 ${x + 96} 744Z`, '#2F8466') + s.within(s.clip(`<path d="M${x - 96} 744C${x - 92} 690 ${x - 56} 660 ${x} 658C${x + 56} 660 ${x + 92} 690 ${x + 96} 744Z"/>`), s.shade('#123F38', x - 96, 730, x + 40, 690, 0.95), s.bloom('#CFF0C8', x + 46, 686, 46, 0.9)) + s.path(`M${x - 96} 744H${x + 96}L${x + 90} 754H${x - 90}Z`, '#FFF1CE') + s.circle(x, 654, 9, '#E2A23B');
  s.add(lampAt(356), lampAt(846));
  // Open books and a glass of karak
  s.add(s.path('M430 1010C470 990 520 992 560 1010C600 992 650 990 690 1010L706 1080C660 1062 604 1064 562 1082C520 1064 464 1062 416 1080Z', '#FFF6E8'), s.within(s.clip('<path d="M430 1010C470 990 520 992 560 1010C600 992 650 990 690 1010L706 1080C660 1062 604 1064 562 1082C520 1064 464 1062 416 1080Z"/>'), s.shade('#D3A394', 416, 1080, 560, 1000, 0.6), s.line('M560 1008V1082', '#B98A7C', 5), s.line('M446 1026C480 1012 516 1012 544 1026M442 1044C478 1030 514 1030 544 1044M578 1026C606 1012 644 1012 676 1026M578 1044C608 1030 646 1030 680 1044', '#A98A84', 3.500)));
  s.add(s.ellipse(766, 1052, 54, 15, '#2A1512', 'opacity=".5"'), s.ellipse(776, 1044, 54, 15, '#FFF6E8'), s.path('M744 966H812L802 1038C796 1046 760 1046 754 1038Z', '#C9732B'), s.ellipse(778, 966, 34, 9, '#F2B66A'), s.path('M800 968L794 1036', 'none', 'stroke="#FFE7C4" stroke-width="6" opacity=".8"'));
  // Two readers, seen from behind
  const back = (x, y, k, cloth, edge) => { const d = `M${x - 170 * k} ${y}C${x - 166 * k} ${y - 120 * k} ${x - 116 * k} ${y - 160 * k} ${x - 62 * k} ${y - 178 * k}C${x - 92 * k} ${y - 260 * k} ${x - 60 * k} ${y - 334 * k} ${x} ${y - 334 * k}C${x + 60 * k} ${y - 334 * k} ${x + 92 * k} ${y - 260 * k} ${x + 62 * k} ${y - 178 * k}C${x + 116 * k} ${y - 160 * k} ${x + 166 * k} ${y - 120 * k} ${x + 170 * k} ${y}Z`; const c = s.clip(`<path d="${d}"/>`); return s.path(d, cloth) + s.within(c, s.shade(edge, x - 170 * k, y, x + 60 * k, y - 170 * k, 0.95)); };
  s.add(back(196, 1240, 1.06, C.bougain, '#5B0D30'), back(1010, 1250, 1.0, '#F6E9DA', '#8F6F76'));
  s.add(s.line('M930 1030C960 1022 1060 1022 1090 1030', '#26343C', 14));
  return s;
}
scenes.food = food; scenes.study = study;

/** A shaded walk through palms. */
function outdoors() {
  const s = scene(1200, 1200, 23);
  s.add(s.rect(0, 0, 1200, 640, s.lin([[0, '#5FB0AE'], [0.55, '#BFE0D2'], [1, '#FBEBCB']], 0, 0, 0, 640)));
  s.add(s.bloom('#FFF6DD', 930, 300, 380, 0.8), s.circle(930, 300, 66, '#FFFBEF'));
  const r = rng(8);
  let trees = '';
  for (let i = 0; i < 26; i += 1) trees += s.circle(-20 + i * 50, 620 - r() * 34, 40 + r() * 34, ['#7FB08C', '#6BA07E', '#93BE98'][i % 3]);
  s.add(trees);
  s.add(s.path('M-10 640H1210V1210H-10Z', '#86B878'));
  // Water
  s.add(s.path('M-10 664C140 652 330 654 520 668C420 700 300 716 180 752C110 772 40 778 -10 780Z', '#6CC0BC'), s.within(s.clip('<path d="M-10 664C140 652 330 654 520 668C420 700 300 716 180 752C110 772 40 778 -10 780Z"/>'), s.shade('#2F7C84', -10, 780, 200, 640, 0.9), s.rect(120, 676, 190, 4, '#F4FBF0', 'rx="2" opacity=".8"'), s.rect(40, 700, 150, 4, '#F4FBF0', 'rx="2" opacity=".6"'), s.rect(230, 694, 90, 4, '#F4FBF0', 'rx="2" opacity=".6"')));
  // Lawns
  s.add(s.path('M-10 800C180 740 380 716 620 700C560 780 440 860 420 960C404 1050 460 1130 520 1210H-10Z', '#5E9E68'));
  const lawn = s.clip('<path d="M-10 800C180 740 380 716 620 700C560 780 440 860 420 960C404 1050 460 1130 520 1210H-10Z"/>');
  s.add(s.within(lawn, s.shade('#1F5B4C', -10, 1210, 360, 800, 0.95)));
  s.add(s.path('M660 700C860 716 1040 742 1210 790V1210H930C900 1120 800 1050 740 960C690 880 690 780 660 700Z', '#74AF6E'));
  const lawn2 = s.clip('<path d="M660 700C860 716 1040 742 1210 790V1210H930C900 1120 800 1050 740 960C690 880 690 780 660 700Z"/>');
  s.add(s.within(lawn2, s.shade('#2F7456', 700, 1210, 1040, 800, 0.9)));
  // Path
  const way = 'M618 700H664C690 780 692 880 742 960C802 1050 900 1120 930 1210H516C458 1130 404 1050 420 960C440 860 560 780 618 700Z';
  s.add(s.path(way, '#F4D9AC'));
  const pc = s.clip(`<path d="${way}"/>`);
  const shadow = (y, h, a = 0.5) => s.path(`M1210 ${y - h * 0.2}C900 ${y} 640 ${y + h * 0.3} 380 ${y + h * 0.9}V${y + h * 1.7}C660 ${y + h * 1.1} 920 ${y + h * 0.7} 1210 ${y + h * 0.4}Z`, '#6B7F7C', `opacity="${a}"`);
  s.add(s.within(pc, s.shade('#C98F6A', 420, 1210, 700, 900, 0.85), shadow(770, 12, 0.35), shadow(850, 22, 0.42), shadow(980, 34, 0.45), shadow(1120, 44, 0.45)));
  // Palms, far to near
  const P = { trunk: '#9A6A4C', dark: '#1F6350', light: '#5FA06C' };
  s.add(palm(s, 548, 726, 170, { ...P, seed: 5, lean: 8 }), palm(s, 726, 724, 190, { ...P, seed: 6, lean: -6 }), palm(s, 470, 776, 270, { ...P, seed: 7, lean: 14 }), palm(s, 812, 778, 300, { ...P, seed: 9, lean: -10 }));
  s.add(palm(s, 356, 876, 460, { ...P, seed: 12, lean: 24, dates: true }), palm(s, 946, 890, 520, { ...P, seed: 14, lean: -30, dates: true }));
  s.add(palm(s, 130, 1120, 860, { trunk: '#7E5138', dark: '#174F42', light: '#3F8660', seed: 17, lean: 46, dates: true }));
  // A walker and a child
  s.add(s.path('M560 902C640 896 700 886 760 872L764 880C700 896 640 908 566 912Z', '#6B7F7C', 'opacity=".5"'));
  s.add(s.path('M606 906C602 850 602 806 616 780C610 766 612 748 628 746C646 745 654 760 650 778C668 796 676 850 678 904Z', C.bougain), s.within(s.clip('<path d="M606 906C602 850 602 806 616 780C610 766 612 748 628 746C646 745 654 760 650 778C668 796 676 850 678 904Z"/>'), s.shade('#5B0D30', 600, 900, 660, 830, 0.95)));
  s.add(s.path('M700 906C698 872 702 850 710 838C706 828 708 816 720 815C732 815 736 826 732 837C742 850 746 876 746 904Z', '#FFF6E8'), s.line('M668 838L704 862', '#E9A67E', 8), s.circle(719, 824, 10, '#4A2A20'));
  // Bougainvillea
  const b = rng(33);
  let bush = '';
  for (let i = 0; i < 150; i += 1) {
    const a = b() * Math.PI * 2;
    const d = Math.sqrt(b());
    const x = 1110 + Math.cos(a) * d * 210;
    const y = 1110 + Math.sin(a) * d * 150;
    bush += s.circle(x, y, 13 + b() * 17, ['#C2185B', '#D93A78', '#E8649A', '#8E1145', '#2F6E58'][Math.floor(b() * 5)]);
  }
  s.add(s.ellipse(1110, 1130, 196, 130, '#7A1240'), bush);
  return s;
}

/** Kites over the beach. */
function family() {
  const s = scene(1200, 1200, 29);
  s.add(s.rect(0, 0, 1200, 830, s.lin([[0, '#1C7C8A'], [0.5, '#79C5BE'], [0.86, '#F4E7C6'], [1, '#FCE7C0']], 0, 0, 0, 830)));
  s.add(s.path('M-20 560C140 520 260 556 420 536C520 524 600 506 700 520C610 548 500 566 380 566C240 568 110 590 -20 590Z', '#FFF9E8', 'opacity=".75"'), s.path('M640 690C800 664 960 690 1220 668V700C1040 712 840 716 640 690Z', '#FFF9E8', 'opacity=".75"'));
  // Sea and sand
  s.add(s.rect(0, 826, 1200, 90, s.lin([[0, '#2F8E94'], [1, '#7CCBC2']], 0, 826, 0, 916)));
  s.add(s.rect(60, 852, 200, 4, '#F4FBF0', 'rx="2" opacity=".7"'), s.rect(460, 866, 160, 4, '#F4FBF0', 'rx="2" opacity=".7"'), s.rect(860, 848, 240, 4, '#F4FBF0', 'rx="2" opacity=".7"'));
  s.add(dhow(s, 236, 834, 0.4, { lit: '#FFF6E8', shaded: '#D9A9A0' }));
  s.add(s.path('M-10 916C160 896 320 922 520 906C760 888 980 922 1210 900V1210H-10Z', '#FFF9E8'), s.path('M-10 930C160 910 320 936 520 920C760 902 980 936 1210 914V1210H-10Z', '#F3D09E'));
  const sand = s.clip('<path d="M-10 930C160 910 320 936 520 920C760 902 980 936 1210 914V1210H-10Z"/>');
  s.add(s.within(sand, s.shade('#C98A5E', 0, 1210, 420, 960, 0.9), s.bloom('#FFF1CE', 960, 990, 380, 0.7)));
  // Kites: cut like stones
  const kite = (x, y, k, a, [p, q, u, v], tail, seed) => {
    const t = `translate(${x} ${y}) rotate(${a}) scale(${k})`;
    const c = s.clip(`<path d="M0 -150L104 -34L0 170L-104 -34Z" transform="${t}"/>`);
    const r = rng(seed);
    let bows = '';
    const pts = [[-14, 226], [26, 288], [-20, 352], [22, 414]];
    pts.forEach(([px, py], i) => { bows += s.path(`M${px} ${py}l-26 ${-13 - r() * 5}v26zM${px} ${py}l26 ${-13 - r() * 5}v26z`, tail[i % tail.length]); });
    return s.group(t, s.line('M0 170C-34 200 -20 240 0 256C40 288 -6 318 -20 352C-30 384 20 392 24 420', '#FFF6E8', 4), bows) + s.group(t, s.path('M0 -150L104 -34H0Z', p), s.path('M0 -150L-104 -34H0Z', q), s.path('M104 -34L0 170V-34Z', u), s.path('M-104 -34L0 170V-34Z', v)) + s.within(c, s.shade('#3A1030', x - 130 * k, y + 170 * k, x + 30 * k, y - 60 * k, 0.5)) + s.group(t, s.line('M0 -150V170M-104 -34H104', '#FFF6E8', 3.500));
  };
  const strings = [['M790 350C720 590 590 800 474 956', 2.600], ['M330 290C400 560 520 830 618 1032', 2.400], ['M1010 570C930 750 820 890 748 988', 2.400]];
  strings.forEach(([d, w]) => s.add(s.line(d, '#FFF9E8', w, 'opacity=".95"')));
  s.add(kite(790, 330, 1.28, 24, ['#E8649A', '#C2185B', '#D93A78', '#8E1145'], ['#FBD9A0', '#FFF6E8'], 3), kite(330, 270, 0.92, -16, ['#FFD98A', '#F0A93B', '#F6C060', '#C9731F'], ['#C2185B', '#FFF6E8'], 5), kite(1010, 560, 0.6, 14, ['#FFF9EE', '#D6E6DE', '#EAF3EC', '#9FC4BE'], ['#C2185B', '#F0A93B'], 7));
  // People
  const cast = (x, y, w) => s.path(`M${x} ${y}C${x - w * 0.4} ${y + 6} ${x - w} ${y + 22} ${x - w * 1.5} ${y + 40}L${x - w * 1.45} ${y + 52}C${x - w * 0.8} ${y + 34} ${x - w * 0.2} ${y + 20} ${x + 34} ${y + 6}Z`, '#A8704E', 'opacity=".5"');
  s.add(cast(440, 1136, 130), cast(566, 1146, 80), cast(730, 1128, 80));
  s.add(s.path('M400 1138C394 1062 396 1006 408 976C400 958 402 932 424 928C448 928 456 950 448 974C468 990 482 1060 486 1136Z', '#FFFBF2'), s.within(s.clip('<path d="M400 1138C394 1062 396 1006 408 976C400 958 402 932 424 928C448 928 456 950 448 974C468 990 482 1060 486 1136Z"/>'), s.shade('#B9A3A6', 392, 1130, 456, 1050, 0.85)), s.line('M452 996L472 962', '#FFFBF2', 15), s.circle(474, 958, 8, '#B5744E'), s.path('M406 948C410 934 440 932 446 950L450 984C438 976 416 976 406 984Z', '#FFFBF2'), s.path('M414 952C420 966 440 966 446 952C444 940 416 940 414 952Z', '#B5744E'), s.line('M408 946C418 938 438 938 448 946', '#26343C', 6));
  s.add(s.path('M536 1148C534 1100 540 1066 552 1050C544 1038 548 1020 564 1018C582 1018 586 1036 580 1050C594 1064 602 1104 606 1146Z', C.bougain), s.circle(564, 1034, 15, '#C98560'), s.path('M548 1036C546 1016 580 1012 582 1034C574 1026 558 1024 548 1036Z', '#3A2018'), s.line('M584 1064L618 1034', '#C98560', 9));
  s.add(s.path('M704 1130L712 1072C704 1060 712 1046 724 1046C738 1046 742 1060 736 1072L752 1096L744 1132L730 1130L732 1104L718 1130Z', '#1C6A74'), s.circle(725, 1036, 14, '#C98560'), s.path('M710 1036C710 1016 740 1016 741 1034C732 1026 720 1026 710 1036Z', '#3A2018'), s.line('M734 1066L748 990', '#C98560', 8));
  return s;
}

/** An old desert fort in the last hour of sun. */
function sights() {
  const s = scene(1200, 1200, 37);
  s.add(s.rect(0, 0, 1200, 860, s.lin([[0, '#175F70'], [0.5, '#5FA6A6'], [0.84, '#EBD3A8'], [1, '#FBE0B4']], 0, 0, 0, 860)));
  s.add(s.path('M-20 330C160 300 330 344 520 318C610 306 700 296 800 308C690 334 560 352 410 354C250 356 110 366 -20 362Z', '#F4DDBD', 'opacity=".5"'));
  s.add(s.path('M-10 846C200 826 420 842 640 830C860 820 1040 836 1210 826V1210H-10Z', '#EBC08C'));
  const land = s.clip('<path d="M-10 846C200 826 420 842 640 830C860 820 1040 836 1210 826V1210H-10Z"/>');
  s.add(s.within(land, s.shade('#A9683F', 0, 1210, 620, 880, 0.9), s.path('M-10 1010C260 960 520 1000 760 976C940 960 1100 970 1210 962V1210H-10Z', '#D9A26C', 'opacity=".7"'), s.path('M160 868L-20 960V1050L330 902L1040 890V868Z', '#8A5A4A', 'opacity=".55"')));
  const LIT = '#F3C78E';
  const DARK = '#A8653F';
  const teeth = (x0, x1, y, w, h, fill) => { let d = `M${x0} ${y}`; for (let x = x0; x < x1 - 1; x += w) d += `L${n(x + w * 0.12)} ${y - h * 0.62}L${n(x + w * 0.4)} ${y - h}L${n(x + w * 0.68)} ${y - h * 0.62}L${n(x + w * 0.8)} ${y}H${n(x + w)}`; return s.path(`${d}V${y + 4}H${x0}Z`, fill); };
  const tower = (x, y, w, h, taper = 0.06) => {
    const d = `M${x + w * taper} ${y}H${x + w * (1 - taper)}L${x + w} ${y + h}H${x}Z`;
    const c = s.clip(`<path d="${d}"/>`);
    return teeth(x + w * taper, x + w * (1 - taper), y, (w * (1 - 2 * taper)) / 6, 34, '#E3AF76') + s.path(d, LIT) + s.within(c, s.shade(DARK, x, y + h * 0.6, x + w * 0.72, y + h * 0.5, 1), s.rect(x, y + 28, w, 8, DARK, 'opacity=".45"'), ...[0.32, 0.56].map((t) => s.rect(x + w * 0.44, y + h * t, 13, 42, '#5B3428', 'rx="6"')));
  };
  // Back tower, wall, front towers
  s.add(tower(560, 470, 150, 260));
  s.add(teeth(262, 930, 628, 47.700, 30, '#D9A26C'), s.path('M250 628H940V882H250Z', LIT));
  const wall = s.clip('<path d="M250 628H940V882H250Z"/>');
  let texture = '';
  const r = rng(3);
  for (let i = 0; i < 70; i += 1) texture += s.rect(250 + r() * 680, 660 + r() * 210, 16 + r() * 36, 5 + r() * 5, '#C98F5E', `rx="3" opacity="${n(0.2 + r() * 0.35)}"`);
  s.add(s.within(wall, texture, s.shade(DARK, 250, 880, 640, 700, 0.9), s.rect(250, 660, 690, 7, DARK, 'opacity=".4"')));
  for (const x of [360, 440, 800]) s.add(s.rect(x, 712, 13, 40, '#5B3428', 'rx="6"'));
  s.add(s.path('M560 884V744H690V884Z', '#E3AF76'), s.path('M574 884V760H676V884Z', '#4A2A24'), s.path('M582 884V768H622V884ZM628 884V768H668V884Z', '#8A4F34'));
  for (const y of [788, 816, 844, 872]) for (const x of [590, 602, 614, 636, 648, 660]) s.add(s.circle(x, y, 2.800, '#F3C78E'));
  s.add(tower(150, 480, 196, 408), tower(872, 520, 176, 366, 0.03));
  // Visitors under one bright umbrella
  s.add(s.path('M740 960L520 1012V1026L770 966Z', '#8A5A4A', 'opacity=".5"'));
  s.add(s.path('M724 962C722 916 726 890 736 876C730 866 734 850 746 850C760 850 764 866 758 876C768 890 774 920 776 960Z', '#1B2E37'), s.path('M772 962C770 920 774 896 784 882C778 872 782 856 794 856C806 856 810 872 804 882C814 896 820 924 822 960Z', '#FFF6E8'));
  s.add(s.line('M770 900V828', '#5B3A30', 5), s.path('M686 842C694 786 730 760 770 760C812 760 848 786 856 842C842 830 826 830 812 842C798 830 784 830 770 842C756 830 742 830 728 842C714 830 698 830 686 842Z', C.bougain), s.within(s.clip('<path d="M686 842C694 786 730 760 770 760C812 760 848 786 856 842C842 830 826 830 812 842C798 830 784 830 770 842C756 830 742 830 728 842C714 830 698 830 686 842Z"/>'), s.shade('#5B0D30', 686, 840, 790, 790, 0.95), s.line('M770 760C746 780 730 810 728 842M770 760C794 780 810 810 812 842', '#F08AB0', 3, 'opacity=".7"')));
  // A flight of birds
  for (const [x, y, k] of [[840, 250, 1], [910, 226, 0.8], [900, 290, 0.7], [980, 262, 0.62], [1040, 230, 0.5]]) s.add(s.group(`translate(${x} ${y}) scale(${k})`, s.line('M-26 -6Q-12 -16 0 0Q12 -16 26 -6', '#FFF6E8', 6)));
  return s;
}

/** Lanterns above a night market. */
function events() {
  const s = scene(1200, 1200, 41);
  s.add(s.rect(0, 0, 1200, 1200, s.lin([[0, '#0A2430'], [0.55, '#123F4C'], [0.8, '#2C6A73'], [1, '#17424E']])));
  const far = skyline(s, 820, 0.78, 250, '#1A4754', '#FFD98A', 6, 0.42);
  s.add(s.blur(1.4, far.svg, far.windows));
  s.add(s.rect(0, 820, 1200, 120, s.lin([[0, '#2C6A73'], [1, '#123C48']], 0, 820, 0, 940)));
  const r = rng(51);
  let dots = '';
  for (let i = 0; i < 26; i += 1) dots += s.circle(r() * 1200, 560 + r() * 330, 12 + r() * 26, ['#FFD27A', '#F0A93B', '#E8649A', '#FFF1CE'][i % 4], `opacity="${n(0.18 + r() * 0.3)}"`);
  s.add(s.blur(7, dots));
  // String lights
  const wire = (y0, sag, y1, count) => {
    let out = s.line(`M-20 ${y0}Q600 ${y0 + sag * 2} 1220 ${y1}`, '#08202A', 4);
    for (let i = 1; i < count; i += 1) {
      const t = i / count;
      const x = -20 + 1240 * t;
      const y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * (y0 + sag * 2) + t * t * y1;
      out += s.circle(x, y + 15, 24, '#FFD27A', 'opacity=".16"') + s.circle(x, y + 14, 9, '#FFF1CE');
    }
    return out;
  };
  s.add(wire(500, 92, 440, 13), wire(610, 66, 660, 12));
  // Stalls
  const stall = (x, w, a, b2, top) => {
    let stripes = '';
    const k = w / 7;
    for (let i = 0; i < 7; i += 1) stripes += s.path(`M${n(x + i * k)} ${top}H${n(x + (i + 1) * k)}V${top + 62}A${n(k / 2)} ${n(k / 2)} 0 0 1 ${n(x + i * k)} ${top + 62}Z`, i % 2 ? b2 : a);
    return s.rect(x + 12, top + 40, w - 24, 210, '#5B2C22') + s.within(s.clip(`<rect x="${x + 12}" y="${top + 40}" width="${w - 24}" height="210"/>`), s.bloom('#FFC46A', x + w / 2, top + 120, w * 0.62, 1), s.bloom('#FFF1CE', x + w / 2, top + 112, w * 0.26, 0.9)) + stripes + s.rect(x + 4, top + 168, w - 8, 14, '#E2A23B') + s.rect(x + 8, top + 182, w - 16, 90, '#7A2A3E');
  };
  s.add(stall(-40, 300, C.bougain, '#FFF1DA', 800), stall(300, 270, '#F0A93B', '#8E1145', 826), stall(630, 280, '#1C7C8A', '#FFF1DA', 822), stall(950, 300, C.bougain, '#FBD7A8', 798));
  // People
  const folk = rng(61);
  let crowd = '';
  for (let i = 0; i < 17; i += 1) {
    const x = 20 + i * 72 + folk() * 34;
    const h = 190 + folk() * 56;
    const y = 1220;
    const fill = ['#0B232D', '#F3E4D0', '#0F2E39', '#8E1145', '#0B232D', '#173F4B'][Math.floor(folk() * 6)];
    crowd += s.path(`M${n(x - 40)} ${y}C${n(x - 40)} ${n(y - h * 0.5)} ${n(x - 30)} ${n(y - h * 0.68)} ${n(x - 15)} ${n(y - h * 0.76)}C${n(x - 26)} ${n(y - h * 0.9)} ${n(x - 14)} ${n(y - h)} ${n(x)} ${n(y - h)}C${n(x + 14)} ${n(y - h)} ${n(x + 26)} ${n(y - h * 0.9)} ${n(x + 15)} ${n(y - h * 0.76)}C${n(x + 30)} ${n(y - h * 0.68)} ${n(x + 40)} ${n(y - h * 0.5)} ${n(x + 40)} ${y}Z`, fill);
  }
  s.add(crowd, s.shade('#071B24', 600, 1240, 600, 1030, 0.7));
  // Lanterns
  const lantern = (x, y, k, [core, glass, deep]) => {
    const t = `translate(${x} ${y}) scale(${k})`;
    const gem = 'M-58 0H58L128 104L84 372H-84L-128 104Z';
    const c = s.clip(`<path d="${gem}" transform="${t}"/>`);
    let lattice = '';
    for (let j = 0; j < 7; j += 1) for (let i = -3; i <= 3; i += 1) lattice += s.path(`M${i * 40 + (j % 2 ? 20 : 0)} ${22 + j * 52}l13 22l-13 22l-13 -22z`, core, 'opacity=".95"');
    return s.line(`M${x} -10V${y - 128 * k}`, '#08202A', 5 * k) + s.group(`translate(${x} ${y + 180 * k})`, s.circle(0, 0, 330 * k, s.rad([[0, glass, 0.42], [1, glass, 0]], 0, 0, 330 * k)))
      + s.group(t, s.circle(0, -116, 20, 'none', 'stroke="#C98A2E" stroke-width="9"'), s.path('M-14 -96H14L20 -78H-20Z', '#C98A2E'), s.path('M-66 -18C-60 -60 -26 -78 0 -80C26 -78 60 -60 66 -18Z', '#8C5423'), s.path('M0 -80C26 -78 60 -60 66 -18H20C22 -44 14 -66 0 -80Z', '#E2A23B'), s.rect(-76, -20, 152, 20, '#C98A2E', 'rx="4"'), s.path(gem, glass))
      + s.within(c, s.shade(deep, x - 130 * k, y + 330 * k, x + 20 * k, y + 170 * k, 0.95), s.bloom(core, x + 6 * k, y + 190 * k, 150 * k, 1), s.group(t, lattice))
      + s.group(t, s.line('M-58 0L-128 104L-84 372M58 0L128 104L84 372M-22 0L-46 104L-30 372M22 0L46 104L30 372M-128 104H128', '#7A4A1E', 9), s.line('M58 0L128 104L84 372', '#F3BE5C', 4), s.path('M-92 372H92L72 404H-72Z', '#C98A2E'), s.path('M-60 404H60L34 432H-34Z', '#8C5423'), s.circle(0, 446, 14, '#FFF1DA'));
  };
  s.add(lantern(250, 150, 0.72, ['#FFE7B0', '#F0902F', '#7A2E12']), lantern(972, 118, 0.84, ['#D8F3E6', '#1F8E90', '#0B3A48']), lantern(610, 236, 1.12, ['#FFD9E4', '#C2185B', '#5B0D30']));
  return s;
}
Object.assign(scenes, { outdoors, family, sights, events });
