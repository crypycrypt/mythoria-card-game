// Every card in Mythoria: monsters (with their evolved, awakened and fused forms), upgrade parts
// (weapon / armour / core) and tactics, plus the three starter decks and the fusion recipes.
// Stats: cost = Flux to play, atk/def/hp, element, rarity, skills (keywords handled in engine/rules.js).
// `plan` picks the creature's body in art/creatures.js; `form` 0 base, 1 evolved, 2 awakened.

/** Skill keywords: short name for the card face, one line of rules text for the inspector. */
export const SKILLS = {
  rush: { name: 'Rush', text: 'Can attack the turn it is summoned.' },
  bulwark: { name: 'Bulwark', text: 'Enemies must attack Bulwark monsters first.' },
  leech: { name: 'Leech', text: 'Heals itself for the damage it deals.' },
  pierce: { name: 'Pierce', text: 'Its attacks ignore DEF.' },
  burn: { name: 'Burn', text: 'Hits set the target ablaze: 2 damage at its next turn start.' },
  freeze: { name: 'Freeze', text: 'Hits freeze the target: it cannot attack next turn.' },
  shield: { name: 'Shield', text: 'The first damage it takes each turn is blocked.' },
  shock: { name: 'Shock', text: 'Attacks also arc 1 damage to the target\'s neighbours.' },
  repair: { name: 'Repair', text: 'At your turn start, heals every ally 1 HP.' },
  swarm: { name: 'Swarm', text: 'On summon, builds a 1/0/1 Scrap Drone in a free socket.' },
  hack: { name: 'Hack', text: 'On summon, the strongest enemy loses 2 ATK.' },
  rebirth: { name: 'Rebirth', text: 'The first time it is destroyed, it reboots with 3 HP.' },
};

/** Ultimates: cinematic special attacks of Legendary / Mythic monsters (rules in engine/rules.js). */
export const ULTIMATES = {
  nova_breath: { name: 'Nova Breath', text: '4 damage to every enemy monster and Burn them.', fx: 'fire' },
  nova_breath_x: { name: 'Supernova Breath', text: '6 damage to every enemy monster and Burn them.', fx: 'fire' },
  absolute_zero: { name: 'Absolute Zero', text: 'Freeze every enemy monster and deal 3 damage to each.', fx: 'ice' },
  absolute_zero_x: { name: 'Zero Kelvin', text: 'Freeze every enemy monster and deal 5 damage to each.', fx: 'ice' },
  sunforge: { name: 'Sunforge Verdict', text: '7 damage to the enemy Core; heal your Core 4.', fx: 'solar' },
  sunforge_x: { name: 'Sunforge Judgment', text: '10 damage to the enemy Core; heal your Core 6.', fx: 'solar' },
  soul_harvest: { name: 'Soul Harvest', text: '9 damage to the strongest enemy; heal by the damage dealt.', fx: 'void' },
  soul_harvest_x: { name: 'Oblivion Harvest', text: '9 damage to the two strongest enemies; heal by the damage dealt.', fx: 'void' },
  overgrowth: { name: 'Overgrowth Protocol', text: 'Allies gain +2 ATK and +3 HP, then heal fully.', fx: 'bio' },
  overgrowth_x: { name: 'World-Root Protocol', text: 'Allies gain +3 ATK and +4 HP, then heal fully.', fx: 'bio' },
  twin_sun: { name: 'Twin Sun Dive', text: '6 damage to the strongest enemy and 4 to the enemy Core.', fx: 'solar' },
  frost_requiem: { name: 'Frost Requiem', text: 'Freeze every enemy and drain 2 HP from each.', fx: 'ice' },
  wildfire: { name: 'Wildfire Bloom', text: '3 damage to every enemy; heal every ally 3.', fx: 'fire' },
  eclipse: { name: 'Total Eclipse', text: '5 damage to every enemy monster.', fx: 'void' },
};

const M = (id, name, rarity, element, cost, atk, def, hp, skills, plan, extra = {}) => ({
  id, name, kind: 'monster', rarity, element, cost, atk, def, hp, skills, plan, form: 0, ...extra,
});

export const MONSTERS = [
  // Commons
  M('spark_rat', 'Spark Rat', 'common', 'plasma', 1, 2, 0, 2, ['rush'], 'beast', { seed: 3, evolveTo: 'blaze_ratling' }),
  M('blaze_ratling', 'Blaze Ratling', 'rare', 'plasma', 1, 4, 1, 4, ['rush', 'burn'], 'beast', { seed: 3, form: 1 }),
  M('frost_mite', 'Frost Mite', 'common', 'cryo', 1, 1, 1, 3, ['freeze'], 'insect', { seed: 11, evolveTo: 'rime_queen' }),
  M('rime_queen', 'Rime Mite Queen', 'rare', 'cryo', 1, 3, 1, 6, ['freeze', 'shield'], 'insect', { seed: 11, form: 1 }),
  M('vine_crawler', 'Vine Crawler', 'common', 'bio', 2, 2, 0, 4, ['repair'], 'serpent', { seed: 5, evolveTo: 'bramble_coil' }),
  M('bramble_coil', 'Bramble Coil', 'rare', 'bio', 2, 4, 1, 7, ['repair', 'bulwark'], 'serpent', { seed: 5, form: 1 }),
  M('null_imp', 'Null Imp', 'common', 'void', 1, 2, 0, 2, ['leech'], 'reaper', { seed: 7, evolveTo: 'null_fiend' }),
  M('null_fiend', 'Null Fiend', 'rare', 'void', 1, 4, 1, 5, ['leech', 'rush'], 'reaper', { seed: 7, form: 1 }),
  M('lumen_wisp', 'Lumen Wisp', 'common', 'solar', 1, 1, 0, 3, ['shield'], 'wisp', { seed: 2, evolveTo: 'prism_wisp' }),
  M('prism_wisp', 'Prism Wisp', 'rare', 'solar', 1, 3, 1, 5, ['shield', 'repair'], 'wisp', { seed: 2, form: 1 }),
  // Rares
  M('rivet_hound', 'Rivet Hound', 'rare', 'plasma', 3, 3, 1, 4, ['rush', 'pierce'], 'beast', { seed: 21, evolveTo: 'inferno_hound' }),
  M('inferno_hound', 'Inferno Hound', 'epic', 'plasma', 3, 5, 2, 6, ['rush', 'pierce', 'burn'], 'beast', { seed: 21, form: 1 }),
  M('glacier_moth', 'Glacier Moth', 'rare', 'cryo', 3, 2, 1, 5, ['freeze', 'shield'], 'bird', { seed: 17, evolveTo: 'glacier_strix' }),
  M('glacier_strix', 'Glacier Strix', 'epic', 'cryo', 3, 4, 2, 7, ['freeze', 'shield'], 'bird', { seed: 17, form: 1 }),
  M('spore_mantis', 'Spore Mantis', 'rare', 'bio', 3, 4, 0, 3, ['burn'], 'insect', { seed: 23, evolveTo: 'blight_mantis' }),
  M('blight_mantis', 'Blight Mantis', 'epic', 'bio', 3, 6, 1, 5, ['burn', 'pierce'], 'insect', { seed: 23, form: 1 }),
  M('shade_stalker', 'Shade Stalker', 'rare', 'void', 3, 3, 0, 4, ['rush', 'leech'], 'reaper', { seed: 29, evolveTo: 'shade_executor' }),
  M('shade_executor', 'Shade Executor', 'epic', 'void', 3, 5, 1, 6, ['rush', 'leech', 'pierce'], 'reaper', { seed: 29, form: 1 }),
  M('halo_sentinel', 'Halo Sentinel', 'rare', 'solar', 3, 2, 2, 5, ['bulwark'], 'golem', { seed: 31, evolveTo: 'halo_bastion' }),
  M('halo_bastion', 'Halo Bastion', 'epic', 'solar', 3, 3, 3, 9, ['bulwark', 'shield'], 'golem', { seed: 31, form: 1 }),
  // Epics
  M('kraken_engine', 'Kraken Engine', 'epic', 'cryo', 5, 4, 2, 8, ['shock'], 'serpent', { seed: 41, evolveTo: 'abyss_kraken' }),
  M('abyss_kraken', 'Abyss Kraken', 'legendary', 'cryo', 5, 6, 3, 11, ['shock', 'freeze'], 'serpent', { seed: 41, form: 1 }),
  M('hive_titan', 'Hive Titan', 'epic', 'bio', 5, 3, 3, 9, ['bulwark', 'swarm'], 'golem', { seed: 43, evolveTo: 'hive_citadel' }),
  M('hive_citadel', 'Hive Citadel', 'legendary', 'bio', 5, 5, 4, 12, ['bulwark', 'swarm', 'repair'], 'golem', { seed: 43, form: 1 }),
  M('pulse_griffin', 'Pulse Griffin', 'epic', 'solar', 4, 4, 1, 6, ['rush', 'shock'], 'bird', { seed: 47, evolveTo: 'storm_griffin' }),
  M('storm_griffin', 'Storm Griffin', 'legendary', 'solar', 4, 6, 2, 8, ['rush', 'shock', 'pierce'], 'bird', { seed: 47, form: 1 }),
  M('grave_circuit', 'Grave Circuit', 'epic', 'void', 4, 3, 1, 6, ['hack'], 'insect', { seed: 53, evolveTo: 'grave_matriarch' }),
  M('grave_matriarch', 'Grave Matriarch', 'legendary', 'void', 4, 5, 2, 9, ['hack', 'leech'], 'insect', { seed: 53, form: 1 }),
  M('magma_golem', 'Magma Golem', 'epic', 'plasma', 5, 5, 2, 7, ['bulwark', 'burn'], 'golem', { seed: 59, evolveTo: 'magma_colossus' }),
  M('magma_colossus', 'Magma Colossus', 'legendary', 'plasma', 5, 7, 3, 10, ['bulwark', 'burn'], 'golem', { seed: 59, form: 1 }),
  // Legendaries (charge, Ultimate, Awakening)
  M('pyre_wyrm', 'Pyre Wyrm MK-IX', 'legendary', 'plasma', 7, 6, 2, 10, ['burn', 'pierce'], 'dragon', { seed: 61, ultimate: 'nova_breath', awakenTo: 'pyre_wyrm_x' }),
  M('pyre_wyrm_x', 'Pyre Wyrm Ascended', 'legendary', 'plasma', 7, 8, 3, 13, ['burn', 'pierce', 'rush'], 'dragon', { seed: 61, form: 2, ultimate: 'nova_breath_x' }),
  M('cryo_seraph', 'Cryo Seraph', 'legendary', 'cryo', 6, 4, 2, 9, ['freeze', 'rebirth'], 'bird', { seed: 67, ultimate: 'absolute_zero', awakenTo: 'cryo_seraph_x' }),
  M('cryo_seraph_x', 'Cryo Seraph Zenith', 'legendary', 'cryo', 6, 6, 3, 12, ['freeze', 'rebirth', 'shield'], 'bird', { seed: 67, form: 2, ultimate: 'absolute_zero_x' }),
  M('aurum_leo', 'Aurum Leo', 'legendary', 'solar', 7, 5, 3, 11, ['bulwark', 'shield'], 'beast', { seed: 71, ultimate: 'sunforge', awakenTo: 'aurum_leo_x' }),
  M('aurum_leo_x', 'Aurum Leo Sovereign', 'legendary', 'solar', 7, 7, 4, 14, ['bulwark', 'shield', 'repair'], 'beast', { seed: 71, form: 2, ultimate: 'sunforge_x' }),
  // Mythics
  M('nihil', 'Nihil, Void Reaper', 'mythic', 'void', 8, 7, 2, 11, ['leech', 'hack'], 'reaper', { seed: 73, ultimate: 'soul_harvest', awakenTo: 'nihil_x' }),
  M('nihil_x', 'Nihil Unbound', 'mythic', 'void', 8, 9, 3, 14, ['leech', 'hack', 'pierce'], 'reaper', { seed: 73, form: 2, ultimate: 'soul_harvest_x' }),
  M('gaia_colossus', 'Gaia-Colossus Prime', 'mythic', 'bio', 8, 5, 4, 14, ['bulwark', 'repair', 'swarm'], 'golem', { seed: 79, ultimate: 'overgrowth', awakenTo: 'gaia_colossus_x' }),
  M('gaia_colossus_x', 'Gaia-Colossus Eternal', 'mythic', 'bio', 8, 7, 5, 18, ['bulwark', 'repair', 'swarm'], 'golem', { seed: 79, form: 2, ultimate: 'overgrowth_x' }),
  // Fusions (made only by Fusion Protocol)
  M('helios_drake', 'Helios Drake', 'legendary', 'solar', 0, 7, 3, 11, ['rush', 'pierce'], 'dragon', { seed: 83, fusion: true, ultimate: 'twin_sun' }),
  M('rime_lich', 'Rime Lich', 'legendary', 'cryo', 0, 6, 2, 12, ['freeze', 'leech'], 'reaper', { seed: 89, fusion: true, ultimate: 'frost_requiem' }),
  M('thornfire_hydra', 'Thornfire Hydra', 'legendary', 'plasma', 0, 7, 2, 12, ['burn', 'repair'], 'serpent', { seed: 97, fusion: true, ultimate: 'wildfire' }),
  M('eclipse_sphinx', 'Eclipse Sphinx', 'legendary', 'void', 0, 6, 3, 12, ['shield', 'hack'], 'beast', { seed: 101, fusion: true, ultimate: 'eclipse' }),
  M('patchwork_chimera', 'Patchwork Chimera', 'epic', 'bio', 0, 5, 2, 9, ['rush'], 'beast', { seed: 103, fusion: true }),
  // Token
  M('scrap_drone', 'Scrap Drone', 'common', 'solar', 0, 1, 0, 1, [], 'wisp', { seed: 107, token: true }),
];

/** Fusion recipes by sorted element pair; anything else makes a Patchwork Chimera. */
export const FUSIONS = {
  'plasma+solar': 'helios_drake',
  'cryo+void': 'rime_lich',
  'bio+plasma': 'thornfire_hydra',
  'solar+void': 'eclipse_sphinx',
};

export function fusionResult(elementA, elementB) {
  return FUSIONS[[elementA, elementB].sort().join('+')] ?? 'patchwork_chimera';
}

const P = (id, name, slot, cost, mods, text, extra = {}) => ({ id, name, kind: 'part', slot, cost, mods, text, rarity: extra.rarity ?? 'rare', ...extra });
const T = (id, name, cost, target, text, rarity = 'rare') => ({ id, name, kind: 'tactic', cost, target, text, rarity });

/** Upgrade parts: attach to one of your monsters; each part shows on its art and counts toward evolution. */
export const PARTS = [
  P('plasma_edge', 'Plasma Edge', 'weapon', 1, { atk: 2 }, '+2 ATK.', { rarity: 'common' }),
  P('rail_lance', 'Rail Lance', 'weapon', 2, { atk: 2, skill: 'pierce' }, '+2 ATK and Pierce.'),
  P('venom_injector', 'Venom Injector', 'weapon', 1, { atk: 1, skill: 'burn' }, '+1 ATK and Burn.', { rarity: 'common' }),
  P('arc_talons', 'Arc Talons', 'weapon', 2, { atk: 2, skill: 'shock' }, '+2 ATK and Shock.'),
  P('titan_plating', 'Titan Plating', 'armor', 2, { def: 2, hp: 2 }, '+2 DEF and +2 HP.'),
  P('mirror_mesh', 'Mirror Mesh', 'armor', 1, { def: 1, skill: 'shield' }, '+1 DEF and Shield.', { rarity: 'common' }),
  P('nanoskin', 'Nanoskin', 'armor', 1, { hp: 4 }, '+4 HP.', { rarity: 'common' }),
  P('overclock_core', 'Overclock Core', 'core', 2, { atk: 1, charge: 1, ready: true }, '+1 ATK, +1 Charge; it may attack now.', { rarity: 'epic' }),
  P('siphon_core', 'Siphon Core', 'core', 2, { hp: 2, skill: 'leech' }, '+2 HP and Leech.'),
  P('quantum_core', 'Quantum Core', 'core', 3, { atk: 2, hp: 3, charge: 2 }, '+2 ATK, +3 HP, +2 Charge.', { rarity: 'epic' }),
];

/** Tactics: one-shot programs. */
export const TACTICS = [
  T('fusion_protocol', 'Fusion Protocol', 3, 'two_allies', 'Fuse two of your monsters into a new Myth.', 'epic'),
  T('system_purge', 'System Purge', 2, 'enemy', 'Deal 4 damage to an enemy monster.'),
  T('hot_reboot', 'Hot Reboot', 1, 'ally', 'Heal a monster 5 and clear Burn / Freeze.', 'common'),
  T('data_surge', 'Data Surge', 2, 'none', 'Draw 2 cards.', 'common'),
  T('firewall_patch', 'Firewall Patch', 2, 'none', 'Restore 6 Core integrity.', 'common'),
];

export const CARDS = Object.fromEntries([...MONSTERS, ...PARTS, ...TACTICS].map((c) => [c.id, c]));

export function card(id) {
  const found = CARDS[id];
  if (!found) throw new Error(`unknown card ${id}`);
  return found;
}

/** The album lists every monster (tokens included), base forms first. */
export const ALBUM_ORDER = MONSTERS.map((m) => m.id);

const D = (spec) => Object.entries(spec).flatMap(([id, n]) => Array(n).fill(id));

/** The three starter decks; the rival takes one you did not pick. */
export const DECKS = [
  {
    id: 'solar_forge', name: 'Solar Forge', elements: ['plasma', 'solar'], pitch: 'Fast plasma beasts behind golden shields. Fuse into Helios Drake.',
    cards: D({ spark_rat: 2, lumen_wisp: 2, rivet_hound: 2, halo_sentinel: 2, pulse_griffin: 1, magma_golem: 1, pyre_wyrm: 1, aurum_leo: 1,
      plasma_edge: 2, rail_lance: 1, titan_plating: 2, overclock_core: 1, quantum_core: 1, mirror_mesh: 1,
      fusion_protocol: 2, system_purge: 2, data_surge: 1, firewall_patch: 1 }),
  },
  {
    id: 'frozen_abyss', name: 'Frozen Abyss', elements: ['cryo', 'void'], pitch: 'Freeze, drain and outlast. Fuse into Rime Lich; Nihil waits at 8 Flux.',
    cards: D({ frost_mite: 2, null_imp: 2, glacier_moth: 2, shade_stalker: 2, kraken_engine: 1, grave_circuit: 1, cryo_seraph: 1, nihil: 1,
      arc_talons: 1, plasma_edge: 1, mirror_mesh: 2, siphon_core: 1, quantum_core: 1, nanoskin: 1, titan_plating: 1,
      fusion_protocol: 2, system_purge: 2, hot_reboot: 1, data_surge: 1 }),
  },
  {
    id: 'verdant_inferno', name: 'Verdant Inferno', elements: ['bio', 'plasma'], pitch: 'Swarms that repair and burn. Fuse into Thornfire Hydra; Gaia-Colossus anchors.',
    cards: D({ vine_crawler: 2, spark_rat: 2, spore_mantis: 2, rivet_hound: 2, hive_titan: 1, magma_golem: 1, pyre_wyrm: 1, gaia_colossus: 1,
      venom_injector: 2, nanoskin: 2, arc_talons: 1, overclock_core: 1, quantum_core: 1, titan_plating: 1,
      fusion_protocol: 2, system_purge: 1, hot_reboot: 1, data_surge: 1, firewall_patch: 1 }),
  },
];
