// The rules of Mythoria: pure game state plus actions that change it and return a list of
// events (summon, attack, damage, evolve, awaken, fuse, ultimate...) for the UI to animate.
// Both the player and the AI rival use exactly these functions, so the rival plays fair: it sees
// only its own hand, pays the same Flux and obeys the same targeting rules.

import { card, fusionResult, ULTIMATES } from '../data/cards.js';
import { elementMultiplier, isHighRarity } from '../data/elements.js';
import { makeRng, shuffle } from './rng.js';

export const CORE_HP = 30;
export const MAX_FLUX = 10;
export const SOCKETS = 5;
export const HAND_LIMIT = 8;
export const CHARGE_FULL = 3;
export const AWAKEN_COST = 2;
export const EVOLVE_TURNS = 2;
export const EVOLVE_PARTS = 3;

// ---------- setup ----------

export function newGame({ playerDeck, rivalDeck, seed = Date.now() % 2147483647, playerName = 'You', rivalName = 'HEX-9' }) {
  const rng = makeRng(seed);
  const state = { seed, rng, nextUid: 1, turn: 0, round: 1, over: false, winner: null, log: [], seen: new Set(), stats: { dealt: [0, 0], summoned: [0, 0], evolved: [0, 0] } };
  state.players = [makePlayer(state, 0, playerName, playerDeck), makePlayer(state, 1, rivalName, rivalDeck)];
  const events = [];
  for (let i = 0; i < 4; i++) draw(state, 0, events);
  for (let i = 0; i < 5; i++) draw(state, 1, events);
  startTurn(state, events);
  return { state, events };
}

function makePlayer(state, index, name, deck) {
  const cards = shuffle(deck.cards.map((id) => ({ uid: state.nextUid++, id })), state.rng);
  return { index, name, deckId: deck.id, deckName: deck.name, core: CORE_HP, maxCore: CORE_HP, flux: 0, maxFlux: 0, deck: cards, hand: [], board: Array(SOCKETS).fill(null), discard: [], fatigue: 0 };
}

export const opponentOf = (index) => 1 - index;
export const current = (state) => state.players[state.turn];

function log(state, text) {
  state.log.push(text);
  if (state.log.length > 60) state.log.shift();
}

// ---------- derived stats ----------

/** A unit's live ATK / DEF / max HP / skills: its form's card plus every part and buff on it. */
export function unitStats(unit) {
  const def = card(unit.id);
  const skills = new Set(def.skills);
  for (const partId of unit.parts) {
    const s = card(partId).mods.skill;
    if (s) skills.add(s);
  }
  return {
    atk: Math.max(0, def.atk + unit.mods.atk),
    def: Math.max(0, def.def + unit.mods.def),
    maxHp: def.hp + unit.mods.hp,
    hp: def.hp + unit.mods.hp - unit.damage,
    skills,
  };
}

export const hasSkill = (unit, skill) => unitStats(unit).skills.has(skill);
export const canCharge = (unit) => Boolean(card(unit.id).ultimate);

function makeUnit(state, uid, id, owner) {
  state.seen.add(id);
  const unit = { uid, id, owner, parts: [], mods: { atk: 0, def: 0, hp: 0 }, damage: 0, charge: 0, turnsAlive: 0, ready: false, frozen: 0, burn: 0, shieldUp: false, rebirthUsed: false, awakened: false };
  unit.shieldUp = hasSkill(unit, 'shield');
  unit.ready = hasSkill(unit, 'rush');
  return unit;
}

export function findUnit(state, uid) {
  for (const p of state.players) {
    const slot = p.board.findIndex((u) => u && u.uid === uid);
    if (slot >= 0) return { unit: p.board[slot], player: p, slot };
  }
  return null;
}

export const units = (player) => player.board.filter(Boolean);

// ---------- drawing and turns ----------

function draw(state, index, events) {
  const p = state.players[index];
  if (p.deck.length === 0) {
    p.fatigue += 1;
    p.core -= p.fatigue;
    events.push({ type: 'fatigue', player: index, amount: p.fatigue });
    log(state, `${p.name}'s deck is empty: ${p.fatigue} fatigue damage.`);
    checkWin(state, events);
    return;
  }
  const c = p.deck.shift();
  if (p.hand.length >= HAND_LIMIT) {
    p.discard.push(c);
    events.push({ type: 'burnCard', player: index, uid: c.uid, id: c.id });
    return;
  }
  p.hand.push(c);
  events.push({ type: 'draw', player: index, uid: c.uid });
}

function startTurn(state, events) {
  const p = current(state);
  p.maxFlux = Math.min(MAX_FLUX, p.maxFlux + 1);
  p.flux = p.maxFlux;
  events.push({ type: 'turn', player: p.index, round: state.round });
  log(state, `— Round ${state.round}: ${p.name}'s turn (${p.flux} Flux) —`);
  // The player who moves first skips their first draw (the rival starts with 5 cards instead of 4).
  if (!(state.round === 1 && p.index === 0)) draw(state, p.index, events);
  if (state.round === 1 && p.index === 1) {
    p.flux += 1;
    events.push({ type: 'status', player: 1, text: 'SECOND-MOVE FLUX +1' });
  }
  for (const unit of units(p)) {
    if (unit.burn > 0) {
      unit.burn = 0;
      damageUnit(state, unit, 2, events, { source: 'burn' });
    }
  }
  for (const unit of units(p)) {
    unit.ready = unit.frozen === 0;
    if (unit.frozen > 0) {
      unit.frozen = 0;
      events.push({ type: 'status', uid: unit.uid, text: 'FROZEN' });
    }
    unit.shieldUp = hasSkill(unit, 'shield');
    unit.turnsAlive += 1;
    if (canCharge(unit)) unit.charge = Math.min(CHARGE_FULL, unit.charge + 1);
  }
  for (const unit of units(p)) {
    if (hasSkill(unit, 'repair')) for (const ally of units(p)) heal(state, ally, 1, events);
  }
  for (const unit of units(p)) tryEvolve(state, unit, events, 'turns');
}

export function endTurn(state) {
  const events = [];
  if (state.over) return events;
  const p = current(state);
  for (const unit of units(p)) unit.ready = false;
  state.turn = opponentOf(state.turn);
  if (state.turn === 0) state.round += 1;
  startTurn(state, events);
  return events;
}

// ---------- damage, healing, death ----------

function heal(state, unit, amount, events) {
  const before = unit.damage;
  unit.damage = Math.max(0, unit.damage - amount);
  if (before !== unit.damage) events.push({ type: 'heal', uid: unit.uid, amount: before - unit.damage });
}

function healCore(state, index, amount, events) {
  const p = state.players[index];
  const before = p.core;
  p.core = Math.min(p.maxCore, p.core + amount);
  if (p.core > before) events.push({ type: 'coreHeal', player: index, amount: p.core - before });
}

/** Deals damage to a unit (Shield blocks the first hit each turn); returns the damage dealt. */
function damageUnit(state, unit, amount, events, info = {}) {
  if (amount <= 0) return 0;
  if (unit.shieldUp) {
    unit.shieldUp = false;
    events.push({ type: 'blocked', uid: unit.uid });
    return 0;
  }
  const hpBefore = unitStats(unit).hp;
  unit.damage += amount;
  events.push({ type: 'damage', uid: unit.uid, amount, super: Boolean(info.super), source: info.source });
  if (info.attacker !== undefined) state.stats.dealt[info.attacker] += Math.min(amount, hpBefore);
  if (unitStats(unit).hp <= 0) destroy(state, unit, events);
  return Math.min(amount, hpBefore);
}

function damageCore(state, index, amount, events, info = {}) {
  const p = state.players[index];
  p.core -= amount;
  events.push({ type: 'coreDamage', player: index, amount, source: info.source });
  checkWin(state, events);
}

function destroy(state, unit, events) {
  const found = findUnit(state, unit.uid);
  if (!found) return;
  if (hasSkill(unit, 'rebirth') && !unit.rebirthUsed) {
    unit.rebirthUsed = true;
    unit.damage = unitStats(unit).maxHp - 3;
    unit.burn = 0;
    events.push({ type: 'rebirth', uid: unit.uid });
    log(state, `${card(unit.id).name} reboots from the ashes!`);
    return;
  }
  found.player.board[found.slot] = null;
  found.player.discard.push({ uid: unit.uid, id: unit.id });
  events.push({ type: 'destroy', uid: unit.uid, owner: found.player.index });
  log(state, `${card(unit.id).name} is destroyed.`);
}

function checkWin(state, events) {
  if (state.over) return;
  for (const p of state.players) {
    if (p.core <= 0) {
      state.over = true;
      state.winner = opponentOf(p.index);
      events.push({ type: 'gameOver', winner: state.winner });
      log(state, `${state.players[state.winner].name} wins!`);
      return;
    }
  }
}

// ---------- playing cards ----------

export function canAfford(state, index, cardId) {
  return state.players[index].flux >= card(cardId).cost;
}

/** Every legal target for a card in hand, so UI and AI agree: slots, units, pairs or 'none'. */
export function cardTargets(state, index, cardId) {
  const def = card(cardId);
  const me = state.players[index];
  const foe = state.players[opponentOf(index)];
  if (def.kind === 'monster') return me.board.map((u, slot) => (u ? null : { slot })).filter(Boolean);
  if (def.kind === 'part') return units(me).map((u) => ({ uid: u.uid }));
  switch (def.target) {
    case 'enemy': return units(foe).map((u) => ({ uid: u.uid }));
    case 'ally': return units(me).map((u) => ({ uid: u.uid }));
    case 'two_allies': return units(me).length >= 2 ? [{ pair: true }] : [];
    default: return [{ none: true }];
  }
}

export function canPlay(state, index, handUid) {
  if (state.over || state.turn !== index) return false;
  const c = state.players[index].hand.find((h) => h.uid === handUid);
  return Boolean(c) && canAfford(state, index, c.id) && cardTargets(state, index, c.id).length > 0;
}

/**
 * Plays a card from hand. target: {slot} for a monster, {uid} for a part or targeted tactic,
 * {a, b} for Fusion Protocol, {} for untargeted tactics. Returns events, or null if illegal.
 */
export function playCard(state, index, handUid, target = {}) {
  if (!canPlay(state, index, handUid)) return null;
  const p = state.players[index];
  const handIndex = p.hand.findIndex((h) => h.uid === handUid);
  const c = p.hand[handIndex];
  const def = card(c.id);
  const events = [];
  if (def.kind === 'monster') {
    if (target.slot === undefined || p.board[target.slot]) return null;
    p.hand.splice(handIndex, 1);
    p.flux -= def.cost;
    summon(state, index, c.uid, c.id, target.slot, events);
    return events;
  }
  if (def.kind === 'part') {
    const found = findUnit(state, target.uid);
    if (!found || found.player.index !== index) return null;
    p.hand.splice(handIndex, 1);
    p.flux -= def.cost;
    attachPart(state, found.unit, def, events);
    p.discard.push(c);
    return events;
  }
  // tactics
  const foe = state.players[opponentOf(index)];
  if (def.target === 'enemy') {
    const found = findUnit(state, target.uid);
    if (!found || found.player !== foe) return null;
  }
  if (def.target === 'ally') {
    const found = findUnit(state, target.uid);
    if (!found || found.player !== p) return null;
  }
  if (def.target === 'two_allies') {
    const a = findUnit(state, target.a);
    const b = findUnit(state, target.b);
    if (!a || !b || a.player !== p || b.player !== p || target.a === target.b) return null;
  }
  p.hand.splice(handIndex, 1);
  p.flux -= def.cost;
  p.discard.push(c);
  events.push({ type: 'tactic', player: index, id: def.id, uid: c.uid, target });
  log(state, `${p.name} runs ${def.name}.`);
  switch (def.id) {
    case 'system_purge': damageUnit(state, findUnit(state, target.uid).unit, 4, events, { source: 'purge', attacker: index }); break;
    case 'hot_reboot': {
      const u = findUnit(state, target.uid).unit;
      u.burn = 0;
      u.frozen = 0;
      heal(state, u, 5, events);
      break;
    }
    case 'data_surge': draw(state, index, events); draw(state, index, events); break;
    case 'firewall_patch': healCore(state, index, 6, events); break;
    case 'fusion_protocol': fuse(state, index, target.a, target.b, events); break;
    default: break;
  }
  return events;
}

function summon(state, index, uid, id, slot, events, opts = {}) {
  const p = state.players[index];
  const unit = makeUnit(state, uid, id, index);
  p.board[slot] = unit;
  state.stats.summoned[index] += 1;
  const def = card(id);
  events.push({ type: 'summon', player: index, uid, id, slot, high: isHighRarity(def.rarity), fusion: Boolean(opts.fusion) });
  log(state, `${p.name} summons ${def.name} (${def.rarity}).`);
  const foe = state.players[opponentOf(index)];
  if (hasSkill(unit, 'swarm')) {
    const free = p.board.findIndex((u) => !u);
    if (free >= 0) {
      const drone = makeUnit(state, state.nextUid++, 'scrap_drone', index);
      p.board[free] = drone;
      events.push({ type: 'summon', player: index, uid: drone.uid, id: 'scrap_drone', slot: free, token: true });
    }
  }
  if (hasSkill(unit, 'hack')) {
    const target = strongest(units(foe));
    if (target) {
      target.mods.atk -= 2;
      events.push({ type: 'hack', uid: target.uid, from: uid });
      log(state, `${def.name} hacks ${card(target.id).name}: -2 ATK.`);
    }
  }
  return unit;
}

function strongest(list) {
  let best = null;
  for (const u of list) if (!best || unitStats(u).atk * 2 + unitStats(u).hp > unitStats(best).atk * 2 + unitStats(best).hp) best = u;
  return best;
}

function attachPart(state, unit, def, events) {
  unit.parts.push(def.id);
  unit.mods.atk += def.mods.atk ?? 0;
  unit.mods.def += def.mods.def ?? 0;
  unit.mods.hp += def.mods.hp ?? 0;
  if (def.mods.skill === 'shield') unit.shieldUp = true;
  if (def.mods.ready) unit.ready = true;
  if (def.mods.charge && canCharge(unit)) unit.charge = Math.min(CHARGE_FULL, unit.charge + def.mods.charge);
  events.push({ type: 'part', uid: unit.uid, id: def.id, slot: def.slot });
  log(state, `${card(unit.id).name} equips ${def.name}.`);
  tryEvolve(state, unit, events, 'parts');
}

/** Evolution: after surviving EVOLVE_TURNS of its owner's turns, or carrying EVOLVE_PARTS parts. */
function tryEvolve(state, unit, events, why) {
  const def = card(unit.id);
  if (!def.evolveTo) return;
  const byTurns = unit.turnsAlive >= EVOLVE_TURNS;
  const byParts = unit.parts.length >= EVOLVE_PARTS;
  if (!byTurns && !byParts) return;
  const from = unit.id;
  unit.id = def.evolveTo;
  state.seen.add(unit.id);
  if (hasSkill(unit, 'shield')) unit.shieldUp = true;
  state.stats.evolved[unit.owner] += 1;
  events.push({ type: 'evolve', uid: unit.uid, from, to: unit.id, why: byParts ? 'parts' : why });
  log(state, `${def.name} EVOLVES into ${card(unit.id).name}!`);
}

function fuse(state, index, uidA, uidB, events) {
  const p = state.players[index];
  const a = findUnit(state, uidA);
  const b = findUnit(state, uidB);
  const resultId = fusionResult(card(a.unit.id).element, card(b.unit.id).element);
  p.board[a.slot] = null;
  p.board[b.slot] = null;
  const uid = state.nextUid++;
  events.push({ type: 'fuse', player: index, a: uidA, b: uidB, result: resultId, uid, slot: a.slot });
  log(state, `${card(a.unit.id).name} + ${card(b.unit.id).name} fuse into ${card(resultId).name}!`);
  summon(state, index, uid, resultId, a.slot, events, { fusion: true });
}

// ---------- combat ----------

/** Who `attackerUid` may hit right now: enemy units (Bulwark first) and maybe the enemy Core. */
export function attackTargets(state, index, attackerUid) {
  const found = findUnit(state, attackerUid);
  if (!found || found.player.index !== index || !found.unit.ready || state.turn !== index || state.over) return [];
  if (unitStats(found.unit).atk <= 0) return [];
  const foe = state.players[opponentOf(index)];
  const enemies = units(foe);
  const walls = enemies.filter((u) => hasSkill(u, 'bulwark'));
  if (walls.length) return walls.map((u) => ({ uid: u.uid }));
  return [...enemies.map((u) => ({ uid: u.uid })), { core: true }];
}

/** The damage `attacker` would deal to `target` (ATK minus DEF, at least 1, times element advantage). */
export function previewDamage(attacker, target) {
  const a = unitStats(attacker);
  if (!target) return a.atk;
  const t = unitStats(target);
  const raw = hasSkill(attacker, 'pierce') ? a.atk : Math.max(1, a.atk - t.def);
  const mult = elementMultiplier(card(attacker.id).element, card(target.id).element);
  return Math.round(raw * mult);
}

export function previewCounter(attacker, target) {
  const t = unitStats(target);
  if (t.atk <= 0) return 0;
  const a = unitStats(attacker);
  const raw = hasSkill(target, 'pierce') ? t.atk : Math.max(0, t.atk - a.def);
  return Math.round(raw * elementMultiplier(card(target.id).element, card(attacker.id).element));
}

export function attack(state, index, attackerUid, target) {
  const legal = attackTargets(state, index, attackerUid);
  const ok = legal.some((t) => (target.core ? t.core : t.uid === target.uid));
  if (!ok) return null;
  const events = [];
  const attacker = findUnit(state, attackerUid).unit;
  const aDef = card(attacker.id);
  attacker.ready = false;
  if (canCharge(attacker)) attacker.charge = Math.min(CHARGE_FULL, attacker.charge + 1);
  const foeIndex = opponentOf(index);
  if (target.core) {
    const dmg = unitStats(attacker).atk;
    events.push({ type: 'attack', uid: attackerUid, target: { core: foeIndex } });
    log(state, `${aDef.name} strikes ${state.players[foeIndex].name}'s Core for ${dmg}.`);
    state.stats.dealt[index] += dmg;
    damageCore(state, foeIndex, dmg, events, { source: 'attack' });
    if (hasSkill(attacker, 'leech')) heal(state, attacker, dmg, events);
    return events;
  }
  const defender = findUnit(state, target.uid);
  const dUnit = defender.unit;
  const dmg = previewDamage(attacker, dUnit);
  const counter = previewCounter(attacker, dUnit);
  const isSuper = elementMultiplier(aDef.element, card(dUnit.id).element) > 1;
  events.push({ type: 'attack', uid: attackerUid, target: { uid: dUnit.uid } });
  log(state, `${aDef.name} attacks ${card(dUnit.id).name} for ${dmg}${isSuper ? ' (element advantage!)' : ''}.`);
  const neighbours = [defender.slot - 1, defender.slot + 1].map((s) => defender.player.board[s]).filter(Boolean);
  const attackerSkills = unitStats(attacker).skills;
  const dealt = damageUnit(state, dUnit, dmg, events, { super: isSuper, attacker: index });
  if (dealt > 0 && findUnit(state, dUnit.uid)) {
    if (attackerSkills.has('burn')) { dUnit.burn = 1; events.push({ type: 'status', uid: dUnit.uid, text: 'BURN' }); }
    if (attackerSkills.has('freeze')) { dUnit.frozen = 1; events.push({ type: 'status', uid: dUnit.uid, text: 'FROZEN' }); }
  }
  if (attackerSkills.has('shock')) for (const n of neighbours) if (findUnit(state, n.uid)) damageUnit(state, n, 1, events, { source: 'shock', attacker: index });
  if (attackerSkills.has('leech') && dealt > 0 && findUnit(state, attacker.uid)) heal(state, attacker, dealt, events);
  if (counter > 0 && findUnit(state, attacker.uid)) {
    events.push({ type: 'counter', uid: dUnit.uid, target: attacker.uid });
    damageUnit(state, attacker, counter, events, { source: 'counter', attacker: foeIndex });
  }
  return events;
}

// ---------- charge: Ultimate or Awakening ----------

export function canUltimate(state, index, uid) {
  const f = findUnit(state, uid);
  return Boolean(f && !state.over && state.turn === index && f.player.index === index && canCharge(f.unit) && f.unit.charge >= CHARGE_FULL);
}

export function canAwaken(state, index, uid) {
  const f = findUnit(state, uid);
  return Boolean(canUltimate(state, index, uid) && card(f.unit.id).awakenTo && state.players[index].flux >= AWAKEN_COST);
}

/** Awakening: spend full Charge and 2 Flux; the Myth takes its awakened form for good. */
export function awaken(state, index, uid) {
  if (!canAwaken(state, index, uid)) return null;
  const { unit, player } = findUnit(state, uid);
  const from = unit.id;
  const def = card(from);
  player.flux -= AWAKEN_COST;
  unit.id = def.awakenTo;
  unit.awakened = true;
  unit.charge = 0;
  unit.damage = Math.max(0, unit.damage - 4);
  if (hasSkill(unit, 'shield')) unit.shieldUp = true;
  state.seen.add(unit.id);
  log(state, `${def.name} AWAKENS as ${card(unit.id).name}!`);
  return [{ type: 'awaken', uid, from, to: unit.id, player: index }];
}

/** Fires the unit's Ultimate (spends full Charge, costs no Flux, and does not use its attack). */
export function ultimate(state, index, uid) {
  if (!canUltimate(state, index, uid)) return null;
  const { unit } = findUnit(state, uid);
  const def = card(unit.id);
  const ult = ULTIMATES[def.ultimate];
  const foeIndex = opponentOf(index);
  const foe = state.players[foeIndex];
  const me = state.players[index];
  unit.charge = 0;
  const events = [{ type: 'ultimate', uid, id: unit.id, ult: def.ultimate, player: index, fx: ult.fx }];
  log(state, `${def.name} unleashes ${ult.name}!`);
  const all = () => units(foe);
  const hitAll = (n, extra) => { for (const u of all()) { const dealt = damageUnit(state, u, n, events, { source: 'ultimate', attacker: index }); if (extra && findUnit(state, u.uid)) extra(u, dealt); } };
  const byStrength = () => all().sort((x, y) => unitStats(y).atk * 2 + unitStats(y).hp - (unitStats(x).atk * 2 + unitStats(x).hp));
  switch (def.ultimate) {
    case 'nova_breath': hitAll(4, (u) => { u.burn = 1; }); break;
    case 'nova_breath_x': hitAll(6, (u) => { u.burn = 1; }); break;
    case 'absolute_zero': hitAll(3, (u) => { u.frozen = 1; u.ready = false; }); break;
    case 'absolute_zero_x': hitAll(5, (u) => { u.frozen = 1; u.ready = false; }); break;
    case 'sunforge': damageCore(state, foeIndex, 7, events, { source: 'ultimate' }); healCore(state, index, 4, events); break;
    case 'sunforge_x': damageCore(state, foeIndex, 10, events, { source: 'ultimate' }); healCore(state, index, 6, events); break;
    case 'soul_harvest':
    case 'soul_harvest_x': {
      const targets = byStrength().slice(0, def.ultimate === 'soul_harvest_x' ? 2 : 1);
      if (!targets.length) damageCore(state, foeIndex, 5, events, { source: 'ultimate' });
      for (const t of targets) heal(state, unit, damageUnit(state, t, 9, events, { source: 'ultimate', attacker: index }), events);
      break;
    }
    case 'overgrowth':
    case 'overgrowth_x': {
      const [a, h] = def.ultimate === 'overgrowth_x' ? [3, 4] : [2, 3];
      for (const ally of units(me)) { ally.mods.atk += a; ally.mods.hp += h; ally.damage = 0; events.push({ type: 'buff', uid: ally.uid, text: `+${a}/+${h}` }); }
      break;
    }
    case 'twin_sun': {
      const t = byStrength()[0];
      if (t) damageUnit(state, t, 6, events, { source: 'ultimate', attacker: index });
      damageCore(state, foeIndex, 4, events, { source: 'ultimate' });
      break;
    }
    case 'frost_requiem': hitAll(2, (u, dealt) => { u.frozen = 1; u.ready = false; heal(state, unit, dealt, events); }); break;
    case 'wildfire': hitAll(3); for (const ally of units(me)) heal(state, ally, 3, events); break;
    case 'eclipse': hitAll(5); break;
    default: break;
  }
  return events;
}

/** Everything the active player could do next; the AI and the "no moves left" hint both use it. */
export function hasAnyMove(state, index) {
  const p = state.players[index];
  if (p.hand.some((c) => canPlay(state, index, c.uid))) return true;
  return units(p).some((u) => attackTargets(state, index, u.uid).length > 0 || canUltimate(state, index, u.uid));
}
