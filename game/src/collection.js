// The Myth Album: every monster you have seen on the table (either side), kept in localStorage.
// Locked entries show as silhouettes. Also keeps the win/loss record.

import { ALBUM_ORDER } from './data/cards.js';

const KEY = 'mythoria.album.v1';
const RECORD = 'mythoria.record.v1';

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or storage full: the album just will not persist.
  }
}

export function seenSet() {
  return new Set(read(KEY, []));
}

/** Adds ids to the album; returns the ids that were new. */
export function registerSeen(ids) {
  const seen = seenSet();
  const fresh = [];
  for (const id of ids) if (!seen.has(id)) { seen.add(id); fresh.push(id); }
  if (fresh.length) write(KEY, [...seen]);
  return fresh;
}

export function albumProgress() {
  const seen = seenSet();
  return { seen: ALBUM_ORDER.filter((id) => seen.has(id)).length, total: ALBUM_ORDER.length };
}

export function record() {
  return read(RECORD, { wins: 0, losses: 0 });
}

export function addResult(won) {
  const r = record();
  if (won) r.wins += 1; else r.losses += 1;
  write(RECORD, r);
  return r;
}

/** Screenshot scenes fill the album to a fixed state so the shot is the same every time. */
export function overrideSeen(ids) {
  write(KEY, ids);
}
