// Cinematics on the #cinema layer, built from CSS 3D transforms, the particle canvas and synth audio:
// - summon: a Legendary/Mythic card flips and lands flat, a light pillar opens and the creature
//   rises out of it in 3D, then a boom with shake and the title slam;
// - ultimate: letterbox, colour flash, the Myth charges across the screen, element FX on targets;
// - evolve / awaken / fuse: flashes, banners and morphs. Click or press a key to skip.

import { card, ULTIMATES } from '../data/cards.js';
import { ELEMENTS, RARITIES } from '../data/elements.js';
import { creatureSVG } from '../art/creatures.js';
import { cardElement } from './cardView.js';
import { shake } from './particles.js';
import { sfx } from '../audio/synth.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export class Cinema {
  constructor(layer, particles, shakeTarget) {
    this.layer = layer;
    this.fx = particles;
    this.shakeTarget = shakeTarget;
    this.skip = null;
    layer.addEventListener('pointerdown', () => this.skip?.());
  }

  /** Wait `ms`, or less if the player skips. */
  hold(ms) {
    return new Promise((resolve) => {
      const t = setTimeout(done, ms);
      const self = this;
      function done() { clearTimeout(t); if (self.skip === done) self.skip = null; resolve(); }
      this.skip = done;
    });
  }

  mount(html, cls) {
    const el = document.createElement('div');
    el.className = `cine ${cls}`;
    el.innerHTML = html;
    this.layer.appendChild(el);
    this.layer.classList.add('active');
    return el;
  }

  unmount(el) {
    el.classList.add('out');
    setTimeout(() => {
      el.remove();
      if (!this.layer.children.length) this.layer.classList.remove('active');
    }, 260);
  }

  /** The big one: card flips, light pillar, creature rises in 3D. `label` e.g. "LEGENDARY SUMMON". */
  async summon(id, { label = null, freezeAt = null } = {}) {
    const def = card(id);
    const el = ELEMENTS[def.element];
    const rarity = RARITIES[def.rarity];
    const title = label ?? `${rarity.name.toUpperCase()} SUMMON`;
    let beams = '';
    for (let i = 0; i < 10; i++) beams += `<i style="--a:${i * 36}deg;--d:${(i % 3) * 0.15}s"></i>`;
    const node = this.mount(`
      <div class="cine-dim" style="--c:${el.main};--g:${el.glow}"></div>
      <div class="beams" style="--c:${el.main};--g:${el.glow}">${beams}</div>
      <div class="stage3d">
        <div class="floor-ring" style="--c:${el.main}"></div>
        <div class="pad"></div>
        <div class="pillar" style="--c:${el.main};--g:${el.glow}"></div>
        <div class="riser">${creatureSVG(def, { bg: false })}</div>
      </div>
      <div class="cine-title r-${def.rarity}"><small style="color:${rarity.color}">${title}</small><h1>${def.name}</h1><p>${el.name} · ATK ${def.atk} · DEF ${def.def} · HP ${def.hp}</p></div>`, `summon el-${def.element} r-${def.rarity}`);
    const cardEl = cardElement(id);
    cardEl.classList.add('cine-card');
    node.querySelector('.pad').appendChild(cardEl);
    if (freezeAt !== null) {
      // Screenshot scenes: stop every animation at one moment and paint the burst there.
      for (const a of node.getAnimations({ subtree: true })) { a.pause(); a.currentTime = freezeAt * 1000; }
      this.fx.burst(640, 400, { colors: [el.main, el.glow, '#fff'], count: 140, speed: 520, size: 4, life: 1.6, gravity: 60 });
      this.fx.ring(640, 420, el.glow, 320, 0.9, 10);
      this.fx.motes(420, 180, 440, 400, el.glow, 90);
      this.fx.advance(0.35);
      return node;
    }
    sfx.riser();
    await this.hold(1250);
    sfx.boom();
    shake(this.shakeTarget, 14, 600);
    this.fx.burst(640, 420, { colors: [el.main, el.glow, '#fff'], count: 160, speed: 560, size: 4, life: 1.4, gravity: 80 });
    this.fx.ring(640, 430, el.glow, 360, 0.9, 12);
    this.fx.motes(440, 200, 400, 380, el.glow, 80);
    await this.hold(1650);
    this.unmount(node);
    await wait(200);
    return null;
  }

  async awaken(fromId, toId) {
    await this.summon(toId, { label: `AWAKENING · ${card(fromId).name.toUpperCase()}` });
  }

  /** Fusion: the two cards spin into each other, flash, then the result's summon. */
  async fuse(idA, idB, resultId) {
    const node = this.mount('<div class="cine-dim fuse-dim"></div><div class="fuse-pair"></div>', 'fuse');
    const pair = node.querySelector('.fuse-pair');
    const a = cardElement(idA);
    const b = cardElement(idB);
    a.classList.add('fuse-a');
    b.classList.add('fuse-b');
    pair.append(a, b);
    sfx.riser();
    await this.hold(1100);
    this.fx.burst(640, 360, { colors: ['#fff', '#c26bff', '#ff3d7f', '#38d9ff'], count: 120, speed: 500, life: 1, gravity: 0 });
    this.fx.ring(640, 360, '#fff', 300, 0.6, 14);
    this.unmount(node);
    await this.summon(resultId, { label: 'FUSION SUMMON' });
  }

  /** Ultimate: letterbox, charge-across, then element effects on each target point. */
  async ultimate(id, ultId, targets, { freezeAt = null } = {}) {
    const def = card(id);
    const el = ELEMENTS[def.element];
    const ult = ULTIMATES[ultId];
    const node = this.mount(`
      <div class="bars"><i></i><i></i></div>
      <div class="ult-flash" style="--c:${el.main};--g:${el.glow}"></div>
      <div class="speedlines" style="--c:${el.glow}"></div>
      <div class="ult-hero">${creatureSVG(def, { bg: false })}</div>
      <div class="ult-title"><small style="color:${el.glow}">ULTIMATE // ${def.name.toUpperCase()}</small><h1 style="--c:${el.main}">${ult.name}</h1><p>${ult.text}</p></div>`, `ultimate fx-${ult.fx}`);
    if (freezeAt !== null) {
      for (const an of node.getAnimations({ subtree: true })) { an.pause(); an.currentTime = freezeAt * 1000; }
      return node;
    }
    sfx.ultimate();
    await this.hold(1500);
    this.unmount(node);
    await this.impact(ult.fx, el, targets);
    return null;
  }

  async impact(fx, el, targets) {
    shake(this.shakeTarget, 16, 700);
    sfx.hit(true);
    const colors = {
      fire: ['#ff5a2a', '#ffb347', '#fff1c1'], ice: ['#38d9ff', '#c9f6ff', '#ffffff'], void: ['#b45cff', '#f0a8ff', '#1d0833'],
      solar: ['#ffd23f', '#fff4b8', '#ffffff'], bio: ['#5dff7a', '#d6ffb0', '#1d7a2c'],
    }[fx] ?? [el.main, el.glow];
    const pts = targets.length ? targets : [{ x: 640, y: 200 }];
    for (const p of pts) {
      this.fx.burst(p.x, p.y, { colors, count: 60, speed: 380, size: fx === 'ice' ? 3 : 3.5, shape: fx === 'ice' ? 'shard' : fx === 'solar' ? 'streak' : 'dot', life: 1, gravity: fx === 'fire' ? -120 : 160 });
      this.fx.ring(p.x, p.y, colors[1], 140, 0.6, 8);
    }
    await wait(450);
  }

  /** Evolution: the card glows white, morphs, and a banner names the new form. */
  async evolve(cardNode, fromId, toId, center) {
    const to = card(toId);
    const el = ELEMENTS[to.element];
    sfx.evolve();
    cardNode?.classList.add('evolving');
    if (center) {
      this.fx.motes(center.x - 60, center.y - 40, 120, 100, el.glow, 50);
      this.fx.ring(center.x, center.y, '#fff', 160, 0.8, 8);
    }
    const node = this.mount(`<div class="evo-banner" style="--c:${el.main}"><small>EVOLUTION</small><b>${card(fromId).name}</b><span>▶</span><b class="to">${to.name}</b></div>`, 'evo');
    await this.hold(1300);
    cardNode?.classList.remove('evolving');
    this.unmount(node);
  }

  /** A sweeping banner across the middle of the table ("YOUR TURN"). */
  async banner(text, sub = '', tone = 'player') {
    const node = this.mount(`<div class="turn-banner ${tone}"><b>${text}</b>${sub ? `<small>${sub}</small>` : ''}</div>`, 'banner');
    node.style.pointerEvents = 'none';
    await wait(900);
    this.unmount(node);
  }

  /** A tactic card shown big for a moment as it is cast. */
  async cast(id) {
    const node = this.mount('<div class="cast-card"></div>', 'cast');
    node.style.pointerEvents = 'none';
    node.querySelector('.cast-card').appendChild(cardElement(id));
    await wait(750);
    this.unmount(node);
  }
}
