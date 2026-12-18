// The non-table screens: title, deck pick, how to play, the Myth Album, and the victory / defeat
// screens (which also show the album entries the match unlocked).

import { ALBUM_ORDER, DECKS, card } from '../data/cards.js';
import { RARITIES } from '../data/elements.js';
import { creatureSVG } from '../art/creatures.js';
import { elementIcon } from '../art/icons.js';
import { cardElement } from './cardView.js';
import { albumProgress, record, seenSet } from '../collection.js';

const SHOWCASE = ['nihil', 'pyre_wyrm', 'cryo_seraph', 'aurum_leo', 'gaia_colossus'];

export function renderTitle(root, { onPlay, onAlbum, onHowTo }) {
  const prog = albumProgress();
  const rec = record();
  const heroes = SHOWCASE.slice(0, 3).map((id, i) => `<div class="hero h${i} el-${card(id).element}">${creatureSVG(card(id), { bg: false })}</div>`).join('');
  const fan = (ids, side) => ids.map((id, i) => `<div class="fan-card ${side} f${i}">${cardElement(id).outerHTML}</div>`).join('');
  let embers = '';
  for (let i = 0; i < 46; i++) {
    const x = (i * 97) % 1280;
    const c = ['#ff3d7f', '#ffd23f', '#38d9ff', '#b45cff', '#ff5a2a'][i % 5];
    embers += `<i style="left:${x}px;--c:${c};--d:${(i % 9) * -0.7}s;--t:${5 + (i % 5)}s;--s:${2 + (i % 4)}px"></i>`;
  }
  root.innerHTML = `
    <div class="title-bg"><div class="rays"></div><div class="sun"></div><div class="city"></div><div class="grid-floor"></div></div>
    <div class="embers">${embers}</div>
    ${fan(['aurum_leo', 'cryo_seraph', 'pyre_wyrm_x'], 'left')}${fan(['gaia_colossus', 'helios_drake', 'nihil_x'], 'right')}
    <div class="hero-row">${heroes}</div>
    <div class="logo"><h1 data-text="MYTHORIA">MYTHORIA</h1><p>NEON MYTHS · A BIOMECH CARD BATTLER</p></div>
    <nav class="menu">
      <button data-go="play" class="primary">PLAY <span class="keycap">Enter</span></button>
      <button data-go="howto">HOW TO PLAY <span class="keycap">H</span></button>
      <button data-go="album">MYTH ALBUM ${prog.seen}/${prog.total} <span class="keycap">A</span></button>
    </nav>
    <div class="title-foot">Record ${rec.wins}W · ${rec.losses}L &nbsp;·&nbsp; Mouse or keyboard &nbsp;·&nbsp; M mutes</div>`;
  root.querySelector('[data-go="play"]').onclick = onPlay;
  root.querySelector('[data-go="howto"]').onclick = onHowTo;
  root.querySelector('[data-go="album"]').onclick = onAlbum;
}

export function renderDeckPick(root, { onPick, onBack }) {
  root.innerHTML = `<h2 class="screen-h">CHOOSE YOUR PROTOCOL</h2>
    <div class="deck-row">${DECKS.map((d, i) => `
      <button class="deck-choice" data-i="${i}">
        <div class="deck-art">${creatureSVG(card(d.cards.find((id) => ['pyre_wyrm', 'nihil', 'gaia_colossus'].includes(id) && (i !== 0 || id === 'pyre_wyrm')) ?? d.cards[0]))}</div>
        <b>${d.name}</b><span class="els">${d.elements.map((e) => elementIcon(e, 22)).join('')}</span>
        <p>${d.pitch}</p><span class="keycap">${i + 1}</span>
      </button>`).join('')}</div>
    <button class="back">BACK <span class="keycap">Esc</span></button>`;
  root.querySelectorAll('.deck-choice').forEach((b) => (b.onclick = () => onPick(Number(b.dataset.i))));
  root.querySelector('.back').onclick = onBack;
}

export function renderHowTo(root, { onClose }) {
  root.innerHTML = `<div class="panel howto">
    <h2>HOW TO PLAY</h2>
    <ol>
      <li><b>Win</b> by breaking the rival's <b>Core</b> (30) to 0.</li>
      <li>Each turn you get <b>Flux</b> (+1 a turn, up to 10). A card's gem shows its Flux cost.</li>
      <li><b>Summon</b> Myths into your 5 sockets. Next turn they can attack (Rush: at once).</li>
      <li><b>Attack</b> a Myth or the Core. Damage = ATK − DEF (at least 1). The defender strikes back.</li>
      <li><b>Elements</b>: Plasma ▶ Cryo ▶ Bio ▶ Plasma, Void ⇄ Solar: ×1.5 damage.</li>
      <li><b>Parts</b> (weapon, armour, core) bolt onto a Myth and change its look and stats.</li>
      <li><b>Evolve</b>: a Myth that survives 2 turns or carries 3 parts takes a new form.</li>
      <li><b>Legendary / Mythic</b> gain Charge. At 3: fire the <b>Ultimate</b> (U) or <b>Awaken</b> (K, 2 Flux).</li>
      <li><b>Fusion Protocol</b> fuses two of your Myths into a new one.</li>
      <li><b>Bulwark</b> Myths must be attacked first.</li>
    </ol>
    <p class="keys">Mouse: click a card, then its target · right-click cancels.<br>Keys: 1-8 hand · Q-T your sockets · A-G enemy · C Core · ←→ Enter · E end turn · Esc cancel</p>
    <button class="close primary">GOT IT <span class="keycap">Esc</span></button></div>`;
  root.querySelector('.close').onclick = onClose;
}

export function renderAlbum(root, { onBack }) {
  const seen = seenSet();
  const prog = albumProgress();
  root.innerHTML = `<h2 class="screen-h">MYTH ALBUM <small>${prog.seen} / ${prog.total} registered</small></h2>
    <div class="album-grid"></div><button class="back">BACK <span class="keycap">Esc</span></button>`;
  const grid = root.querySelector('.album-grid');
  for (const id of ALBUM_ORDER) {
    const el = cardElement(id, null, { silhouette: !seen.has(id) });
    el.classList.add('album-card');
    grid.appendChild(el);
  }
  root.querySelector('.back').onclick = onBack;
}

export function renderEnd(root, { won, state, fresh, onAgain, onTitle }) {
  const s = state.stats;
  const newCards = fresh.slice(0, 6).map((id) => `<div class="new-card">${cardElement(id).outerHTML}<span>NEW</span></div>`).join('');
  root.innerHTML = `<div class="end ${won ? 'win' : 'loss'}">
    <h1 data-text="${won ? 'VICTORY' : 'DEFEAT'}">${won ? 'VICTORY' : 'DEFEAT'}</h1>
    <p class="sub">${won ? 'SYSTEM DOMINANCE · the rival Core is shattered' : 'CORE COLLAPSE · your Core was breached'}</p>
    <div class="end-stats"><span><b>${state.round}</b> rounds</span><span><b>${s.dealt[0]}</b> damage dealt</span><span><b>${s.summoned[0]}</b> Myths summoned</span><span><b>${s.evolved[0]}</b> evolutions</span></div>
    ${newCards ? `<h3>REGISTERED IN THE ALBUM</h3><div class="new-row">${newCards}</div>` : ''}
    <nav><button class="again primary">PLAY AGAIN <span class="keycap">Enter</span></button><button class="title">TITLE <span class="keycap">Esc</span></button></nav></div>`;
  root.querySelector('.again').onclick = onAgain;
  root.querySelector('.title').onclick = onTitle;
}

export const rarityColor = (r) => RARITIES[r].color;
