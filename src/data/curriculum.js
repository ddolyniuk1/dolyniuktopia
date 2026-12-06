/**
 * Shared educational curriculum data for ages 3–6+.
 * Minigames can import directly from here or supply custom themed sets.
 */

export const PHONICS_LETTERS = [
  { letter: 'A', lower: 'a', phoneme: 'ah', word: 'APPLE', emoji: '🍎', hint: 'Ah, ah, Apple!' },
  { letter: 'B', lower: 'b', phoneme: 'buh', word: 'BAT', emoji: '🦇', hint: 'Buh, buh, Bat!' },
  { letter: 'C', lower: 'c', phoneme: 'kuh', word: 'CAT', emoji: '🐱', hint: 'Kuh, kuh, Cat!' },
  { letter: 'D', lower: 'd', phoneme: 'duh', word: 'DOG', emoji: '🐶', hint: 'Duh, duh, Dog!' },
  { letter: 'E', lower: 'e', phoneme: 'eh', word: 'EARTH', emoji: '🌍', hint: 'Eh, eh, Earth!' },
  { letter: 'F', lower: 'f', phoneme: 'fuh', word: 'FIRE', emoji: '🔥', hint: 'Fuh, fuh, Fire!' },
  { letter: 'G', lower: 'g', phoneme: 'guh', word: 'GHOST', emoji: '👻', hint: 'Guh, guh, Ghost!' },
  { letter: 'H', lower: 'h', phoneme: 'huh', word: 'HAT', emoji: '🎩', hint: 'Huh, huh, Hat!' },
  { letter: 'I', lower: 'i', phoneme: 'ih', word: 'ICE', emoji: '🧊', hint: 'Ih, ih, Ice!' },
  { letter: 'J', lower: 'j', phoneme: 'juh', word: 'JACK', emoji: '🎃', hint: 'Juh, juh, Jack-o-lantern!' },
  { letter: 'K', lower: 'k', phoneme: 'kuh', word: 'KEY', emoji: '🔑', hint: 'Kuh, kuh, Key!' },
  { letter: 'L', lower: 'l', phoneme: 'luh', word: 'LION', emoji: '🦁', hint: 'Luh, luh, Lion!' },
  { letter: 'M', lower: 'm', phoneme: 'mmm', word: 'MOON', emoji: '🌙', hint: 'Mmm, mmm, Moon!' },
  { letter: 'N', lower: 'n', phoneme: 'nnn', word: 'NET', emoji: '🥅', hint: 'Nnn, nnn, Net!' },
  { letter: 'O', lower: 'o', phoneme: 'ah', word: 'OWL', emoji: '🦉', hint: 'Ah, ah, Owl!' },
  { letter: 'P', lower: 'p', phoneme: 'puh', word: 'PUMPKIN', emoji: '🎃', hint: 'Puh, puh, Pumpkin!' },
  { letter: 'Q', lower: 'q', phoneme: 'kwuh', word: 'QUEEN', emoji: '👑', hint: 'Kwuh, kwuh, Queen!' },
  { letter: 'R', lower: 'r', phoneme: 'rrr', word: 'ROCK', emoji: '🪨', hint: 'Rrr, rrr, Rock!' },
  { letter: 'S', lower: 's', phoneme: 'sss', word: 'SKULL', emoji: '💀', hint: 'Sss, sss, Skull!' },
  { letter: 'T', lower: 't', phoneme: 'tuh', word: 'TRUCK', emoji: '🚓', hint: 'Tuh, tuh, Truck!' },
  { letter: 'U', lower: 'u', phoneme: 'uh', word: 'UP', emoji: '⬆️', hint: 'Uh, uh, Up!' },
  { letter: 'V', lower: 'v', phoneme: 'vvv', word: 'VAN', emoji: '🚐', hint: 'Vvv, vvv, Van!' },
  { letter: 'W', lower: 'w', phoneme: 'wuh', word: 'WEB', emoji: '🕸️', hint: 'Wuh, wuh, Web!' },
  { letter: 'X', lower: 'x', phoneme: 'ks', word: 'XRAY', emoji: '🦴', hint: 'X, X-ray bones!' },
  { letter: 'Y', lower: 'y', phoneme: 'yuh', word: 'YAK', emoji: '🐃', hint: 'Yuh, yuh, Yak!' },
  { letter: 'Z', lower: 'z', phoneme: 'zzz', word: 'ZAP', emoji: '⚡', hint: 'Zzz, zzz, Zap!' }
];

export const LETTER_SOUNDS_MAP = Object.fromEntries(
  PHONICS_LETTERS.map((entry) => [entry.letter, entry])
);

export const SPELLING_WORDS = {
  1: [
    { word: 'BAT', emoji: '🦇', color: '#8b5cf6', clue: 'A spooky flying bat!' },
    { word: 'CAT', emoji: '🐱', color: '#f97316', clue: 'A black Halloween cat!' },
    { word: 'DOG', emoji: '🐶', color: '#3b82f6', clue: 'A loyal police dog!' },
    { word: 'COP', emoji: '👮', color: '#2563eb', clue: 'A brave police officer!' },
    { word: 'BOO', emoji: '👻', color: '#22c55e', clue: 'What a friendly ghost says!' },
    { word: 'HAT', emoji: '🎩', color: '#a855f7', clue: 'A pointy magic hat!' },
    { word: 'BUG', emoji: '🐛', color: '#84cc16', clue: 'A crawly creepy bug!' },
    { word: 'WEB', emoji: '🕸️', color: '#94a3b8', clue: 'A spider web!' },
    { word: 'SUN', emoji: '☀️', color: '#facc15', clue: 'Bright warm sun!' },
    { word: 'MAP', emoji: '🗺️', color: '#eab308', clue: 'A treasure map!' }
  ],
  2: [
    { word: 'BONE', emoji: '🦴', color: '#e2e8f0', clue: 'A skeleton bone!' },
    { word: 'MOON', emoji: '🌙', color: '#fde047', clue: 'Glowing Halloween moon!' },
    { word: 'STAR', emoji: '⭐', color: '#fbbf24', clue: 'A shiny police star!' },
    { word: 'ROCK', emoji: '🪨', color: '#64748b', clue: 'An earthbender rock!' },
    { word: 'FIRE', emoji: '🔥', color: '#ef4444', clue: 'A firebender flame!' },
    { word: 'WIND', emoji: '💨', color: '#38bdf8', clue: 'Swirling airbender wind!' },
    { word: 'FROG', emoji: '🐸', color: '#22c55e', clue: 'A bouncy green frog!' },
    { word: 'MASK', emoji: '🎭', color: '#a855f7', clue: 'A spooky costume mask!' },
    { word: 'FOX', emoji: '🦊', color: '#fb923c', clue: 'A sneaky orange fox!' },
    { word: 'OWL', emoji: '🦉', color: '#c084fc', clue: 'A night owl!' }
  ],
  3: [
    { word: 'GHOST', emoji: '👻', color: '#22d3ee', clue: 'A floating friendly ghost!' },
    { word: 'SKULL', emoji: '💀', color: '#e2e8f0', clue: 'A smiling skeleton skull!' },
    { word: 'SIREN', emoji: '🚨', color: '#ef4444', clue: 'Police car flashing siren!' },
    { word: 'METAL', emoji: '⚙️', color: '#94a3b8', clue: 'Shiny metalbender steel!' },
    { word: 'WATER', emoji: '💧', color: '#0ea5e9', clue: 'A splash of waterbending!' },
    { word: 'BADGE', emoji: '🛡️', color: '#f59e0b', clue: 'Golden police badge!' },
    { word: 'EARTH', emoji: '🌍', color: '#10b981', clue: 'Strong earthbending ground!' },
    { word: 'CANDY', emoji: '🍬', color: '#ec4899', clue: 'Sweet Halloween candy!' }
  ]
};

export const RHYME_FAMILIES = [
  {
    family: 'AT',
    words: [
      { word: 'CAT', emoji: '🐱' },
      { word: 'BAT', emoji: '🦇' },
      { word: 'HAT', emoji: '🎩' },
      { word: 'RAT', emoji: '🐀' }
    ]
  },
  {
    family: 'OG',
    words: [
      { word: 'DOG', emoji: '🐶' },
      { word: 'FROG', emoji: '🐸' },
      { word: 'LOG', emoji: '🪵' }
    ]
  },
  {
    family: 'OP',
    words: [
      { word: 'COP', emoji: '👮' },
      { word: 'MOP', emoji: '🧹' },
      { word: 'TOP', emoji: '🪀' }
    ]
  },
  {
    family: 'UG',
    words: [
      { word: 'BUG', emoji: '🐛' },
      { word: 'MUG', emoji: '☕' },
      { word: 'RUG', emoji: '🧶' }
    ]
  },
  {
    family: 'OCK',
    words: [
      { word: 'ROCK', emoji: '🪨' },
      { word: 'LOCK', emoji: '🔒' },
      { word: 'SOCK', emoji: '🧦' }
    ]
  },
  {
    family: 'UN',
    words: [
      { word: 'SUN', emoji: '☀️' },
      { word: 'RUN', emoji: '🏃' },
      { word: 'BUN', emoji: '🍔' }
    ]
  },
  {
    family: 'OO',
    words: [
      { word: 'BOO', emoji: '👻' },
      { word: 'ZOO', emoji: '🦁' },
      { word: 'MOO', emoji: '🐮' }
    ]
  }
];

export const MAGIC_E_PAIRS = [
  {
    base: 'CAP',
    baseEmoji: '🧢',
    magic: 'CAPE',
    magicEmoji: '🦸',
    vowel: 'A',
    rule: 'Magic E makes A say its name! Cap turns into Cape!'
  },
  {
    base: 'KIT',
    baseEmoji: '🧰',
    magic: 'KITE',
    magicEmoji: '🪁',
    vowel: 'I',
    rule: 'Magic E makes I say its name! Kit turns into Kite!'
  },
  {
    base: 'TAP',
    baseEmoji: '🚰',
    magic: 'TAPE',
    magicEmoji: '📼',
    vowel: 'A',
    rule: 'Magic E makes A say its name! Tap turns into Tape!'
  },
  {
    base: 'CUB',
    baseEmoji: '🐻',
    magic: 'CUBE',
    magicEmoji: '🧊',
    vowel: 'U',
    rule: 'Magic E makes U say its name! Cub turns into Cube!'
  },
  {
    base: 'PIN',
    baseEmoji: '📌',
    magic: 'PINE',
    magicEmoji: '🌲',
    vowel: 'I',
    rule: 'Magic E makes I say its name! Pin turns into Pine tree!'
  },
  {
    base: 'CAN',
    baseEmoji: '🥫',
    magic: 'CANE',
    magicEmoji: '🍬',
    vowel: 'A',
    rule: 'Magic E makes A say its name! Can turns into Candy Cane!'
  },
  {
    base: 'HOP',
    baseEmoji: '🐰',
    magic: 'HOPE',
    magicEmoji: '🌟',
    vowel: 'O',
    rule: 'Magic E makes O say its name! Hop turns into Hope!'
  },
  {
    base: 'TUB',
    baseEmoji: '🛁',
    magic: 'TUBE',
    magicEmoji: '🧪',
    vowel: 'U',
    rule: 'Magic E makes U say its name! Tub turns into Tube!'
  }
];

export const ENGLISH_SOUND_RULES = [
  {
    team: 'SH',
    spokenRule: 'S and H together say Shhh!',
    word: 'SHARK',
    blank: '__ARK',
    emoji: '🦈',
    decoys: ['CH', 'TH', 'OO']
  },
  {
    team: 'CH',
    spokenRule: 'C and H together say Chuh!',
    word: 'CHEESE',
    blank: '__EESE',
    emoji: '🧀',
    decoys: ['SH', 'TH', 'EE']
  },
  {
    team: 'TH',
    spokenRule: 'T and H together say Thhh!',
    word: 'THUMB',
    blank: '__UMB',
    emoji: '👍',
    decoys: ['SH', 'CH', 'AR']
  },
  {
    team: 'OO',
    spokenRule: 'Double O says Oooo!',
    word: 'MOON',
    blank: 'M__N',
    emoji: '🌙',
    decoys: ['EE', 'AR', 'SH']
  },
  {
    team: 'EE',
    spokenRule: 'Double E says Eeee!',
    word: 'TREE',
    blank: 'TR__',
    emoji: '🎄',
    decoys: ['OO', 'CH', 'TH']
  },
  {
    team: 'AR',
    spokenRule: 'A and R together say Arrr like a pirate!',
    word: 'STAR',
    blank: 'ST__',
    emoji: '⭐',
    decoys: ['OO', 'EE', 'SH']
  },
  {
    team: 'CK',
    spokenRule: 'C and K together say Kuh at the end!',
    word: 'SOCK',
    blank: 'SO__',
    emoji: '🧦',
    decoys: ['SH', 'TH', 'EE']
  }
];

export const HANGMAN_WINTER_WORDS = {
  1: [
    { word: 'ICE', emoji: '🧊', clue: 'Frozen cold water!' },
    { word: 'ELF', emoji: '🧝', clue: 'Santa helper!' },
    { word: 'HAT', emoji: '🎩', clue: 'On top of the snowman!' },
    { word: 'RED', emoji: '🔴', clue: 'Color of Rudolph nose!' },
    { word: 'CUP', emoji: '☕', clue: 'Holds warm hot chocolate!' },
    { word: 'JOY', emoji: '🎄', clue: 'Happy holiday feeling!' }
  ],
  2: [
    { word: 'SNOW', emoji: '❄️', clue: 'Cold white flakes falling down!' },
    { word: 'TREE', emoji: '🎄', clue: 'Has shiny Christmas lights!' },
    { word: 'STAR', emoji: '⭐', clue: 'Shines on top of the tree!' },
    { word: 'GIFT', emoji: '🎁', clue: 'Wrapped present with a bow!' },
    { word: 'BELL', emoji: '🔔', clue: 'Goes jingle jingle!' },
    { word: 'CAKE', emoji: '🎂', clue: 'Sweet holiday treat!' }
  ],
  3: [
    { word: 'SANTA', emoji: '🎅', clue: 'Brings presents in a sleigh!' },
    { word: 'COCOA', emoji: '☕', clue: 'Warm chocolate drink with marshmallows!' },
    { word: 'FROST', emoji: '🥶', clue: 'Icy chill on the window!' },
    { word: 'CANDY', emoji: '🍬', clue: 'Sweet peppermint cane!' },
    { word: 'LIGHT', emoji: '💡', clue: 'Glows bright on the tree!' }
  ]
};

export const COLOR_ITEMS = [
  { name: 'RED', hex: 0xef4444, css: '#ef4444', emoji: '🔴' },
  { name: 'BLUE', hex: 0x3b82f6, css: '#3b82f6', emoji: '🔵' },
  { name: 'GREEN', hex: 0x22c55e, css: '#22c55e', emoji: '🟢' },
  { name: 'YELLOW', hex: 0xfacc15, css: '#eab308', emoji: '🟡' },
  { name: 'ORANGE', hex: 0xf97316, css: '#f97316', emoji: '🟠' },
  { name: 'PURPLE', hex: 0xa855f7, css: '#a855f7', emoji: '🟣' },
  { name: 'PINK', hex: 0xec4899, css: '#ec4899', emoji: '🩷' },
  { name: 'WHITE', hex: 0xf8fafc, css: '#64748b', emoji: '⚪' }
];

export const COLOR_MIXES = [
  { a: 'RED', aEmoji: '🔴', b: 'YELLOW', bEmoji: '🟡', result: 'ORANGE', resultEmoji: '🟠' },
  { a: 'BLUE', aEmoji: '🔵', b: 'YELLOW', bEmoji: '🟡', result: 'GREEN', resultEmoji: '🟢' },
  { a: 'RED', aEmoji: '🔴', b: 'BLUE', bEmoji: '🔵', result: 'PURPLE', resultEmoji: '🟣' },
  { a: 'RED', aEmoji: '🔴', b: 'WHITE', bEmoji: '⚪', result: 'PINK', resultEmoji: '🩷' }
];

export const SHAPE_ITEMS = [
  { id: 'circle', name: 'CIRCLE', level: 1, emoji: '⚪', sidesHint: 'Round with no corners!' },
  { id: 'triangle', name: 'TRIANGLE', level: 1, emoji: '🔺', sidesHint: 'Three pointy sides!' },
  { id: 'square', name: 'SQUARE', level: 1, emoji: '🟦', sidesHint: 'Four equal sides!' },
  { id: 'star', name: 'STAR', level: 1, emoji: '⭐', sidesHint: 'Shiny five-point star!' },
  { id: 'rectangle', name: 'RECTANGLE', level: 1, emoji: '▬', sidesHint: 'Two long sides and two short sides!' },
  { id: 'diamond', name: 'DIAMOND', level: 2, emoji: '🔷', sidesHint: 'Sparkly tilted diamond!' },
  { id: 'hexagon', name: 'HEXAGON', level: 2, emoji: '⬡', sidesHint: 'Six straight sides!' },
  { id: 'cube', name: 'CUBE', level: 2, emoji: '🧊', sidesHint: '3D box shape with 6 square faces!' },
  { id: 'sphere', name: 'SPHERE', level: 2, emoji: '⚽', sidesHint: '3D round ball shape!' },
  { id: 'cone', name: 'CONE', level: 3, emoji: '🍦', sidesHint: '3D party hat or ice cream cone!' },
  { id: 'cylinder', name: 'CYLINDER', level: 3, emoji: '🥫', sidesHint: '3D cocoa mug or soup can shape!' },
  { id: 'pyramid', name: 'PYRAMID', level: 3, emoji: '⛺', sidesHint: '3D pointy triangle sides!' }
];

export const SENTENCE_CHALLENGES = {
  1: [
    {
      words: ['THE', 'CAT', 'SAT'],
      emoji: '🐱',
      decoys: [{ label: '🐶 DOG', emoji: '🐶' }, { label: '🦇 BAT', emoji: '🦇' }],
      sceneLabel: '🐱 CAT'
    },
    {
      words: ['A', 'RED', 'HAT'],
      emoji: '🎩',
      decoys: [{ label: '🔵 BLUE CUP', emoji: '☕' }, { label: '🟢 FROG', emoji: '🐸' }],
      sceneLabel: '🎩 RED HAT'
    },
    {
      words: ['THE', 'DOG', 'RAN'],
      emoji: '🐶',
      decoys: [{ label: '🐱 CAT', emoji: '🐱' }, { label: '⛄ SNOWMAN', emoji: '⛄' }],
      sceneLabel: '🐶 DOG RAN'
    },
    {
      words: ['BIG', 'BLUE', 'CUP'],
      emoji: '☕',
      decoys: [{ label: '🎃 PUMPKIN', emoji: '🎃' }, { label: '🚓 COP CAR', emoji: '🚓' }],
      sceneLabel: '☕ BLUE CUP'
    }
  ],
  2: [
    {
      words: ['THE', 'COP', 'CAN', 'RUN'],
      emoji: '🚓',
      decoys: [{ label: '👻 GHOST SLEEPS', emoji: '👻' }, { label: '🐸 FROG SWIMS', emoji: '🐸' }],
      sceneLabel: '🚓 COP RUNS'
    },
    {
      words: ['A', 'BAT', 'FLEW', 'UP'],
      emoji: '🦇',
      decoys: [{ label: '🐶 DOG SAT', emoji: '🐶' }, { label: '☃️ SNOWMAN', emoji: '⛄' }],
      sceneLabel: '🦇 BAT FLEW'
    },
    {
      words: ['MY', 'DOG', 'HAS', 'BONES'],
      emoji: '🦴',
      decoys: [{ label: '🐱 CAT & MILK', emoji: '🐱' }, { label: '🎄 TREE STAR', emoji: '🎄' }],
      sceneLabel: '🐶 + 🦴'
    },
    {
      words: ['TOPH', 'CAN', 'BEND', 'ROCK'],
      emoji: '🪨',
      decoys: [{ label: '🔥 FIRE', emoji: '🔥' }, { label: '💧 WATER', emoji: '💧' }],
      sceneLabel: '🪨 EARTH/ROCK'
    }
  ],
  3: [
    {
      words: ['FIVE', 'GHOSTS', 'HIDE', 'HERE'],
      emoji: '👻',
      decoys: [{ label: '🎃 TWO PUMPKINS', emoji: '🎃' }, { label: '🚓 POLICE CAR', emoji: '🚓' }],
      sceneLabel: '👻 5 GHOSTS'
    },
    {
      words: ['THE', 'SNOWMAN', 'LIKES', 'COCOA'],
      emoji: '⛄',
      decoys: [{ label: '💀 SKELETON', emoji: '💀' }, { label: '🦇 CAVE BAT', emoji: '🦇' }],
      sceneLabel: '⛄ + ☕'
    },
    {
      words: ['CHIEF', 'LIN', 'BENDS', 'METAL'],
      emoji: '⚙️',
      decoys: [{ label: '🥬 CABBAGES', emoji: '🥬' }, { label: '🍬 CANDY CANE', emoji: '🍬' }],
      sceneLabel: '⚙️ + 🚓'
    },
    {
      words: ['A', 'GREEN', 'FROG', 'JUMPED'],
      emoji: '🐸',
      decoys: [{ label: '🦊 RED FOX', emoji: '🦊' }, { label: '🦉 NIGHT OWL', emoji: '🦉' }],
      sceneLabel: '🐸 JUMPING FROG'
    }
  ]
};

export const COMPOUND_WORDS = [
  { a: 'SNOW', b: 'MAN', full: 'SNOWMAN', emoji: '⛄', clue: 'Frozen friend built in winter!' },
  { a: 'CUP', b: 'CAKE', full: 'CUPCAKE', emoji: '🧁', clue: 'Sweet cake baked in a little cup!' },
  { a: 'STAR', b: 'FISH', full: 'STARFISH', emoji: '🌟', clue: 'Ocean animal shaped like a star!' },
  { a: 'FIRE', b: 'FLY', full: 'FIREFLY', emoji: '✨', clue: 'Glowing bug at night!' },
  { a: 'RAIN', b: 'BOW', full: 'RAINBOW', emoji: '🌈', clue: 'Colorful arc in the sky!' },
  { a: 'SUN', b: 'GLASS', full: 'SUNGLASS', emoji: '🕶️', clue: 'Shades for bright sunshine!' },
  { a: 'TREE', b: 'HOUSE', full: 'TREEHOUSE', emoji: '🏡', clue: 'Cozy fort up in the branches!' },
  { a: 'PAN', b: 'CAKE', full: 'PANCAKE', emoji: '🥞', clue: 'Breakfast cake cooked in a pan!' }
];

export const CONSONANT_BLENDS = [
  { blend: 'ST', word: 'STAR', emoji: '⭐', decoys: ['CAT', 'DOG', 'SUN'] },
  { blend: 'TR', word: 'TREE', emoji: '🎄', decoys: ['BAT', 'HAT', 'PIG'] },
  { blend: 'FR', word: 'FROG', emoji: '🐸', decoys: ['MUG', 'FOX', 'BUG'] },
  { blend: 'SN', word: 'SNOW', emoji: '❄️', decoys: ['RED', 'BOX', 'WEB'] },
  { blend: 'BL', word: 'BLUE', emoji: '💙', decoys: ['PINK', 'GOLD', 'RED'] },
  { blend: 'SP', word: 'SPACE', emoji: '☄️', decoys: ['ROCK', 'MOON', 'MARS'] },
  { blend: 'SK', word: 'SKULL', emoji: '💀', decoys: ['BONE', 'GHOST', 'BAT'] },
  { blend: 'GR', word: 'GREEN', emoji: '🟢', decoys: ['BLUE', 'PINK', 'GOLD'] }
];

export const ALPHABLOCKS_WORDS = {
  1: [
    { word: 'CAT', emoji: '🐱', phonics: ['Kuh', 'Ah', 'Tuh'] },
    { word: 'DOG', emoji: '🐶', phonics: ['Duh', 'Ah', 'Guh'] },
    { word: 'SUN', emoji: '☀️', phonics: ['Sss', 'Uh', 'Nnn'] },
    { word: 'BAT', emoji: '🦇', phonics: ['Buh', 'Ah', 'Tuh'] },
    { word: 'HAT', emoji: '🎩', phonics: ['Huh', 'Ah', 'Tuh'] },
    { word: 'BUG', emoji: '🐛', phonics: ['Buh', 'Uh', 'Guh'] },
    { word: 'PIG', emoji: '🐷', phonics: ['Puh', 'Ih', 'Guh'] },
    { word: 'FOX', emoji: '🦊', phonics: ['Fuh', 'Ah', 'Ks'] },
    { word: 'MAP', emoji: '🗺️', phonics: ['Mmm', 'Ah', 'Puh'] },
    { word: 'RED', emoji: '🔴', phonics: ['Rrr', 'Eh', 'Duh'] }
  ],
  2: [
    { word: 'FROG', emoji: '🐸', phonics: ['Fuh', 'Rrr', 'Ah', 'Guh'] },
    { word: 'STAR', emoji: '⭐', phonics: ['Sss', 'Tuh', 'Ah', 'Rrr'] },
    { word: 'SNOW', emoji: '❄️', phonics: ['Sss', 'Nnn', 'Oh', 'Wuh'] },
    { word: 'TREE', emoji: '🎄', phonics: ['Tuh', 'Rrr', 'Ee', 'Ee'] },
    { word: 'MOON', emoji: '🌙', phonics: ['Mmm', 'Oo', 'Oo', 'Nnn'] },
    { word: 'BONE', emoji: '🦴', phonics: ['Buh', 'Oh', 'Nnn', 'E'] },
    { word: 'CAKE', emoji: '🍰', phonics: ['Kuh', 'Ay', 'Kuh', 'E'] },
    { word: 'KITE', emoji: '🪁', phonics: ['Kuh', 'Eye', 'Tuh', 'E'] }
  ],
  3: [
    { word: 'GHOST', emoji: '👻', phonics: ['Guh', 'Huh', 'Oh', 'Sss', 'Tuh'] },
    { word: 'TRAIN', emoji: '🚂', phonics: ['Tuh', 'Rrr', 'Ay', 'Nnn'] },
    { word: 'SHARK', emoji: '🦈', phonics: ['Shh', 'Ah', 'Rrr', 'Kuh'] },
    { word: 'PLANT', emoji: '🌱', phonics: ['Puh', 'Luh', 'Ah', 'Nnn', 'Tuh'] },
    { word: 'LIGHT', emoji: '💡', phonics: ['Luh', 'Eye', 'Tuh'] },
    { word: 'SMILE', emoji: '😊', phonics: ['Sss', 'Mmm', 'Eye', 'Luh', 'E'] }
  ]
};

export const ALPHABLOCKS_SWAP_FAMILIES = [
  {
    rime: 'AT',
    items: [
      { onset: 'C', word: 'CAT', emoji: '🐱' },
      { onset: 'B', word: 'BAT', emoji: '🦇' },
      { onset: 'H', word: 'HAT', emoji: '🎩' },
      { onset: 'R', word: 'RAT', emoji: '🐀' }
    ]
  },
  {
    rime: 'OG',
    items: [
      { onset: 'D', word: 'DOG', emoji: '🐶' },
      { onset: 'F', word: 'FROG', emoji: '🐸', extra: 'R' },
      { onset: 'L', word: 'LOG', emoji: '🪵' }
    ]
  },
  {
    rime: 'UN',
    items: [
      { onset: 'S', word: 'SUN', emoji: '☀️' },
      { onset: 'B', word: 'BUN', emoji: '🍔' },
      { onset: 'R', word: 'RUN', emoji: '🏃' }
    ]
  },
  {
    rime: 'IG',
    items: [
      { onset: 'P', word: 'PIG', emoji: '🐷' },
      { onset: 'W', word: 'WIG', emoji: '💇' },
      { onset: 'D', word: 'DIG', emoji: '⛏️' }
    ]
  },
  {
    rime: 'IP',
    items: [
      { onset: 'SH', word: 'SHIP', emoji: '🚢' },
      { onset: 'Z', word: 'ZIP', emoji: '🤐' },
      { onset: 'L', word: 'LIP', emoji: '👄' }
    ]
  },
  {
    rime: 'OP',
    items: [
      { onset: 'C', word: 'COP', emoji: '🚓' },
      { onset: 'M', word: 'MOP', emoji: '🧹' },
      { onset: 'ST', word: 'STOP', emoji: '🛑' }
    ]
  }
];

export const PRAISE_PHRASES = [
  'Awesome job!',
  'Super bending!',
  'Case closed, officer!',
  'Spooktacular!',
  'Ho ho hooray!',
  'Way to go!',
  'You nailed it!',
  'Skeleton high-five!',
  'Master level!'
];

export function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Generate `count` unique integer choices including `answer`, bounded in `[min, max]`. */
export function buildNumericChoices(answer, count = 4, min = 1, max = 999) {
  const options = new Set([answer]);
  for (const d of shuffle([-3, -2, -1, 1, 2, 3, 4])) {
    if (options.size >= count) break;
    options.add(Math.max(min, Math.min(max, answer + d)));
  }
  let step = 1;
  while (options.size < count && step <= 50) {
    if (answer + step <= max) options.add(answer + step);
    if (options.size < count && answer - step >= min) options.add(answer - step);
    step += 1;
  }
  return shuffle(Array.from(options));
}
