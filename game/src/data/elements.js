// The five elements of Mythoria. Each has its own colour AND its own shape (flame, crystal,
// helix, crescent, sun), so cards stay readable by shape alone at thumbnail size.
// Advantage: Plasma > Cryo > Bio > Plasma (a triangle), and Void <-> Solar hurt each other.

export const ELEMENTS = {
  plasma: { id: 'plasma', name: 'Plasma', main: '#ff5a2a', glow: '#ffb347', dark: '#4a0d06', shape: 'flame' },
  cryo: { id: 'cryo', name: 'Cryo', main: '#38d9ff', glow: '#c9f6ff', dark: '#06263d', shape: 'crystal' },
  bio: { id: 'bio', name: 'Bio', main: '#5dff7a', glow: '#d6ffb0', dark: '#0b2e12', shape: 'helix' },
  void: { id: 'void', name: 'Void', main: '#b45cff', glow: '#f0a8ff', dark: '#1d0833', shape: 'crescent' },
  solar: { id: 'solar', name: 'Solar', main: '#ffd23f', glow: '#fff4b8', dark: '#3d2a02', shape: 'sun' },
};

export const ELEMENT_IDS = Object.keys(ELEMENTS);

const BEATS = { plasma: ['cryo'], cryo: ['bio'], bio: ['plasma'], void: ['solar'], solar: ['void'] };

/** Damage multiplier when an `attacker` element hits a `defender` element. */
export function elementMultiplier(attacker, defender) {
  return BEATS[attacker]?.includes(defender) ? 1.5 : 1;
}

/** True when `attacker` has the advantage over `defender` (used for the "SUPER" hit text). */
export function hasAdvantage(attacker, defender) {
  return elementMultiplier(attacker, defender) > 1;
}

export const RARITIES = {
  common: { id: 'common', name: 'Common', color: '#9aa7b8', rank: 0 },
  rare: { id: 'rare', name: 'Rare', color: '#3fa2ff', rank: 1 },
  epic: { id: 'epic', name: 'Epic', color: '#c26bff', rank: 2 },
  legendary: { id: 'legendary', name: 'Legendary', color: '#ffb020', rank: 3 },
  mythic: { id: 'mythic', name: 'Mythic', color: '#ff3d7f', rank: 4 },
};

/** Legendary and Mythic monsters get the summon cinematic, charge and an Ultimate. */
export function isHighRarity(rarity) {
  return rarity === 'legendary' || rarity === 'mythic';
}
