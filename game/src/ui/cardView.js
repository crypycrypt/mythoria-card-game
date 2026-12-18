// Card faces as HTML: cost gem, element shape, art, name, rarity, skill line, and big ATK / DEF / HP
// pills that stay legible at thumbnail size. Board units also show parts, charge and status chips.

import { card, SKILLS, ULTIMATES } from '../data/cards.js';
import { ELEMENTS, RARITIES } from '../data/elements.js';
import { creatureSVG } from '../art/creatures.js';
import { ICONS, elementIcon, utilityArt } from '../art/icons.js';
import { unitStats, CHARGE_FULL } from '../engine/rules.js';

/** The ATK badge: a red hexagon with a blade, so attack reads by shape and colour at a glance. */
const ATK_BADGE = '<svg viewBox="0 0 24 24" class="ico"><path d="M12 1 L22 6.5 L22 17.5 L12 23 L2 17.5 L2 6.5 Z" fill="#c8231a" stroke="#ffb199" stroke-width="1.4"/><path d="M6 18 L17 7 M15 6 L18 9" stroke="#ffd2c4" stroke-width="1.6" opacity=".55"/></svg>';

const partFlags = (parts) => ({
  weapon: parts.some((p) => card(p).slot === 'weapon'),
  armor: parts.some((p) => card(p).slot === 'armor'),
  core: parts.some((p) => card(p).slot === 'core'),
});

/** A short skills line for the card face: keywords, then the ultimate's name. */
function skillLine(def, skills) {
  const words = [...skills].map((s) => SKILLS[s]?.name ?? s);
  return words.join(' · ') || '—';
}

/** Inner HTML for a card. `unit` (optional) is a live board unit, which overrides stats. */
export function cardInner(id, unit = null, opts = {}) {
  const def = card(id);
  const rarity = RARITIES[def.rarity];
  if (def.kind !== 'monster') {
    const slotIcon = def.kind === 'part' ? ICONS[def.slot] : ICONS.flux;
    const kindLabel = def.kind === 'part' ? `${def.slot === 'armor' ? 'Armour' : def.slot[0].toUpperCase() + def.slot.slice(1)} Part` : 'Tactic';
    return `<div class="cost">${def.cost}</div>
      <div class="kind-badge">${slotIcon}</div>
      <div class="art">${utilityArt(def)}</div>
      <div class="name">${def.name}</div>
      <div class="rarity-tag" style="color:${rarity.color}">${kindLabel} · ${rarity.name}</div>
      <div class="rules">${def.text}</div>`;
  }
  const stats = unit ? unitStats(unit) : { atk: def.atk, def: def.def, hp: def.hp, maxHp: def.hp, skills: new Set(def.skills) };
  const art = creatureSVG(def, { parts: unit ? partFlags(unit.parts) : {}, silhouette: opts.silhouette });
  const hpCls = stats.hp < stats.maxHp ? ' hurt' : '';
  const atkCls = unit && stats.atk > def.atk ? ' up' : unit && stats.atk < def.atk ? ' down' : '';
  const defCls = unit && stats.def > def.def ? ' up' : '';
  let extra = '';
  if (unit) {
    const chips = [];
    if (unit.shieldUp) chips.push(`<span class="chip shield">${ICONS.shield}</span>`);
    if (unit.burn) chips.push(`<span class="chip burn">${ICONS.burn}</span>`);
    if (unit.frozen) chips.push(`<span class="chip freeze">${ICONS.freeze}</span>`);
    const parts = unit.parts.map((p) => `<span class="part-pip ${card(p).slot}" title="${card(p).name}">${ICONS[card(p).slot]}</span>`).join('');
    const charge = def.ultimate
      ? `<div class="charge${unit.charge >= CHARGE_FULL ? ' full' : ''}">${Array.from({ length: CHARGE_FULL }, (_, i) => `<i class="${i < unit.charge ? 'on' : ''}"></i>`).join('')}</div>`
      : '';
    const evo = def.evolveTo ? `<div class="evo-meter" title="Evolves after 2 turns or 3 parts">EVO ${Math.min(2, unit.turnsAlive)}/2 · ${unit.parts.length}/3</div>` : '';
    extra = `<div class="chips">${chips.join('')}</div><div class="parts">${parts}</div>${charge}${evo}`;
  }
  const formTag = def.form === 2 ? '<span class="form-tag awakened">AWAKENED</span>' : def.form === 1 ? '<span class="form-tag evolved">EVOLVED</span>' : def.fusion ? '<span class="form-tag fused">FUSION</span>' : '';
  const ult = def.ultimate ? `<div class="ult-line">${ICONS.charge}<b>${ULTIMATES[def.ultimate].name}</b></div>` : '';
  return `<div class="cost">${def.cost}</div>
    <div class="elem">${elementIcon(def.element, 18)}</div>
    <div class="art">${art}${formTag}</div>
    ${extra}
    <div class="name">${opts.silhouette ? '???' : def.name}</div>
    <div class="rarity-tag" style="color:${rarity.color}">${rarity.name} · ${ELEMENTS[def.element].name}</div>
    <div class="skills">${skillLine(def, stats.skills)}</div>
    ${ult}
    <div class="stats">
      <span class="stat atk${atkCls}">${ATK_BADGE}<b>${stats.atk}</b></span>
      <span class="stat def${defCls}">${ICONS.def}<b>${stats.def}</b></span>
      <span class="stat hp${hpCls}">${ICONS.hp}<b>${Math.max(0, stats.hp)}</b></span>
    </div>`;
}

/** Class list for a card frame: rarity border, element tint, kind. */
export function cardClasses(id) {
  const def = card(id);
  const el = def.element ? ` el-${def.element}` : ` util-${def.kind === 'part' ? def.slot : 'tactic'}`;
  return `card r-${def.rarity} k-${def.kind}${el}${def.form === 2 ? ' awakened' : ''}`;
}

/** A standalone card element (album, deck picker, inspector, cinematics). */
export function cardElement(id, unit = null, opts = {}) {
  const el = document.createElement('div');
  el.className = cardClasses(id) + (opts.silhouette ? ' locked' : '');
  el.innerHTML = cardInner(id, unit, opts);
  return el;
}

/** The back of a card (rival's hand, decks). */
export function cardBackHTML() {
  return `<div class="back-face"><svg viewBox="0 0 100 140"><defs><linearGradient id="cbk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b0f4d"/><stop offset="1" stop-color="#07131f"/></linearGradient></defs>
    <rect width="100" height="140" rx="8" fill="url(#cbk)"/><rect x="6" y="6" width="88" height="128" rx="6" fill="none" stroke="#ff3d7f" stroke-width="1.5" opacity=".8"/>
    <path d="M50 30 L72 70 L50 110 L28 70 Z" fill="none" stroke="#38d9ff" stroke-width="2"/><circle cx="50" cy="70" r="12" fill="#b45cff" opacity=".8"/><path d="M50 58 L50 82 M38 70 L62 70" stroke="#fff" stroke-width="1.5"/>
    <text x="50" y="126" fill="#ffd6fb" font-size="9" text-anchor="middle" font-weight="800" letter-spacing="2">MYTHORIA</text></svg></div>`;
}

/** Plain-language rules for the inspector panel. */
export function cardDetails(id, unit = null) {
  const def = card(id);
  if (def.kind !== 'monster') return `<p>${def.text}</p>`;
  const stats = unit ? unitStats(unit) : { skills: new Set(def.skills) };
  const lines = [...stats.skills].map((s) => `<li><b>${SKILLS[s].name}</b> ${SKILLS[s].text}</li>`);
  if (def.ultimate) lines.push(`<li class="ult"><b>Ultimate · ${ULTIMATES[def.ultimate].name}</b> ${ULTIMATES[def.ultimate].text} Needs 3 Charge.</li>`);
  if (def.awakenTo) lines.push(`<li class="ult"><b>Awaken</b> Full Charge + 2 Flux: becomes ${card(def.awakenTo).name}.</li>`);
  if (def.evolveTo) lines.push(`<li><b>Evolves</b> into ${card(def.evolveTo).name} after surviving 2 turns or carrying 3 parts.</li>`);
  return `<ul>${lines.join('')}</ul>`;
}
