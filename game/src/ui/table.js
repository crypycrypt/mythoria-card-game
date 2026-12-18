// The battle table: lays out both hands, both boards, the Core orbs and Flux gems; turns mouse and
// keyboard input into actions; and animates the events the rules return (lunges, hits, floating
// numbers, deaths, cinematics). Every card is one absolutely positioned node keyed by its uid, so
// a card glides from deck to hand to socket on its own CSS transition.

import { card } from '../data/cards.js';
import { ELEMENTS, hasAdvantage } from '../data/elements.js';
import {
  attackTargets, canAwaken, canPlay, canUltimate, cardTargets, findUnit, unitStats, units, previewDamage, previewCounter,
  AWAKEN_COST, MAX_FLUX, SOCKETS,
} from '../engine/rules.js';
import { cardBackHTML, cardClasses, cardDetails, cardInner } from './cardView.js';
import { ICONS, elementIcon } from '../art/icons.js';

/** The element wheel shown on the table: who beats whom, by colour and by shape. */
function elementWheel() {
  const i = (e) => elementIcon(e, 26);
  return `<div class="elem-wheel"><h3>ELEMENT ADVANTAGE ×1.5</h3>
    <div class="tri"><span class="w-plasma">${i('plasma')}</span><span class="w-cryo">${i('cryo')}</span><span class="w-bio">${i('bio')}</span>
      <svg viewBox="0 0 120 90"><path d="M38,20 L80,20" stroke="#ffe14d" stroke-width="2.5" marker-end="url(#wh)"/><path d="M96,34 L72,70" stroke="#ffe14d" stroke-width="2.5" marker-end="url(#wh)"/><path d="M48,70 L24,34" stroke="#ffe14d" stroke-width="2.5" marker-end="url(#wh)"/>
      <defs><marker id="wh" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#ffe14d"/></marker></defs></svg></div>
    <div class="duo">${i('void')}<b>⇄</b>${i('solar')}</div>
    <small>Plasma ▶ Cryo ▶ Bio ▶ Plasma · Void ⇄ Solar</small></div>`;
}
import { shake } from './particles.js';
import { sfx } from '../audio/synth.js';

const CW = 118;
const CH = 164;
const SLOT_X0 = 309;
const SLOT_DX = 136;
const ROW_Y = [374, 116];
const HAND_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8'];
const ALLY_KEYS = ['q', 'w', 'e', 'r', 't'];
const ENEMY_KEYS = ['a', 's', 'd', 'f', 'g'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export class Table {
  constructor(root, { cinema, particles, onAction }) {
    this.root = root;
    this.cinema = cinema;
    this.fx = particles;
    this.onAction = onAction;
    this.nodes = new Map();
    this.sigs = new Map();
    this.sel = { mode: 'idle' };
    this.hoverUid = null;
    this.cursor = -1;
    this.busy = false;
    this.intent = '';
    this.build();
  }

  build() {
    let slots = '';
    for (let side = 1; side >= 0; side--) {
      for (let s = 0; s < SOCKETS; s++) {
        const key = (side === 0 ? ALLY_KEYS : ENEMY_KEYS)[s].toUpperCase();
        slots += `<div class="socket side-${side}" data-side="${side}" data-slot="${s}" style="left:${SLOT_X0 + s * SLOT_DX}px;top:${ROW_Y[side]}px"><span class="keycap">${key}</span></div>`;
      }
    }
    this.root.innerHTML = `
      <div class="table-bg"><div class="grid-floor"></div><div class="lane-glow side-1"></div><div class="lane-glow side-0"></div></div>
      ${slots}
      <div class="hud rival-hud" data-core="1">
        <div class="avatar rival-avatar"></div>
        <div class="who"><b class="pname"></b><small class="pdeck"></small><small class="pcounts"></small></div>
        <div class="core-orb" data-core="1"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="ring-bg"/><circle cx="50" cy="50" r="44" class="ring"/></svg><b></b><small>CORE</small><span class="keycap">C</span></div>
        <div class="flux"></div>
      </div>
      <div class="hud player-hud" data-core="0">
        <div class="core-orb" data-core="0"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="ring-bg"/><circle cx="50" cy="50" r="44" class="ring"/></svg><b></b><small>CORE</small></div>
        <div class="who"><b class="pname"></b><small class="pdeck"></small><small class="pcounts"></small></div>
        <div class="flux"></div>
      </div>
      <div class="deck-pile pile-1">${cardBackHTML()}<b class="count"></b></div>
      <div class="deck-pile pile-0">${cardBackHTML()}<b class="count"></b></div>
      <div class="center-strip"><div class="phase"></div><div class="intent"></div></div>
      <div class="log-panel"><h3>BATTLE LOG</h3><ol></ol></div>
      ${elementWheel()}
      <div class="inspector"><div class="insp-card"></div><div class="insp-text"></div><div class="insp-actions"></div></div>
      <button class="end-turn">END TURN <span class="keycap">E</span></button>
      <div class="help-strip"><span><b>1-8</b> hand</span><span><b>Q-T</b> your sockets</span><span><b>A-G</b> enemy</span><span><b>C</b> core</span><span><b>←→ Enter</b> cycle</span><span><b>U</b> ultimate</span><span><b>K</b> awaken</span><span><b>Esc</b> cancel</span><span><b>H</b> help</span></div>
      <div class="cards-layer"></div>
      <div class="floats-layer"></div>`;
    this.layer = this.root.querySelector('.cards-layer');
    this.floats = this.root.querySelector('.floats-layer');
    this.root.querySelectorAll('.socket').forEach((el) => {
      el.addEventListener('click', () => this.clickSocket(Number(el.dataset.side), Number(el.dataset.slot)));
    });
    this.root.querySelectorAll('[data-core="1"]').forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); this.clickCore(); }));
    this.root.querySelector('.end-turn').addEventListener('click', () => this.requestEnd());
    this.root.addEventListener('contextmenu', (e) => { e.preventDefault(); this.cancel(); });
  }

  setState(state) {
    this.state = state;
    for (const n of this.nodes.values()) n.remove();
    this.nodes.clear();
    this.sigs.clear();
    this.sel = { mode: 'idle' };
    this.intent = '';
    this.render();
  }

  get me() { return this.state.players[0]; }
  get foe() { return this.state.players[1]; }
  get myTurn() { return this.state.turn === 0 && !this.state.over && !this.busy; }

  // ---------- positions ----------

  slotPos(side, slot) {
    return { x: SLOT_X0 + slot * SLOT_DX, y: ROW_Y[side] };
  }

  handPos(i, n, hovered) {
    const spacing = Math.min(100, 640 / Math.max(1, n));
    const off = i - (n - 1) / 2;
    const x = 640 + off * spacing - CW / 2;
    const y = 562 + Math.abs(off) * Math.abs(off) * 3;
    if (hovered) return { x, y: 470, r: 0, s: 1.32, z: 300 };
    return { x, y, r: off * 3, s: 1.1, z: 100 + i };
  }

  rivalHandPos(i, n) {
    const off = i - (n - 1) / 2;
    return { x: 990 + off * 24 - CW / 2, y: -58, r: 180 + off * 4, s: 0.6, z: 50 + i };
  }

  deckPos(side) {
    return side === 0 ? { x: 1176, y: 548 } : { x: 1176, y: 8 };
  }

  center(uid) {
    const node = this.nodes.get(uid);
    if (!node) return { x: 640, y: 360 };
    const f = findUnit(this.state, uid);
    if (f) {
      const p = this.slotPos(f.player.index, f.slot);
      return { x: p.x + CW / 2, y: p.y + CH / 2 };
    }
    return { x: (node._x ?? 640) + CW / 2, y: (node._y ?? 560) + CH / 2 };
  }

  coreCenter(side) {
    return side === 1 ? { x: 640, y: 56 } : { x: 92, y: 636 };
  }

  // ---------- rendering ----------

  place(node, { x, y, r = 0, s = 1, z = 1 }) {
    node._x = x;
    node._y = y;
    node.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
    node.style.zIndex = z;
  }

  nodeFor(uid, from) {
    let node = this.nodes.get(uid);
    if (!node) {
      node = document.createElement('div');
      node.dataset.uid = uid;
      node.addEventListener('click', (e) => { e.stopPropagation(); this.clickCard(uid); });
      node.addEventListener('mouseenter', () => {
        this.hoverUid = uid;
        if (this.sel.mode === 'attack' && attackTargets(this.state, 0, this.sel.uid).some((t) => t.uid === uid)) this.showAttackPreview(this.sel.uid, uid);
        this.render();
      });
      node.addEventListener('mouseleave', () => {
        this.clearAttackPreview();
        if (this.hoverUid === uid) { this.hoverUid = null; this.render(); }
      });
      node.style.transition = 'none';
      this.place(node, { ...from, s: 0.6, r: 0 });
      this.layer.appendChild(node);
      node.getBoundingClientRect();
      node.style.transition = '';
      this.nodes.set(uid, node);
    }
    return node;
  }

  paint(node, uid, sig, html, cls) {
    if (this.sigs.get(uid) !== sig) {
      this.sigs.set(uid, sig);
      node.innerHTML = html;
    }
    node.className = cls;
  }

  render() {
    const st = this.state;
    if (!st) return;
    const keep = new Set();
    const targets = this.targetSet();
    // player hand
    const hand = this.me.hand;
    hand.forEach((c, i) => {
      keep.add(c.uid);
      const node = this.nodeFor(c.uid, this.deckPos(0));
      const playable = st.turn === 0 && canPlay(st, 0, c.uid);
      const selected = this.sel.uid === c.uid && this.sel.mode !== 'attack';
      const cls = `${cardClasses(c.id)} in-hand${playable ? ' playable' : ' unaffordable'}${selected ? ' selected' : ''}${this.isCursor({ hand: c.uid }) ? ' cursor' : ''}`;
      this.paint(node, c.uid, `h:${c.id}`, cardInner(c.id) + `<span class="keycap hand-key">${HAND_KEYS[i] ?? ''}</span>`, cls);
      this.place(node, this.handPos(i, hand.length, this.hoverUid === c.uid || selected));
    });
    // rival hand (backs only: the AI's hand stays hidden from you, as yours is from it)
    this.foe.hand.forEach((c, i) => {
      keep.add(c.uid);
      const node = this.nodeFor(c.uid, this.deckPos(1));
      this.paint(node, c.uid, 'back', cardBackHTML(), 'card back');
      this.place(node, this.rivalHandPos(i, this.foe.hand.length));
    });
    // boards
    for (const p of st.players) {
      p.board.forEach((u, slot) => {
        if (!u) return;
        keep.add(u.uid);
        const node = this.nodeFor(u.uid, p.index === 0 ? this.deckPos(0) : this.deckPos(1));
        const s = unitStats(u);
        const sig = `u:${u.id}:${u.parts.join(',')}:${s.atk}/${s.def}/${s.hp}:${u.charge}:${u.shieldUp}:${u.burn}:${u.frozen}:${u.turnsAlive}:${[...s.skills].join(',')}`;
        const canAct = p.index === 0 && st.turn === 0 && (attackTargets(st, 0, u.uid).length > 0 || canUltimate(st, 0, u.uid));
        const cls = `${cardClasses(u.id)} on-board side-${p.index}${canAct ? ' ready' : ''}${!u.ready ? ' spent' : ''}${this.sel.uid === u.uid ? ' selected' : ''}${targets.has(u.uid) ? ' target' : ''}${this.isCursor({ uid: u.uid }) ? ' cursor' : ''}${u.charge >= 3 ? ' charged' : ''}`;
        this.paint(node, u.uid, sig, cardInner(u.id, u), cls);
        this.place(node, { ...this.slotPos(p.index, slot), s: 1, z: 20 });
      });
    }
    for (const [uid, node] of this.nodes) {
      if (!keep.has(uid) && !node.classList.contains('dying')) {
        node.remove();
        this.nodes.delete(uid);
        this.sigs.delete(uid);
      }
    }
    // sockets
    this.root.querySelectorAll('.socket').forEach((el) => {
      const side = Number(el.dataset.side);
      const slot = Number(el.dataset.slot);
      el.classList.toggle('target', targets.has(`slot:${side}:${slot}`));
      el.classList.toggle('cursor', this.isCursor({ slot, side }));
    });
    // core target
    const coreOrb = this.root.querySelector('.rival-hud .core-orb');
    coreOrb.classList.toggle('target', targets.has('core'));
    coreOrb.classList.toggle('cursor', this.isCursor({ core: true }));
    this.renderHud(this.root.querySelector('.rival-hud'), this.foe);
    this.renderHud(this.root.querySelector('.player-hud'), this.me);
    this.root.querySelector('.pile-0 .count').textContent = this.me.deck.length;
    this.root.querySelector('.pile-1 .count').textContent = this.foe.deck.length;
    this.renderPhase();
    this.renderLog();
    this.renderInspector();
    const end = this.root.querySelector('.end-turn');
    end.disabled = !this.myTurn;
    end.classList.toggle('glow', this.myTurn && !this.hasMoves());
  }

  renderHud(hud, p) {
    hud.querySelector('.pname').textContent = p.name;
    hud.querySelector('.pdeck').textContent = p.deckName;
    hud.querySelector('.pcounts').textContent = `Deck ${p.deck.length} · Hand ${p.hand.length}`;
    const orb = hud.querySelector('.core-orb');
    orb.querySelector('b').textContent = Math.max(0, p.core);
    const ring = orb.querySelector('.ring');
    const k = Math.max(0, p.core) / p.maxCore;
    ring.style.strokeDasharray = `${(k * 276.5).toFixed(1)} 276.5`;
    orb.classList.toggle('low', p.core <= 10);
    let gems = '';
    for (let i = 0; i < MAX_FLUX; i++) gems += `<i class="${i < p.flux ? 'on' : i < p.maxFlux ? 'used' : ''}"></i>`;
    hud.querySelector('.flux').innerHTML = `<span class="flux-num">${ICONS.flux}<b>${p.flux}</b>/${p.maxFlux}</span><span class="gems">${gems}</span>`;
    hud.classList.toggle('active', this.state.turn === p.index && !this.state.over);
  }

  renderPhase() {
    const el = this.root.querySelector('.phase');
    const st = this.state;
    let text;
    if (st.over) text = '';
    else if (st.turn === 1) text = `<b class="rival">${this.foe.name}</b> is thinking…`;
    else if (this.sel.mode === 'play') {
      const def = card(this.handCard(this.sel.uid).id);
      text = def.kind === 'monster' ? `Choose a socket for <b>${def.name}</b>` : def.kind === 'part' ? `Attach <b>${def.name}</b> to one of your monsters` : `Choose a target for <b>${def.name}</b>`;
      text += ' <em>← → Enter · Esc cancels</em>';
    } else if (this.sel.mode === 'fuse') {
      text = this.sel.first ? 'Choose the <b>second</b> monster to fuse' : 'Choose the <b>first</b> monster to fuse';
      text += ' <em>Esc cancels</em>';
    } else if (this.sel.mode === 'attack') {
      const u = findUnit(st, this.sel.uid)?.unit;
      text = u ? `<b>${card(u.id).name}</b> attacks: pick a target (A-G, C for Core)` : '';
    } else text = `<b>Your turn</b> · Round ${st.round} · play cards, then attack with ready Myths`;
    el.innerHTML = text;
    this.root.querySelector('.intent').innerHTML = this.intent ? `<span class="rival">${this.foe.name}</span> ${this.intent}` : '';
  }

  renderLog() {
    const ol = this.root.querySelector('.log-panel ol');
    ol.innerHTML = this.state.log.slice(-13).map((l) => `<li class="${l.startsWith('—') ? 'turn' : ''}">${l}</li>`).join('');
  }

  renderInspector() {
    const box = this.root.querySelector('.inspector');
    const uid = this.hoverUid ?? this.sel.uid ?? null;
    let id = null;
    let unit = null;
    if (uid) {
      const f = findUnit(this.state, uid);
      if (f) { unit = f.unit; id = unit.id; } else {
        const h = this.handCard(uid);
        if (h) id = h.id;
      }
    }
    const cardBox = box.querySelector('.insp-card');
    const textBox = box.querySelector('.insp-text');
    const sig = id ? `${id}:${unit ? this.sigs.get(unit.uid) : ''}` : 'none';
    if (box._sig !== sig) {
      box._sig = sig;
      if (id) {
        cardBox.innerHTML = `<div class="${cardClasses(id)} big">${cardInner(id, unit)}</div>`;
        textBox.innerHTML = cardDetails(id, unit);
      } else {
        cardBox.innerHTML = '<div class="insp-empty">Hover or select a card to inspect it.<br><br><b>ATK</b> damage dealt · <b>DEF</b> blocks damage · <b>HP</b> health · the <b>gem</b> is its Flux cost.</div>';
        textBox.innerHTML = '';
      }
    }
    const actions = box.querySelector('.insp-actions');
    let buttons = '';
    if (this.sel.mode === 'attack' && this.myTurn) {
      if (canUltimate(this.state, 0, this.sel.uid)) buttons += `<button data-act="ultimate" class="ult-btn">${ICONS.charge} ULTIMATE <span class="keycap">U</span></button>`;
      if (canAwaken(this.state, 0, this.sel.uid)) buttons += `<button data-act="awaken" class="awaken-btn">AWAKEN (${AWAKEN_COST} Flux) <span class="keycap">K</span></button>`;
    }
    if (actions._html !== buttons) {
      actions._html = buttons;
      actions.innerHTML = buttons;
      actions.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => (b.dataset.act === 'ultimate' ? this.doUltimate() : this.doAwaken())));
    }
  }

  // ---------- selection ----------

  handCard(uid) {
    return this.me.hand.find((c) => c.uid === uid);
  }

  /** The set of highlighted target keys for the current selection. */
  targetSet() {
    const set = new Set();
    const st = this.state;
    if (!st || st.turn !== 0) return set;
    if (this.sel.mode === 'play') {
      for (const t of this.sel.targets) {
        if (t.slot !== undefined) set.add(`slot:0:${t.slot}`);
        if (t.uid) set.add(t.uid);
      }
    } else if (this.sel.mode === 'attack') {
      for (const t of attackTargets(st, 0, this.sel.uid)) set.add(t.core ? 'core' : t.uid);
    } else if (this.sel.mode === 'fuse') {
      for (const u of units(this.me)) if (u.uid !== this.sel.first) set.add(u.uid);
    }
    return set;
  }

  /** The keyboard cursor's candidates for the current mode. */
  candidates() {
    const st = this.state;
    if (this.sel.mode === 'play') return this.sel.targets.map((t) => (t.slot !== undefined ? { slot: t.slot, side: 0 } : { uid: t.uid }));
    if (this.sel.mode === 'attack') return attackTargets(st, 0, this.sel.uid).map((t) => (t.core ? { core: true } : { uid: t.uid }));
    if (this.sel.mode === 'fuse') return units(this.me).filter((u) => u.uid !== this.sel.first).map((u) => ({ uid: u.uid }));
    const list = this.me.hand.filter((c) => canPlay(st, 0, c.uid)).map((c) => ({ hand: c.uid }));
    for (const u of units(this.me)) if (attackTargets(st, 0, u.uid).length || canUltimate(st, 0, u.uid)) list.push({ uid: u.uid });
    return list;
  }

  isCursor(c) {
    if (this.cursor < 0) return false;
    const cur = this.candidates()[this.cursor];
    if (!cur) return false;
    return (c.hand && cur.hand === c.hand) || (c.uid && cur.uid === c.uid) || (c.core && cur.core) || (c.slot !== undefined && cur.slot === c.slot && c.side === (cur.side ?? 0));
  }

  hasMoves() {
    return this.candidates().length > 0 && this.sel.mode === 'idle';
  }

  cancel() {
    if (this.sel.mode !== 'idle') sfx.click();
    this.sel = { mode: 'idle' };
    this.cursor = -1;
    this.render();
  }

  selectHand(uid) {
    if (!this.myTurn) return;
    const c = this.handCard(uid);
    if (!c) return;
    if (!canPlay(this.state, 0, uid)) {
      sfx.error();
      this.flashText(this.center(uid), this.me.flux < card(c.id).cost ? 'NOT ENOUGH FLUX' : 'NO TARGET', '#ff6a6a');
      return;
    }
    const def = card(c.id);
    const targets = cardTargets(this.state, 0, c.id);
    sfx.click();
    if (targets.length === 1 && targets[0].none) {
      this.sel = { mode: 'idle' };
      this.onAction({ type: 'play', uid, target: {} });
      return;
    }
    if (def.id === 'fusion_protocol') {
      this.sel = { mode: 'fuse', uid, first: null };
      this.cursor = 0;
      this.render();
      return;
    }
    if (this.sel.mode === 'play' && this.sel.uid === uid && def.kind === 'monster') {
      this.choose(targets[Math.floor(targets.length / 2)]);
      return;
    }
    this.sel = { mode: 'play', uid, targets };
    this.cursor = 0;
    this.render();
  }

  choose(target) {
    const uid = this.sel.uid;
    this.sel = { mode: 'idle' };
    this.cursor = -1;
    this.onAction({ type: 'play', uid, target });
  }

  clickCard(uid) {
    if (!this.myTurn) return;
    if (this.handCard(uid)) { this.selectHand(uid); return; }
    const f = findUnit(this.state, uid);
    if (!f) return;
    if (this.sel.mode === 'play') {
      if (this.sel.targets.some((t) => t.uid === uid)) this.choose({ uid });
      else if (f.player.index === 0 && f.slot !== undefined && this.sel.targets.some((t) => t.slot === f.slot)) this.choose({ slot: f.slot });
      else sfx.error();
      return;
    }
    if (this.sel.mode === 'fuse') {
      if (f.player.index !== 0) { sfx.error(); return; }
      if (!this.sel.first) { this.sel.first = uid; sfx.click(); this.cursor = 0; this.render(); return; }
      if (this.sel.first === uid) return;
      const { uid: handUid, first } = this.sel;
      this.sel = { mode: 'idle' };
      this.cursor = -1;
      this.onAction({ type: 'play', uid: handUid, target: { a: first, b: uid } });
      return;
    }
    if (this.sel.mode === 'attack' && f.player.index === 1) {
      if (attackTargets(this.state, 0, this.sel.uid).some((t) => t.uid === uid)) {
        const attacker = this.sel.uid;
        this.sel = { mode: 'idle' };
        this.cursor = -1;
        this.onAction({ type: 'attack', uid: attacker, target: { uid } });
      } else {
        sfx.error();
        this.flashText(this.center(uid), 'BULWARK BLOCKS', '#7cc4ff');
      }
      return;
    }
    if (f.player.index === 0) {
      if (attackTargets(this.state, 0, uid).length || canUltimate(this.state, 0, uid)) {
        sfx.click();
        this.sel = this.sel.uid === uid ? { mode: 'idle' } : { mode: 'attack', uid };
        this.cursor = this.sel.mode === 'attack' ? 0 : -1;
        this.render();
      } else {
        sfx.error();
        this.flashText(this.center(uid), u0(f.unit) ? 'FROZEN' : 'NOT READY', '#9aa7b8');
      }
    }
  }

  clickSocket(side, slot) {
    if (!this.myTurn) return;
    const unit = this.state.players[side].board[slot];
    if (unit) { this.clickCard(unit.uid); return; }
    if (this.sel.mode === 'play' && side === 0 && this.sel.targets.some((t) => t.slot === slot)) this.choose({ slot });
  }

  clickCore() {
    if (!this.myTurn || this.sel.mode !== 'attack') return;
    if (attackTargets(this.state, 0, this.sel.uid).some((t) => t.core)) {
      const attacker = this.sel.uid;
      this.sel = { mode: 'idle' };
      this.cursor = -1;
      this.onAction({ type: 'attack', uid: attacker, target: { core: true } });
    } else {
      sfx.error();
      this.flashText(this.coreCenter(1), 'A BULWARK GUARDS THE CORE', '#7cc4ff');
    }
  }

  doUltimate() {
    if (this.myTurn && this.sel.mode === 'attack' && canUltimate(this.state, 0, this.sel.uid)) {
      const uid = this.sel.uid;
      this.sel = { mode: 'idle' };
      this.onAction({ type: 'ultimate', uid });
    } else sfx.error();
  }

  doAwaken() {
    if (this.myTurn && this.sel.mode === 'attack' && canAwaken(this.state, 0, this.sel.uid)) {
      const uid = this.sel.uid;
      this.sel = { mode: 'idle' };
      this.onAction({ type: 'awaken', uid });
    } else sfx.error();
  }

  requestEnd() {
    if (!this.myTurn) return;
    this.sel = { mode: 'idle' };
    this.cursor = -1;
    this.onAction({ type: 'end' });
  }

  /** Keyboard play: every action has a key, and arrows + Enter walk the legal choices. */
  key(e) {
    if (!this.state || this.state.over) return false;
    const k = e.key.toLowerCase();
    if (k === 'escape') { this.cancel(); return this.sel.mode !== 'idle'; }
    if (!this.myTurn) return false;
    const hi = HAND_KEYS.indexOf(k);
    if (hi >= 0 && this.me.hand[hi]) { this.selectHand(this.me.hand[hi].uid); return true; }
    const ai = ALLY_KEYS.indexOf(k);
    if (ai >= 0 && !(k === 'e' && this.sel.mode === 'idle' && !this.me.board[0])) {
      if (k === 'e' && this.sel.mode === 'idle' && !this.me.board[2]) { this.requestEnd(); return true; }
      this.clickSocket(0, ai);
      return true;
    }
    const ei = ENEMY_KEYS.indexOf(k);
    if (ei >= 0) { this.clickSocket(1, ei); return true; }
    if (k === 'c') { this.clickCore(); return true; }
    if (k === 'u') { this.doUltimate(); return true; }
    if (k === 'k') { this.doAwaken(); return true; }
    if (k === 'e' || k === 'n') { this.requestEnd(); return true; }
    if (k === 'arrowright' || k === 'arrowleft' || k === 'tab') {
      const list = this.candidates();
      if (!list.length) return true;
      const d = k === 'arrowleft' ? -1 : 1;
      this.cursor = (this.cursor + d + list.length) % list.length;
      sfx.hover();
      this.render();
      return true;
    }
    if (k === 'enter' || k === ' ') {
      const cur = this.candidates()[this.cursor];
      if (!cur) { if (this.sel.mode === 'idle' && !this.hasMoves()) this.requestEnd(); return true; }
      if (cur.hand) this.selectHand(cur.hand);
      else if (cur.core) this.clickCore();
      else if (cur.slot !== undefined) this.clickSocket(0, cur.slot);
      else this.clickCard(cur.uid);
      return true;
    }
    return false;
  }

  // ---------- event animation ----------

  float(at, text, cls = '') {
    const el = document.createElement('div');
    el.className = `float ${cls}`;
    el.textContent = text;
    el.style.left = `${at.x}px`;
    el.style.top = `${at.y}px`;
    this.floats.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }

  flashText(at, text, color) {
    const el = document.createElement('div');
    el.className = 'float note';
    el.style.color = color;
    el.textContent = text;
    el.style.left = `${at.x}px`;
    el.style.top = `${at.y}px`;
    this.floats.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }

  async lunge(uid, to) {
    const node = this.nodes.get(uid);
    if (!node) return;
    const from = { x: node._x, y: node._y };
    const dx = (to.x - CW / 2 - from.x) * 0.72;
    const dy = (to.y - CH / 2 - from.y) * 0.72;
    node.style.zIndex = 400;
    const base = node.style.transform;
    await node.animate([
      { transform: base },
      { transform: `translate(${from.x - dx * 0.08}px, ${from.y - dy * 0.08}px) scale(1.08) rotate(${dx > 0 ? -4 : 4}deg)`, offset: 0.3 },
      { transform: `translate(${from.x + dx}px, ${from.y + dy}px) scale(1.12)`, offset: 0.62 },
      { transform: base },
    ], { duration: 520, easing: 'cubic-bezier(.4,.0,.3,1)' }).finished.catch(() => {});
    node.style.zIndex = 20;
  }

  hitFx(at, elementId, big) {
    const el = elementId ? ELEMENTS[elementId] : { main: '#fff', glow: '#fff' };
    this.fx.burst(at.x, at.y, { colors: [el.main, el.glow, '#ffffff'], count: big ? 46 : 26, speed: big ? 360 : 240, size: 3, life: 0.7 });
    this.fx.ring(at.x, at.y, el.glow, big ? 110 : 70, 0.45, 5);
  }

  async playEvents(events) {
    this.busy = true;
    let attackerEl = null;
    for (const ev of events) {
      switch (ev.type) {
        case 'draw':
          this.render();
          sfx.deal();
          await wait(ev.player === 0 ? 140 : 60);
          break;
        case 'turn':
          this.render();
          sfx.turn();
          await this.cinema.banner(ev.player === 0 ? 'YOUR TURN' : `${this.state.players[1].name}'S TURN`, `Round ${ev.round}`, ev.player === 0 ? 'player' : 'rival');
          break;
        case 'summon': {
          if (ev.high && !ev.fusion) await this.cinema.summon(ev.id);
          this.render();
          sfx.play();
          const p = this.slotPos(ev.player, ev.slot);
          const el = ELEMENTS[card(ev.id).element];
          this.fx.burst(p.x + CW / 2, p.y + CH / 2, { colors: [el.main, el.glow], count: 30, speed: 200, life: 0.6, gravity: -60 });
          this.fx.ring(p.x + CW / 2, p.y + CH / 2, el.glow, 90, 0.5, 4);
          await wait(ev.high ? 250 : 420);
          break;
        }
        case 'part': {
          const at = this.center(ev.uid);
          this.render();
          sfx.part();
          const mods = card(ev.id).mods;
          const bits = [mods.atk && `+${mods.atk} ATK`, mods.def && `+${mods.def} DEF`, mods.hp && `+${mods.hp} HP`, mods.skill && mods.skill.toUpperCase()].filter(Boolean);
          this.float({ x: at.x, y: at.y - 40 }, `${card(ev.id).name}: ${bits.join(' ')}`, 'buff');
          this.fx.burst(at.x, at.y, { colors: ['#ffffff', '#ff7af0', '#7cc4ff'], count: 26, speed: 180, shape: 'shard', life: 0.7, gravity: 0 });
          this.nodes.get(ev.uid)?.animate([{ filter: 'brightness(2.4)' }, { filter: 'brightness(1)' }], { duration: 500 });
          await wait(520);
          break;
        }
        case 'tactic':
          await this.cinema.cast(ev.id);
          this.render();
          break;
        case 'attack': {
          const to = ev.target.core !== undefined ? this.coreCenter(ev.target.core) : this.center(ev.target.uid);
          attackerEl = findUnit(this.state, ev.uid)?.unit;
          await this.lunge(ev.uid, to);
          break;
        }
        case 'counter':
          await wait(120);
          break;
        case 'damage': {
          const at = this.center(ev.uid);
          const f = findUnit(this.state, ev.uid);
          this.render();
          this.float(at, `-${ev.amount}`, ev.super ? 'dmg super' : 'dmg');
          if (ev.super) this.flashText({ x: at.x, y: at.y - 34 }, 'ELEMENT ADVANTAGE ×1.5', '#ffe14d');
          this.hitFx(at, attackerEl ? card(attackerEl.id).element : null, ev.amount >= 5);
          sfx.hit(ev.amount >= 5);
          const node = this.nodes.get(ev.uid);
          node?.animate([{ filter: 'brightness(3) saturate(0)' }, { filter: 'none' }], { duration: 260 });
          if (ev.amount >= 5) shake(this.root, 6, 260);
          if (!f) break;
          await wait(220);
          break;
        }
        case 'blocked': {
          const at = this.center(ev.uid);
          this.float(at, 'SHIELD BLOCK', 'block');
          sfx.block();
          this.fx.ring(at.x, at.y, '#ffe57a', 80, 0.5, 6);
          this.render();
          await wait(260);
          break;
        }
        case 'heal':
          this.float(this.center(ev.uid), `+${ev.amount}`, 'heal');
          sfx.heal();
          this.render();
          await wait(120);
          break;
        case 'coreDamage': {
          const at = this.coreCenter(ev.player);
          this.render();
          this.float(at, `-${ev.amount}`, 'dmg core');
          this.hitFx(at, attackerEl ? card(attackerEl.id).element : null, true);
          sfx.hit(true);
          shake(this.root, ev.amount >= 5 ? 12 : 6, 360);
          await wait(260);
          break;
        }
        case 'coreHeal':
          this.render();
          this.float(this.coreCenter(ev.player), `+${ev.amount}`, 'heal core');
          sfx.heal();
          await wait(200);
          break;
        case 'destroy': {
          const node = this.nodes.get(ev.uid);
          const at = this.center(ev.uid);
          if (node) {
            node.classList.add('dying');
            setTimeout(() => { node.remove(); this.nodes.delete(ev.uid); this.sigs.delete(ev.uid); }, 700);
          }
          this.fx.burst(at.x, at.y, { colors: ['#ffffff', '#ff3d7f', '#38d9ff'], count: 50, speed: 260, shape: 'shard', life: 0.9 });
          sfx.destroy();
          await wait(380);
          break;
        }
        case 'rebirth':
          this.float(this.center(ev.uid), 'REBIRTH', 'buff');
          sfx.evolve();
          this.render();
          await wait(500);
          break;
        case 'evolve':
          await this.cinema.evolve(this.nodes.get(ev.uid), ev.from, ev.to, this.center(ev.uid));
          this.render();
          this.nodes.get(ev.uid)?.animate([{ transform: this.nodes.get(ev.uid).style.transform + ' scale(1.25)', filter: 'brightness(2)' }, { transform: this.nodes.get(ev.uid).style.transform }], { duration: 500, easing: 'ease-out' });
          break;
        case 'awaken':
          await this.cinema.awaken(ev.from, ev.to);
          this.render();
          break;
        case 'fuse':
          for (const uid of [ev.a, ev.b]) {
            const node = this.nodes.get(uid);
            if (node) { node.classList.add('dying'); setTimeout(() => { node.remove(); this.nodes.delete(uid); }, 600); }
          }
          await this.cinema.fuse(this.lastFuse?.a ?? 'scrap_drone', this.lastFuse?.b ?? 'scrap_drone', ev.result);
          break;
        case 'ultimate': {
          const foeSide = 1 - ev.player;
          const pts = units(this.state.players[foeSide]).map((u) => this.center(u.uid));
          if (ev.ult.startsWith('sunforge') || ev.ult === 'twin_sun') pts.push(this.coreCenter(foeSide));
          if (ev.ult.startsWith('overgrowth')) pts.splice(0, pts.length, ...units(this.state.players[ev.player]).map((u) => this.center(u.uid)));
          attackerEl = findUnit(this.state, ev.uid)?.unit;
          await this.cinema.ultimate(ev.id, ev.ult, pts);
          break;
        }
        case 'hack':
          this.float(this.center(ev.uid), 'HACKED -2 ATK', 'debuff');
          this.render();
          await wait(380);
          break;
        case 'buff':
          this.float(this.center(ev.uid), ev.text, 'buff');
          this.render();
          await wait(120);
          break;
        case 'status':
          if (ev.uid) this.float(this.center(ev.uid), ev.text, ev.text === 'BURN' ? 'burn' : 'freeze');
          await wait(100);
          break;
        case 'fatigue':
          this.float(this.coreCenter(ev.player), `FATIGUE -${ev.amount}`, 'dmg core');
          await wait(300);
          break;
        case 'burnCard':
          this.flashText(this.coreCenter(ev.player), 'HAND FULL: CARD BURNED', '#ff9d6a');
          break;
        default:
          break;
      }
    }
    this.busy = false;
    this.render();
  }

  /**
   * Attack preview: a glowing arrow from attacker to target with the damage it deals (element
   * advantage marked) and the counter-damage it takes, so every attack reads as a decision.
   */
  showAttackPreview(attackerUid, targetUid) {
    this.clearAttackPreview();
    const a = findUnit(this.state, attackerUid);
    const t = findUnit(this.state, targetUid);
    if (!a || !t) return;
    const from = this.center(attackerUid);
    const to = this.center(targetUid);
    const dmg = previewDamage(a.unit, t.unit);
    const counter = previewCounter(a.unit, t.unit);
    const adv = hasAdvantage(card(a.unit.id).element, card(t.unit.id).element);
    const kills = dmg >= unitStats(t.unit).hp && !t.unit.shieldUp;
    const mx = (from.x + to.x) / 2 + (from.x === to.x ? -70 : 0);
    const my = (from.y + to.y) / 2;
    const el = document.createElement('div');
    el.className = 'attack-preview';
    el.innerHTML = `<svg width="1280" height="720"><defs><marker id="ap-head" markerWidth="8" markerHeight="8" refX="5" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#ffe14d"/></marker></defs>
      <path d="M${from.x},${from.y - 60} Q${mx},${my} ${to.x},${to.y + 70}" stroke="#ff5a2a" stroke-width="10" fill="none" opacity=".45"/>
      <path d="M${from.x},${from.y - 60} Q${mx},${my} ${to.x},${to.y + 70}" stroke="#ffe14d" stroke-width="4" fill="none" stroke-dasharray="14 8" marker-end="url(#ap-head)"/></svg>
      <div class="ap-label" style="left:${mx - 8}px;top:${my}px">${ICONS.atk}<b>${t.unit.shieldUp ? 'SHIELD' : dmg}</b>${adv ? '<em>×1.5</em>' : ''}<span>↩ ${counter}</span>${kills ? '<strong>KO</strong>' : ''}</div>`;
    this.floats.appendChild(el);
  }

  clearAttackPreview() {
    this.floats.querySelectorAll('.attack-preview').forEach((n) => n.remove());
  }

  /** The rival's plan, shown in the centre strip before it acts. */
  setIntent(text) {
    this.intent = text;
    this.renderPhase();
  }
}

function u0(unit) {
  return unit.frozen > 0;
}
