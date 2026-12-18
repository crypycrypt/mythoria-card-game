// MYTHORIA boot and flow: scales the stage, routes between screens, runs a match (your actions
// and the rival's turn loop), records the album, and serves ?shot= screenshot scenes.

import { DECKS, card } from './data/cards.js';
import { newGame, playCard, attack, ultimate, awaken, endTurn, findUnit } from './engine/rules.js';
import { chooseAction } from './engine/ai.js';
import { Table } from './ui/table.js';
import { Cinema } from './ui/cinematics.js';
import { Particles } from './ui/particles.js';
import { renderTitle, renderDeckPick, renderHowTo, renderAlbum, renderEnd } from './ui/screens.js';
import { registerSeen, addResult } from './collection.js';
import { sfx, unlockAudio, startMusic, toggleMute } from './audio/synth.js';
import { runShot } from './shots.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function fit() {
  const k = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `scale(${k})`;
}
window.addEventListener('resize', fit);
fit();

const particles = new Particles($('fx'));
particles.start();
const cinema = new Cinema($('cinema'), particles, stage);
const app = { screen: 'title', overlay: null, deckIndex: 0, state: null };
const table = new Table($('table'), { cinema, particles, onAction: (a) => runPlayerAction(a) });

function show(id) {
  for (const s of document.querySelectorAll('.screen:not(.overlay)')) s.classList.toggle('show', s.id === id);
  app.screen = id;
}

function overlay(id) {
  for (const s of document.querySelectorAll('.screen.overlay')) s.classList.toggle('show', s.id === id);
  app.overlay = id;
}

export function goTitle() {
  overlay(null);
  renderTitle($('screen-title'), { onPlay: goDeck, onAlbum: goAlbum, onHowTo: openHowTo });
  show('screen-title');
}

function goDeck() {
  sfx.click();
  renderDeckPick($('screen-deck'), { onPick: startMatch, onBack: goTitle });
  show('screen-deck');
}

function goAlbum() {
  sfx.click();
  renderAlbum($('screen-album'), { onBack: goTitle });
  show('screen-album');
}

function openHowTo() {
  sfx.click();
  renderHowTo($('screen-howto'), { onClose: () => overlay(null) });
  overlay('screen-howto');
}

export async function startMatch(deckIndex, seed) {
  app.deckIndex = deckIndex;
  const rivalIndex = (deckIndex + 1 + Math.floor(Math.random() * 2)) % DECKS.length;
  const { state, events } = newGame({ playerDeck: DECKS[deckIndex], rivalDeck: DECKS[rivalIndex], seed });
  app.state = state;
  overlay(null);
  show('table');
  table.setState(state);
  await table.playEvents(events);
  return state;
}

function apply(state, index, a) {
  if (a.type === 'play') {
    const c = state.players[index].hand.find((h) => h.uid === a.uid);
    if (c && c.id === 'fusion_protocol') table.lastFuse = { a: findUnit(state, a.target.a)?.unit.id, b: findUnit(state, a.target.b)?.unit.id };
    return playCard(state, index, a.uid, a.target);
  }
  if (a.type === 'attack') return attack(state, index, a.uid, a.target);
  if (a.type === 'ultimate') return ultimate(state, index, a.uid);
  if (a.type === 'awaken') return awaken(state, index, a.uid);
  return endTurn(state);
}

async function runPlayerAction(a) {
  const state = app.state;
  if (!state || state.turn !== 0 || table.busy) return;
  const events = apply(state, 0, a);
  if (!events) { sfx.error(); return; }
  await table.playEvents(events);
  if (state.over) return finish();
  if (state.turn === 1) await rivalTurn();
}

async function rivalTurn() {
  const state = app.state;
  for (let guard = 0; guard < 40 && state.turn === 1 && !state.over; guard++) {
    const a = chooseAction(state, 1);
    table.setIntent(a.why);
    await wait(a.type === 'end' ? 350 : 650);
    const events = apply(state, 1, a) ?? endTurn(state);
    await table.playEvents(events);
  }
  table.setIntent('');
  if (state.over) finish();
}

function finish() {
  const state = app.state;
  const won = state.winner === 0;
  const fresh = registerSeen([...state.seen]);
  addResult(won);
  if (won) {
    sfx.win();
    for (let i = 0; i < 6; i++) setTimeout(() => particles.burst(200 + Math.random() * 880, 120 + Math.random() * 300, { colors: ['#ffe14d', '#ff3d7f', '#38d9ff', '#fff'], count: 70, speed: 380, life: 1.4 }), i * 260);
  } else sfx.lose();
  renderEnd($('screen-end'), { won, state, fresh, onAgain: () => startMatch(app.deckIndex), onTitle: goTitle });
  setTimeout(() => overlay('screen-end'), 900);
}

window.addEventListener('pointerdown', () => { unlockAudio(); startMusic(); }, { once: true });
window.addEventListener('keydown', (e) => {
  unlockAudio();
  startMusic();
  const k = e.key.toLowerCase();
  if (k === 'm') { toggleMute(); return; }
  if (app.overlay === 'screen-howto') { if (k === 'escape' || k === 'enter') overlay(null); return; }
  if (app.overlay === 'screen-end') {
    if (k === 'enter') startMatch(app.deckIndex);
    if (k === 'escape') goTitle();
    return;
  }
  if (app.screen === 'screen-title') {
    if (k === 'enter') goDeck();
    if (k === 'h') openHowTo();
    if (k === 'a') goAlbum();
  } else if (app.screen === 'screen-deck') {
    if (['1', '2', '3'].includes(k)) startMatch(Number(k) - 1);
    if (k === 'escape') goTitle();
  } else if (app.screen === 'screen-album') {
    if (k === 'escape') goTitle();
  } else if (app.screen === 'table') {
    if (k === 'h') { openHowTo(); return; }
    if (table.key(e)) e.preventDefault();
  }
});

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stage.classList.add('shot-mode');
if (shot) runShot(shot, { app, table, cinema, particles, show, overlay, goTitle, goAlbum, startMatch, renderEnd, card });
else goTitle();
