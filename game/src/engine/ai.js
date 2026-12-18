// The rival, HEX-9: a readable, fair heuristic opponent. Each call picks ONE next action through
// the same rule functions the player uses (no peeking at your hand or deck) and says why, so the
// table can show its intent ("HEX-9 trades Rivet Hound into your Frost Mite").

import { card, fusionResult } from '../data/cards.js';
import { RARITIES } from '../data/elements.js';
import {
  attackTargets, canAwaken, canPlay, canUltimate, cardTargets, findUnit, hasSkill,
  opponentOf, previewCounter, previewDamage, unitStats, units, EVOLVE_PARTS,
} from './rules.js';

/** How much a unit on the board is worth keeping (or killing). */
function worth(unit) {
  const s = unitStats(unit);
  const def = card(unit.id);
  return s.atk * 2 + s.hp + s.def * 1.5 + RARITIES[def.rarity].rank * 2 + (def.ultimate ? 4 : 0);
}

function name(unit) {
  return card(unit.id).name;
}

function bestSlot(board) {
  for (const s of [2, 1, 3, 0, 4]) if (!board[s]) return s;
  return -1;
}

function ultimateValue(state, index, unit) {
  const foe = state.players[opponentOf(index)];
  const enemies = units(foe);
  const ult = card(unit.id).ultimate;
  if (ult.startsWith('sunforge') || ult === 'twin_sun') return 8 + (foe.core <= 10 ? 20 : 0);
  if (ult.startsWith('overgrowth')) return units(state.players[index]).length * 4;
  if (ult.startsWith('soul_harvest')) return enemies.length ? 10 : 5;
  return enemies.reduce((sum, u) => sum + Math.min(4, unitStats(u).hp) + (unitStats(u).hp <= 4 ? 4 : 0), 0);
}

function scorePlay(state, index, handCard) {
  const def = card(handCard.id);
  const me = state.players[index];
  const foe = state.players[opponentOf(index)];
  const mine = units(me);
  const theirs = units(foe);
  if (def.kind === 'monster') {
    const slot = bestSlot(me.board);
    if (slot < 0) return null;
    const score = def.atk * 1.5 + def.hp + def.def * 1.5 + RARITIES[def.rarity].rank * 3 + def.cost;
    return { score, target: { slot }, why: `summons ${def.name}` };
  }
  if (def.kind === 'part') {
    if (!mine.length) return null;
    const pick = mine.slice().sort((a, b) => {
      const evoA = card(a.id).evolveTo && a.parts.length === EVOLVE_PARTS - 1 ? 30 : 0;
      const evoB = card(b.id).evolveTo && b.parts.length === EVOLVE_PARTS - 1 ? 30 : 0;
      return worth(b) + evoB - (worth(a) + evoA);
    })[0];
    return { score: 4 + def.cost * 2, target: { uid: pick.uid }, why: `upgrades ${name(pick)} with ${def.name}` };
  }
  switch (def.id) {
    case 'fusion_protocol': {
      if (mine.length < 2) return null;
      let best = null;
      for (let i = 0; i < mine.length; i++) {
        for (let j = i + 1; j < mine.length; j++) {
          const a = mine[i];
          const b = mine[j];
          if (card(a.id).ultimate || card(b.id).ultimate) continue;
          const result = card(fusionResult(card(a.id).element, card(b.id).element));
          const gain = result.atk * 2 + result.hp + result.def * 1.5 + (result.ultimate ? 8 : 0) - worth(a) - worth(b);
          if (!best || gain > best.gain) best = { gain, a, b, result };
        }
      }
      if (!best || best.gain < 2) return null;
      return { score: 10 + best.gain, target: { a: best.a.uid, b: best.b.uid }, why: `fuses ${name(best.a)} + ${name(best.b)} into ${best.result.name}` };
    }
    case 'system_purge': {
      let best = null;
      for (const u of theirs) {
        const kills = unitStats(u).hp <= 4 && !u.shieldUp;
        const score = kills ? worth(u) : 2;
        if (!best || score > best.score) best = { score, target: { uid: u.uid }, why: `purges your ${name(u)}` };
      }
      return best && best.score > 5 ? best : null;
    }
    case 'hot_reboot': {
      const hurt = mine.filter((u) => u.damage >= 4 || u.frozen || u.burn).sort((a, b) => b.damage - a.damage)[0];
      return hurt ? { score: 6, target: { uid: hurt.uid }, why: `reboots ${name(hurt)}` } : null;
    }
    case 'data_surge': return me.hand.length <= 3 ? { score: 7, target: {}, why: 'draws two cards' } : null;
    case 'firewall_patch': return me.core <= 16 ? { score: 5 + (25 - me.core) / 2, target: {}, why: 'patches its Core' } : null;
    default: return null;
  }
}

function bestAttack(state, index) {
  const me = state.players[index];
  const foe = state.players[opponentOf(index)];
  let best = null;
  const ready = units(me).filter((u) => attackTargets(state, index, u.uid).length).sort((a, b) => unitStats(b).atk - unitStats(a).atk);
  const lethal = ready.reduce((sum, u) => sum + (attackTargets(state, index, u.uid).some((t) => t.core) ? unitStats(u).atk : 0), 0) >= foe.core;
  for (const u of ready) {
    for (const t of attackTargets(state, index, u.uid)) {
      let score;
      let why;
      if (t.core) {
        score = unitStats(u).atk * (lethal ? 10 : foe.core <= 10 ? 2 : 0.9);
        why = `${name(u)} goes for your Core`;
      } else {
        const target = findUnit(state, t.uid).unit;
        const dmg = target.shieldUp ? 0 : previewDamage(u, target);
        const counter = previewCounter(u, target);
        const kills = dmg >= unitStats(target).hp;
        const dies = counter >= unitStats(u).hp && !(kills && false);
        score = (kills ? worth(target) * 1.6 : dmg * 0.6) - (dies ? worth(u) * 1.2 : counter * 0.3) + (hasSkill(target, 'bulwark') ? 1 : 0);
        why = kills ? `${name(u)} trades into your ${name(target)}` : `${name(u)} chips your ${name(target)}`;
      }
      if (!best || score > best.score) best = { score, uid: u.uid, target: t.core ? { core: true } : { uid: t.uid }, why };
    }
  }
  return best;
}

/** The rival's next action: {type: 'play'|'attack'|'ultimate'|'awaken'|'end', ..., why}. */
export function chooseAction(state, index) {
  const me = state.players[index];
  // 1. Full charge: Ultimate when it lands hard, else Awaken.
  for (const u of units(me)) {
    if (!canUltimate(state, index, u.uid)) continue;
    const value = ultimateValue(state, index, u);
    if (value >= 8 || !canAwaken(state, index, u.uid)) return { type: 'ultimate', uid: u.uid, why: `${name(u)} charges its Ultimate` };
    return { type: 'awaken', uid: u.uid, why: `${name(u)} begins to Awaken` };
  }
  // 2. Spend Flux on the best play.
  let bestPlay = null;
  for (const c of me.hand) {
    if (!canPlay(state, index, c.uid)) continue;
    const scored = scorePlay(state, index, c);
    if (!scored) continue;
    const ok = cardTargets(state, index, c.id).length > 0;
    if (ok && (!bestPlay || scored.score > bestPlay.score)) bestPlay = { ...scored, uid: c.uid };
  }
  if (bestPlay) return { type: 'play', uid: bestPlay.uid, target: bestPlay.target, why: bestPlay.why };
  // 3. Attack.
  const atk = bestAttack(state, index);
  if (atk && atk.score > -2) return { type: 'attack', uid: atk.uid, target: atk.target, why: atk.why };
  return { type: 'end', why: 'ends its turn' };
}
