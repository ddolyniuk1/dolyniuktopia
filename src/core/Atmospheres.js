import * as THREE from 'three';

/**
 * Per-island atmosphere & weather definitions for Dolyniuktopia:
 * - Gradient skybox colors (zenith, horizon, nadir)
 * - Fog, lighting, sun/moon glow, aurora ribbons, star visibility
 * - Signature weather preset (snow, spooky wisps, rain, four elements, sparkles, jungle, stardust)
 */
export const ISLAND_ATMOSPHERES = {
  center: {
    id: 'center',
    label: 'Dolyniuktopia Plaza',
    weather: 'none',
    skyTop: 0x161233,
    skyHorizon: 0x2e236c,
    skyBottom: 0x0f0c26,
    fogColor: 0x251d59,
    fogDensity: 0.011,
    seaColor: 0x0f172a,
    seaEmissive: 0x1e1b4b,
    moonColor: 0xfef08a,
    sunColor: 0xfde047,
    sunStrength: 0.25,
    auroraColor: 0x818cf8,
    auroraStrength: 0.0,
    starOpacity: 0.55,
    hemiSky: 0x93c5fd,
    hemiGround: 0x312e81,
    hemiIntensity: 1.0,
    dirColor: 0xfffbeb,
    dirIntensity: 1.55,
    rimColor: 0xa78bfa,
    rimIntensity: 0.5,
    exposure: 1.12
  },
  christmas: {
    id: 'christmas',
    label: 'Winter Snow & Aurora',
    weather: 'snow',
    skyTop: 0x0c2954,
    skyHorizon: 0x5ca6d6,
    skyBottom: 0x286294,
    fogColor: 0x3b7fb5,
    fogDensity: 0.0135,
    seaColor: 0x245e91,
    seaEmissive: 0x1d4e78,
    moonColor: 0xf0f9ff,
    sunColor: 0xbae6fd,
    sunStrength: 0.48,
    auroraColor: 0x5eead4,
    auroraStrength: 0.72,
    starOpacity: 0.52,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x38bdf8,
    hemiIntensity: 1.18,
    dirColor: 0xf8fafc,
    dirIntensity: 1.65,
    rimColor: 0x7dd3fc,
    rimIntensity: 0.7,
    exposure: 1.15
  },
  spooky: {
    id: 'spooky',
    label: 'Haunted Emerald Mist',
    weather: 'spooky',
    skyTop: 0x0e061f,
    skyHorizon: 0x21473b,
    skyBottom: 0x0c151b,
    fogColor: 0x193832,
    fogDensity: 0.016,
    seaColor: 0x091916,
    seaEmissive: 0x123b2c,
    moonColor: 0xbef264,
    sunColor: 0x4ade80,
    sunStrength: 0.45,
    auroraColor: 0x4ade80,
    auroraStrength: 0.16,
    starOpacity: 0.65,
    hemiSky: 0x86efac,
    hemiGround: 0x2e1065,
    hemiIntensity: 0.92,
    dirColor: 0xd9f99d,
    dirIntensity: 1.38,
    rimColor: 0xc084fc,
    rimIntensity: 0.72,
    exposure: 1.1
  },
  police: {
    id: 'police',
    label: 'Midnight Cruiser Rain',
    weather: 'rain',
    skyTop: 0x061026,
    skyHorizon: 0x1d4085,
    skyBottom: 0x0b1630,
    fogColor: 0x153166,
    fogDensity: 0.014,
    seaColor: 0x08132b,
    seaEmissive: 0x172e66,
    moonColor: 0xcbd5e1,
    sunColor: 0x60a5fa,
    sunStrength: 0.28,
    auroraColor: 0x38bdf8,
    auroraStrength: 0.0,
    starOpacity: 0.3,
    hemiSky: 0x93c5fd,
    hemiGround: 0x1e293b,
    hemiIntensity: 0.98,
    dirColor: 0xe0f2fe,
    dirIntensity: 1.5,
    rimColor: 0x38bdf8,
    rimIntensity: 0.7,
    exposure: 1.12
  },
  avatar: {
    id: 'avatar',
    label: 'Republic City Spirit Sky',
    weather: 'none',
    skyTop: 0x092438,
    skyHorizon: 0x1d6a6b,
    skyBottom: 0x0b2538,
    fogColor: 0x165258,
    fogDensity: 0.0125,
    seaColor: 0x0a3240,
    seaEmissive: 0x0f5e63,
    moonColor: 0x99f6e4,
    sunColor: 0x2dd4bf,
    sunStrength: 0.45,
    auroraColor: 0x2dd4bf,
    auroraStrength: 0.38,
    starOpacity: 0.45,
    hemiSky: 0x5eead4,
    hemiGround: 0x134e4a,
    hemiIntensity: 1.08,
    dirColor: 0xfef3c7,
    dirIntensity: 1.56,
    rimColor: 0x34d399,
    rimIntensity: 0.7,
    exposure: 1.13
  },
  blocks: {
    id: 'blocks',
    label: 'Sunny Numberblocks Sky',
    weather: 'none',
    skyTop: 0x1d4ed8,
    skyHorizon: 0x7dd3fc,
    skyBottom: 0x2563eb,
    fogColor: 0x4b93f5,
    fogDensity: 0.009,
    seaColor: 0x1855b8,
    seaEmissive: 0x2563eb,
    moonColor: 0xfde047,
    sunColor: 0xfef08a,
    sunStrength: 0.85,
    auroraColor: 0x93c5fd,
    auroraStrength: 0.0,
    starOpacity: 0.0,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x1d4ed8,
    hemiIntensity: 1.24,
    dirColor: 0xfffbeb,
    dirIntensity: 1.72,
    rimColor: 0xfbbf24,
    rimIntensity: 0.48,
    exposure: 1.14
  },
  george: {
    id: 'george',
    label: 'Tropical Banana Breeze',
    weather: 'none',
    skyTop: 0x0d6b7d,
    skyHorizon: 0x389c6c,
    skyBottom: 0x14532d,
    fogColor: 0x237552,
    fogDensity: 0.011,
    seaColor: 0x0c544f,
    seaEmissive: 0x126658,
    moonColor: 0xfde047,
    sunColor: 0xfacc15,
    sunStrength: 0.82,
    auroraColor: 0xa3e635,
    auroraStrength: 0.0,
    starOpacity: 0.0,
    hemiSky: 0xd9f99d,
    hemiGround: 0x14532d,
    hemiIntensity: 1.18,
    dirColor: 0xfef9c3,
    dirIntensity: 1.7,
    rimColor: 0xfacc15,
    rimIntensity: 0.55,
    exposure: 1.14
  },
  physics: {
    id: 'physics',
    label: 'Physics & Shapes Workshop',
    weather: 'none',
    skyTop: 0x0f1f3d,
    skyHorizon: 0x1d5e7a,
    skyBottom: 0x0c1930,
    fogColor: 0x164461,
    fogDensity: 0.0105,
    seaColor: 0x0c2d48,
    seaEmissive: 0x164e63,
    moonColor: 0xfde047,
    sunColor: 0x38bdf8,
    sunStrength: 0.42,
    auroraColor: 0x38bdf8,
    auroraStrength: 0.0,
    starOpacity: 0.28,
    hemiSky: 0xbae6fd,
    hemiGround: 0x1e3a5f,
    hemiIntensity: 1.12,
    dirColor: 0xfffbeb,
    dirIntensity: 1.62,
    rimColor: 0x38bdf8,
    rimIntensity: 0.6,
    exposure: 1.14
  },
  hanukkah: {
    id: 'hanukkah',
    label: 'Festival of Lights Winter Sky',
    weather: 'snow',
    skyTop: 0x0b1f4b,
    skyHorizon: 0x2563eb,
    skyBottom: 0x172554,
    fogColor: 0x1e3a8a,
    fogDensity: 0.012,
    seaColor: 0x172554,
    seaEmissive: 0x1d4ed8,
    moonColor: 0xfef9c3,
    sunColor: 0xfde047,
    sunStrength: 0.52,
    auroraColor: 0x93c5fd,
    auroraStrength: 0.55,
    starOpacity: 0.68,
    hemiSky: 0xdbeafe,
    hemiGround: 0x1e3a8a,
    hemiIntensity: 1.16,
    dirColor: 0xfffbeb,
    dirIntensity: 1.66,
    rimColor: 0xfde047,
    rimIntensity: 0.72,
    exposure: 1.15
  },
  minecraft: {
    id: 'minecraft',
    label: 'Sunny Overworld Meadow',
    weather: 'none',
    skyTop: 0x2563eb,
    skyHorizon: 0x93c5fd,
    skyBottom: 0x38bdf8,
    fogColor: 0x7dd3fc,
    fogDensity: 0.0085,
    seaColor: 0x0284c7,
    seaEmissive: 0x0369a1,
    moonColor: 0xfef08a,
    sunColor: 0xfde047,
    sunStrength: 0.85,
    auroraColor: 0x86efac,
    auroraStrength: 0.0,
    starOpacity: 0.0,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x15803d,
    hemiIntensity: 1.24,
    dirColor: 0xfffbeb,
    dirIntensity: 1.72,
    rimColor: 0x4ade80,
    rimIntensity: 0.5,
    exposure: 1.14
  },
  circuit: {
    id: 'circuit',
    label: 'Circuit & Code Neon Lab',
    weather: 'none',
    skyTop: 0x041a24,
    skyHorizon: 0x0d5454,
    skyBottom: 0x062426,
    fogColor: 0x0a4042,
    fogDensity: 0.0105,
    seaColor: 0x052c36,
    seaEmissive: 0x0a4d4c,
    moonColor: 0xa7f3d0,
    sunColor: 0x34d399,
    sunStrength: 0.42,
    auroraColor: 0x34d399,
    auroraStrength: 0.34,
    starOpacity: 0.46,
    hemiSky: 0xa7f3d0,
    hemiGround: 0x064e3b,
    hemiIntensity: 1.16,
    dirColor: 0xfef9c3,
    dirIntensity: 1.62,
    rimColor: 0x38bdf8,
    rimIntensity: 0.65,
    exposure: 1.14
  },
  legoland: {
    id: 'legoland',
    label: 'Sunny Brick Kingdom',
    weather: 'bricks',
    skyTop: 0x0284c7,
    skyHorizon: 0x93c5fd,
    skyBottom: 0x1d4ed8,
    fogColor: 0x60a5fa,
    fogDensity: 0.0095,
    seaColor: 0x0369a1,
    seaEmissive: 0x0284c7,
    moonColor: 0xfde047,
    sunColor: 0xfef08a,
    sunStrength: 0.92,
    auroraColor: 0xfacc15,
    auroraStrength: 0.0,
    starOpacity: 0.05,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x15803d,
    hemiIntensity: 1.24,
    dirColor: 0xfffbeb,
    dirIntensity: 1.72,
    rimColor: 0xef4444,
    rimIntensity: 0.56,
    exposure: 1.14
  },
  mickey: {
    id: 'mickey',
    label: 'Clubhouse Sunny Meadow',
    weather: 'bubbles',
    skyTop: 0x0369a1,
    skyHorizon: 0x7dd3fc,
    skyBottom: 0x16a34a,
    fogColor: 0x38bdf8,
    fogDensity: 0.01,
    seaColor: 0x0284c7,
    seaEmissive: 0x0ea5e9,
    moonColor: 0xfde047,
    sunColor: 0xfacc15,
    sunStrength: 0.9,
    auroraColor: 0xfef08a,
    auroraStrength: 0.14,
    starOpacity: 0.08,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x166534,
    hemiIntensity: 1.22,
    dirColor: 0xfffbeb,
    dirIntensity: 1.7,
    rimColor: 0xf87171,
    rimIntensity: 0.58,
    exposure: 1.14
  },
  arcade: {
    id: 'arcade',
    label: 'Neon Retro Synthwave',
    weather: 'neon',
    skyTop: 0x0c0324,
    skyHorizon: 0x581c87,
    skyBottom: 0x1e1b4b,
    fogColor: 0x2e1065,
    fogDensity: 0.0135,
    seaColor: 0x090420,
    seaEmissive: 0x3b0764,
    moonColor: 0xf472b6,
    sunColor: 0x22d3ee,
    sunStrength: 0.65,
    auroraColor: 0xec4899,
    auroraStrength: 0.82,
    starOpacity: 0.92,
    hemiSky: 0xc084fc,
    hemiGround: 0x0f172a,
    hemiIntensity: 0.98,
    dirColor: 0xe0f2fe,
    dirIntensity: 1.54,
    rimColor: 0x22d3ee,
    rimIntensity: 0.85,
    exposure: 1.14
  }
};

export function inferAtmosphereId(themes = []) {
  if (themes.includes('legoland') || themes.includes('lego')) return 'legoland';
  if (themes.includes('mickey') || themes.includes('clubhouse')) return 'mickey';
  if (themes.includes('arcade') || themes.includes('retro')) return 'arcade';
  if (themes.includes('minecraft') || themes.includes('voxel') || themes.includes('building') || themes.includes('redstone')) {
    return 'minecraft';
  }
  if (themes.includes('circuit') || themes.includes('coding') || themes.includes('programming')) return 'circuit';
  if (themes.includes('hanukkah') || themes.includes('menorah') || themes.includes('dreidel')) return 'hanukkah';
  if (themes.includes('physics') || themes.includes('puzzles')) return 'physics';
  if (themes.includes('christmas') || themes.includes('gingerbread') || themes.includes('hot-chocolate')) {
    return 'christmas';
  }
  if (themes.includes('george') || themes.includes('bananas')) return 'george';
  if (themes.includes('blocks') || themes.includes('numberblocks') || themes.includes('alphablocks')) {
    return 'blocks';
  }
  if (themes.includes('avatar') || themes.includes('metalbenders')) return 'avatar';
  if (themes.includes('police')) return 'police';
  if (themes.includes('halloween') || themes.includes('skeletons') || themes.includes('goosebumps')) {
    return 'spooky';
  }
  return 'center';
}

const _colorFields = [
  'skyTop',
  'skyHorizon',
  'skyBottom',
  'fogColor',
  'seaColor',
  'seaEmissive',
  'moonColor',
  'sunColor',
  'auroraColor',
  'hemiSky',
  'hemiGround',
  'dirColor',
  'rimColor'
];

const _scalarFields = [
  'fogDensity',
  'sunStrength',
  'auroraStrength',
  'starOpacity',
  'hemiIntensity',
  'dirIntensity',
  'rimIntensity',
  'exposure'
];

const _tmpColor = new THREE.Color();

/**
 * Blend multiple island atmospheres smoothly by weight.
 * @param {Array<{id: string, weight: number}>} weights
 */
export function blendAtmospheres(weights) {
  let total = 0;
  for (const item of weights) {
    if (ISLAND_ATMOSPHERES[item.id] && item.weight > 0) total += item.weight;
  }
  if (total <= 0) return { ...ISLAND_ATMOSPHERES.center };

  const accColors = {};
  for (const k of _colorFields) accColors[k] = { r: 0, g: 0, b: 0 };
  const accScalars = {};
  for (const k of _scalarFields) accScalars[k] = 0;

  let topId = 'center';
  let bestWeight = -1;

  for (const item of weights) {
    const def = ISLAND_ATMOSPHERES[item.id];
    if (!def || item.weight <= 0) continue;
    const w = item.weight / total;
    if (w > bestWeight) {
      bestWeight = w;
      topId = def.id;
    }
    for (const k of _colorFields) {
      _tmpColor.setHex(def[k]);
      accColors[k].r += _tmpColor.r * w;
      accColors[k].g += _tmpColor.g * w;
      accColors[k].b += _tmpColor.b * w;
    }
    for (const k of _scalarFields) {
      accScalars[k] += def[k] * w;
    }
  }

  const out = { id: topId, weather: ISLAND_ATMOSPHERES[topId].weather };
  for (const k of _colorFields) {
    _tmpColor.setRGB(accColors[k].r, accColors[k].g, accColors[k].b);
    out[k] = _tmpColor.getHex();
  }
  for (const k of _scalarFields) {
    out[k] = accScalars[k];
  }
  return out;
}

const WEATHER_SPECS = {
  snow: {
    sprite: 'snow',
    colors: [0xffffff, 0xe0f2fe, 0xbae6fd],
    size: 0.34,
    opacity: 0.68,
    vyMin: -1.7,
    vyMax: -0.95,
    vxBias: 0.28,
    swayAmp: 0.55,
    swayFreq: 1.1,
    yMin: 0.15,
    yMax: 13.5,
    orbit: false
  },
  rain: {
    sprite: 'rain',
    colors: [0x93c5fd, 0xbfdbfe, 0x60a5fa],
    size: 0.46,
    opacity: 0.52,
    vyMin: -10.0,
    vyMax: -7.5,
    vxBias: -1.1,
    swayAmp: 0.08,
    swayFreq: 2.0,
    yMin: 0.05,
    yMax: 14.0,
    orbit: false
  },
  spooky: {
    sprite: 'wisp',
    colors: [0x86efac, 0x4ade80, 0xd8b4fe],
    size: 0.36,
    opacity: 0.45,
    vyMin: 0.22,
    vyMax: 0.55,
    vxBias: 0.0,
    swayAmp: 0.55,
    swayFreq: 0.9,
    yMin: 0.4,
    yMax: 8.5,
    orbit: false
  },
  elements: {
    sprite: 'wisp',
    colors: [0x38bdf8, 0xf59e0b, 0x34d399, 0xf8fafc],
    size: 0.44,
    opacity: 0.85,
    vyMin: -0.25,
    vyMax: 0.55,
    vxBias: 0.0,
    swayAmp: 0.45,
    swayFreq: 1.8,
    yMin: 0.5,
    yMax: 10.5,
    orbit: true
  },
  sparkles: {
    sprite: 'wisp',
    colors: [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7],
    size: 0.44,
    opacity: 0.85,
    vyMin: 0.45,
    vyMax: 1.15,
    vxBias: 0.0,
    swayAmp: 0.8,
    swayFreq: 2.0,
    yMin: 0.35,
    yMax: 11.0,
    orbit: false
  },
  jungle: {
    sprite: 'leaf',
    colors: [0xfde047, 0x86efac, 0x4ade80, 0xfbbf24],
    size: 0.46,
    opacity: 0.84,
    vyMin: -0.9,
    vyMax: 0.45,
    vxBias: 0.35,
    swayAmp: 1.15,
    swayFreq: 1.4,
    yMin: 0.3,
    yMax: 11.5,
    orbit: false
  },
  stardust: {
    sprite: 'wisp',
    colors: [0xfde047, 0xe9d5ff, 0x93c5fd],
    size: 0.38,
    opacity: 0.7,
    vyMin: -0.35,
    vyMax: 0.35,
    vxBias: 0.0,
    swayAmp: 0.55,
    swayFreq: 1.1,
    yMin: 0.4,
    yMax: 10.5,
    orbit: false
  },
  bricks: {
    sprite: 'stud',
    colors: [0xef4444, 0xfacc15, 0x2563eb, 0x22c55e],
    size: 0.42,
    opacity: 0.78,
    vyMin: 0.35,
    vyMax: 0.85,
    vxBias: 0.1,
    swayAmp: 0.65,
    swayFreq: 1.4,
    yMin: 0.4,
    yMax: 11.2,
    orbit: false
  },
  bubbles: {
    sprite: 'bubble',
    colors: [0xef4444, 0xfde047, 0x38bdf8, 0xffffff],
    size: 0.46,
    opacity: 0.76,
    vyMin: 0.42,
    vyMax: 1.0,
    vxBias: 0.0,
    swayAmp: 0.62,
    swayFreq: 1.3,
    yMin: 0.4,
    yMax: 11.5,
    orbit: false
  },
  neon: {
    sprite: 'pixel',
    colors: [0x22d3ee, 0xec4899, 0xfacc15, 0xa855f7],
    size: 0.4,
    opacity: 0.78,
    vyMin: 0.5,
    vyMax: 1.25,
    vxBias: 0.0,
    swayAmp: 0.42,
    swayFreq: 2.0,
    yMin: 0.35,
    yMax: 11.5,
    orbit: false
  }
};

const _spriteCache = new Map();

function getWeatherSpriteTexture(kind) {
  if (_spriteCache.has(kind)) return _spriteCache.get(kind);

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 64, 64);

  if (kind === 'rain') {
    const grad = ctx.createLinearGradient(32, 4, 32, 60);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.85)');
    grad.addColorStop(0.85, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(35, 6);
    ctx.lineTo(29, 58);
    ctx.stroke();
  } else if (kind === 'leaf') {
    ctx.save();
    ctx.translate(32, 32);
    ctx.rotate(-0.45);
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.65, 'rgba(255,255,255,0.85)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (kind === 'snow') {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.88)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'stud') {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fillRect(10, 24, 44, 24);
    ctx.fillRect(16, 14, 12, 10);
    ctx.fillRect(36, 14, 12, 10);
  } else if (kind === 'pixel') {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fillRect(14, 14, 36, 36);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(8, 8, 48, 48);
  } else if (kind === 'bubble') {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(32, 32, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(24, 24, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Soft glowing wisp / star sparkle
    const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 28);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.82)');
    grad.addColorStop(0.65, 'rgba(255,255,255,0.28)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _spriteCache.set(kind, tex);
  return tex;
}

/**
 * Lightweight 3D weather particle emitter (Points + vertex colors + soft procedural sprites).
 * Supports both anchored island clouds and mobile camera-centered weather veils.
 */
export class WeatherEmitter {
  constructor({
    type = 'snow',
    count = 200,
    radius = 12,
    center = new THREE.Vector3(0, 0, 0),
    opacityScale = 1.0
  } = {}) {
    this.type = 'snow';
    this.count = count;
    this.radius = radius;
    this.center = center.clone();
    this.opacityScale = opacityScale;
    this.spec = WEATHER_SPECS.snow;

    this.positions = new Float32Array(count * 3);
    this.colors = new Float32Array(count * 3);
    this.seeds = new Float32Array(count * 4); // [vy, phase, radiusFactor, angle]

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    this.material = new THREE.PointsMaterial({
      size: 0.42,
      map: getWeatherSpriteTexture('snow'),
      vertexColors: true,
      transparent: true,
      opacity: 0.9 * opacityScale,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.raycast = () => {};

    this.setType(type);
  }

  setType(type) {
    if (!type || type === 'none') {
      this.type = 'none';
      this.points.visible = false;
      return;
    }
    const spec = WEATHER_SPECS[type] || WEATHER_SPECS.stardust;
    const changed = this.type !== type || !this._initialized;
    this.type = type;
    this.spec = spec;
    this._initialized = true;
    this.points.visible = this.opacityScale > 0.01;

    this.material.map = getWeatherSpriteTexture(spec.sprite);
    this.material.size = spec.size;
    this.material.blending = ['rain', 'snow', 'leaf', 'stud', 'bubble'].includes(spec.sprite)
      ? THREE.NormalBlending
      : THREE.AdditiveBlending;
    this.material.needsUpdate = true;

    if (!changed) return;

    const palette = spec.colors.map((hex) => new THREE.Color(hex));
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const i4 = i * 4;
      const angle = Math.random() * Math.PI * 2;
      const rFrac = Math.sqrt(Math.random());
      const dist = rFrac * this.radius;
      this.positions[i3] = Math.cos(angle) * dist;
      this.positions[i3 + 1] = spec.yMin + Math.random() * (spec.yMax - spec.yMin);
      this.positions[i3 + 2] = Math.sin(angle) * dist;

      const c = palette[i % palette.length];
      this.colors[i3] = c.r;
      this.colors[i3 + 1] = c.g;
      this.colors[i3 + 2] = c.b;

      this.seeds[i4] = spec.vyMin + Math.random() * (spec.vyMax - spec.vyMin);
      this.seeds[i4 + 1] = Math.random() * Math.PI * 2;
      this.seeds[i4 + 2] = rFrac;
      this.seeds[i4 + 3] = angle;
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
  }

  setOpacityScale(scale) {
    this.opacityScale = THREE.MathUtils.clamp(scale, 0, 1);
    this.material.opacity = this.spec.opacity * this.opacityScale;
    this.points.visible = this.type !== 'none' && this.opacityScale > 0.01;
  }

  setCenter(x, z) {
    this.center.set(x, 0, z);
    this.points.position.set(x, 0, z);
  }

  update(dt, elapsed) {
    if (!this.points.visible) return;

    const spec = this.spec;
    const pos = this.positions;
    const seeds = this.seeds;
    const rMax = this.radius;

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const i4 = i * 4;
      const vy = seeds[i4];
      const phase = seeds[i4 + 1];

      pos[i3 + 1] += vy * dt;

      if (spec.orbit) {
        seeds[i4 + 3] += dt * (0.45 + seeds[i4 + 2] * 0.35);
        const a = seeds[i4 + 3];
        const rad = (0.35 + seeds[i4 + 2] * 0.65) * rMax;
        pos[i3] = Math.cos(a) * rad;
        pos[i3 + 2] = Math.sin(a) * rad + Math.sin(elapsed * spec.swayFreq + phase) * 0.3;
      } else {
        pos[i3] += (spec.vxBias + Math.cos(elapsed * spec.swayFreq + phase) * spec.swayAmp) * dt;
        pos[i3 + 2] += Math.sin(elapsed * spec.swayFreq * 0.9 + phase) * spec.swayAmp * 0.7 * dt;
      }

      // Wrap vertically cleanly
      if (vy < 0 && pos[i3 + 1] < spec.yMin) {
        pos[i3 + 1] = spec.yMax;
        if (!spec.orbit) {
          const angle = Math.random() * Math.PI * 2;
          const dist = Math.sqrt(Math.random()) * rMax;
          pos[i3] = Math.cos(angle) * dist;
          pos[i3 + 2] = Math.sin(angle) * dist;
        }
      } else if (vy >= 0 && pos[i3 + 1] > spec.yMax) {
        pos[i3 + 1] = spec.yMin;
        if (!spec.orbit) {
          const angle = Math.random() * Math.PI * 2;
          const dist = Math.sqrt(Math.random()) * rMax;
          pos[i3] = Math.cos(angle) * dist;
          pos[i3 + 2] = Math.sin(angle) * dist;
        }
      }

      // Wrap horizontally back inside island cylinder if wind pushes particles past rim
      if (!spec.orbit) {
        const horiz = Math.hypot(pos[i3], pos[i3 + 2]);
        if (horiz > rMax) {
          pos[i3] *= -0.88;
          pos[i3 + 2] *= -0.88;
        }
      }
    }

    this.geometry.attributes.position.needsUpdate = true;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
