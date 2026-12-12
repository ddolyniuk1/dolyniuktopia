export const ISLAND_DEFS = [
  {
    id: 'center',
    name: 'Dolyniuktopia Plaza',
    baseX: 0,
    baseZ: 0,
    topColor: 0x282157,
    rimColor: 0x4c1d95,
    accent: 0xfbbf24,
    signTitle: 'DOLYNIUKTOPIA'
  },
  {
    id: 'spooky',
    name: 'Spooky Goosebumps Isle',
    baseX: -32,
    baseZ: -22,
    topColor: 0x271742,
    rimColor: 0x6b21a8,
    accent: 0x4ade80,
    signTitle: 'SPOOKY ISLE'
  },
  {
    id: 'police',
    name: 'Police Station Isle',
    baseX: 32,
    baseZ: -22,
    topColor: 0x1e293b,
    rimColor: 0x1d4ed8,
    accent: 0x60a5fa,
    signTitle: 'POLICE STATION'
  },
  {
    id: 'avatar',
    name: 'Republic City',
    baseX: -32,
    baseZ: 22,
    topColor: 0x1c3d52,
    rimColor: 0x0f766e,
    accent: 0xfbbf24,
    signTitle: 'REPUBLIC CITY'
  },
  {
    id: 'christmas',
    name: 'Christmas Snow Globe Isle',
    baseX: 32,
    baseZ: 22,
    topColor: 0xe2e8f0,
    rimColor: 0xdc2626,
    accent: 0xf87171,
    signTitle: 'CHRISTMAS ISLE',
    snowGlobe: true
  },
  {
    id: 'blocks',
    name: 'Numberblocks & Alphablocks Isle',
    baseX: 0,
    baseZ: 43,
    topColor: 0x1e3a8a,
    rimColor: 0xeab308,
    accent: 0xfacc15,
    signTitle: 'NUMBER & ALPHABLOCKS'
  },
  {
    id: 'george',
    name: 'Curious George Banana Isle',
    baseX: 0,
    baseZ: -43,
    topColor: 0x166534,
    rimColor: 0xeab308,
    accent: 0xfde047,
    signTitle: 'CURIOUS GEORGE ISLE'
  },
  {
    id: 'physics',
    name: 'Physics & Shapes Workshop Isle',
    baseX: 60,
    baseZ: 0,
    topColor: 0x0f2a44,
    rimColor: 0x06b6d4,
    accent: 0x38bdf8,
    signTitle: 'PHYSICS & SHAPES'
  },
  {
    id: 'hanukkah',
    name: 'Hanukkah Snow Globe Isle',
    baseX: -60,
    baseZ: 0,
    topColor: 0xe0f2fe,
    rimColor: 0x1d4ed8,
    accent: 0xfacc15,
    signTitle: 'HANUKKAH ISLE',
    snowGlobe: true
  },
  {
    id: 'minecraft',
    name: 'Minecraft Town',
    baseX: 35,
    baseZ: 56,
    topColor: 0x22c55e,
    rimColor: 0x78350f,
    accent: 0x34d399,
    signTitle: 'MINECRAFT TOWN'
  },
  {
    id: 'circuit',
    name: 'Circuit & Code Isle',
    baseX: -35,
    baseZ: 56,
    topColor: 0x065f46,
    rimColor: 0xd97706,
    accent: 0x34d399,
    signTitle: 'CIRCUIT & CODE ISLE'
  },
  {
    id: 'legoland',
    name: 'LEGOLAND Brick Isle',
    baseX: -36,
    baseZ: -56,
    topColor: 0x16a34a,
    rimColor: 0xef4444,
    accent: 0xfacc15,
    signTitle: 'LEGOLAND ISLE'
  },
  {
    id: 'mickey',
    name: 'Mickey Mouse Clubhouse Island',
    baseX: 36,
    baseZ: -56,
    topColor: 0x15803d,
    rimColor: 0xdc2626,
    accent: 0xfacc15,
    signTitle: 'MICKEY CLUBHOUSE'
  },
  {
    id: 'arcade',
    name: 'Retro Arcade Land',
    baseX: 0,
    baseZ: -78,
    topColor: 0x1e1b4b,
    rimColor: 0xec4899,
    accent: 0x22d3ee,
    signTitle: 'RETRO ARCADE LAND'
  }
];

export const BRIDGE_DEFS = [
  { a: 'center', b: 'spooky', theme: 'spooky' },
  { a: 'center', b: 'police', theme: 'police' },
  { a: 'center', b: 'avatar', theme: 'avatar' },
  { a: 'center', b: 'christmas', theme: 'christmas' },
  { a: 'spooky', b: 'avatar', theme: 'twilight' },
  { a: 'police', b: 'christmas', theme: 'winter' },
  { a: 'center', b: 'blocks', theme: 'rainbow' },
  { a: 'avatar', b: 'blocks', theme: 'rainbow' },
  { a: 'christmas', b: 'blocks', theme: 'rainbow' },
  { a: 'center', b: 'george', theme: 'jungle' },
  { a: 'spooky', b: 'george', theme: 'jungle' },
  { a: 'police', b: 'george', theme: 'jungle' },
  { a: 'police', b: 'physics', theme: 'physics' },
  { a: 'christmas', b: 'physics', theme: 'physics' },
  { a: 'spooky', b: 'hanukkah', theme: 'hanukkah' },
  { a: 'avatar', b: 'hanukkah', theme: 'hanukkah' },
  { a: 'blocks', b: 'minecraft', theme: 'minecraft' },
  { a: 'christmas', b: 'minecraft', theme: 'minecraft' },
  { a: 'blocks', b: 'circuit', theme: 'circuit' },
  { a: 'avatar', b: 'circuit', theme: 'circuit' },
  { a: 'hanukkah', b: 'legoland', theme: 'lego' },
  { a: 'arcade', b: 'legoland', theme: 'arcade' },
  { a: 'physics', b: 'mickey', theme: 'clubhouse' },
  { a: 'police', b: 'mickey', theme: 'clubhouse' },
  { a: 'arcade', b: 'mickey', theme: 'arcade' },
  { a: 'george', b: 'arcade', theme: 'arcade' }
];

export const ISLAND_GAME_ASSIGNMENTS = {
  // Center Plaza (4)
  'split-math-race': 'center',
  'split-count-collect': 'center',
  'sentence-builder-train': 'center',
  'center-neon-hockey': 'center',
  // Spooky Isle (5)
  'skeleton-count': 'spooky',
  'goosebumps-slime-words': 'spooky',
  'haunted-balance': 'spooky',
  'monster-equation-lab': 'spooky',
  'spooky-skeleton-rhythm': 'spooky',
  // Police Station Isle (2)
  'police-phonics-patrol': 'police',
  'police-highway-pursuit': 'police',
  // Republic City (Avatar / Korra — 7 games)
  'metalbender-vault': 'avatar',
  'meteor-letter-hunt': 'avatar',
  'compound-blends-forge': 'avatar',
  'element-rhyme-dojo': 'avatar',
  'cabbage-subtraction': 'avatar',
  'skip-count-bridge': 'avatar',
  'avatar-bison-flight': 'avatar',
  // Christmas & Gingerbread Isle (7)
  'hot-cocoa-count-20': 'christmas',
  'snowman-hangman': 'christmas',
  'magic-e-phonics': 'christmas',
  'gingerbread-geometry': 'christmas',
  'christmas-color-lights': 'christmas',
  'gingerbread-patterns': 'christmas',
  'christmas-sleigh-drops': 'christmas',
  // Numberblocks & Alphablocks Isle (6)
  'numberblocks-counting': 'blocks',
  'numberblocks-addition': 'blocks',
  'numberblocks-patterns': 'blocks',
  'alphablocks-spell': 'blocks',
  'alphablocks-reading': 'blocks',
  'blocks-claw-arcade': 'blocks',
  // Curious George Banana Isle (5)
  'george-banana-share': 'george',
  'george-banana-shop': 'george',
  'george-clock-time': 'george',
  'george-jungle-puzzles': 'george',
  'george-vine-runner': 'george',
  // Physics & Shapes Workshop Isle (4)
  'physics-draw-q': 'physics',
  'physics-slingshot-birds': 'physics',
  'physics-shape-balance': 'physics',
  'physics-marble-ramps': 'physics',
  // Hanukkah Snow Globe Isle (3)
  'hanukkah-menorah-math': 'hanukkah',
  'hanukkah-dreidel-spin': 'hanukkah',
  'hanukkah-dreidel-arena': 'hanukkah',
  // Minecraft Town (5)
  'minecraft-voxel-builder': 'minecraft',
  'minecraft-block-puzzle': 'minecraft',
  'minecraft-redstone-lab': 'minecraft',
  'minecraft-world-builder': 'minecraft',
  'minecraft-dungeon-quest': 'minecraft',
  // Circuit & Code Isle (4)
  'circuit-wire-builder': 'circuit',
  'circuit-code-bot': 'circuit',
  'circuit-tron-cycles': 'circuit',
  'circuit-laser-optics': 'circuit',
  // LEGOLAND Brick Isle (4)
  'lego-open-world': 'legoland',
  'lego-brick-math': 'legoland',
  'lego-word-builder': 'legoland',
  'lego-grand-prix': 'legoland',
  // Mickey Mouse Clubhouse Island (4)
  'mickey-toodles-tools': 'mickey',
  'mickey-hotdog-math': 'mickey',
  'mickey-alphabet-clubhouse': 'mickey',
  'mickey-roadster-soccer': 'mickey',
  // Retro Arcade Land (7)
  'arcade-pac-math': 'arcade',
  'arcade-space-invaders': 'arcade',
  'arcade-breakout-math': 'arcade',
  'arcade-frogger-leap': 'arcade',
  'arcade-tetris-math': 'arcade',
  'arcade-snake-math': 'arcade',
  'arcade-pinball-wizard': 'arcade'
};

export const ISLAND_EMOJIS = {
  center: '✨',
  spooky: '🎃',
  police: '🚓',
  avatar: '🌀',
  christmas: '🎄',
  blocks: '🧱',
  george: '🍌',
  physics: '🧩',
  hanukkah: '🕎',
  minecraft: '⛏️',
  circuit: '🔌',
  legoland: '🧱',
  mickey: '🐭',
  arcade: '🕹️'
};

export const STATION_ARCS = {
  spooky: [-Math.PI * 1.25, -Math.PI * 0.42],
  police: [-Math.PI * 0.58, Math.PI * 0.25],
  avatar: [Math.PI * 0.36, Math.PI * 1.28],
  christmas: [-Math.PI * 0.28, Math.PI * 0.64],
  blocks: [Math.PI * 0.06, Math.PI * 0.94],
  george: [-Math.PI * 0.96, -Math.PI * 0.04],
  physics: [-Math.PI * 0.44, Math.PI * 0.44],
  hanukkah: [Math.PI * 0.62, Math.PI * 1.38],
  minecraft: [-Math.PI * 0.12, Math.PI * 0.68],
  circuit: [Math.PI * 0.32, Math.PI * 1.12],
  legoland: [-Math.PI * 1.12, -Math.PI * 0.44],
  mickey: [-Math.PI * 0.56, Math.PI * 0.12],
  arcade: [-Math.PI * 0.92, -Math.PI * 0.08]
};

export const BRIDGE_PALETTES = {
  spooky: { deck: 0x4c1d95, rail: 0xf8fafc, post: 0xf97316 },
  police: { deck: 0x475569, rail: 0x34d399, post: 0x2563eb },
  avatar: { deck: 0x0369a1, rail: 0x7dd3fc, post: 0xfbbf24 },
  christmas: { deck: 0xb45309, rail: 0xf8fafc, post: 0xef4444 },
  twilight: { deck: 0x312e81, rail: 0xa78bfa, post: 0xfde047 },
  winter: { deck: 0x64748b, rail: 0xbae6fd, post: 0x22c55e },
  rainbow: { deck: 0x1e40af, rail: 0xfacc15, post: 0xef4444 },
  jungle: { deck: 0x92400e, rail: 0x22c55e, post: 0xfacc15 },
  physics: { deck: 0x0f2a44, rail: 0x38bdf8, post: 0xfacc15 },
  hanukkah: { deck: 0x1e3a8a, rail: 0xe0f2fe, post: 0xfacc15 },
  minecraft: { deck: 0xb45309, rail: 0x78350f, post: 0x22c55e },
  circuit: { deck: 0x065f46, rail: 0xfbbf24, post: 0x38bdf8 },
  lego: { deck: 0xdc2626, rail: 0xfacc15, post: 0x2563eb },
  clubhouse: { deck: 0x16a34a, rail: 0xfacc15, post: 0xef4444 },
  arcade: { deck: 0x1e1b4b, rail: 0x22d3ee, post: 0xec4899 }
};

export function assignIslandId(meta) {
  if (ISLAND_GAME_ASSIGNMENTS[meta.id]) return ISLAND_GAME_ASSIGNMENTS[meta.id];
  const themes = meta.themes || [];
  if (themes.includes('legoland') || themes.includes('lego')) return 'legoland';
  if (themes.includes('mickey') || themes.includes('clubhouse')) return 'mickey';
  if (themes.includes('arcade') || themes.includes('retro')) return 'arcade';
  if (themes.includes('minecraft') || themes.includes('voxel') || themes.includes('building') || themes.includes('redstone')) {
    return 'minecraft';
  }
  if (themes.includes('circuit') || themes.includes('coding') || themes.includes('programming')) return 'circuit';
  if (themes.includes('hanukkah') || themes.includes('menorah') || themes.includes('dreidel')) return 'hanukkah';
  if (themes.includes('physics') || themes.includes('puzzles')) return 'physics';
  if (themes.includes('george') || themes.includes('bananas')) return 'george';
  if (themes.includes('blocks') || themes.includes('numberblocks') || themes.includes('alphablocks')) {
    return 'blocks';
  }
  if (themes.includes('christmas') || themes.includes('gingerbread') || themes.includes('hot-chocolate')) {
    return 'christmas';
  }
  if (themes.includes('avatar') || themes.includes('metalbenders')) return 'avatar';
  if (themes.includes('police')) return 'police';
  if (themes.includes('halloween') || themes.includes('skeletons') || themes.includes('goosebumps')) {
    return 'spooky';
  }
  return 'center';
}
