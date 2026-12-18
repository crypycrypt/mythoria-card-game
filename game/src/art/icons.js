// Small SVG icons: element shapes (each element has its own silhouette, not just a colour),
// stat glyphs (ATK blade, DEF shield, HP heart, Flux gem), part slots and tactic art.

import { ELEMENTS } from '../data/elements.js';

const SHAPES = {
  flame: 'M12 2 C14 7 19 9 18 15 C17 20 13 22 12 22 C8 22 5 19 6 14 C7 10 10 10 9 5 C11 7 11 9 12 10 C13 7 12 4 12 2 Z',
  crystal: 'M12 1 L19 8 L12 23 L5 8 Z M5 8 L19 8 M12 1 L12 23',
  helix: 'M7 2 C7 8 17 8 17 12 C17 16 7 16 7 22 M17 2 C17 8 7 8 7 12 C7 16 17 16 17 22 M8 5 L16 5 M8 19 L16 19 M9 12 L15 12',
  crescent: 'M15 2 A10 10 0 1 0 22 16 A8 8 0 1 1 15 2 Z',
  sun: 'M12 6 A6 6 0 1 1 11.99 6 Z M12 0 L12 4 M12 20 L12 24 M0 12 L4 12 M20 12 L24 12 M3.5 3.5 L6.3 6.3 M17.7 17.7 L20.5 20.5 M3.5 20.5 L6.3 17.7 M17.7 6.3 L20.5 3.5',
};

/** The element's own shape, filled in its colour. */
export function elementIcon(elementId, size = 20) {
  const el = ELEMENTS[elementId];
  const shape = el.shape;
  const stroked = shape === 'helix' || shape === 'sun';
  return `<svg class="elem-icon" width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${SHAPES[shape]}" fill="${stroked ? (shape === 'sun' ? el.main : 'none') : el.main}" stroke="${stroked ? el.main : el.glow}" stroke-width="${stroked ? 2.2 : 1}" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

export const ICONS = {
  atk: '<svg viewBox="0 0 24 24" class="ico"><path d="M3 21 L7 17 M5 15 L9 19 M7 17 L20 4 L21 3 L20 8 L9 19" fill="#ffb199" stroke="#ff4d3d" stroke-width="2" stroke-linejoin="round"/></svg>',
  def: '<svg viewBox="0 0 24 24" class="ico"><path d="M12 2 L20 5 L19 13 C18 18 15 20 12 22 C9 20 6 18 5 13 L4 5 Z" fill="#7cc4ff" stroke="#1d6fd6" stroke-width="2"/></svg>',
  hp: '<svg viewBox="0 0 24 24" class="ico"><path d="M12 21 C5 15 2 12 2 8 C2 5 4.5 3 7 3 C9 3 11 4.5 12 6 C13 4.5 15 3 17 3 C19.5 3 22 5 22 8 C22 12 19 15 12 21 Z" fill="#6dff9a" stroke="#14a34a" stroke-width="2"/></svg>',
  flux: '<svg viewBox="0 0 24 24" class="ico"><path d="M12 1 L21 7 L21 17 L12 23 L3 17 L3 7 Z" fill="#7b5cff" stroke="#d9ccff" stroke-width="1.5"/><path d="M12 5 L17 8.5 L17 15.5 L12 19 L7 15.5 L7 8.5 Z" fill="#b9a6ff" opacity=".6"/></svg>',
  weapon: '<svg viewBox="0 0 24 24" class="ico"><path d="M2 14 L14 14 L14 10 L2 10 Z M14 11 L22 11 L22 13 L14 13 Z M4 10 L8 4 L10 4 L8 10" fill="#ffb199" stroke="#ff4d3d" stroke-width="1.4"/></svg>',
  armor: '<svg viewBox="0 0 24 24" class="ico"><path d="M4 4 L20 4 L18 16 L12 22 L6 16 Z" fill="#7cc4ff" stroke="#1d6fd6" stroke-width="1.6"/><path d="M8 9 L16 9 M9 13 L15 13" stroke="#0b1f3a" stroke-width="1.6"/></svg>',
  core: '<svg viewBox="0 0 24 24" class="ico"><circle cx="12" cy="12" r="9" fill="none" stroke="#ff7af0" stroke-width="1.6" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="5" fill="#ffd6fb" stroke="#ff3dd8" stroke-width="2"/></svg>',
  charge: '<svg viewBox="0 0 24 24" class="ico"><path d="M13 1 L4 14 L11 14 L9 23 L20 9 L13 9 Z" fill="#ffe14d" stroke="#ff9d00" stroke-width="1.4"/></svg>',
  core_hp: '<svg viewBox="0 0 24 24" class="ico"><path d="M12 1 L22 6.5 L22 17.5 L12 23 L2 17.5 L2 6.5 Z" fill="#14233d" stroke="#53d3ff" stroke-width="1.6"/><circle cx="12" cy="12" r="4.5" fill="#53d3ff"/></svg>',
  burn: '<svg viewBox="0 0 24 24" class="ico"><path d="M12 2 C14 7 19 9 18 15 C17 20 13 22 12 22 C8 22 5 19 6 14 C7 10 10 10 9 5 C11 7 11 9 12 10 C13 7 12 4 12 2 Z" fill="#ff6a2a"/></svg>',
  freeze: '<svg viewBox="0 0 24 24" class="ico"><path d="M12 2 L12 22 M3 7 L21 17 M3 17 L21 7" stroke="#9ff0ff" stroke-width="2.4" stroke-linecap="round"/></svg>',
  shield: '<svg viewBox="0 0 24 24" class="ico"><circle cx="12" cy="12" r="9" fill="#ffe57a" fill-opacity=".35" stroke="#ffe57a" stroke-width="2"/></svg>',
};

/** Card art for parts and tactics: a big glyph on an etched circuit board. */
export function utilityArt(cardDef) {
  const palette = {
    weapon: ['#ff5a2a', '#3a0d06'], armor: ['#3fa2ff', '#071a33'], core: ['#ff3dd8', '#2a0630'],
    fusion_protocol: ['#c26bff', '#1d0833'], system_purge: ['#ff3d5a', '#33060d'], hot_reboot: ['#5dff7a', '#0b2e12'],
    data_surge: ['#38d9ff', '#06263d'], firewall_patch: ['#ffd23f', '#3d2a02'],
  };
  const key = cardDef.kind === 'part' ? cardDef.slot : cardDef.id;
  const [main, dark] = palette[key] ?? ['#9aa7b8', '#111'];
  let traces = '';
  for (let i = 0; i < 9; i++) {
    const y = 14 + i * 16;
    traces += `<path d="M0 ${y} L${30 + (i * 37) % 50} ${y} L${44 + (i * 37) % 50} ${y + 10} L200 ${y + 10}" stroke="${main}" stroke-opacity=".22" fill="none"/><circle cx="${44 + (i * 37) % 50}" cy="${y + 10}" r="2" fill="${main}" fill-opacity=".5"/>`;
  }
  const glyphs = {
    weapon: `<path d="M30 98 L120 98 L120 70 L30 70 Z M120 76 L176 76 L176 92 L120 92 Z M44 70 L70 36 L84 36 L68 70" fill="${main}" stroke="#fff" stroke-width="2.5"/>`,
    armor: `<path d="M56 26 L144 26 L134 96 L100 130 L66 96 Z" fill="${main}" stroke="#fff" stroke-width="3"/><path d="M74 56 L126 56 M78 80 L122 80" stroke="${dark}" stroke-width="6"/>`,
    core: `<circle cx="100" cy="78" r="50" fill="none" stroke="${main}" stroke-width="5" stroke-dasharray="14 8" class="spin"/><circle cx="100" cy="78" r="28" fill="#fff" stroke="${main}" stroke-width="8"/>`,
    fusion_protocol: `<circle cx="76" cy="78" r="38" fill="${main}" fill-opacity=".45" stroke="#fff" stroke-width="3"/><circle cx="124" cy="78" r="38" fill="#ff3d7f" fill-opacity=".45" stroke="#fff" stroke-width="3"/><path d="M100 50 L106 78 L100 106 L94 78 Z" fill="#fff"/>`,
    system_purge: `<path d="M100 20 L112 64 L160 64 L122 90 L136 136 L100 108 L64 136 L78 90 L40 64 L88 64 Z" fill="${main}" stroke="#fff" stroke-width="3"/>`,
    hot_reboot: `<path d="M140 78 A40 40 0 1 1 112 40" fill="none" stroke="${main}" stroke-width="12" stroke-linecap="round"/><path d="M104 22 L134 40 L104 58 Z" fill="${main}"/><path d="M92 78 L108 78 M100 70 L100 86" stroke="#fff" stroke-width="6"/>`,
    data_surge: `<rect x="50" y="30" width="56" height="80" rx="6" fill="${dark}" stroke="${main}" stroke-width="4" transform="rotate(-10 78 70)"/><rect x="94" y="36" width="56" height="80" rx="6" fill="${dark}" stroke="#fff" stroke-width="4" transform="rotate(10 122 76)"/><path d="M114 60 L130 60 M114 74 L136 74 M114 88 L128 88" stroke="${main}" stroke-width="4" transform="rotate(10 122 76)"/>`,
    firewall_patch: `<path d="M40 120 L40 50 L160 50 L160 120 Z" fill="${dark}" stroke="${main}" stroke-width="4"/><path d="M40 73 L160 73 M40 96 L160 96 M80 50 L80 73 M120 50 L120 73 M60 73 L60 96 M100 73 L100 96 M140 73 L140 96 M80 96 L80 120 M120 96 L120 120" stroke="${main}" stroke-width="3"/><path d="M100 16 C110 34 124 40 120 60 C116 74 84 74 80 60 C78 46 92 40 100 16 Z" fill="#ffb020" opacity=".9"/>`,
  };
  return `<svg class="creature-svg" viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice">
    <defs><radialGradient id="ua-${key}"><stop offset="0" stop-color="${main}" stop-opacity=".6"/><stop offset="1" stop-color="${dark}" stop-opacity="0"/></radialGradient></defs>
    <rect width="200" height="160" fill="${dark}"/>${traces}<circle cx="100" cy="78" r="76" fill="url(#ua-${key})"/>
    ${glyphs[key] ?? ''}</svg>`;
}
