// Procedural biomechanical creature art, drawn as SVG in code (no image files).
// Eight body plans (dragon, bird, beast, reaper, serpent, insect, golem, wisp) are painted in
// their element's palette; `form` 1 (evolved) adds horns, spikes and size, `form` 2 (awakened)
// adds a halo, aura and gold trim; attached parts (weapon / armour / core) are drawn on the body.

import { ELEMENTS } from '../data/elements.js';

let uid = 0;

/** Small deterministic hash so each species gets stable variations. */
function vary(seed, n) {
  return ((seed * 9301 + 49297) % 233280) % n;
}

function mirror(inner) {
  return `<g>${inner}</g><g transform="translate(200,0) scale(-1,1)">${inner}</g>`;
}

function defs(id, el, form) {
  const trim = form === 2 ? '#ffe08a' : '#9fb3cc';
  return `<defs>
    <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a9ab3"/><stop offset=".45" stop-color="#3a4558"/><stop offset="1" stop-color="#151a24"/></linearGradient>
    <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${el.main}"/><stop offset=".6" stop-color="${el.dark}"/><stop offset="1" stop-color="#05060a"/></linearGradient>
    <radialGradient id="${id}g"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="${el.glow}"/><stop offset=".6" stop-color="${el.main}" stop-opacity=".55"/><stop offset="1" stop-color="${el.main}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${el.glow}" stop-opacity=".9"/><stop offset=".5" stop-color="${el.main}" stop-opacity=".6"/><stop offset="1" stop-color="${el.dark}" stop-opacity=".2"/></linearGradient>
    <linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${trim}"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
    <linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${el.dark}"/><stop offset=".7" stop-color="#07080f"/><stop offset="1" stop-color="${el.dark}"/></linearGradient>
  </defs>`;
}

function backdrop(id, el, seed) {
  let city = '';
  for (let i = 0; i < 14; i++) {
    const w = 8 + vary(seed + i * 7, 14);
    const h = 20 + vary(seed + i * 13, 50);
    const x = i * 15 - 4;
    city += `<rect x="${x}" y="${150 - h}" width="${w}" height="${h}" fill="#05070d" opacity=".85"/>`;
    if (i % 2 === 0) city += `<rect x="${x + 2}" y="${152 - h}" width="2" height="2" fill="${el.glow}" opacity=".7"/>`;
  }
  let grid = '';
  for (let i = -6; i <= 6; i++) grid += `<line x1="${100 + i * 8}" y1="130" x2="${100 + i * 40}" y2="160" stroke="${el.main}" stroke-opacity=".35" stroke-width=".6"/>`;
  for (let j = 0; j < 4; j++) grid += `<line x1="0" y1="${132 + j * j * 3 + j * 3}" x2="200" y2="${132 + j * j * 3 + j * 3}" stroke="${el.main}" stroke-opacity=".25" stroke-width=".6"/>`;
  return `<g class="art-bg"><rect width="200" height="160" fill="url(#${id}sky)"/>${city}<rect y="130" width="200" height="30" fill="#04050a" opacity=".6"/>${grid}
    <circle cx="100" cy="80" r="70" fill="url(#${id}g)" opacity=".55"/></g>`;
}

const eye = (x, y, r, el) => `<circle class="eye" cx="${x}" cy="${y}" r="${r}" fill="${el.glow}"/><circle cx="${x}" cy="${y}" r="${r * 2.4}" fill="${el.main}" opacity=".35"/>`;

// ---- body plans: each returns { body, anchors } in a 200x160 box ----

function dragon(id, el, form, seed) {
  const big = form > 0;
  const wingTip = big ? 6 : 16;
  const wing = `<path d="M84,66 L${wingTip},18 L30,40 L8,58 L34,64 L14,92 L46,88 L40,112 L76,92 Z" fill="url(#${id}w)" stroke="url(#${id}m)" stroke-width="2.5"/>
    <path d="M84,66 L${wingTip},18 M80,72 L8,58 M78,80 L14,92 M78,86 L40,112" stroke="#1b2130" stroke-width="3" fill="none"/>
    <path d="M84,66 L${wingTip},18" stroke="${el.glow}" stroke-width=".8" opacity=".8"/>
    ${big ? `<path d="M${wingTip},18 l-6,-6 l9,2 Z M8,58 l-7,-2 l6,6 Z M14,92 l-7,4 l8,0 Z" fill="${el.glow}"/>` : ''}
    <path d="M78,100 L64,124 L70,140 L84,140 L80,126 L90,112 Z" fill="url(#${id}m)" stroke="#0c0f16"/>
    <path d="M66,138 l-6,5 M72,140 l-2,6 M80,140 l2,6" stroke="${el.glow}" stroke-width="1.5"/>
    <path d="M92,30 L80,${big ? 4 : 12} L88,26 Z" fill="url(#${id}t)"/>${big ? `<path d="M90,36 L70,22 L86,40 Z" fill="url(#${id}t)"/>` : ''}`;
  const body = `${mirror(wing)}
    <path d="M118,118 Q160,132 168,108 Q176,92 160,86" stroke="url(#${id}m)" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M160,86 l10,-8 l-2,12 Z" fill="${el.main}"/>
    <path d="M78,72 Q100,62 122,72 L128,110 Q100,130 72,110 Z" fill="url(#${id}b)" stroke="#0c0f16" stroke-width="1.5"/>
    <path d="M84,82 Q100,76 116,82 M82,92 Q100,86 118,92 M82,102 Q100,96 118,102" stroke="url(#${id}m)" stroke-width="3" fill="none"/>
    <path d="M93,56 L107,56 L111,74 L89,74 Z" fill="url(#${id}m)" stroke="#0c0f16"/>
    <path d="M88,28 L112,28 L118,42 L108,60 L92,60 L82,42 Z" fill="url(#${id}m)" stroke="#0c0f16" stroke-width="1.5"/>
    <path d="M92,52 L100,62 L108,52" fill="${el.main}" opacity=".9"/>
    ${eye(91, 40, 2.2, el)}${eye(109, 40, 2.2, el)}
    <path d="M100,30 L100,48" stroke="${el.glow}" stroke-width="1"/>`;
  return { body, anchors: { weapon: [124, 70, -30], armor: [100, 92, 30], core: [100, 90] } };
}

function bird(id, el, form, seed) {
  const big = form > 0;
  let feathers = '';
  const n = big ? 7 : 5;
  for (let i = 0; i < n; i++) {
    const a = -150 + i * (big ? 14 : 18);
    const r = 70 + (i % 2) * 8 + (big ? 10 : 0);
    const rad = (a * Math.PI) / 180;
    const x = 92 + Math.cos(rad) * r;
    const y = 70 + Math.sin(rad) * r * 0.8;
    feathers += `<path d="M90,72 L${x.toFixed(1)},${y.toFixed(1)} L${(x + 10).toFixed(1)},${(y + 12).toFixed(1)} Z" fill="url(#${id}w)" stroke="${el.glow}" stroke-width=".7"/>`;
  }
  const wing = `${feathers}<path d="M90,72 Q60,40 22,30" stroke="url(#${id}m)" stroke-width="4" fill="none"/>
    <path d="M94,120 L80,150 L92,140 L96,152 Z" fill="url(#${id}w)" stroke="${el.glow}" stroke-width=".6"/>
    <path d="M92,104 l-8,14 l4,2 Z" fill="url(#${id}m)"/>`;
  const body = `${mirror(wing)}
    <path d="M100,44 Q120,70 112,104 Q100,122 88,104 Q80,70 100,44 Z" fill="url(#${id}b)" stroke="#0c0f16" stroke-width="1.5"/>
    <path d="M92,74 L108,74 M90,86 L110,86 M92,98 L108,98" stroke="url(#${id}m)" stroke-width="2.5"/>
    <path d="M90,36 Q100,24 110,36 L108,50 L92,50 Z" fill="url(#${id}m)" stroke="#0c0f16"/>
    <path d="M96,48 L100,60 L104,48 Z" fill="url(#${id}t)"/>
    ${eye(95, 41, 1.8, el)}${eye(105, 41, 1.8, el)}
    <path d="M100,26 L94,${big ? 4 : 12} L100,18 L106,${big ? 4 : 12} Z" fill="${el.glow}" opacity=".9"/>`;
  return { body, anchors: { weapon: [116, 78, -20], armor: [100, 82, 22], core: [100, 80] } };
}

function beast(id, el, form, seed) {
  const big = form > 0;
  const spikes = 10 + vary(seed, 5) + (big ? 4 : 0);
  let mane = '';
  for (let i = 0; i < spikes; i++) {
    const a = Math.PI + (i / (spikes - 1)) * Math.PI * 1.0 - 0.0;
    const r1 = 30;
    const r2 = (big ? 58 : 48) + (i % 2) * 8;
    const x1 = 100 + Math.cos(a - 0.12) * r1;
    const y1 = 70 + Math.sin(a - 0.12) * r1;
    const x2 = 100 + Math.cos(a) * r2;
    const y2 = 70 + Math.sin(a) * r2 * 0.9;
    const x3 = 100 + Math.cos(a + 0.12) * r1;
    const y3 = 70 + Math.sin(a + 0.12) * r1;
    mane += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)} L${x3.toFixed(1)},${y3.toFixed(1)} Z" fill="${i % 2 ? `url(#${id}w)` : `url(#${id}m)`}" stroke="#0c0f16" stroke-width=".6"/>`;
  }
  const ears = vary(seed, 3) === 0
    ? `<path d="M78,50 L64,18 L90,42 Z" fill="url(#${id}m)" stroke="${el.glow}" stroke-width=".8"/>`
    : `<path d="M80,48 L70,26 L92,40 Z" fill="url(#${id}m)" stroke="${el.glow}" stroke-width=".8"/>`;
  const side = `${ears}
    <path d="M60,118 Q66,96 84,96 L86,140 L56,140 Z" fill="url(#${id}m)" stroke="#0c0f16"/>
    <path d="M58,126 L84,120 M58,134 L84,130" stroke="${el.main}" stroke-width="1.2" opacity=".8"/>
    <path d="M56,140 l-4,6 M64,140 l0,7 M72,140 l3,6" stroke="${el.glow}" stroke-width="1.6"/>
    ${big ? `<path d="M80,44 L58,6 L72,40 Z" fill="url(#${id}t)"/>` : ''}`;
  const body = `${mane}${mirror(side)}
    <path d="M84,96 L116,96 L120,140 L80,140 Z" fill="url(#${id}b)" stroke="#0c0f16"/>
    <path d="M76,52 Q100,36 124,52 L126,80 L112,100 L88,100 L74,80 Z" fill="url(#${id}m)" stroke="#0c0f16" stroke-width="1.5"/>
    <path d="M88,58 L100,52 L112,58 L108,66 L92,66 Z" fill="${el.main}" opacity=".85"/>
    <path d="M92,84 L100,92 L108,84 L104,98 L96,98 Z" fill="#0c0f16"/>
    <path d="M94,86 l2,6 M106,86 l-2,6" stroke="#fff" stroke-width="1.2"/>
    ${eye(89, 72, 2.4, el)}${eye(111, 72, 2.4, el)}
    <path d="M100,56 L100,80" stroke="${el.glow}" stroke-width=".8"/>`;
  return { body, anchors: { weapon: [128, 98, -15], armor: [100, 118, 22], core: [100, 116] } };
}

function reaper(id, el, form, seed) {
  const big = form > 0;
  const side = `<path d="M84,50 L54,${big ? 30 : 40} L64,58 L82,62 Z" fill="url(#${id}m)" stroke="#0c0f16"/>
    <path d="M58,46 l-10,-12 M62,52 l-12,-4" stroke="${el.glow}" stroke-width="1.3"/>
    <path d="M70,60 Q56,90 58,118 L50,134 L58,130 L60,140 L64,128 L70,134 L68,116 Q72,92 82,70 Z" fill="url(#${id}m)" stroke="#0c0f16"/>
    <path d="M90,26 L76,${big ? 0 : 8} L86,6 L92,22 Z" fill="url(#${id}t)"/>
    ${big ? `<path d="M88,32 L66,14 L86,26 Z" fill="${el.main}"/>` : ''}`;
  const body = `<path d="M70,120 Q100,${big ? 170 : 160} 130,120 Q118,140 100,152 Q82,140 70,120 Z" fill="${el.main}" opacity=".25"/>
    ${mirror(side)}
    <path d="M80,56 Q100,48 120,56 L116,112 Q100,128 84,112 Z" fill="url(#${id}b)" stroke="#0c0f16" stroke-width="1.5"/>
    <path d="M88,68 Q100,64 112,68 M88,78 Q100,74 112,78 M90,88 Q100,84 110,88 M92,98 Q100,94 108,98" stroke="${el.glow}" stroke-width="1.4" fill="none" opacity=".85"/>
    <path d="M86,24 Q100,14 114,24 L116,44 L100,56 L84,44 Z" fill="#0b0d14" stroke="url(#${id}m)" stroke-width="2"/>
    <path d="M90,36 L97,40 M110,36 L103,40" stroke="${el.glow}" stroke-width="2.6" class="eye"/>
    <circle cx="100" cy="40" r="14" fill="${el.main}" opacity=".18"/>`;
  return { body, anchors: { weapon: [132, 90, 20], armor: [100, 80, 22], core: [100, 84] } };
}

function serpent(id, el, form, seed) {
  const big = form > 0;
  const tentacles = vary(seed, 2) === 0
    ? mirror(`<path d="M86,138 Q60,130 52,148 Q48,156 40,152" stroke="url(#${id}m)" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M76,140 Q66,150 70,158" stroke="${el.main}" stroke-width="4" fill="none" stroke-linecap="round"/>`)
    : mirror(`<path d="M86,140 Q66,128 48,138" stroke="${el.main}" stroke-width="3" fill="none"/><circle cx="48" cy="138" r="3" fill="${el.glow}"/><path d="M84,132 Q70,116 56,120" stroke="${el.main}" stroke-width="2" fill="none"/>`);
  const coil = 'M100,146 Q60,130 76,104 Q92,82 124,90 Q150,98 132,70 Q118,48 100,46';
  let rings = '';
  for (let i = 0; i < 9; i++) {
    const t = i / 9;
    const pts = [[100, 146], [72, 118], [92, 88], [130, 92], [128, 64], [104, 48]];
    const k = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1)));
    const f = t * (pts.length - 1) - k;
    const x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f;
    const y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f;
    rings += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(9 - i * 0.4).toFixed(1)}" fill="none" stroke="url(#${id}m)" stroke-width="2.2"/>`;
  }
  const body = `${tentacles}
    <path d="${coil}" stroke="#0c0f16" stroke-width="${big ? 24 : 20}" fill="none" stroke-linecap="round"/>
    <path d="${coil}" stroke="url(#${id}b)" stroke-width="${big ? 20 : 16}" fill="none" stroke-linecap="round"/>
    <path d="${coil}" stroke="${el.glow}" stroke-width="1.2" fill="none" stroke-dasharray="3 5" opacity=".9"/>
    ${rings}
    <path d="M84,30 L116,30 L124,48 L112,62 L88,62 L76,48 Z" fill="url(#${id}m)" stroke="#0c0f16" stroke-width="1.5"/>
    ${mirror(`<path d="M84,34 L62,${big ? 10 : 18} L80,42 Z" fill="${el.main}" stroke="${el.glow}" stroke-width=".6"/>${big ? `<path d="M78,46 L56,40 L78,52 Z" fill="url(#${id}t)"/>` : ''}`)}
    <path d="M90,56 L100,66 L110,56" fill="${el.glow}"/>
    ${eye(91, 44, 2.2, el)}${eye(109, 44, 2.2, el)}`;
  return { body, anchors: { weapon: [124, 52, -25], armor: [100, 100, 20], core: [96, 104] } };
}

function insect(id, el, form, seed) {
  const big = form > 0;
  const mantis = vary(seed, 2) === 1;
  const side = `<path d="M84,92 L56,78 L40,98" stroke="url(#${id}m)" stroke-width="3.5" fill="none" stroke-linejoin="round"/>
    <path d="M86,102 L52,108 L38,130" stroke="url(#${id}m)" stroke-width="3.5" fill="none" stroke-linejoin="round"/>
    <path d="M88,112 L62,128 L58,148" stroke="url(#${id}m)" stroke-width="3.5" fill="none" stroke-linejoin="round"/>
    <circle cx="56" cy="78" r="2.5" fill="${el.glow}"/><circle cx="52" cy="108" r="2.5" fill="${el.glow}"/>
    ${mantis ? `<path d="M88,70 L60,40 L52,${big ? 70 : 62} L58,64 L62,48 L84,76 Z" fill="url(#${id}m)" stroke="${el.glow}" stroke-width=".8"/>` : `<path d="M86,64 Q58,${big ? 20 : 34} 40,60 Q64,62 86,72 Z" fill="url(#${id}w)" stroke="${el.glow}" stroke-width=".6"/>`}
    <path d="M92,46 Q80,${big ? 18 : 26} 70,${big ? 16 : 24}" stroke="${el.glow}" stroke-width="1.2" fill="none"/>`;
  const body = `${mirror(side)}
    <ellipse cx="100" cy="120" rx="${big ? 26 : 22}" ry="${big ? 30 : 26}" fill="url(#${id}b)" stroke="#0c0f16" stroke-width="1.5"/>
    <path d="M80,112 Q100,104 120,112 M80,124 Q100,116 120,124 M84,136 Q100,128 116,136" stroke="url(#${id}m)" stroke-width="2.5" fill="none"/>
    <circle cx="100" cy="122" r="6" fill="url(#${id}g)"/>
    <path d="M86,70 Q100,62 114,70 L112,96 Q100,102 88,96 Z" fill="url(#${id}m)" stroke="#0c0f16"/>
    <path d="M86,48 Q100,36 114,48 L112,64 L100,72 L88,64 Z" fill="url(#${id}m)" stroke="#0c0f16" stroke-width="1.5"/>
    <path d="M92,68 L86,80 L96,72 Z M108,68 L114,80 L104,72 Z" fill="${el.glow}"/>
    ${eye(92, 54, 3.2, el)}${eye(108, 54, 3.2, el)}${eye(100, 46, 1.6, el)}`;
  return { body, anchors: { weapon: [116, 80, -30], armor: [100, 82, 16], core: [100, 84] } };
}

function golem(id, el, form, seed) {
  const big = form > 0;
  const side = `<path d="M74,58 L46,52 L36,70 L52,82 L76,74 Z" fill="url(#${id}m)" stroke="#0c0f16" stroke-width="1.5"/>
    <path d="M44,56 L40,${big ? 36 : 46} L50,54 Z" fill="${big ? `url(#${id}t)` : el.main}"/>
    <path d="M46,78 L38,112 L50,118 L60,82 Z" fill="url(#${id}m)" stroke="#0c0f16"/>
    <rect x="30" y="110" width="26" height="22" rx="4" fill="url(#${id}m)" stroke="${el.main}" stroke-width="1.2"/>
    <path d="M34,118 L52,118 M34,124 L52,124" stroke="${el.glow}" stroke-width="1"/>
    <path d="M80,118 L74,146 L92,146 L94,120 Z" fill="url(#${id}m)" stroke="#0c0f16"/>
    <rect x="70" y="144" width="26" height="6" fill="${el.main}" opacity=".7"/>`;
  const body = `${mirror(side)}
    <path d="M72,56 L128,56 L134,96 L120,124 L80,124 L66,96 Z" fill="url(#${id}b)" stroke="#0c0f16" stroke-width="2"/>
    <path d="M78,64 L122,64 L126,94 L74,94 Z" fill="url(#${id}m)" opacity=".55"/>
    <path d="M80,104 L120,104 M84,112 L116,112" stroke="${el.glow}" stroke-width="1.5" opacity=".7"/>
    <rect x="86" y="30" width="28" height="26" rx="5" fill="url(#${id}m)" stroke="#0c0f16" stroke-width="1.5"/>
    <rect x="89" y="38" width="22" height="6" rx="3" fill="${el.glow}" class="eye"/>
    <rect x="86" y="38" width="28" height="6" fill="${el.main}" opacity=".3"/>
    ${big ? `<path d="M100,30 L94,12 L100,6 L106,12 Z" fill="url(#${id}t)"/>` : `<path d="M100,30 L100,18" stroke="${el.glow}" stroke-width="2"/><circle cx="100" cy="17" r="2" fill="${el.glow}"/>`}`;
  return { body, anchors: { weapon: [136, 62, -10], armor: [100, 80, 30], core: [100, 80] } };
}

function wisp(id, el, form, seed) {
  const big = form > 0;
  let tendrils = '';
  for (let i = 0; i < 5; i++) {
    const x = 80 + i * 10;
    tendrils += `<path d="M${x},96 Q${x + (i % 2 ? 10 : -10)},120 ${x},${140 + (i % 3) * 6}" stroke="${el.main}" stroke-width="2.5" fill="none" opacity=".8" stroke-linecap="round"/><circle cx="${x}" cy="${140 + (i % 3) * 6}" r="2" fill="${el.glow}"/>`;
  }
  const r = big ? 34 : 28;
  const body = `${tendrils}
    <ellipse cx="100" cy="74" rx="${r + 22}" ry="10" fill="none" stroke="url(#${id}m)" stroke-width="3" transform="rotate(-12 100 74)"/>
    <circle cx="100" cy="72" r="${r}" fill="url(#${id}b)" stroke="#0c0f16" stroke-width="1.5"/>
    <circle cx="100" cy="72" r="${r - 6}" fill="none" stroke="${el.glow}" stroke-width=".8" stroke-dasharray="4 3"/>
    <path d="M${100 - r},72 Q100,${72 + r * 0.6} ${100 + r},72" fill="url(#${id}m)" opacity=".8"/>
    <circle cx="100" cy="66" r="11" fill="#0b0d14" stroke="url(#${id}m)" stroke-width="2"/>
    ${eye(100, 66, 5, el)}
    <ellipse cx="100" cy="74" rx="${r + 22}" ry="10" fill="none" stroke="${el.glow}" stroke-width="1" stroke-dasharray="8 30" transform="rotate(-12 100 74)" opacity=".9"/>
    ${big ? mirror(`<path d="M${100 - r + 4},56 L${60 - r / 2},30 L${100 - r + 10},50 Z" fill="url(#${id}t)"/>`) : ''}`;
  return { body, anchors: { weapon: [128, 60, -20], armor: [100, 86, 22], core: [100, 88] } };
}

const PLANS = { dragon, bird, beast, reaper, serpent, insect, golem, wisp };

// ---- attached parts ----

function weaponArt(id, el, [x, y, a]) {
  return `<g transform="translate(${x},${y}) rotate(${a})" class="part part-weapon">
    <rect x="-4" y="-5" width="12" height="10" rx="2" fill="url(#${id}m)" stroke="#0c0f16"/>
    <rect x="6" y="-3" width="30" height="6" rx="1.5" fill="url(#${id}m)" stroke="#0c0f16"/>
    <rect x="10" y="-1" width="24" height="2" fill="${el.glow}"/>
    <circle cx="38" cy="0" r="4" fill="url(#${id}g)"/>
    <path d="M8,-5 L30,-14 L32,-10 L12,-3 Z" fill="${el.main}" stroke="${el.glow}" stroke-width=".6"/>
  </g>`;
}

function armorArt(id, el, [x, y, w]) {
  return `<g class="part part-armor">
    <path d="M${x - w},${y - 14} L${x + w},${y - 14} L${x + w * 0.8},${y + 10} L${x},${y + 20} L${x - w * 0.8},${y + 10} Z" fill="url(#${id}m)" stroke="${el.glow}" stroke-width="1.4" opacity=".95"/>
    <path d="M${x - w * 0.7},${y - 6} L${x + w * 0.7},${y - 6} M${x - w * 0.6},${y + 2} L${x + w * 0.6},${y + 2}" stroke="#0c0f16" stroke-width="1.5"/>
    <path d="M${x - w - 6},${y - 22} L${x - w + 8},${y - 26} L${x - w + 6},${y - 12} Z M${x + w + 6},${y - 22} L${x + w - 8},${y - 26} L${x + w - 6},${y - 12} Z" fill="url(#${id}m)" stroke="${el.glow}" stroke-width="1"/>
  </g>`;
}

function coreArt(id, el, [x, y]) {
  return `<g class="part part-core">
    <circle cx="${x}" cy="${y}" r="13" fill="url(#${id}g)"/>
    <circle cx="${x}" cy="${y}" r="6" fill="#fff" stroke="${el.main}" stroke-width="2"/>
    <circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${el.glow}" stroke-width="1" stroke-dasharray="3 2" class="spin"/>
  </g>`;
}

function awakenedAura(id, el) {
  return `<g class="aura">
    <circle cx="100" cy="76" r="62" fill="none" stroke="url(#${id}t)" stroke-width="1.4" stroke-dasharray="2 6" class="spin"/>
    <ellipse cx="100" cy="16" rx="22" ry="5" fill="none" stroke="#ffe08a" stroke-width="2.5"/>
    <ellipse cx="100" cy="16" rx="22" ry="5" fill="none" stroke="#fff" stroke-width=".8"/>
    <path d="M20,150 L60,40 M180,150 L140,40" stroke="${el.glow}" stroke-width=".8" opacity=".5"/>
  </g>`;
}

/**
 * The SVG for a monster card's art.
 * @param {object} def card definition (plan, element, seed, form)
 * @param {object} [opts] parts: {weapon, armor, core} booleans; bg: draw the city backdrop; silhouette
 */
export function creatureSVG(def, opts = {}) {
  const el = ELEMENTS[def.element];
  const id = `c${++uid}`;
  const form = def.form ?? 0;
  const plan = PLANS[def.plan] ?? beast;
  const { body, anchors } = plan(id, el, form, def.seed ?? 1);
  const parts = opts.parts ?? {};
  const bg = opts.bg !== false;
  const scale = form === 1 ? 1.06 : 1;
  const creature = `<g class="creature" transform="translate(100,90) scale(${scale}) translate(-100,-90)">
    ${form === 2 ? awakenedAura(id, el) : ''}
    ${body}
    ${parts.armor ? armorArt(id, el, anchors.armor) : ''}
    ${parts.core ? coreArt(id, el, anchors.core) : ''}
    ${parts.weapon ? weaponArt(id, el, anchors.weapon) : ''}
  </g>`;
  return `<svg class="creature-svg${opts.silhouette ? ' silhouette' : ''}" viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    ${defs(id, el, form)}${bg ? backdrop(id, el, def.seed ?? 1) : ''}${creature}</svg>`;
}
