import * as THREE from 'three';
import { getPlatformSurfaceTexture } from '../SurfaceTextures.js';

let _sharedStageBaseGeo = null;
let _sharedStageTopGeo = null;

function getSharedStageGeos() {
  if (!_sharedStageBaseGeo) {
    _sharedStageBaseGeo = new THREE.CylinderGeometry(1.0, 1.06, 0.72, 40);
    _sharedStageBaseGeo.userData.__shared = true;
    _sharedStageTopGeo = new THREE.CylinderGeometry(0.965, 0.975, 0.16, 40);
    _sharedStageTopGeo.userData.__shared = true;
  }
  return { baseGeo: _sharedStageBaseGeo, topGeo: _sharedStageTopGeo };
}

export const SignboardMeshes = {
  createLabelTexture(
    text,
    {
      bg = '#1e1b4b',
      fg = '#ffffff',
      border = '#fbbf24',
      emoji = '',
      subtext = '',
      themeStyle = null,
      size = 384,
      aspectRatio = 1
    } = {}
  ) {
    const isSmallScreen = typeof window !== 'undefined' && Math.min(window.innerWidth || 1024, window.innerHeight || 768) <= 820;
    const effectiveSize = isSmallScreen ? Math.min(size, 256) : Math.min(size, 384);
    const ratio = Math.max(0.45, Math.min(4.5, aspectRatio));
    const h = effectiveSize;
    const w = Math.round(effectiveSize * ratio);

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const pad = Math.round(h * 0.065);

    // Optional rich creative theme-park signboard art!
    let textGradientStops = null;
    let textGlowColor = null;
    let textStrokeColor = 'rgba(2, 6, 23, 0.82)';
    let subPillBg = null;
    let subPillFg = border;

    const roundRectPath = (x, y, rw, rh, rad) => {
      const r = Math.min(rad, rw * 0.5, rh * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + rw, y, x + rw, y + rh, r);
      ctx.arcTo(x + rw, y + rh, x, y + rh, r);
      ctx.arcTo(x, y + rh, x, y, r);
      ctx.arcTo(x, y, x + rw, y, r);
      ctx.closePath();
    };

    if (themeStyle === 'spooky') {
      // Goosebumps / Halloween neon-slime & twilight-purple haunted plaque
      const g = ctx.createRadialGradient(w * 0.5, h * 0.35, h * 0.1, w * 0.5, h * 0.5, w * 0.72);
      g.addColorStop(0, '#581c87');
      g.addColorStop(0.6, '#2e1065');
      g.addColorStop(1, '#120524');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Subtle corner cobweb arcs
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.25)';
      ctx.lineWidth = Math.max(1.5, h * 0.008);
      for (const [cx, cy, a0, a1] of [[0, 0, 0, Math.PI * 0.5], [w, 0, Math.PI * 0.5, Math.PI]]) {
        for (let r = h * 0.16; r <= h * 0.42; r += h * 0.12) {
          ctx.beginPath();
          ctx.arc(cx, cy, r, a0, a1);
          ctx.stroke();
        }
      }

      // Outer haunted neon border
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = Math.max(5, h * 0.055);
      roundRectPath(pad * 0.7, pad * 0.7, w - pad * 1.4, h - pad * 1.4, h * 0.14);
      ctx.stroke();

      // Glowing Goosebumps slime drips across the top rim!
      const slimeG = ctx.createLinearGradient(0, 0, 0, h * 0.32);
      slimeG.addColorStop(0, '#a3e635');
      slimeG.addColorStop(1, '#22c55e');
      ctx.fillStyle = slimeG;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h * 0.12);
      const drips = Math.max(5, Math.round(w / (h * 0.36)));
      for (let i = drips; i >= 0; i--) {
        const dx = (i / drips) * w;
        const dropH = h * (0.12 + ((i * 37) % 10) * 0.015);
        ctx.quadraticCurveTo(dx + (w / drips) * 0.25, dropH + h * 0.09, dx, h * 0.11);
      }
      ctx.closePath();
      ctx.fill();

      textGradientStops = ['#fef08a', '#a3e635', '#4ade80'];
      textGlowColor = 'rgba(74, 222, 128, 0.65)';
      textStrokeColor = '#1e0536';
      subPillBg = 'rgba(132, 204, 22, 0.28)';
      subPillFg = '#d9f99d';
    } else if (themeStyle === 'christmas') {
      // Candy-cane striped winter berry & frosted snow-drift plaque
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#b91c1c');
      g.addColorStop(0.55, '#7f1d1d');
      g.addColorStop(1, '#14532d');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Diagonal candy-cane border stripes clipped to outer ring
      ctx.save();
      roundRectPath(pad * 0.65, pad * 0.65, w - pad * 1.3, h - pad * 1.3, h * 0.16);
      ctx.lineWidth = Math.max(8, h * 0.075);
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.setLineDash([h * 0.11, h * 0.11]);
      ctx.strokeStyle = '#ef4444';
      ctx.stroke();
      ctx.restore();

      // Soft scalloped snow drifts along the top edge
      ctx.fillStyle = 'rgba(240, 249, 255, 0.92)';
      const puffs = Math.max(5, Math.round(w / (h * 0.42)));
      for (let i = 0; i <= puffs; i++) {
        const px = (i / puffs) * w;
        const pr = h * (0.09 + (i % 2) * 0.035);
        ctx.beginPath();
        ctx.arc(px, h * 0.04, pr, 0, Math.PI * 2);
        ctx.fill();
      }
      // Twinkling snowflakes
      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
      for (let i = 0; i < 12; i++) {
        const sx = ((i * 97 + 23) % 100) / 100 * (w - pad * 3) + pad * 1.5;
        const sy = ((i * 61 + 17) % 100) / 100 * (h - pad * 3) + pad * 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, h * 0.015, 0, Math.PI * 2);
        ctx.fill();
      }

      textGradientStops = ['#ffffff', '#fef08a', '#fbbf24'];
      textGlowColor = 'rgba(254, 240, 138, 0.6)';
      textStrokeColor = '#450a0a';
      subPillBg = 'rgba(22, 163, 74, 0.55)';
      subPillFg = '#fef9c3';
    } else if (themeStyle === 'hanukkah') {
      // Royal sapphire & silver-gold Festival of Lights snow-frosted plaque
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1d4ed8');
      g.addColorStop(0.55, '#1e3a8a');
      g.addColorStop(1, '#0f172a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Ornate silver & golden double frame
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = Math.max(6, h * 0.06);
      roundRectPath(pad * 0.65, pad * 0.65, w - pad * 1.3, h - pad * 1.3, h * 0.16);
      ctx.stroke();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = Math.max(2.5, h * 0.022);
      roundRectPath(pad * 1.25, pad * 1.25, w - pad * 2.5, h - pad * 2.5, h * 0.12);
      ctx.stroke();

      // Gentle frosted snow puffs along the top edge
      ctx.fillStyle = 'rgba(240, 249, 255, 0.9)';
      const puffs = Math.max(5, Math.round(w / (h * 0.44)));
      for (let i = 0; i <= puffs; i++) {
        const px = (i / puffs) * w;
        const pr = h * (0.08 + (i % 2) * 0.03);
        ctx.beginPath();
        ctx.arc(px, h * 0.035, pr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Golden 6-pointed star sparkles in upper corners
      const drawHexStar = (cx, cy, rad) => {
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
        ctx.lineWidth = Math.max(1.8, h * 0.012);
        for (const flip of [1, -1]) {
          ctx.beginPath();
          for (let k = 0; k < 3; k++) {
            const a = (k * Math.PI * 2) / 3 - (flip * Math.PI) / 2;
            const sx = cx + Math.cos(a) * rad;
            const sy = cy + Math.sin(a) * rad;
            if (k === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          ctx.stroke();
        }
      };
      drawHexStar(pad * 2.3, h * 0.5, h * 0.11);
      drawHexStar(w - pad * 2.3, h * 0.5, h * 0.11);

      textGradientStops = ['#ffffff', '#fef08a', '#93c5fd'];
      textGlowColor = 'rgba(250, 204, 21, 0.6)';
      textStrokeColor = '#0c1938';
      subPillBg = 'rgba(250, 204, 21, 0.28)';
      subPillFg = '#fef9c3';
    } else if (themeStyle === 'minecraft') {
      // Iconic Minecraft pixel-block grass top + warm oak-wood/dirt blocky plaque!
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(0, 0, w, h);

      // Subtle blocky earth pixel mosaic
      const pxSize = Math.max(12, Math.round(h * 0.11));
      for (let py = 0; py < h; py += pxSize) {
        for (let px = 0; px < w; px += pxSize) {
          const hash = ((px * 31 + py * 17) % 11);
          if (py < pxSize * 1.4 || (py < pxSize * 2.2 && hash % 2 === 0)) {
            ctx.fillStyle = hash % 3 === 0 ? '#16a34a' : hash % 2 === 0 ? '#22c55e' : '#4ade80';
          } else {
            ctx.fillStyle = hash % 4 === 0 ? '#78350f' : hash % 3 === 0 ? '#6b4226' : '#5c3a21';
          }
          ctx.fillRect(px, py, pxSize + 1, pxSize + 1);
        }
      }

      // Dark inner plaque recessed panel so title text is ultra-crisp!
      ctx.fillStyle = 'rgba(28, 25, 23, 0.56)';
      ctx.fillRect(pad * 1.1, pad * 1.35, w - pad * 2.2, h - pad * 2.5);

      // Blocky stone & emerald pixel corner trim
      ctx.strokeStyle = '#a8a29e';
      ctx.lineWidth = Math.max(5, h * 0.05);
      ctx.strokeRect(pad * 0.7, pad * 0.7, w - pad * 1.4, h - pad * 1.4);

      ctx.fillStyle = '#34d399';
      const sq = Math.max(8, h * 0.08);
      for (const [cx, cy] of [[pad * 0.7, pad * 0.7], [w - pad * 0.7 - sq, pad * 0.7], [pad * 0.7, h - pad * 0.7 - sq], [w - pad * 0.7 - sq, h - pad * 0.7 - sq]]) {
        ctx.fillRect(cx, cy, sq, sq);
      }

      textGradientStops = ['#ffffff', '#dcfce7', '#fde047'];
      textGlowColor = 'rgba(52, 211, 153, 0.55)';
      textStrokeColor = '#1c1917';
      subPillBg = 'rgba(22, 163, 74, 0.75)';
      subPillFg = '#fef9c3';
    } else if (themeStyle === 'circuit') {
      // Emerald solder-mask PCB board with golden copper traces & glowing solder vias!
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#064e3b');
      g.addColorStop(0.5, '#065f46');
      g.addColorStop(1, '#022c22');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Golden PCB copper trace lines + solder vias
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.52)';
      ctx.lineWidth = Math.max(2.5, h * 0.022);
      const traceLines = [
        [[pad * 0.6, h * 0.25], [w * 0.14, h * 0.25], [w * 0.18, h * 0.14], [w * 0.34, h * 0.14]],
        [[w - pad * 0.6, h * 0.25], [w * 0.86, h * 0.25], [w * 0.82, h * 0.14], [w * 0.66, h * 0.14]],
        [[pad * 0.6, h * 0.76], [w * 0.15, h * 0.76], [w * 0.2, h * 0.87], [w * 0.38, h * 0.87]],
        [[w - pad * 0.6, h * 0.76], [w * 0.85, h * 0.76], [w * 0.8, h * 0.87], [w * 0.62, h * 0.87]]
      ];
      for (const pts of traceLines) {
        ctx.beginPath();
        pts.forEach(([tx, ty], i) => (i === 0 ? ctx.moveTo(tx, ty) : ctx.lineTo(tx, ty)));
        ctx.stroke();
        const [ex, ey] = pts[pts.length - 1];
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(ex, ey, h * 0.032, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#022c22';
        ctx.beginPath();
        ctx.arc(ex, ey, h * 0.014, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gold outer board trace border
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = Math.max(4, h * 0.042);
      roundRectPath(pad * 0.65, pad * 0.65, w - pad * 1.3, h - pad * 1.3, h * 0.12);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.7)';
      ctx.lineWidth = Math.max(2, h * 0.018);
      roundRectPath(pad * 1.3, pad * 1.3, w - pad * 2.6, h - pad * 2.6, h * 0.08);
      ctx.stroke();

      textGradientStops = ['#ffffff', '#a7f3d0', '#fde047'];
      textGlowColor = 'rgba(52, 211, 153, 0.7)';
      textStrokeColor = '#022c22';
      subPillBg = 'rgba(245, 158, 11, 0.32)';
      subPillFg = '#fef08a';
    } else if (themeStyle === 'police') {
      // Brushed navy steel + gold badge chevrons + red/blue beacon corners
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#1e3a8a');
      g.addColorStop(0.5, '#0f172a');
      g.addColorStop(1, '#1e40af');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Red & blue corner lightbar glows
      const redGlow = ctx.createRadialGradient(pad, pad, 2, pad, pad, h * 0.65);
      redGlow.addColorStop(0, 'rgba(239, 68, 68, 0.55)');
      redGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = redGlow;
      ctx.fillRect(0, 0, w * 0.5, h);

      const blueGlow = ctx.createRadialGradient(w - pad, pad, 2, w - pad, pad, h * 0.65);
      blueGlow.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
      blueGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = blueGlow;
      ctx.fillRect(w * 0.5, 0, w * 0.5, h);

      // Gold metallic badge trim + rivets
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = Math.max(5, h * 0.055);
      roundRectPath(pad * 0.7, pad * 0.7, w - pad * 1.4, h - pad * 1.4, h * 0.1);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      for (const [rx, ry] of [[pad * 1.6, pad * 1.6], [w - pad * 1.6, pad * 1.6], [pad * 1.6, h - pad * 1.6], [w - pad * 1.6, h - pad * 1.6]]) {
        ctx.beginPath();
        ctx.arc(rx, ry, h * 0.032, 0, Math.PI * 2);
        ctx.fill();
      }

      textGradientStops = ['#fef9c3', '#facc15', '#f59e0b'];
      textGlowColor = 'rgba(56, 189, 248, 0.55)';
      textStrokeColor = '#020617';
      subPillBg = 'rgba(37, 99, 235, 0.55)';
      subPillFg = '#e0f2fe';
    } else if (themeStyle === 'avatar') {
      // Jade spirit scroll with ornate double gold frame & four-element corner gems
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0f766e');
      g.addColorStop(0.5, '#064e3b');
      g.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Ornate double gold scroll frame
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = Math.max(4, h * 0.042);
      roundRectPath(pad * 0.75, pad * 0.75, w - pad * 1.5, h - pad * 1.5, h * 0.14);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(94, 234, 212, 0.65)';
      ctx.lineWidth = Math.max(2, h * 0.018);
      roundRectPath(pad * 1.45, pad * 1.45, w - pad * 2.9, h - pad * 2.9, h * 0.08);
      ctx.stroke();

      // Four-element corner medallions (Water, Earth, Fire, Air)
      const elemGems = [
        [pad * 1.4, pad * 1.4, '#38bdf8'],
        [w - pad * 1.4, pad * 1.4, '#34d399'],
        [pad * 1.4, h - pad * 1.4, '#f97316'],
        [w - pad * 1.4, h - pad * 1.4, '#e0f2fe']
      ];
      for (const [gx, gy, gc] of elemGems) {
        ctx.fillStyle = gc;
        ctx.beginPath();
        ctx.arc(gx, gy, h * 0.048, 0, Math.PI * 2);
        ctx.fill();
      }

      textGradientStops = ['#ecfdf5', '#99f6e4', '#fde047'];
      textGlowColor = 'rgba(45, 212, 191, 0.6)';
      textStrokeColor = '#022c22';
      subPillBg = 'rgba(16, 185, 129, 0.35)';
      subPillFg = '#a7f3d0';
    } else if (themeStyle === 'blocks') {
      // Sunny playroom sky with bright rainbow toy-block border segments!
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#38bdf8');
      g.addColorStop(0.55, '#2563eb');
      g.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Subtle playful polka dots
      ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
      for (let i = 0; i < 10; i++) {
        const px = ((i * 83 + 19) % 100) / 100 * w;
        const py = ((i * 53 + 29) % 100) / 100 * h;
        ctx.beginPath();
        ctx.arc(px, py, h * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rainbow block mosaic border
      const rb = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
      const bw = Math.max(6, h * 0.075);
      const segs = 6;
      for (let i = 0; i < segs; i++) {
        ctx.fillStyle = rb[i % rb.length];
        const sx = (i / segs) * w;
        const sw = w / segs + 1;
        ctx.fillRect(sx, 0, sw, bw);
        ctx.fillRect(sx, h - bw, sw, bw);
      }
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = rb[(i + 2) % rb.length];
        const sy = (i / 3) * h;
        const sh = h / 3 + 1;
        ctx.fillRect(0, sy, bw, sh);
        ctx.fillRect(w - bw, sy, bw, sh);
      }

      textGradientStops = ['#ffffff', '#fef08a', '#fed7aa'];
      textGlowColor = 'rgba(250, 204, 21, 0.65)';
      textStrokeColor = '#172554';
      subPillBg = 'rgba(250, 204, 21, 0.9)';
      subPillFg = '#1e1b4b';
    } else if (themeStyle === 'george') {
      // Sunlit tropical jungle canopy & carved bamboo wood frame
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#16a34a');
      g.addColorStop(0.55, '#15803d');
      g.addColorStop(1, '#14532d');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Decorative tropical palm leaves in corners
      ctx.fillStyle = 'rgba(134, 239, 172, 0.22)';
      for (const [lx, ly, rot] of [[pad * 1.4, h - pad, -0.5], [w - pad * 1.4, h - pad, 0.5]]) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, h * 0.24, h * 0.08, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Warm bamboo-wood double frame
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = Math.max(7, h * 0.075);
      roundRectPath(pad * 0.65, pad * 0.65, w - pad * 1.3, h - pad * 1.3, h * 0.16);
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = Math.max(2.5, h * 0.022);
      roundRectPath(pad * 0.9, pad * 0.9, w - pad * 1.8, h - pad * 1.8, h * 0.13);
      ctx.stroke();

      textGradientStops = ['#fef9c3', '#fde047', '#f59e0b'];
      textGlowColor = 'rgba(253, 224, 71, 0.55)';
      textStrokeColor = '#451a03';
      subPillBg = 'rgba(146, 64, 14, 0.72)';
      subPillFg = '#fef08a';
    } else if (themeStyle === 'physics') {
      // Calm deep-teal workshop studio plaque with subtle geometric corner motifs (no busy grid!)
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#0e4f6e');
      g.addColorStop(0.55, '#13314c');
      g.addColorStop(1, '#164e63');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Clean subtle geometric corner motifs (circle & triangle)
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)';
      ctx.lineWidth = Math.max(2, h * 0.015);
      ctx.beginPath();
      ctx.arc(w - pad * 2.1, pad * 2.0, h * 0.085, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pad * 1.6, h - pad * 1.6);
      ctx.lineTo(pad * 2.65, h - pad * 1.6);
      ctx.lineTo(pad * 2.12, h - pad * 2.5);
      ctx.closePath();
      ctx.stroke();

      // Clean rounded cyan & warm gold trim
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = Math.max(5, h * 0.05);
      roundRectPath(pad * 0.65, pad * 0.65, w - pad * 1.3, h - pad * 1.3, h * 0.14);
      ctx.stroke();

      textGradientStops = ['#f0f9ff', '#7dd3fc', '#fde047'];
      textGlowColor = 'rgba(56, 189, 248, 0.45)';
      textStrokeColor = '#082f49';
      subPillBg = 'rgba(6, 182, 212, 0.35)';
      subPillFg = '#fef08a';
    } else if (themeStyle === 'center') {
      // Magical Starlight Carnival Marquee with glowing golden bulbs!
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#581c87');
      g.addColorStop(0.5, '#1d4ed8');
      g.addColorStop(1, '#9d174d');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = Math.max(5, h * 0.055);
      roundRectPath(pad * 0.7, pad * 0.7, w - pad * 1.4, h - pad * 1.4, h * 0.16);
      ctx.stroke();

      // Marquee carnival light bulbs around top & bottom rim
      const bulbCount = Math.max(6, Math.round(w / (h * 0.38)));
      for (let i = 0; i <= bulbCount; i++) {
        const bx = pad * 1.4 + (i / bulbCount) * (w - pad * 2.8);
        for (const by of [pad * 0.7, h - pad * 0.7]) {
          ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#f472b6';
          ctx.beginPath();
          ctx.arc(bx, by, h * 0.032, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      textGradientStops = ['#ffffff', '#fef08a', '#f472b6'];
      textGlowColor = 'rgba(251, 191, 36, 0.7)';
      textStrokeColor = '#2e1065';
      subPillBg = 'rgba(251, 191, 36, 0.88)';
      subPillFg = '#1e1b4b';
    } else if (themeStyle === 'legoland') {
      // Bright LEGO brick plaque with plastic stud circles along top & bottom edges
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#b91c1c');
      g.addColorStop(0.55, '#dc2626');
      g.addColorStop(1, '#991b1b');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      const studCount = Math.max(4, Math.round(w / (h * 0.46)));
      for (let i = 0; i < studCount; i++) {
        const sx = pad * 1.4 + ((i + 0.5) / studCount) * (w - pad * 2.8);
        for (const sy of [pad * 1.15, h - pad * 1.15]) {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
          ctx.beginPath();
          ctx.arc(sx, sy, h * 0.055, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = Math.max(5, h * 0.055);
      roundRectPath(pad * 0.65, pad * 0.65, w - pad * 1.3, h - pad * 1.3, h * 0.1);
      ctx.stroke();

      textGradientStops = ['#ffffff', '#fef08a', '#facc15'];
      textGlowColor = 'rgba(250, 204, 21, 0.55)';
      textStrokeColor = '#1e293b';
      subPillBg = 'rgba(37, 99, 235, 0.86)';
      subPillFg = '#ffffff';
    } else if (themeStyle === 'mickey') {
      // Cheerful Clubhouse polka-dot red, yellow & midnight plaque
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#991b1b');
      g.addColorStop(0.5, '#b91c1c');
      g.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(254, 240, 138, 0.2)';
      for (const [dx, dy, dr] of [[0.14, 0.24, 0.09], [0.86, 0.24, 0.09], [0.18, 0.78, 0.07], [0.82, 0.78, 0.07]]) {
        ctx.beginPath();
        ctx.arc(w * dx, h * dy, h * dr, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = Math.max(5, h * 0.055);
      roundRectPath(pad * 0.7, pad * 0.7, w - pad * 1.4, h - pad * 1.4, h * 0.16);
      ctx.stroke();

      textGradientStops = ['#ffffff', '#fef08a', '#fde047'];
      textGlowColor = 'rgba(250, 204, 21, 0.65)';
      textStrokeColor = '#111827';
      subPillBg = 'rgba(17, 24, 39, 0.78)';
      subPillFg = '#fde047';
    } else if (themeStyle === 'arcade') {
      // Synthwave retro CRT plaque with dual cyan/magenta neon borders
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#090420');
      g.addColorStop(0.5, '#1e1b4b');
      g.addColorStop(1, '#3b0764');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#ec4899';
      ctx.lineWidth = Math.max(5, h * 0.05);
      roundRectPath(pad * 0.62, pad * 0.62, w - pad * 1.24, h - pad * 1.24, h * 0.12);
      ctx.stroke();
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = Math.max(2.5, h * 0.022);
      roundRectPath(pad * 1.25, pad * 1.25, w - pad * 2.5, h - pad * 2.5, h * 0.08);
      ctx.stroke();

      textGradientStops = ['#ffffff', '#67e8f9', '#f472b6'];
      textGlowColor = 'rgba(34, 211, 238, 0.75)';
      textStrokeColor = '#090420';
      subPillBg = 'rgba(236, 72, 153, 0.34)';
      subPillFg = '#a5f3fc';
    } else {
      // Standard glossy game tile
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const sheen = ctx.createLinearGradient(0, 0, 0, h);
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
      sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
      sheen.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = border;
      ctx.lineWidth = Math.max(4, Math.round(h * 0.055));
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontFamily = '"Fredoka", "Nunito", "Trebuchet MS", system-ui, sans-serif';
    const maxW = w - pad * 3.8;

    const drawCrispText = (str, cx, cy, fontPx, color, weight = 900, useGradient = true) => {
      ctx.save();
      ctx.font = `${weight} ${Math.round(fontPx)}px ${fontFamily}`;
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(3, Math.round(fontPx * 0.14));
      ctx.strokeStyle = textStrokeColor;
      if (textGlowColor && useGradient) {
        ctx.shadowColor = textGlowColor;
        ctx.shadowBlur = Math.round(fontPx * 0.28);
      }
      // Subtle 3D drop offset for signboard pop
      ctx.strokeText(str, cx, cy + Math.max(1.5, fontPx * 0.05));
      ctx.strokeText(str, cx, cy);
      if (textGradientStops && useGradient) {
        const tg = ctx.createLinearGradient(0, cy - fontPx * 0.5, 0, cy + fontPx * 0.5);
        tg.addColorStop(0, textGradientStops[0]);
        tg.addColorStop(0.55, textGradientStops[1]);
        tg.addColorStop(1, textGradientStops[2]);
        ctx.fillStyle = tg;
      } else {
        ctx.fillStyle = color;
      }
      ctx.fillText(str, cx, cy);
      ctx.restore();
    };

    const fitFontSize = (str, startPx, minPx, weight = 900) => {
      let px = startPx;
      while (px > minPx) {
        ctx.font = `${weight} ${Math.round(px)}px ${fontFamily}`;
        if (ctx.measureText(str).width <= maxW) break;
        px -= 3;
      }
      return px;
    };

    const splitBalancedLines = (str, maxLines = 2) => {
      const explicit = str.split('\n');
      if (explicit.length > 1) return explicit;
      const words = str.trim().split(/\s+/);
      if (words.length <= 1 || maxLines < 2) return [str];
      if (maxLines === 2) {
        let bestSplit = 1;
        let bestDiff = Infinity;
        for (let i = 1; i < words.length; i++) {
          const l1 = words.slice(0, i).join(' ').length;
          const l2 = words.slice(i).join(' ').length;
          const diff = Math.abs(l1 - l2);
          if (diff < bestDiff) {
            bestDiff = diff;
            bestSplit = i;
          }
        }
        return [words.slice(0, bestSplit).join(' '), words.slice(bestSplit).join(' ')];
      }
      return [str];
    };

    if (emoji && text) {
      if (ratio >= 1.8) {
        // Wide layout: emoji on left, fitted text on right
        const emojiPx = Math.round(h * 0.5);
        ctx.font = `${emojiPx}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
        ctx.fillText(emoji, pad * 2.2 + emojiPx * 0.45, h * 0.52);

        const str = String(text);
        const textMaxW = w - pad * 4 - emojiPx * 1.15;
        let px = h * 0.38;
        while (px > h * 0.16) {
          ctx.font = `900 ${Math.round(px)}px ${fontFamily}`;
          if (ctx.measureText(str).width <= textMaxW) break;
          px -= 3;
        }
        drawCrispText(str, pad * 2.4 + emojiPx + (w - pad * 3.4 - emojiPx) / 2, h * 0.52, px, fg);
      } else {
        ctx.font = `${Math.round(h * 0.32)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
        ctx.fillText(emoji, w / 2, h * 0.31);

        const str = String(text);
        const startPx = str.length <= 2 ? h * 0.33 : str.length <= 4 ? h * 0.25 : h * 0.2;
        const px = fitFontSize(str, startPx, h * 0.12);
        drawCrispText(str, w / 2, h * 0.71, px, fg);
      }
    } else {
      const str = String(text || emoji);
      const areaTop = pad * 1.4;
      const areaBot = subtext ? h * 0.68 : h - pad * 1.4;
      const areaH = areaBot - areaTop;
      const areaMidY = (areaTop + areaBot) / 2;

      const baseStart =
        str.length === 1
          ? h * 0.62
          : str.length === 2
          ? h * 0.5
          : str.length <= 5
          ? h * 0.38
          : h * 0.32;

      ctx.font = `900 ${Math.round(baseStart)}px ${fontFamily}`;
      const needsWrap = str.includes(' ') && ctx.measureText(str).width > maxW && str.length > 8;

      if (needsWrap) {
        const lines = splitBalancedLines(str, 2);
        const lineStart = Math.min(baseStart, areaH * 0.44);
        const linePx = Math.min(
          fitFontSize(lines[0], lineStart, h * 0.14),
          fitFontSize(lines[1], lineStart, h * 0.14)
        );
        const stepY = linePx * 1.12;
        drawCrispText(lines[0], w / 2, areaMidY - stepY * 0.5, linePx, fg);
        drawCrispText(lines[1], w / 2, areaMidY + stepY * 0.5, linePx, fg);
      } else {
        const px = fitFontSize(str, baseStart, h * 0.14);
        drawCrispText(str, w / 2, areaMidY, px, fg);
      }

      if (subtext) {
        const subStr = String(subtext);
        const subPx = fitFontSize(subStr, h * 0.155, h * 0.1, 800);
        if (subPillBg) {
          ctx.save();
          ctx.font = `800 ${Math.round(subPx)}px ${fontFamily}`;
          const tw = Math.min(w - pad * 4, ctx.measureText(subStr).width + subPx * 1.4);
          const ph = subPx * 1.45;
          roundRectPath((w - tw) * 0.5, h * 0.81 - ph * 0.5, tw, ph, ph * 0.5);
          ctx.fillStyle = subPillBg;
          ctx.fill();
          ctx.restore();
          drawCrispText(subStr, w / 2, h * 0.81, subPx, subPillFg, 800, false);
        } else {
          drawCrispText(subStr, w / 2, h * 0.81, subPx, border, 800, false);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  },

  createBlockTile(
    label,
    {
      width = 1.5,
      height = 1.5,
      depth = 0.45,
      color = 0x312e81,
      bg = '#1e1b4b',
      fg = '#ffffff',
      border = '#fbbf24',
      emoji = '',
      subtext = '',
      themeStyle = null,
      metalness = 0.15,
      roughness = 0.45,
      castShadow = true
    } = {}
  ) {
    const group = new THREE.Group();
    const tex = this.createLabelTexture(label, {
      bg,
      fg,
      border,
      emoji,
      subtext,
      themeStyle,
      size: 384,
      aspectRatio: width / Math.max(0.1, height)
    });
    const sideMat = new THREE.MeshStandardMaterial({ color, metalness, roughness });
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.38,
      metalness: metalness * 0.3,
      roughness: roughness * 0.85
    });
    // Pool 2-group BoxGeometry (sides=0..23, front+back=24..35) -> cuts draw calls from 6 down to 2 per tile/sign!
    if (!this._tileGeoCache) this._tileGeoCache = new Map();
    const gKey = `${width.toFixed(3)}x${height.toFixed(3)}x${depth.toFixed(3)}`;
    let geo = this._tileGeoCache.get(gKey);
    if (!geo) {
      geo = new THREE.BoxGeometry(width, height, depth);
      geo.clearGroups();
      geo.addGroup(0, 24, 0);
      geo.addGroup(24, 12, 1);
      geo.userData.__shared = true;
      this._tileGeoCache.set(gKey, geo);
    }
    const mesh = new THREE.Mesh(geo, [sideMat, faceMat]);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return group;
  },

  createStagePlatform({ radius = 8.5, topColor = 0x2e2559, rimColor = 0x4c1d95, themeStyle = 'stage' } = {}) {
    const group = new THREE.Group();
    const { baseGeo, topGeo } = getSharedStageGeos();

    const baseMat = new THREE.MeshStandardMaterial({
      color: rimColor,
      roughness: 0.56,
      metalness: 0.14
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.scale.set(radius, 1, radius);
    base.position.y = -0.35;
    base.receiveShadow = true;
    group.add(base);

    const topTex = getPlatformSurfaceTexture(themeStyle || 'stage');
    const topMat = new THREE.MeshStandardMaterial({
      color: topColor,
      map: topTex,
      roughness: 0.68,
      metalness: 0.08
    });
    const top = new THREE.Mesh(topGeo, topMat);
    top.scale.set(radius, 1, radius);
    top.position.y = 0.02;
    top.receiveShadow = true;
    group.add(top);

    return group;
  }
};
