// Screenshot scenes behind ?shot=: each builds a real match with the game's own rules (cards are
// played through playCard, parts attached the same way), then freezes one moment for the camera:
// title, battle (a full board, Pyre Wyrm charged and aiming), victory and defeat.

import { DECKS } from './data/cards.js';
import { newGame, playCard, findUnit } from './engine/rules.js';
import { overrideSeen } from './collection.js';
import { creatureSVG } from './art/creatures.js';
import { card } from './data/cards.js';

/** Plays `id` for player `idx` into `slot` (or onto unit `uid` for a part), paying nothing. */
function put(state, idx, id, target) {
  const p = state.players[idx];
  const uid = state.nextUid++;
  p.hand.push({ uid, id });
  const turn = state.turn;
  state.turn = idx;
  p.flux = 99;
  playCard(state, idx, uid, target);
  state.turn = turn;
  return uid;
}

function battle(ctx) {
  const { state } = newGame({ playerDeck: DECKS[0], rivalDeck: DECKS[1], seed: 7 });
  const [me, foe] = state.players;
  me.hand = [];
  foe.hand = [];
  const hound = put(state, 0, 'rivet_hound', { slot: 0 });
  put(state, 0, 'plasma_edge', { uid: hound });
  const wyrm = put(state, 0, 'pyre_wyrm', { slot: 1 });
  put(state, 0, 'rail_lance', { uid: wyrm });
  put(state, 0, 'titan_plating', { uid: wyrm });
  put(state, 0, 'halo_bastion', { slot: 2 });
  put(state, 0, 'pulse_griffin', { slot: 3 });
  put(state, 1, 'frost_mite', { slot: 0 });
  const nihil = put(state, 1, 'nihil', { slot: 1 });
  put(state, 1, 'mirror_mesh', { uid: nihil });
  put(state, 1, 'glacier_strix', { slot: 2 });
  put(state, 1, 'shade_stalker', { slot: 3 });
  put(state, 1, 'kraken_engine', { slot: 4 });
  for (const id of ['aurum_leo', 'fusion_protocol', 'quantum_core', 'system_purge', 'spark_rat', 'data_surge']) me.hand.push({ uid: state.nextUid++, id });
  for (let i = 0; i < 5; i++) foe.hand.push({ uid: state.nextUid++, id: 'spark_rat' });
  findUnit(state, wyrm).unit.charge = 3;
  findUnit(state, nihil).unit.charge = 2;
  findUnit(state, nihil).unit.damage = 4;
  findUnit(state, hound).unit.turnsAlive = 1;
  for (const u of me.board) if (u) u.ready = true;
  me.core = 21; foe.core = 12;
  me.maxFlux = 8; me.flux = 6; foe.maxFlux = 8; foe.flux = 0;
  state.turn = 0;
  state.round = 8;
  state.log.push('— Round 8: You (8 Flux) —', 'HEX-9 summons Nihil, Void Reaper (mythic).', 'Nihil hacks Pulse Griffin: -2 ATK.', 'Pyre Wyrm MK-IX is fully charged!');
  return { state, wyrm, nihil, hound };
}

export async function runShot(name, ctx) {
  const { table, particles } = ctx;
  if (name === 'title') { ctx.goTitle(); return; }
  if (name === 'album') { ctx.goAlbum(); return; }
  const { state, wyrm, nihil, hound } = battle(ctx);
  ctx.app.state = state;
  ctx.show('table');
  table.setState(state);
  if (name === 'battle') {
    table.sel = { mode: 'attack', uid: wyrm };
    table.intent = 'is charging <b>Soul Harvest</b> on Nihil — strike first!';
    table.render();
    await new Promise((r) => setTimeout(r, 900));
    const at = table.center(nihil);
    table.float({ x: at.x + 10, y: at.y - 10 }, '-9', 'dmg super');
    table.flashText({ x: at.x, y: at.y - 46 }, 'ELEMENT ADVANTAGE ×1.5', '#ffe14d');
    particles.burst(at.x, at.y, { colors: ['#ff5a2a', '#ffb347', '#fff'], count: 70, speed: 300, life: 1 });
    particles.ring(at.x, at.y, '#ffb347', 110, 0.6, 6);
    const w = table.center(wyrm);
    particles.motes(w.x - 60, w.y - 80, 120, 160, '#ffb347', 40);
    // The Ultimate mid-flight: the Wyrm's spirit rises from its socket and Nova Breath sweeps the enemy row.
    const layer = document.querySelector('#table .floats-layer');
    const ult = document.createElement('div');
    ult.className = 'shot-ult';
    ult.innerHTML = `<div class="ult-ghost">${creatureSVG(card('pyre_wyrm'), { bg: false })}</div>
      <div class="ult-wave"></div><div class="ult-name"><small>ULTIMATE · PYRE WYRM MK-IX</small><b>NOVA BREATH</b></div>`;
    layer.appendChild(ult);
    document.querySelector('#table .table-bg').appendChild(ult.querySelector('.ult-wave'));
    document.querySelector('#table .center-strip').style.visibility = 'hidden';
    for (const u of state.players[1].board) {
      if (!u) continue;
      const c = table.center(u.uid);
      particles.burst(c.x, c.y, { colors: ['#ff5a2a', '#ffb347', '#fff1c1'], count: 50, speed: 260, life: 1.1, gravity: -140 });
      const n = document.createElement('div');
      n.className = 'float dmg super static';
      n.textContent = '-4';
      n.style.left = `${c.x + 24}px`;
      n.style.top = `${c.y - 30}px`;
      layer.appendChild(n);
    }
    table.showAttackPreview(hound, state.players[1].board[0].uid);
    particles.advance(0.25);
    return;
  }
  const won = name === 'victory';
  state.over = true;
  state.winner = won ? 0 : 1;
  state.stats = { dealt: [won ? 47 : 26, 0], summoned: [won ? 11 : 8, 0], evolved: [won ? 3 : 1, 0] };
  if (won) state.players[1].core = 0; else state.players[0].core = 0;
  table.render();
  overrideSeen(['spark_rat', 'rivet_hound', 'pyre_wyrm']);
  const fresh = won ? ['pyre_wyrm_x', 'helios_drake', 'nihil', 'inferno_hound', 'halo_bastion'] : ['nihil', 'glacier_strix', 'kraken_engine'];
  ctx.renderEnd(document.getElementById('screen-end'), { won, state, fresh, onAgain: () => {}, onTitle: () => {} });
  ctx.overlay('screen-end');
  if (won) {
    for (const [x, y, c] of [[220, 150, '#ffe14d'], [1060, 170, '#ff3d7f'], [380, 90, '#38d9ff'], [900, 80, '#ffe14d'], [640, 40, '#fff']]) {
      particles.burst(x, y, { colors: [c, '#fff', '#ff9d00'], count: 80, speed: 300, life: 1.6, gravity: 80 });
      particles.ring(x, y, c, 120, 0.8, 5);
    }
    particles.advance(0.45);
  }
}
