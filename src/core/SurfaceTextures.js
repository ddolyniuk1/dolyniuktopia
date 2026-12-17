import * as THREE from 'three';

/**
 * Lightweight, tablet-optimized procedural CanvasTexture generator & cache.
 * Generates crisp, tiled/radial storybook textures once on demand (256x256–512x512)
 * so islands, minigame stages, bridges, station pads, stars, and shadows look rich
 * and tactile with ZERO extra draw calls and minimal GPU memory!
 */

const _cache = new Map();

function makeCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d'), size };
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, wrap = false, srgb = true, anisotropy = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = anisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic fast pseudo-random for crisp consistent procedural textures. */
function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Returns a cached radial top-surface CanvasTexture for a Hub island or Minigame stage.
 * Designed to be multiplied by `material.color` (neutral white/light-tinted patterns
 * preserve every game's exact `topColor` palette while adding rich surface detail!).
 */
export function getPlatformSurfaceTexture(themeStyle = 'stage') {
  const key = `plat:${themeStyle || 'stage'}`;
  if (_cache.has(key)) return _cache.get(key);

  const { canvas, ctx, size: S } = makeCanvas(512);
  const cx = S * 0.5;
  const cy = S * 0.5;
  const R = S * 0.5;

  // Base bright neutral canvas so THREE material.color tints cleanly without muddying!
  ctx.fillStyle = '#e5ebf5';
  ctx.fillRect(0, 0, S, S);

  if (themeStyle === 'center') {
    // Royal starlight mosaic plaza with sunburst paving & subtle gold inlay lines
    const g = ctx.createRadialGradient(cx, cy, S * 0.04, cx, cy, R);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#dde4f7');
    g.addColorStop(0.88, '#b8c3e6');
    g.addColorStop(1, '#8c99c4');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    // Sunburst stone joints
    ctx.strokeStyle = 'rgba(20, 25, 58, 0.22)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * 0.2, cy + Math.sin(a) * R * 0.2);
      ctx.lineTo(cx + Math.cos(a) * R * 0.96, cy + Math.sin(a) * R * 0.96);
      ctx.stroke();
    }
    // Concentric plaza stone rings + warm gold trim ring
    for (const frac of [0.22, 0.44, 0.68, 0.86]) {
      ctx.beginPath();
      ctx.arc(cx, cy, R * frac, 0, Math.PI * 2);
      ctx.strokeStyle = frac === 0.68 ? 'rgba(255, 224, 130, 0.42)' : 'rgba(20, 25, 58, 0.2)';
      ctx.lineWidth = frac === 0.68 ? 5 : 3;
      ctx.stroke();
    }
    // Twinkling inlaid terrazzo star flecks
    for (let i = 0; i < 90; i++) {
      const a = hash2(i, 1) * Math.PI * 2;
      const d = (0.15 + hash2(i, 2) * 0.78) * R;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 245, 190, 0.42)' : 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2 + hash2(i, 3) * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (themeStyle === 'spooky') {
    // Mossy haunted flagstones with subtle eerie cracks & faint ghostly rune circle
    const g = ctx.createRadialGradient(cx, cy, S * 0.08, cx, cy, R);
    g.addColorStop(0, '#eef2ff');
    g.addColorStop(0.65, '#cfd4ea');
    g.addColorStop(1, '#8c8fae');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    // Cobblestone tile grid with slight variation
    const tile = 48;
    for (let y = 0; y < S; y += tile) {
      const rowOff = (Math.floor(y / tile) % 2) * (tile * 0.5);
      for (let x = -tile; x < S + tile; x += tile) {
        const v = hash2(x, y);
        ctx.fillStyle = v > 0.6 ? 'rgba(255,255,255,0.12)' : v < 0.3 ? 'rgba(15,10,35,0.18)' : 'rgba(120,255,170,0.06)';
        ctx.fillRect(x + rowOff + 2, y + 2, tile - 4, tile - 4);
        ctx.strokeStyle = 'rgba(10, 5, 28, 0.28)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x + rowOff + 1, y + 1, tile - 2, tile - 2);
      }
    }
    // Faint glowing emerald spooky circle
    ctx.strokeStyle = 'rgba(134, 239, 172, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.62, 0, Math.PI * 2);
    ctx.stroke();
  } else if (themeStyle === 'christmas' || themeStyle === 'hanukkah') {
    // Sparkling winter snowdrifts with soft ice highlights & delicate frost rings
    const g = ctx.createRadialGradient(cx, cy, S * 0.05, cx, cy, R);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.62, '#eef6ff');
    g.addColorStop(0.9, '#cfe4fa');
    g.addColorStop(1, '#a8c8ec');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    // Soft sculpted snowdrift mounds
    for (let i = 0; i < 18; i++) {
      const a = hash2(i, 7) * Math.PI * 2;
      const d = hash2(i, 8) * R * 0.72;
      const sx = cx + Math.cos(a) * d;
      const sy = cy + Math.sin(a) * d;
      const sr = 28 + hash2(i, 9) * 58;
      const sg = ctx.createRadialGradient(sx - sr * 0.2, sy - sr * 0.2, 4, sx, sy, sr);
      sg.addColorStop(0, 'rgba(255, 255, 255, 0.62)');
      sg.addColorStop(0.6, 'rgba(186, 224, 255, 0.16)');
      sg.addColorStop(1, 'rgba(186, 224, 255, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crisp crystalline snow glints
    for (let i = 0; i < 110; i++) {
      const a = hash2(i, 11) * Math.PI * 2;
      const d = Math.sqrt(hash2(i, 12)) * R * 0.92;
      const gx = cx + Math.cos(a) * d;
      const gy = cy + Math.sin(a) * d;
      ctx.fillStyle = i % 4 === 0 ? 'rgba(186, 230, 253, 0.75)' : 'rgba(255, 255, 255, 0.9)';
      ctx.fillRect(gx - 1.5, gy - 1.5, 3, 3);
    }
  } else if (themeStyle === 'police') {
    // Sleek station courtyard asphalt with crisp lane markings & subtle pebble grain
    const g = ctx.createRadialGradient(cx, cy, S * 0.06, cx, cy, R);
    g.addColorStop(0, '#eef2f6');
    g.addColorStop(0.7, '#d3dce8');
    g.addColorStop(1, '#9fb0c7');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    // Asphalt micro-speckle
    for (let i = 0; i < 240; i++) {
      const x = hash2(i, 21) * S;
      const y = hash2(i, 22) * S;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.16)';
      ctx.fillRect(x, y, 3, 3);
    }
    // Dashed cruiser roundabout ring
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
    ctx.lineWidth = 6;
    ctx.setLineDash([18, 16]);
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.64, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (themeStyle === 'avatar') {
    // Republic City carved jade courtyard tiles with golden lotus rings
    const g = ctx.createRadialGradient(cx, cy, S * 0.05, cx, cy, R);
    g.addColorStop(0, '#f4fffd');
    g.addColorStop(0.6, '#d6ece9');
    g.addColorStop(1, '#9abdb8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    ctx.strokeStyle = 'rgba(10, 45, 50, 0.2)';
    ctx.lineWidth = 3;
    for (const frac of [0.24, 0.48, 0.72, 0.9]) {
      ctx.beginPath();
      ctx.arc(cx, cy, R * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * 0.24, cy + Math.sin(a) * R * 0.24);
      ctx.lineTo(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9);
      ctx.stroke();
    }
    // Golden filigree inner ring
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.48)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.48, 0, Math.PI * 2);
    ctx.stroke();
  } else if (themeStyle === 'blocks') {
    // Playful Numberblocks grid mat with cheerful checkerboard tiles
    const cell = 42;
    for (let y = 0; y < S; y += cell) {
      for (let x = 0; x < S; x += cell) {
        const alt = ((Math.floor(x / cell) + Math.floor(y / cell)) % 2) === 0;
        ctx.fillStyle = alt ? '#f5f8ff' : '#dce6fa';
        ctx.fillRect(x, y, cell, cell);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
      }
    }
  } else if (themeStyle === 'george' || themeStyle === 'mickey') {
    // Lush sunlit storybook meadow grass with soft blades, sunlit patches & clover dots
    const g = ctx.createRadialGradient(cx, cy, S * 0.06, cx, cy, R);
    g.addColorStop(0, '#f4ffe8');
    g.addColorStop(0.65, '#daf5c4');
    g.addColorStop(1, '#a9d690');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    for (let i = 0; i < 24; i++) {
      const a = hash2(i, 31) * Math.PI * 2;
      const d = hash2(i, 32) * R * 0.78;
      const gx = cx + Math.cos(a) * d;
      const gy = cy + Math.sin(a) * d;
      const gr = 24 + hash2(i, 33) * 44;
      const pg = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
      pg.addColorStop(0, i % 2 === 0 ? 'rgba(254, 249, 195, 0.34)' : 'rgba(20, 83, 45, 0.14)');
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Delicate grass tuft strokes & tiny wildflowers
    for (let i = 0; i < 120; i++) {
      const x = hash2(i, 35) * S;
      const y = hash2(i, 36) * S;
      ctx.fillStyle = i % 9 === 0 ? 'rgba(254, 240, 138, 0.65)' : 'rgba(22, 101, 52, 0.18)';
      ctx.beginPath();
      ctx.arc(x, y, i % 9 === 0 ? 3.2 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (themeStyle === 'legoland') {
    // Iconic LEGO baseplate with crisp repeating circular brick studs!
    ctx.fillStyle = '#eef7ee';
    ctx.fillRect(0, 0, S, S);
    const step = 32;
    for (let y = step * 0.5; y < S; y += step) {
      for (let x = step * 0.5; x < S; x += step) {
        // Subtle drop shadow under stud
        ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
        ctx.beginPath();
        ctx.arc(x + 2, y + 2.5, 9.5, 0, Math.PI * 2);
        ctx.fill();
        // Stud cap with top specular highlight
        const sg = ctx.createRadialGradient(x - 3, y - 3, 1.5, x, y, 9.5);
        sg.addColorStop(0, '#ffffff');
        sg.addColorStop(0.65, '#e3f2e3');
        sg.addColorStop(1, '#bdd6bd');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(x, y, 9.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (themeStyle === 'minecraft') {
    // Crisp Minecraft pixel-art grass/meadow mosaic
    const px = 32;
    for (let y = 0; y < S; y += px) {
      for (let x = 0; x < S; x += px) {
        const h = hash2(x, y);
        ctx.fillStyle = h > 0.72 ? '#f4fff0' : h > 0.35 ? '#dff2d8' : '#c2e0b8';
        ctx.fillRect(x, y, px, px);
        ctx.strokeStyle = 'rgba(20, 60, 20, 0.08)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, px, px);
      }
    }
  } else if (themeStyle === 'circuit') {
    // Emerald PCB surface with clean golden traces & via rings
    const g = ctx.createRadialGradient(cx, cy, S * 0.05, cx, cy, R);
    g.addColorStop(0, '#ebfff6');
    g.addColorStop(0.7, '#c7ebd9');
    g.addColorStop(1, '#8fc4ab');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
    ctx.lineWidth = 3;
    const step = 48;
    for (let i = 0; i < S; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, S);
      ctx.moveTo(0, i);
      ctx.lineTo(S, i);
      ctx.stroke();
    }
    for (let y = step; y < S; y += step * 2) {
      for (let x = step; x < S; x += step * 2) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(6, 78, 59, 0.5)';
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (themeStyle === 'arcade') {
    // Retro synthwave neon floor grid with glowing cyan/magenta intersections
    const g = ctx.createRadialGradient(cx, cy, S * 0.06, cx, cy, R);
    g.addColorStop(0, '#ece8ff');
    g.addColorStop(0.7, '#cac3f0');
    g.addColorStop(1, '#9288c9');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    const step = 42;
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i <= S; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, S);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(S, i);
      ctx.stroke();
    }
    // Glowing neon magenta outer ring
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.52)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.78, 0, Math.PI * 2);
    ctx.stroke();
  } else if (themeStyle === 'physics') {
    // Drafting studio blueprint radial compass arcs + clean workshop dots
    const g = ctx.createRadialGradient(cx, cy, S * 0.05, cx, cy, R);
    g.addColorStop(0, '#f2fbff');
    g.addColorStop(0.7, '#d1e9f5');
    g.addColorStop(1, '#9dc2d6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.lineWidth = 2.5;
    for (const frac of [0.28, 0.56, 0.82]) {
      ctx.beginPath();
      ctx.arc(cx, cy, R * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let y = 32; y < S; y += 32) {
      for (let x = 32; x < S; x += 32) {
        ctx.fillStyle = 'rgba(14, 116, 144, 0.24)';
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Universal storybook stage floor for all 41 minigames:
    // Soft radial studio spotlight falloff + subtle brushed radial rings + outer rim AO!
    const g = ctx.createRadialGradient(cx, cy, S * 0.04, cx, cy, R);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#e8eef8');
    g.addColorStop(0.84, '#c7d2e6');
    g.addColorStop(1, '#9aa8c4');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    // Fine subtle sparkle specks so stage floors feel rich, never flat plastic
    for (let i = 0; i < 65; i++) {
      const a = hash2(i, 51) * Math.PI * 2;
      const d = Math.sqrt(hash2(i, 52)) * R * 0.88;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.08)';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft radial edge ambient occlusion darkening on EVERY island/stage so rims look sculpted!
  const ao = ctx.createRadialGradient(cx, cy, R * 0.76, cx, cy, R);
  ao.addColorStop(0, 'rgba(0, 0, 0, 0)');
  ao.addColorStop(0.85, 'rgba(6, 12, 28, 0.12)');
  ao.addColorStop(1, 'rgba(6, 12, 28, 0.34)');
  ctx.fillStyle = ao;
  ctx.fillRect(0, 0, S, S);

  const tex = finalizeTexture(canvas, { anisotropy: 4 });
  _cache.set(key, tex);
  return tex;
}

/**
 * Returns a cached procedural texture for bridge decks (`wood`, `stone`, `neon`, `brick`, `asphalt`).
 */
export function getBridgeDeckTexture(kind = 'wood') {
  const key = `bridge:${kind}`;
  if (_cache.has(key)) return _cache.get(key);

  const { canvas, ctx, size: S } = makeCanvas(256);
  ctx.fillStyle = '#e8edf5';
  ctx.fillRect(0, 0, S, S);

  if (kind === 'wood') {
    // Warm plank boards with subtle woodgrain & iron bolt heads
    const plankH = 32;
    for (let y = 0; y < S; y += plankH) {
      const shade = 222 + Math.round(hash2(y, 3) * 26);
      ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
      ctx.fillRect(0, y, S, plankH - 3);
      ctx.fillStyle = 'rgba(20, 12, 5, 0.32)';
      ctx.fillRect(0, y + plankH - 3, S, 3);
      // Subtle grain streaks
      ctx.strokeStyle = 'rgba(60, 35, 15, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y + 10);
      ctx.bezierCurveTo(S * 0.33, y + 6, S * 0.66, y + 16, S, y + 11);
      ctx.stroke();
      // Edge nails
      ctx.fillStyle = 'rgba(30, 20, 10, 0.35)';
      ctx.beginPath();
      ctx.arc(18, y + plankH * 0.5, 3, 0, Math.PI * 2);
      ctx.arc(S - 18, y + plankH * 0.5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'stone') {
    const rowH = 32;
    for (let y = 0; y < S; y += rowH) {
      const off = (Math.floor(y / rowH) % 2) * 32;
      for (let x = -64; x < S + 64; x += 64) {
        const v = 216 + Math.round(hash2(x, y) * 30);
        ctx.fillStyle = `rgb(${v}, ${v}, ${v + 6})`;
        ctx.fillRect(x + off + 2, y + 2, 60, rowH - 4);
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + off + 1, y + 1, 62, rowH - 2);
      }
    }
  } else if (kind === 'neon') {
    ctx.fillStyle = '#d8e2f8';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 3;
    for (let y = 0; y < S; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillRect(10, 0, 8, S);
    ctx.fillRect(S - 18, 0, 8, S);
  } else {
    // Crisp asphalt / brick subtle weave
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.16)';
      ctx.fillRect(hash2(i, 71) * S, hash2(i, 72) * S, 4, 4);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(8, 0, 6, S);
    ctx.fillRect(S - 14, 0, 6, S);
  }

  const tex = finalizeTexture(canvas, { wrap: true, repeatX: 1, repeatY: 3, anisotropy: 4 });
  _cache.set(key, tex);
  return tex;
}

/**
 * Returns a cached radial glowing station pedestal pad texture (ZERO extra draw calls!).
 */
export function getStationPadTexture() {
  const key = 'stationPad';
  if (_cache.has(key)) return _cache.get(key);

  const { canvas, ctx, size: S } = makeCanvas(256);
  const c = S * 0.5;
  const r = S * 0.5;

  const g = ctx.createRadialGradient(c, c, r * 0.08, c, c, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.5, '#cbd5e1');
  g.addColorStop(0.76, '#64748b');
  g.addColorStop(0.86, '#ffffff');
  g.addColorStop(0.94, '#e2e8f0');
  g.addColorStop(1, '#334155');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  // Inner concentric tech/magic accent ring
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(c, c, r * 0.56, 0, Math.PI * 2);
  ctx.stroke();

  const tex = finalizeTexture(canvas, { anisotropy: 4 });
  _cache.set(key, tex);
  return tex;
}

/**
 * Soft Gaussian radial contact shadow texture for characters & props (eliminates flat dark discs!).
 */
export function getSoftShadowTexture() {
  const key = 'softShadow';
  if (_cache.has(key)) return _cache.get(key);

  const { canvas, ctx, size: S } = makeCanvas(128);
  const c = S * 0.5;
  const g = ctx.createRadialGradient(c, c, 2, c, c, c);
  g.addColorStop(0, 'rgba(2, 6, 23, 0.62)');
  g.addColorStop(0.45, 'rgba(2, 6, 23, 0.34)');
  g.addColorStop(0.78, 'rgba(2, 6, 23, 0.1)');
  g.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  const tex = finalizeTexture(canvas, { anisotropy: 2 });
  _cache.set(key, tex);
  return tex;
}

/**
 * Soft 4-point twinkling star sprite texture (replaces square GL point pixels in skybox!).
 */
export function getStarSpriteTexture() {
  const key = 'starSprite';
  if (_cache.has(key)) return _cache.get(key);

  const { canvas, ctx, size: S } = makeCanvas(64);
  const c = S * 0.5;

  const g = ctx.createRadialGradient(c, c, 1, c, c, c);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.24, 'rgba(255, 252, 230, 0.85)');
  g.addColorStop(0.55, 'rgba(255, 250, 210, 0.22)');
  g.addColorStop(1, 'rgba(255, 250, 210, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  // Delicate 4-point star flare
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.beginPath();
  ctx.ellipse(c, c, c * 0.86, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(c, c, 2.2, c * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = finalizeTexture(canvas, { anisotropy: 1 });
  _cache.set(key, tex);
  return tex;
}

/**
 * Tactile architectural blueprint pegboard texture for the Marble Ramp physics board.
 */
export function getWorkshopBoardTexture() {
  const key = 'workshopBoard';
  if (_cache.has(key)) return _cache.get(key);

  const { canvas, ctx, size: S } = makeCanvas(512);
  const g = ctx.createRadialGradient(S * 0.5, S * 0.45, S * 0.08, S * 0.5, S * 0.5, S * 0.7);
  g.addColorStop(0, '#17435e');
  g.addColorStop(0.65, '#0f2d42');
  g.addColorStop(1, '#081b2a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  // Subtle blueprint drafting grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
  ctx.lineWidth = 1.5;
  const step = 32;
  for (let i = 0; i <= S; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, S);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(S, i);
    ctx.stroke();
  }
  // Soft recessed pegboard holes
  for (let y = step * 0.5; y < S; y += step) {
    for (let x = step * 0.5; x < S; x += step) {
      ctx.fillStyle = 'rgba(2, 10, 20, 0.42)';
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(125, 211, 252, 0.16)';
      ctx.beginPath();
      ctx.arc(x - 0.8, y - 0.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = finalizeTexture(canvas, { anisotropy: 4 });
  _cache.set(key, tex);
  return tex;
}
