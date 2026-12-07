import * as THREE from 'three';

/**
 * Reusable stylized 3D characters, themed props, and high-contrast letter/number blocks.
 * Shared across the 3D Hub Island and all current & future minigames.
 */
export const MeshFactory = {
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

  createStagePlatform({ radius = 8.5, topColor = 0x2e2559, rimColor = 0x4c1d95 } = {}) {
    const group = new THREE.Group();
    const baseGeo = new THREE.CylinderGeometry(radius, radius * 1.06, 0.7, 36);
    const baseMat = new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.75 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.35;
    base.receiveShadow = true;
    group.add(base);

    const topGeo = new THREE.CylinderGeometry(radius * 0.96, radius * 0.96, 0.14, 36);
    const topMat = new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.8 });
    const top = new THREE.Mesh(topGeo, topMat);
    top.position.y = 0.02;
    top.receiveShadow = true;
    group.add(top);

    return group;
  },

  createSkeleton({ scale = 1, hatColor = null } = {}) {
    const group = new THREE.Group();
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });

    // Skull
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), boneMat);
    skull.position.y = 1.85;
    skull.castShadow = true;
    group.add(skull);

    // Jaw
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.4), boneMat);
    jaw.position.set(0, 1.5, 0.08);
    jaw.castShadow = true;
    group.add(jaw);

    // Friendly big cartoon eyes
    for (const sx of [-0.15, 0.15]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), darkMat);
      eye.position.set(sx, 1.88, 0.36);
      group.add(eye);
      const gleam = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      gleam.position.set(sx + 0.03, 1.91, 0.45);
      group.add(gleam);
    }

    // Optional police or witch hat!
    if (hatColor !== null) {
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.08, 16),
        new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.5 })
      );
      brim.position.y = 2.22;
      group.add(brim);
      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.4, 0.26, 16),
        new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.5 })
      );
      top.position.y = 2.38;
      group.add(top);
    }

    // Spine
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.82, 8), boneMat);
    spine.position.y = 1.05;
    spine.castShadow = true;
    group.add(spine);

    // Xylophone ribs!
    const ribColors = [0xf43f5e, 0xf97316, 0xfacc15, 0x22c55e];
    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.58 - i * 0.04, 8),
        new THREE.MeshStandardMaterial({
          color: ribColors[i],
          emissive: ribColors[i],
          emissiveIntensity: 0.2
        })
      );
      rib.rotation.z = Math.PI / 2;
      rib.position.set(0, 1.28 - i * 0.14, 0.06);
      rib.castShadow = true;
      group.add(rib);
    }

    // Pelvis
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.26), boneMat);
    pelvis.position.y = 0.62;
    group.add(pelvis);

    // Arms (saved for dancing!)
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.62, 8), boneMat);
    leftArm.position.set(-0.42, 1.15, 0);
    leftArm.rotation.z = 0.45;
    leftArm.castShadow = true;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.62, 8), boneMat);
    rightArm.position.set(0.42, 1.15, 0);
    rightArm.rotation.z = -0.45;
    rightArm.castShadow = true;
    group.add(rightArm);

    // Legs
    for (const sx of [-0.16, 0.16]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.58, 8), boneMat);
      leg.position.set(sx, 0.3, 0);
      leg.castShadow = true;
      group.add(leg);
    }

    group.userData.leftArm = leftArm;
    group.userData.rightArm = rightArm;
    group.userData.skull = skull;
    group.scale.setScalar(scale);
    return group;
  },

  createPumpkin({ scale = 1, glowing = true } = {}) {
    const group = new THREE.Group();
    const orangeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.5,
      emissive: glowing ? 0xea580c : 0x000000,
      emissiveIntensity: glowing ? 0.25 : 0
    });

    // Ridged lobes
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 12), orangeMat);
      lobe.scale.set(0.82, 0.85, 0.82);
      lobe.position.set(Math.cos(a) * 0.16, 0.42, Math.sin(a) * 0.16);
      lobe.castShadow = true;
      group.add(lobe);
    }

    // Stem
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.11, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 })
    );
    stem.position.y = 0.85;
    stem.rotation.z = 0.15;
    group.add(stem);

    // Glowing carved eyes & happy smile
    const faceMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const sx of [-0.16, 0.16]) {
      const eye = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 3), faceMat);
      eye.position.set(sx, 0.52, 0.48);
      group.add(eye);
    }
    const smile = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.08), faceMat);
    smile.position.set(0, 0.3, 0.5);
    group.add(smile);

    group.scale.setScalar(scale);
    return group;
  },

  createGhost({ scale = 1, color = 0xe0f2fe } = {}) {
    const group = new THREE.Group();
    const ghostMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.25,
      roughness: 0.35,
      transparent: true,
      opacity: 0.92
    });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 16), ghostMat);
    head.position.y = 0.95;
    head.castShadow = true;
    group.add(head);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.72, 16), ghostMat);
    body.position.y = 0.58;
    body.castShadow = true;
    group.add(body);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const sx of [-0.15, 0.15]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), eyeMat);
      eye.position.set(sx, 1.0, 0.4);
      group.add(eye);
    }
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), eyeMat);
    mouth.scale.set(1, 1.3, 0.6);
    mouth.position.set(0, 0.82, 0.42);
    group.add(mouth);

    group.scale.setScalar(scale);
    return group;
  },

  createPoliceCruiser({ scale = 1, bodyColor = 0x1e3a8a } = {}) {
    const group = new THREE.Group();
    const navyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.3 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.2 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

    // Lower body
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.75, 1.35), navyMat);
    chassis.position.y = 0.55;
    chassis.castShadow = true;
    group.add(chassis);

    // White police doors
    const doors = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 1.39), whiteMat);
    doors.position.y = 0.56;
    group.add(doors);

    // Gold stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.12, 1.4), goldMat);
    stripe.position.y = 0.48;
    group.add(stripe);

    // Cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.62, 1.16), whiteMat);
    cabin.position.set(-0.08, 1.18, 0);
    cabin.castShadow = true;
    group.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.42, 1.05), glassMat);
    windshield.position.set(-0.08, 1.2, 0);
    group.add(windshield);

    // Lightbar (Red & Blue)
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.4
    });
    const blueMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x3b82f6,
      emissiveIntensity: 1.4
    });
    const redLight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.48), redMat);
    redLight.position.set(-0.08, 1.58, -0.26);
    group.add(redLight);

    const blueLight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.48), blueMat);
    blueLight.position.set(-0.08, 1.58, 0.26);
    group.add(blueLight);

    // Headlights
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const sz of [-0.42, 0.42]) {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), headMat);
      hl.position.set(1.31, 0.58, sz);
      group.add(hl);
    }

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14);
    wheelGeo.rotateX(Math.PI / 2);
    for (const wx of [-0.8, 0.8]) {
      for (const wz of [-0.68, 0.68]) {
        const wheel = new THREE.Mesh(wheelGeo, tireMat);
        wheel.position.set(wx, 0.32, wz);
        wheel.castShadow = true;
        group.add(wheel);
      }
    }

    group.userData.redLight = redMat;
    group.userData.blueLight = blueMat;
    group.scale.setScalar(scale);
    return group;
  },

  createPoliceBadge({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.7,
      roughness: 0.25,
      emissive: 0xd97706,
      emissiveIntensity: 0.18
    });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 6), goldMat);
    disc.rotation.x = Math.PI / 2;
    group.add(disc);
    const center = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.18, 16),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.3, roughness: 0.35 })
    );
    center.rotation.x = Math.PI / 2;
    group.add(center);
    group.scale.setScalar(scale);
    return group;
  },

  createGoosebumpsBook({ scale = 1, slimeColor = 0x4ade80 } = {}) {
    const group = new THREE.Group();
    const coverMat = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.55 });
    const pageMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });
    const slimeMat = new THREE.MeshStandardMaterial({
      color: slimeColor,
      emissive: slimeColor,
      emissiveIntensity: 0.55,
      roughness: 0.2
    });

    const pages = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.34, 2.2), pageMat);
    pages.castShadow = true;
    group.add(pages);

    const topCover = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 2.3), coverMat);
    topCover.position.y = 0.2;
    topCover.castShadow = true;
    group.add(topCover);

    const botCover = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 2.3), coverMat);
    botCover.position.y = -0.2;
    group.add(botCover);

    // Eerie Goosebumps-style neon slime drips across the top!
    for (let i = -2; i <= 2; i++) {
      const drip = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (Math.abs(i) % 2) * 0.06, 10, 10), slimeMat);
      drip.scale.set(1, 1.5, 0.8);
      drip.position.set(i * 0.33, 0.24, -0.75 + (i % 2) * 0.25);
      group.add(drip);
    }
    const slimePuddle = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.05, 16), slimeMat);
    slimePuddle.position.set(0, 0.25, 0.15);
    group.add(slimePuddle);

    group.scale.setScalar(scale);
    return group;
  },

  createCauldron({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.45 });
    const slimeMat = new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      emissive: 0x22c55e,
      emissiveIntensity: 0.8,
      roughness: 0.2
    });

    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14, 0, Math.PI * 2, 0.5, Math.PI - 0.5), ironMat);
    pot.position.y = 0.88;
    pot.castShadow = true;
    group.add(pot);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.11, 10, 24), ironMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.45;
    group.add(rim);

    const brew = new THREE.Mesh(new THREE.CircleGeometry(0.78, 24), slimeMat);
    brew.rotation.x = -Math.PI / 2;
    brew.position.y = 1.4;
    group.add(brew);

    group.scale.setScalar(scale);
    return group;
  },

  createMetalPlate(label, { width = 1.75, height = 1.4, dotCount = 0 } = {}) {
    const group = new THREE.Group();
    const subtext = dotCount > 0 ? '●'.repeat(Math.min(dotCount, 8)) : '';
    const tile = this.createBlockTile(label, {
      width,
      height,
      depth: 0.36,
      color: 0x64748b,
      bg: '#334155',
      fg: '#f8fafc',
      border: '#34d399',
      subtext,
      metalness: 0.72,
      roughness: 0.28
    });
    group.add(tile);

    // Metallic corner bolts
    const boltMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
    for (const bx of [-width * 0.38, width * 0.38]) {
      for (const by of [-height * 0.36, height * 0.36]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 8), boltMat);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(bx, by, 0);
        group.add(bolt);
      }
    }
    return group;
  },

  createMeteorite(label, { scale = 1 } = {}) {
    const group = new THREE.Group();
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.65,
      roughness: 0.55,
      flatShading: true
    });
    const veinMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.7,
      roughness: 0.3
    });

    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 0), rockMat);
    rock.castShadow = true;
    group.add(rock);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), veinMat);
    core.scale.set(0.96, 0.35, 0.96);
    group.add(core);

    const badge = this.createBlockTile(label, {
      width: 1.05,
      height: 1.05,
      depth: 0.25,
      color: 0x0f172a,
      bg: '#064e3b',
      fg: '#ecfdf5',
      border: '#34d399'
    });
    badge.position.z = 0.82;
    group.add(badge);

    group.scale.setScalar(scale);
    return group;
  },

  createCabbage({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const outerMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.55 });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 12), innerMat);
    core.castShadow = true;
    group.add(core);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), outerMat);
      leaf.scale.set(1.1, 0.95, 0.7);
      leaf.position.set(Math.cos(a) * 0.18, -0.02, Math.sin(a) * 0.18);
      leaf.castShadow = true;
      group.add(leaf);
    }
    group.scale.setScalar(scale);
    return group;
  },

  createCabbageCart({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });

    const bed = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 2.1), woodMat);
    bed.position.y = 0.72;
    bed.castShadow = true;
    bed.receiveShadow = true;
    group.add(bed);

    const sideConfigs = [
      [3.4, 0.62, 0.16, 0, 1.05, 1.0],
      [3.4, 0.62, 0.16, 0, 1.05, -1.0],
      [0.16, 0.62, 2.1, -1.65, 1.05, 0],
      [0.16, 0.62, 2.1, 1.65, 1.05, 0]
    ];
    for (const [w, h, d, x, y, z] of sideConfigs) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), rimMat);
      wall.position.set(x, y, z);
      wall.castShadow = true;
      group.add(wall);
    }

    // Wooden spoked-style wheels
    const wheelGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.18, 14);
    wheelGeo.rotateX(Math.PI / 2);
    for (const wz of [-1.15, 1.15]) {
      const wheel = new THREE.Mesh(wheelGeo, rimMat);
      wheel.position.set(0, 0.55, wz);
      wheel.castShadow = true;
      group.add(wheel);
    }

    // Cart handles
    for (const hz of [-0.6, 0.6]) {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), rimMat);
      handle.rotation.z = Math.PI / 2;
      handle.position.set(-2.2, 0.85, hz);
      group.add(handle);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createElementOrb(element = 'air', { label = '', emoji = '' } = {}) {
    const palette = {
      water: { color: 0x0ea5e9, ring: 0x7dd3fc, bg: '#0c4a6e' },
      earth: { color: 0x10b981, ring: 0x6ee7b7, bg: '#064e3b' },
      fire: { color: 0xf97316, ring: 0xfde047, bg: '#7c2d12' },
      air: { color: 0x38bdf8, ring: 0xe0f2fe, bg: '#1e3a8a' },
      metal: { color: 0x94a3b8, ring: 0x34d399, bg: '#1e293b' }
    };
    const theme = palette[element] || palette.air;
    const group = new THREE.Group();

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 20, 20),
      new THREE.MeshStandardMaterial({
        color: theme.color,
        emissive: theme.color,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        transparent: true,
        opacity: 0.88
      })
    );
    orb.castShadow = true;
    group.add(orb);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.12, 0.07, 10, 28),
      new THREE.MeshBasicMaterial({ color: theme.ring })
    );
    ring.rotation.x = Math.PI / 2.4;
    group.add(ring);
    group.userData.ring = ring;

    if (label || emoji) {
      const sign = this.createBlockTile(label, {
        width: 1.5,
        height: 1.05,
        depth: 0.2,
        color: theme.color,
        bg: theme.bg,
        fg: '#ffffff',
        border: '#fef08a',
        emoji
      });
      sign.position.set(0, 0, 1.22);
      group.add(sign);
    }
    return group;
  },

  createSkyBisonBuddy({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
    const brownMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.82, 16, 16), furMat);
    body.scale.set(1.25, 0.9, 0.95);
    body.position.y = 0.95;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 16), furMat);
    head.position.set(0.85, 1.08, 0);
    head.castShadow = true;
    group.add(head);

    // Classic forehead arrow tribute
    const arrow = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.26), brownMat);
    arrow.position.set(0.92, 1.58, 0);
    group.add(arrow);

    // Flat beaver-like tail
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 0.66), brownMat);
    tail.position.set(-1.28, 0.85, 0);
    group.add(tail);

    // 6 cute stubby legs
    for (const lx of [-0.55, 0, 0.55]) {
      for (const lz of [-0.45, 0.45]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.55, 10), furMat);
        leg.position.set(lx, 0.35, lz);
        leg.castShadow = true;
        group.add(leg);
      }
    }

    for (const ez of [-0.24, 0.24]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeMat);
      eye.position.set(1.36, 1.15, ez);
      group.add(eye);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createTombstone(label = 'BOO', { scale = 1 } = {}) {
    const group = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.32), stoneMat);
    base.position.y = 0.55;
    base.castShadow = true;
    group.add(base);

    const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.32, 16), stoneMat);
    arch.rotation.x = Math.PI / 2;
    arch.position.y = 1.1;
    arch.castShadow = true;
    group.add(arch);

    if (label) {
      const plaque = this.createBlockTile(label, {
        width: 0.82,
        height: 0.82,
        depth: 0.08,
        color: 0x475569,
        bg: '#1e293b',
        fg: '#f8fafc',
        border: '#94a3b8'
      });
      plaque.position.set(0, 0.8, 0.18);
      group.add(plaque);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createGingerbreadHouse({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const cookieMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 });
    const icingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
    const redCandy = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
    const greenCandy = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35 });
    const windowGlow = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const walls = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 2.2), cookieMat);
    walls.position.y = 0.85;
    walls.castShadow = true;
    walls.receiveShadow = true;
    group.add(walls);

    // Snow icing base trim
    const snowTrim = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 2.4), icingMat);
    snowTrim.position.y = 0.09;
    group.add(snowTrim);

    // Pitched roof (4-sided cone rotated 45 deg or two sloped slabs)
    const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.18, 2.45), roofMat);
    roofLeft.position.set(-0.68, 2.1, 0);
    roofLeft.rotation.z = 0.62;
    roofLeft.castShadow = true;
    group.add(roofLeft);

    const roofRight = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.18, 2.45), roofMat);
    roofRight.position.set(0.68, 2.1, 0);
    roofRight.rotation.z = -0.62;
    roofRight.castShadow = true;
    group.add(roofRight);

    // Snow frosting cap along roof ridge
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.5, 12), icingMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.y = 2.62;
    group.add(ridge);

    // Peppermint gumdrops along roof edge
    for (let i = -2; i <= 2; i++) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 10),
        i % 2 === 0 ? redCandy : greenCandy
      );
      drop.position.set(i * 0.45, 2.66, 1.15);
      group.add(drop);
    }

    // Warm glowing arched door & windows
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.95, 0.12), windowGlow);
    door.position.set(0, 0.5, 1.1);
    group.add(door);

    for (const wx of [-0.75, 0.75]) {
      const win = new THREE.Mesh(new THREE.CircleGeometry(0.24, 16), windowGlow);
      win.position.set(wx, 1.05, 1.12);
      group.add(win);
    }

    // Chimney
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.75, 0.45), redCandy);
    chimney.position.set(0.7, 2.45, -0.45);
    group.add(chimney);

    group.scale.setScalar(scale);
    return group;
  },

  createHotChocolateMug({ scale = 1, cupColor = 0xdc2626 } = {}) {
    const group = new THREE.Group();
    const mugMat = new THREE.MeshStandardMaterial({ color: cupColor, roughness: 0.3 });
    const cocoaMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.25 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.25, 1.9, 28), mugMat);
    body.position.y = 0.95;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.14, 10, 20), mugMat);
    handle.position.set(1.5, 0.98, 0);
    group.add(handle);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.09, 10, 28), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.9;
    group.add(rim);

    const cocoa = new THREE.Mesh(new THREE.CircleGeometry(1.36, 28), cocoaMat);
    cocoa.rotation.x = -Math.PI / 2;
    cocoa.position.y = 1.82;
    group.add(cocoa);

    group.scale.setScalar(scale);
    return group;
  },

  createMarshmallow({ scale = 1 } = {}) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.32, 14), mat);
    mesh.castShadow = true;
    mesh.scale.setScalar(scale);
    return mesh;
  },

  createChristmasTree({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.7
    });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.8, 12), trunkMat);
    trunk.position.y = 0.4;
    trunk.castShadow = true;
    group.add(trunk);

    const tiers = [
      { r: 1.65, h: 1.45, y: 1.4 },
      { r: 1.25, h: 1.3, y: 2.25 },
      { r: 0.85, h: 1.15, y: 3.05 }
    ];
    for (const t of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 16), pineMat);
      cone.position.y = t.y;
      cone.castShadow = true;
      group.add(cone);
    }

    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), starMat);
    star.position.y = 3.85;
    group.add(star);

    group.scale.setScalar(scale);
    return group;
  },

  createSnowman({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
    const coalMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

    const bot = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 16), snowMat);
    bot.position.y = 0.68;
    bot.castShadow = true;
    group.add(bot);

    const mid = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 16), snowMat);
    mid.position.y = 1.62;
    mid.castShadow = true;
    group.add(mid);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), snowMat);
    head.position.y = 2.38;
    head.castShadow = true;
    group.add(head);

    // Scarf
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.09, 8, 18), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 2.02;
    group.add(scarf);

    // Carrot nose & eyes
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 10), carrotMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 2.38, 0.5);
    group.add(nose);

    for (const ex of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), coalMat);
      eye.position.set(ex, 2.5, 0.35);
      group.add(eye);
    }

    // Coal buttons
    for (const by of [1.45, 1.68, 1.88]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), coalMat);
      btn.position.set(0, by, 0.52);
      group.add(btn);
    }

    // Top hat
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.07, 16), hatMat);
    brim.position.y = 2.75;
    group.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.42, 16), hatMat);
    crown.position.y = 2.98;
    group.add(crown);

    // Stick arms
    const stickMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.72, 6), stickMat);
    leftArm.position.set(-0.7, 1.75, 0);
    leftArm.rotation.z = 0.7;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.72, 6), stickMat);
    rightArm.position.set(0.7, 1.75, 0);
    rightArm.rotation.z = -0.7;
    group.add(rightArm);

    group.userData.leftArm = leftArm;
    group.userData.rightArm = rightArm;
    group.scale.setScalar(scale);
    return group;
  },

  createOrnament(colorHex = 0xef4444, { scale = 1, glowing = true } = {}) {
    const group = new THREE.Group();
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 18, 18),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: glowing ? 0.35 : 0.08,
        metalness: 0.35,
        roughness: 0.2
      })
    );
    bulb.castShadow = true;
    group.add(bulb);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.18, 10),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 })
    );
    cap.position.y = 0.58;
    group.add(cap);

    group.scale.setScalar(scale);
    return group;
  },

  createCandyCane({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });

    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.2, 12),
        i % 2 === 0 ? redMat : whiteMat
      );
      seg.position.y = 0.15 + i * 0.2;
      seg.castShadow = true;
      group.add(seg);
    }
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.13, 10, 14, Math.PI), redMat);
    hook.position.set(0.24, 1.25, 0);
    group.add(hook);

    group.scale.setScalar(scale);
    return group;
  },

  createGeometryShape(shapeId = 'circle', colorHex = 0x38bdf8, { scale = 1 } = {}) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.22,
      roughness: 0.28,
      metalness: 0.15
    });

    let mesh;
    switch (shapeId) {
      case 'circle':
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.26, 32), mat);
        mesh.rotation.x = Math.PI / 2;
        break;
      case 'triangle':
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.28, 3), mat);
        mesh.rotation.x = Math.PI / 2;
        mesh.rotation.z = Math.PI;
        break;
      case 'square':
        mesh = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.45, 0.28), mat);
        break;
      case 'rectangle':
        mesh = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.05, 0.28), mat);
        break;
      case 'diamond':
        mesh = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.25, 0.28), mat);
        mesh.rotation.z = Math.PI / 4;
        break;
      case 'hexagon':
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.28, 6), mat);
        mesh.rotation.x = Math.PI / 2;
        break;
      case 'star': {
        const starShape = new THREE.Shape();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 0.96 : 0.44;
          const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (i === 0) starShape.moveTo(x, y);
          else starShape.lineTo(x, y);
        }
        starShape.closePath();
        const geo = new THREE.ExtrudeGeometry(starShape, { depth: 0.24, bevelEnabled: false });
        geo.center();
        mesh = new THREE.Mesh(geo, mat);
        break;
      }
      case 'cube':
        mesh = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.28, 1.28), mat);
        mesh.rotation.set(0.35, 0.55, 0);
        break;
      case 'sphere':
        mesh = new THREE.Mesh(new THREE.SphereGeometry(0.82, 24, 24), mat);
        break;
      case 'cone':
        mesh = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.5, 24), mat);
        break;
      case 'cylinder':
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.4, 24), mat);
        break;
      case 'pyramid':
        mesh = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.45, 4), mat);
        mesh.rotation.y = Math.PI / 4;
        break;
      default:
        mesh = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), mat);
    }

    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    group.scale.setScalar(scale);
    return group;
  },

  createExplorerCharacter({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    const jacketMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.25,
      metalness: 0.5
    });
    const capeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    // Legs
    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.56, 10), pantsMat);
    leftLeg.position.set(-0.17, 0.28, 0);
    leftLeg.castShadow = true;
    rig.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.56, 10), pantsMat);
    rightLeg.position.set(0.17, 0.28, 0);
    rightLeg.castShadow = true;
    rig.add(rightLeg);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.38), jacketMat);
    torso.position.y = 0.88;
    torso.castShadow = true;
    rig.add(torso);

    // Police/Avatar star crest on front
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), goldMat);
    badge.position.set(0, 0.94, 0.21);
    rig.add(badge);

    // Mini Airbender glider cape on back
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.64, 0.08), capeMat);
    cape.position.set(0, 0.84, -0.23);
    cape.rotation.x = 0.18;
    rig.add(cape);

    // Arms
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.52, 10), jacketMat);
    leftArm.position.set(-0.42, 0.88, 0);
    leftArm.rotation.z = 0.22;
    leftArm.castShadow = true;
    rig.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.52, 10), jacketMat);
    rightArm.position.set(0.42, 0.88, 0);
    rightArm.rotation.z = -0.22;
    rightArm.castShadow = true;
    rig.add(rightArm);

    // Head + Police/Explorer cap
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), skinMat);
    head.position.y = 1.54;
    head.castShadow = true;
    rig.add(head);

    for (const ex of [-0.12, 0.12]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
      eye.position.set(ex, 1.56, 0.31);
      rig.add(eye);
    }

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.39, 0.22, 16), jacketMat);
    cap.position.y = 1.82;
    rig.add(cap);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.28), goldMat);
    visor.position.set(0, 1.74, 0.26);
    rig.add(visor);

    // Soft ground shadow ring (stays on floor when jumping)
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 20),
      new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.42 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.05;
    group.add(shadow);

    group.userData = { rig, leftLeg, rightLeg, leftArm, rightArm, shadow };
    group.scale.setScalar(scale);
    return group;
  },

  /**
   * Builds a cute female Minnie-Mouse-inspired 3D character with iconic round mouse ears,
   * oversized pink polka-dot hair bow, flared polka-dot dress, white gloves, bow shoes, and bouncy tail!
   */
  createMinnieCharacter({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    // Crisp procedural polka-dot fabric texture for her dress & bow
    const dotCanvas = document.createElement('canvas');
    dotCanvas.width = 128;
    dotCanvas.height = 128;
    const dctx = dotCanvas.getContext('2d');
    dctx.fillStyle = '#e11d48';
    dctx.fillRect(0, 0, 128, 128);
    dctx.fillStyle = '#ffffff';
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const x = col * 32 + (row % 2 === 0 ? 16 : 0);
        const y = row * 32 + 16;
        dctx.beginPath();
        dctx.arc(x, y, 8.5, 0, Math.PI * 2);
        dctx.fill();
      }
    }
    const polkaTex = new THREE.CanvasTexture(dotCanvas);
    polkaTex.colorSpace = THREE.SRGBColorSpace;
    polkaTex.wrapS = THREE.RepeatWrapping;
    polkaTex.wrapT = THREE.RepeatWrapping;
    polkaTex.repeat.set(2.5, 1.6);

    const furMat = new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.5 });
    const faceMat = new THREE.MeshStandardMaterial({ color: 0xffe4c4, roughness: 0.55 });
    const dressMat = new THREE.MeshStandardMaterial({ map: polkaTex, roughness: 0.42 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32, metalness: 0.12 });
    const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    // Legs + cute cartoon yellow bow shoes
    const makeLeg = (sx) => {
      const legGroup = new THREE.Group();
      legGroup.position.set(sx, 0.52, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.44, 10), furMat);
      leg.position.y = -0.22;
      leg.castShadow = true;
      legGroup.add(leg);

      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), shoeMat);
      shoe.scale.set(0.95, 0.65, 1.35);
      shoe.position.set(0, -0.44, 0.07);
      shoe.castShadow = true;
      legGroup.add(shoe);

      const shoeBow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.06), pinkMat);
      shoeBow.position.set(0, -0.35, 0.17);
      legGroup.add(shoeBow);
      return legGroup;
    };
    const leftLeg = makeLeg(-0.16);
    const rightLeg = makeLeg(0.16);
    rig.add(leftLeg, rightLeg);

    // Flared polka-dot skirt + ruffled white petticoat trim + bodice
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.62, 20), dressMat);
    skirt.position.y = 0.72;
    skirt.castShadow = true;
    rig.add(skirt);

    const ruffle = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.065, 8, 24), whiteMat);
    ruffle.rotation.x = Math.PI / 2;
    ruffle.position.y = 0.43;
    rig.add(ruffle);

    const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.34, 14), furMat);
    bodice.position.y = 1.12;
    bodice.castShadow = true;
    rig.add(bodice);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 18), whiteMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.26;
    rig.add(collar);

    // Slender arms + cute puffed sleeves + white cartoon gloves!
    const makeArm = (sx) => {
      const armGroup = new THREE.Group();
      armGroup.position.set(sx * 0.32, 1.18, 0);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), dressMat);
      puff.castShadow = true;
      armGroup.add(puff);

      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.44, 10), furMat);
      arm.position.set(sx * 0.1, -0.22, 0);
      arm.rotation.z = sx * -0.24;
      arm.castShadow = true;
      armGroup.add(arm);

      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), whiteMat);
      glove.position.set(sx * 0.16, -0.44, 0.03);
      glove.castShadow = true;
      armGroup.add(glove);
      return armGroup;
    };
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    rig.add(leftArm, rightArm);

    // Cute curved mouse tail behind skirt
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 6, 14, Math.PI * 1.1), furMat);
    tail.position.set(0, 0.56, -0.45);
    tail.rotation.y = Math.PI / 2;
    tail.rotation.z = -0.35;
    rig.add(tail);

    // Mouse Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), furMat);
    head.position.y = 1.58;
    head.castShadow = true;
    rig.add(head);

    // Sweet cream face & muzzle
    const faceMask = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 14), faceMat);
    faceMask.scale.set(0.95, 0.88, 0.65);
    faceMask.position.set(0, 1.54, 0.18);
    rig.add(faceMask);

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), faceMat);
    snout.scale.set(1.1, 0.78, 1.0);
    snout.position.set(0, 1.46, 0.34);
    rig.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), eyeMat);
    nose.scale.set(1.15, 0.85, 0.9);
    nose.position.set(0, 1.5, 0.48);
    rig.add(nose);

    // Expressive eyes + eyelashes + rosy cheeks
    for (const sx of [-1, 1]) {
      const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), whiteMat);
      eyeWhite.scale.set(0.82, 1.18, 0.5);
      eyeWhite.position.set(sx * 0.11, 1.62, 0.33);
      rig.add(eyeWhite);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), eyeMat);
      pupil.scale.set(0.85, 1.15, 0.6);
      pupil.position.set(sx * 0.11, 1.61, 0.37);
      rig.add(pupil);

      // Cute tilted eyelash accent
      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.02), eyeMat);
      lash.position.set(sx * 0.17, 1.7, 0.35);
      lash.rotation.z = sx * 0.45;
      rig.add(lash);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), cheekMat);
      cheek.scale.set(1.1, 0.7, 0.4);
      cheek.position.set(sx * 0.21, 1.5, 0.31);
      rig.add(cheek);
    }

    // Iconic big round mouse ears!
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.09, 20), furMat);
      ear.rotation.x = Math.PI / 2;
      ear.rotation.z = sx * -0.18;
      ear.position.set(sx * 0.36, 1.98, -0.02);
      ear.castShadow = true;
      rig.add(ear);
    }

    // Oversized pink polka-dot hair bow perched right between the ears!
    const bowGroup = new THREE.Group();
    bowGroup.position.set(0, 1.97, 0.08);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), dressMat);
    knot.scale.set(1.0, 0.9, 0.8);
    bowGroup.add(knot);
    for (const sx of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), dressMat);
      loop.scale.set(1.15, 0.82, 0.55);
      loop.position.set(sx * 0.23, 0.04, 0);
      loop.rotation.z = sx * 0.22;
      loop.castShadow = true;
      bowGroup.add(loop);
    }
    rig.add(bowGroup);

    // Soft ground shadow ring
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.48, 20),
      new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.42 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.05;
    group.add(shadow);

    group.userData = { rig, leftLeg, rightLeg, leftArm, rightArm, shadow };
    group.scale.setScalar(scale);
    return group;
  },

  /**
   * Builds a 3D Numberblocks-inspired character (1–20+) with show-accurate colors,
   * stacked unit cubes, Square/Octoblock/Ten-block shapes, cartoon face, and floating Numberling!
   */
  createNumberblock(num, { scale = 1, showNumberling = true, cubeSize = 0.42 } = {}) {
    const n = Math.max(1, Math.min(25, Math.round(num)));
    const group = new THREE.Group();

    const palette = {
      1: [0xef4444],
      2: [0xf97316],
      3: [0xfacc15],
      4: [0x22c55e],
      5: [0x0ea5e9],
      6: [0x7c3aed],
      7: [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0x6366f1, 0xa855f7],
      8: [0xec4899],
      9: [0xcbd5e1, 0x94a3b8, 0x64748b],
      10: [0xf8fafc]
    };

    // Determine (col, row) coordinates of each unit cube to match classic Numberblock silhouettes
    const coords = [];
    if (n <= 3) {
      for (let r = 0; r < n; r++) coords.push([0, r, palette[n][0]]);
    } else if (n === 4) {
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) coords.push([c - 0.5, r, palette[4][0]]);
    } else if (n === 5) {
      for (let r = 0; r < 5; r++) coords.push([0, r, palette[5][0]]);
    } else if (n === 6) {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) coords.push([c - 0.5, r, palette[6][0]]);
    } else if (n === 7) {
      for (let r = 0; r < 7; r++) coords.push([0, r, palette[7][r]]);
    } else if (n === 8) {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) coords.push([c - 0.5, r, palette[8][0]]);
    } else if (n === 9) {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) coords.push([c - 1, r, palette[9][c]]);
      }
    } else if (n === 10) {
      for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) coords.push([c - 0.5, r, 0xf8fafc]);
    } else {
      // 11..20+: White Ten-frame (2x5) on left + colored unit cubes on right!
      const tens = Math.floor(n / 10);
      const ones = n % 10;
      const totalCols = tens * 2 + (ones > 0 ? (ones >= 6 ? 2 : 1) : 0);
      const leftStart = -(totalCols - 1) / 2;

      for (let t = 0; t < tens; t++) {
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 2; c++) {
            coords.push([leftStart + t * 2 + c, r, 0xf8fafc]);
          }
        }
      }
      if (ones > 0) {
        const unitColors = palette[ones] || [0x38bdf8];
        const unitCols = ones >= 6 ? 2 : 1;
        for (let i = 0; i < ones; i++) {
          const uc = i % unitCols;
          const ur = Math.floor(i / unitCols);
          const hex = unitColors[i % unitColors.length];
          coords.push([leftStart + tens * 2 + uc, ur, hex]);
        }
      }
    }

    const gap = cubeSize * 1.04;
    const cubeGeo = new THREE.BoxGeometry(cubeSize * 0.94, cubeSize * 0.94, cubeSize * 0.94);
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.35 });
    const cubeEdgesGeo = new THREE.EdgesGeometry(cubeGeo);

    let maxY = 0;
    const matCache = new Map();
    const unitCubes = [];

    for (const [cx, cy, hex] of coords) {
      if (!matCache.has(hex)) {
        matCache.set(
          hex,
          new THREE.MeshStandardMaterial({
            color: hex,
            roughness: 0.32,
            metalness: 0.08
          })
        );
      }
      const cube = new THREE.Mesh(cubeGeo, matCache.get(hex));
      const py = 0.24 + (cy + 0.5) * gap;
      cube.position.set(cx * gap, py, 0);
      cube.castShadow = true;
      cube.receiveShadow = true;
      cube.add(new THREE.LineSegments(cubeEdgesGeo, edgeMat));
      group.add(cube);
      unitCubes.push(cube);
      if (py > maxY) maxY = py;
    }

    // Little legs at bottom
    const footMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    for (const fx of [-cubeSize * 0.38, cubeSize * 0.38]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(cubeSize * 0.34, 0.22, cubeSize * 0.45), footMat);
      foot.position.set(fx, 0.11, 0.05);
      group.add(foot);
    }

    // Expressive cartoon eyes & smile on top block row
    const eyeY = maxY + cubeSize * 0.02;
    const eyeZ = cubeSize * 0.49;
    const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyePupil = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    if (n === 1) {
      // Iconic One cyclops eye!
      const ew = new THREE.Mesh(new THREE.SphereGeometry(cubeSize * 0.22, 12, 12), eyeWhite);
      ew.scale.set(1, 1, 0.45);
      ew.position.set(0, eyeY + 0.04, eyeZ);
      group.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(cubeSize * 0.11, 10, 10), eyePupil);
      ep.position.set(0, eyeY + 0.04, eyeZ + 0.04);
      group.add(ep);
    } else {
      for (const ex of [-cubeSize * 0.2, cubeSize * 0.2]) {
        const ew = new THREE.Mesh(new THREE.SphereGeometry(cubeSize * 0.14, 10, 10), eyeWhite);
        ew.scale.set(1, 1, 0.45);
        ew.position.set(ex, eyeY + 0.04, eyeZ);
        group.add(ew);
        const ep = new THREE.Mesh(new THREE.SphereGeometry(cubeSize * 0.075, 8, 8), eyePupil);
        ep.position.set(ex, eyeY + 0.04, eyeZ + 0.03);
        group.add(ep);
      }
    }

    const smile = new THREE.Mesh(
      new THREE.BoxGeometry(cubeSize * 0.32, cubeSize * 0.07, 0.04),
      eyePupil
    );
    smile.position.set(0, eyeY - cubeSize * 0.18, eyeZ);
    group.add(smile);

    // Floating Numberling badge above head
    if (showNumberling) {
      const badgeColor = n === 10 ? '#ef4444' : `#${(palette[n]?.[0] || 0x38bdf8).toString(16).padStart(6, '0')}`;
      const badge = this.createBlockTile(String(n), {
        width: 0.72,
        height: 0.62,
        depth: 0.14,
        color: 0x0f172a,
        bg: '#0f172a',
        fg: '#ffffff',
        border: badgeColor
      });
      badge.position.set(0, maxY + cubeSize * 0.98, 0);
      group.add(badge);
      group.userData.numberling = badge;
    }

    group.userData.unitCubes = unitCubes;
    group.userData.topY = maxY + cubeSize * 0.5;
    group.scale.setScalar(scale);
    return group;
  },

  /**
   * Builds a 3D Alphablocks-inspired living letter cube with vowel/consonant styling,
   * expressive eyes, holding-hand pegs, and crisp letter badge!
   */
  createAlphablock(letter = 'A', { scale = 1, showFace = true } = {}) {
    const ch = String(letter).toUpperCase();
    const isVowel = 'AEIOU'.includes(ch);
    const vowelColor = 0xef4444;
    const consonantPalette = [0x3b82f6, 0x22c55e, 0xa855f7, 0xf97316, 0x0ea5e9, 0x10b981, 0xec4899];
    const colorHex = isVowel
      ? vowelColor
      : consonantPalette[ch.charCodeAt(0) % consonantPalette.length];
    const borderHex = isVowel ? '#fde047' : '#e0f2fe';
    const bgHex = `#${colorHex.toString(16).padStart(6, '0')}`;

    const group = new THREE.Group();

    const body = this.createBlockTile(ch, {
      width: 1.08,
      height: 1.08,
      depth: 0.85,
      color: colorHex,
      bg: bgHex,
      fg: '#ffffff',
      border: borderHex
    });
    body.position.y = 0.74;
    group.add(body);

    // Little boots/feet
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    for (const fx of [-0.26, 0.26]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.34), bootMat);
      foot.position.set(fx, 0.1, 0.06);
      group.add(foot);
    }

    // Little holding-hands arms!
    const armMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.4 });
    for (const sx of [-0.62, 0.62]) {
      const arm = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), armMat);
      arm.position.set(sx, 0.72, 0);
      group.add(arm);
    }

    // Expressive cartoon eyes perched atop the Alphablock cube
    if (showFace) {
      const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const eyePupil = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      for (const ex of [-0.18, 0.18]) {
        const ew = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), eyeWhite);
        ew.position.set(ex, 1.38, 0.22);
        group.add(ew);
        const ep = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyePupil);
        ep.position.set(ex, 1.39, 0.34);
        group.add(ep);
      }
    }

    group.scale.setScalar(scale);
    return group;
  },

  createBanana({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.36, -0.05, 0),
      new THREE.Vector3(0, 0.28, 0),
      new THREE.Vector3(0.36, -0.05, 0)
    );
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.11, 10, false),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 })
    );
    tube.castShadow = true;
    group.add(tube);

    const tipMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    for (const px of [-0.37, 0.37]) {
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), tipMat);
      tip.position.set(px, -0.06, 0);
      group.add(tip);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createBananaBunch({ scale = 1, count = 3 } = {}) {
    const group = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const b = this.createBanana({ scale: 0.9 });
      b.position.set(0, 0.28, (i - (count - 1) / 2) * 0.22);
      b.rotation.z = (i - (count - 1) / 2) * 0.18;
      group.add(b);
    }
    group.scale.setScalar(scale);
    return group;
  },

  createYellowHat({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.08, 20), hatMat);
    brim.position.y = 0.04;
    brim.castShadow = true;
    group.add(brim);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.39, 0.14, 18), bandMat);
    band.position.y = 0.14;
    group.add(band);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.52, 18), hatMat);
    crown.position.y = 0.44;
    crown.castShadow = true;
    group.add(crown);

    group.scale.setScalar(scale);
    return group;
  },

  createCuriousMonkey({ scale = 1, wearingHat = true } = {}) {
    const group = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0x7c3f16, roughness: 0.72 });
    const tanMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.65 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 16), furMat);
    body.scale.set(0.9, 1.15, 0.85);
    body.position.y = 0.68;
    body.castShadow = true;
    group.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), tanMat);
    belly.position.set(0, 0.66, 0.22);
    group.add(belly);

    // Head + tan muzzle + big round monkey ears
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), furMat);
    head.position.y = 1.42;
    head.castShadow = true;
    group.add(head);

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), tanMat);
    muzzle.scale.set(1.05, 0.85, 0.78);
    muzzle.position.set(0, 1.34, 0.22);
    group.add(muzzle);

    for (const sx of [-0.4, 0.4]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), furMat);
      ear.position.set(sx, 1.46, 0);
      group.add(ear);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), tanMat);
      inner.position.set(sx * 1.02, 1.46, 0.08);
      group.add(inner);
    }

    for (const ex of [-0.13, 0.13]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), whiteMat);
      ew.position.set(ex, 1.48, 0.34);
      group.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
      ep.position.set(ex, 1.48, 0.39);
      group.add(ep);
    }

    // Arms & legs
    for (const sx of [-0.45, 0.45]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.56, 8), furMat);
      arm.position.set(sx, 0.78, 0.08);
      arm.rotation.z = sx > 0 ? -0.45 : 0.45;
      group.add(arm);
    }
    for (const lx of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.42, 8), furMat);
      leg.position.set(lx, 0.22, 0);
      group.add(leg);
    }

    // Curled tail
    const tailCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0.45, -0.35),
      new THREE.Vector3(0.35, 0.65, -0.75),
      new THREE.Vector3(0.15, 1.1, -0.65)
    );
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.055, 8, false), furMat);
    group.add(tail);

    if (wearingHat) {
      const hat = this.createYellowHat({ scale: 0.75 });
      hat.position.y = 1.72;
      group.add(hat);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createCoin(cents = 1, { scale = 1 } = {}) {
    const isCopper = cents === 1;
    const hex = isCopper ? 0xd97706 : 0x94a3b8;
    const bg = isCopper ? '#78350f' : '#334155';
    const border = isCopper ? '#fbbf24' : '#e2e8f0';
    const label = `${cents}¢`;
    const sub = cents === 1 ? 'PENNY' : cents === 5 ? 'NICKEL' : 'DIME';
    const sizeScale = cents === 5 ? 1.15 : cents === 10 ? 0.92 : 1.0;

    const group = new THREE.Group();
    const tex = this.createLabelTexture(label, {
      bg,
      fg: '#ffffff',
      border,
      subtext: sub,
      size: 512,
      aspectRatio: 1
    });
    const edgeMat = new THREE.MeshStandardMaterial({ color: hex, metalness: 0.75, roughness: 0.25 });
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.35,
      metalness: 0.35,
      roughness: 0.4
    });
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75 * sizeScale, 0.75 * sizeScale, 0.16, 28),
      [edgeMat, faceMat, faceMat]
    );
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = true;
    const pivot = new THREE.Group();
    pivot.rotation.z = Math.PI / 2;
    pivot.add(disc);
    group.add(pivot);
    group.scale.setScalar(scale);
    return group;
  },

  createAnalogClock(hour = 3, minute = 0, { scale = 1 } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const cx = 256;
    const cy = 256;

    ctx.fillStyle = '#fefce8';
    ctx.beginPath();
    ctx.arc(cx, cy, 240, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 20;
    ctx.stroke();

    // Numbers 1–12
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 44px "Fredoka", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let n = 1; n <= 12; n++) {
      const ang = (n / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(String(n), cx + Math.cos(ang) * 180, cy + Math.sin(ang) * 180);
    }

    // Minute hand (long blue)
    const minAng = (minute / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(minAng) * 150, cy + Math.sin(minAng) * 150);
    ctx.stroke();

    // Hour hand (short red)
    const hrAng = (((hour % 12) + minute / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hrAng) * 102, cy + Math.sin(hrAng) * 102);
    ctx.stroke();

    // Center cap
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;

    const group = new THREE.Group();
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35 });
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.35
    });
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.15, 0.25, 32),
      [rimMat, faceMat, rimMat]
    );
    body.rotation.x = Math.PI / 2;
    body.castShadow = true;
    const pivot = new THREE.Group();
    pivot.rotation.z = Math.PI / 2;
    pivot.add(body);
    group.add(pivot);
    group.scale.setScalar(scale);
    return group;
  },

  createMenorah({ scale = 1, litCount = 8, includeShamash = true } = {}) {
    const group = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.78,
      roughness: 0.22,
      emissive: 0xb45309,
      emissiveIntensity: 0.12
    });
    const blueWaxMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 });
    const whiteWaxMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });

    // Ornate tiered base
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 0.22, 16), goldMat);
    base1.position.y = 0.11;
    base1.castShadow = true;
    group.add(base1);
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 0.2, 16), goldMat);
    base2.position.y = 0.3;
    group.add(base2);

    // Central stem
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.85, 12), goldMat);
    stem.position.y = 1.25;
    stem.castShadow = true;
    group.add(stem);

    // 4 curved paired branches (8 outer candle cups)
    const branchRadii = [0.46, 0.82, 1.18, 1.54];
    const branchY = 1.85;
    for (const r of branchRadii) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.065, 8, 24, Math.PI),
        goldMat
      );
      arc.rotation.z = Math.PI;
      arc.position.set(0, branchY, 0);
      arc.castShadow = true;
      group.add(arc);
    }

    const candles = [];
    const flames = [];
    const xPositions = [-1.54, -1.18, -0.82, -0.46, 0, 0.46, 0.82, 1.18, 1.54];

    xPositions.forEach((cx, idx) => {
      const isShamash = idx === 4;
      const cupY = isShamash ? 2.24 : branchY + 0.04;

      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.16, 12), goldMat);
      cup.position.set(cx, cupY, 0);
      group.add(cup);

      const waxH = isShamash ? 0.68 : 0.56;
      const wax = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.08, waxH, 10),
        isShamash || idx % 2 === 0 ? whiteWaxMat : blueWaxMat
      );
      wax.position.set(cx, cupY + waxH * 0.5 + 0.04, 0);
      wax.castShadow = true;
      group.add(wax);

      // Glowing teardrop flame
      const flameGroup = new THREE.Group();
      flameGroup.position.set(cx, cupY + waxH + 0.18, 0);
      const outerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.1, 0.3, 10),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      const innerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.18, 8),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      innerFlame.position.y = -0.03;
      flameGroup.add(outerFlame, innerFlame);

      // Determine lit state (left-to-right or right-to-left across the 8 main candles)
      const mainIdx = idx < 4 ? idx : idx > 4 ? idx - 1 : -1;
      const isLit = isShamash ? includeShamash : mainIdx < litCount;
      flameGroup.visible = isLit;
      group.add(flameGroup);

      candles.push({ idx, mainIdx, isShamash, x: cx, cup, wax, flame: flameGroup });
      if (!isShamash) flames.push(flameGroup);
    });

    group.userData.candles = candles;
    group.userData.flames = flames;
    group.scale.setScalar(scale);
    return group;
  },

  createDreidel({ scale = 1, color = 0x2563eb } = {}) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.3,
      metalness: 0.2
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.7,
      roughness: 0.25
    });

    // Tapered bottom spinning point
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.68, 4), bodyMat);
    tip.rotation.x = Math.PI;
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 0.34;
    tip.castShadow = true;
    group.add(tip);

    // 4-sided cube body with Hebrew letters נ ג ה ש
    const letters = ['נ', 'ג', 'ה', 'ש'];
    const faceMats = letters.map((ch) => {
      const tex = this.createLabelTexture(ch, {
        bg: '#1d4ed8',
        fg: '#fef08a',
        border: '#facc15',
        size: 192
      });
      return new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: 0xffffff,
        emissiveIntensity: 0.28,
        roughness: 0.35
      });
    });
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.82, 0.78),
      [faceMats[0], faceMats[1], goldMat, bodyMat, faceMats[2], faceMats[3]]
    );
    cube.position.y = 1.08;
    cube.castShadow = true;
    group.add(cube);

    // Top handle
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.52, 10), goldMat);
    handle.position.y = 1.72;
    handle.castShadow = true;
    group.add(handle);

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), goldMat);
    knob.position.y = 2.0;
    group.add(knob);

    group.scale.setScalar(scale);
    return group;
  },

  createGeltCoin({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.78,
      roughness: 0.22,
      emissive: 0xd97706,
      emissiveIntensity: 0.18
    });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.12, 20), goldMat);
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = true;
    group.add(disc);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.04, 8, 22),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.85, roughness: 0.2 })
    );
    rim.position.z = 0.06;
    group.add(rim);

    group.scale.setScalar(scale);
    return group;
  },

  createStarOfDavid({ scale = 1, color = 0xfde047 } = {}) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.35,
      metalness: 0.65,
      roughness: 0.22
    });
    const makeTri = (flip) => {
      const shape = new THREE.Shape();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + (flip ? -Math.PI / 2 : Math.PI / 2);
        const x = Math.cos(a) * 0.7;
        const y = Math.sin(a) * 0.7;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();
      const hole = new THREE.Path();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + (flip ? -Math.PI / 2 : Math.PI / 2);
        const x = Math.cos(a) * 0.44;
        const y = Math.sin(a) * 0.44;
        if (i === 0) hole.moveTo(x, y);
        else hole.lineTo(x, y);
      }
      hole.closePath();
      shape.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false });
      geo.translate(0, 0, -0.07);
      return new THREE.Mesh(geo, mat);
    };
    group.add(makeTri(false), makeTri(true));
    group.scale.setScalar(scale);
    return group;
  },

  /** Creates a crisp Minecraft-style procedural pixel-art voxel texture (cached by kind). */
  _getVoxelTexture(kind) {
    if (!this._voxelTexCache) this._voxelTexCache = new Map();
    if (this._voxelTexCache.has(kind)) return this._voxelTexCache.get(kind);

    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const palettes = {
      grass_top: ['#22c55e', '#16a34a', '#4ade80', '#15803d'],
      grass_side: ['#78350f', '#6b4226', '#5c3a21', '#854d0e'],
      dirt: ['#78350f', '#6b4226', '#5c3a21', '#854d0e'],
      wood: ['#7c2d12', '#6b3416', '#582810', '#8b4513'],
      plank: ['#d97706', '#b45309', '#c26912', '#e08b1b'],
      stone: ['#94a3b8', '#64748b', '#788598', '#475569'],
      brick: ['#b91c1c', '#991b1b', '#c82d2d', '#7f1d1d'],
      gold: ['#facc15', '#eab308', '#fde047', '#ca8a04'],
      diamond: ['#64748b', '#475569', '#38bdf8', '#22d3ee'],
      emerald: ['#64748b', '#475569', '#10b981', '#34d399'],
      leaves: ['#15803d', '#166534', '#22c55e', '#14532d'],
      glass: ['#bae6fd', '#e0f2fe', '#7dd3fc', '#ffffff'],
      craft: ['#b45309', '#92400e', '#d97706', '#78350f'],
      redstone_ore: ['#64748b', '#475569', '#ef4444', '#fca5a5'],
      redstone_block: ['#dc2626', '#b91c1c', '#ef4444', '#991b1b'],
      redstone_lamp_off: ['#5c3a21', '#451a03', '#78350f', '#3b1d0a'],
      redstone_lamp_on: ['#fef08a', '#fde047', '#f59e0b', '#ffffff']
    };
    const pal = palettes[kind] || palettes.stone;

    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const h = (x * 13 + y * 29 + x * y * 7) % 13;
        let col = pal[h % pal.length];
        if (kind === 'grass_side') {
          if (y < 2 || (y === 2 && h % 2 === 0)) {
            col = h % 2 === 0 ? '#22c55e' : '#4ade80';
          }
        } else if (kind === 'plank') {
          col = y % 2 === 0 ? pal[0] : pal[1];
          if (y === 3 || y === 7) col = '#78350f';
        } else if (kind === 'brick') {
          const isMortar = y % 2 === 1 || (x + (Math.floor(y / 2) % 2) * 2) % 4 === 0;
          col = isMortar ? '#e2e8f0' : pal[h % 3];
        } else if (kind === 'diamond' || kind === 'emerald' || kind === 'redstone_ore') {
          const isOre = (x === 2 && y === 2) || (x === 3 && y === 2) || (x === 5 && y === 4) || (x === 2 && y === 5) || (x === 5 && y === 5);
          col = isOre ? pal[2 + (h % 2)] : pal[h % 2];
        } else if (kind === 'redstone_lamp_off' || kind === 'redstone_lamp_on') {
          const isFrame = x === 0 || y === 0 || x === 7 || y === 7 || ((x === 3 || x === 4) && (y === 0 || y === 7));
          const isCenter = x >= 2 && x <= 5 && y >= 2 && y <= 5;
          if (kind === 'redstone_lamp_on') {
            col = isFrame ? '#78350f' : isCenter ? '#ffffff' : pal[h % 2];
          } else {
            col = isFrame ? '#292524' : isCenter ? '#78350f' : pal[h % 2];
          }
        } else if (kind === 'glass') {
          const isBorder = x === 0 || y === 0 || x === 7 || y === 7;
          const isGlint = (x === 2 && y === 2) || (x === 3 && y === 1);
          col = isBorder ? '#38bdf8' : isGlint ? '#ffffff' : '#bae6fd';
        } else if (kind === 'craft') {
          const isGrid = x === 0 || y === 0 || x === 7 || y === 7 || x === 3 || x === 5 || y === 3 || y === 5;
          col = isGrid ? '#451a03' : pal[h % 3];
        }
        ctx.fillStyle = col;
        ctx.fillRect(x * 8, y * 8, 8, 8);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    tex.userData.__shared = true;
    this._voxelTexCache.set(kind, tex);
    return tex;
  },

  _getVoxelBoxGeo(size = 1.0, isGrass = false) {
    if (!this._voxelGeoCache) this._voxelGeoCache = new Map();
    const key = `${Number(size).toFixed(3)}:${isGrass ? 'grass' : 'std'}`;
    if (this._voxelGeoCache.has(key)) return this._voxelGeoCache.get(key);
    const geo = new THREE.BoxGeometry(size, size, size);
    if (isGrass && geo.index) {
      // Reorder the 36 BoxGeometry indices into 3 contiguous groups (4 sides, top, bottom) -> 3 calls instead of 6!
      const src = geo.index.array;
      const reordered = new src.constructor(36);
      // +X (0..5), -X (6..11), +Z (24..29), -Z (30..35) -> materialIndex 0 (sides)
      reordered.set(src.subarray(0, 12), 0);
      reordered.set(src.subarray(24, 36), 12);
      // +Y (12..17) -> materialIndex 1 (top)
      reordered.set(src.subarray(12, 18), 24);
      // -Y (18..23) -> materialIndex 2 (bottom)
      reordered.set(src.subarray(18, 24), 30);
      geo.setIndex(new THREE.BufferAttribute(reordered, 1));
      geo.clearGroups();
      geo.addGroup(0, 24, 0);
      geo.addGroup(24, 6, 1);
      geo.addGroup(30, 6, 2);
    } else {
      geo.clearGroups();
    }
    geo.userData.__shared = true;
    this._voxelGeoCache.set(key, geo);
    return geo;
  },

  createVoxelBlock(kind = 'grass', { size = 1.0 } = {}) {
    if (kind === 'grass') {
      const geo = this._getVoxelBoxGeo(size, true);
      const topMat = new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('grass_top'), roughness: 0.78 });
      const sideMat = new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('grass_side'), roughness: 0.82 });
      const botMat = new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('dirt'), roughness: 0.88 });
      const m = new THREE.Mesh(geo, [sideMat, topMat, botMat]);
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    }
    const geo = this._getVoxelBoxGeo(size, false);
    const isGlass = kind === 'glass';
    const mat = new THREE.MeshStandardMaterial({
      map: this._getVoxelTexture(kind),
      roughness: isGlass ? 0.15 : kind === 'gold' || kind === 'diamond' ? 0.28 : 0.75,
      metalness: kind === 'gold' ? 0.65 : kind === 'diamond' ? 0.35 : 0.05,
      transparent: isGlass,
      opacity: isGlass ? 0.68 : 1.0
    });
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = !isGlass;
    m.receiveShadow = true;
    return m;
  },

  createVoxelTree({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const blockGeo = this._getVoxelBoxGeo(0.72, false);
    const woodMat = new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('wood'), roughness: 0.78 });
    const leafMat = new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('leaves'), roughness: 0.78 });

    // Batch all 3 trunk voxels into 1 InstancedMesh & all 14 leaf voxels into 1 InstancedMesh (17 -> 2 draw calls!)
    const dummy = new THREE.Object3D();
    const trunkInst = new THREE.InstancedMesh(blockGeo, woodMat, 3);
    trunkInst.castShadow = true;
    trunkInst.receiveShadow = true;
    for (let y = 0; y < 3; y++) {
      dummy.position.set(0, 0.36 + y * 0.72, 0);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(y, dummy.matrix);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    group.add(trunkInst);

    const leafCoords = [
      [-1, 3, -1], [0, 3, -1], [1, 3, -1],
      [-1, 3, 0], [0, 3, 0], [1, 3, 0],
      [-1, 3, 1], [0, 3, 1], [1, 3, 1],
      [-1, 4, 0], [1, 4, 0], [0, 4, -1], [0, 4, 1], [0, 4, 0]
    ];
    const leafInst = new THREE.InstancedMesh(blockGeo, leafMat, leafCoords.length);
    leafInst.castShadow = true;
    leafInst.receiveShadow = true;
    for (let i = 0; i < leafCoords.length; i++) {
      const [lx, ly, lz] = leafCoords[i];
      dummy.position.set(lx * 0.72, 0.36 + ly * 0.72, lz * 0.72);
      dummy.updateMatrix();
      leafInst.setMatrixAt(i, dummy.matrix);
    }
    leafInst.instanceMatrix.needsUpdate = true;
    group.add(leafInst);

    group.scale.setScalar(scale);
    return group;
  },

  createVoxelHouse({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const s = 0.68;
    // Stone base + oak walls
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(s * 4, s * 1.1, s * 3.4),
      new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('stone'), roughness: 0.8 })
    );
    base.position.y = s * 0.55;
    base.castShadow = true;
    group.add(base);

    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(s * 3.8, s * 2.2, s * 3.2),
      new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('plank'), roughness: 0.75 })
    );
    walls.position.y = s * 2.15;
    walls.castShadow = true;
    group.add(walls);

    // Door & glass windows
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(s * 0.9, s * 1.65, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x582810, roughness: 0.8 })
    );
    door.position.set(0, s * 1.3, s * 1.64);
    group.add(door);

    for (const wx of [-s * 1.15, s * 1.15]) {
      const win = this.createVoxelBlock('glass', { size: s * 0.75 });
      win.position.set(wx, s * 2.25, s * 1.56);
      group.add(win);
    }

    // Stepped voxel roof
    for (let tier = 0; tier < 3; tier++) {
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(s * (4.4 - tier * 1.0), s * 0.55, s * (3.8 - tier * 0.75)),
        new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('brick'), roughness: 0.75 })
      );
      roof.position.y = s * (3.45 + tier * 0.55);
      roof.castShadow = true;
      group.add(roof);
    }

    // Warm glowing Minecraft torch beside the door!
    const torchStick = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.42, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x78350f })
    );
    torchStick.position.set(s * 0.72, s * 1.75, s * 1.74);
    group.add(torchStick);
    const torchFlame = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.14, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    torchFlame.position.set(s * 0.72, s * 2.02, s * 1.74);
    group.add(torchFlame);

    group.scale.setScalar(scale);
    return group;
  },

  /** Blocky Minecraft-style Villager NPC with walking rig. */
  createVoxelVillager({ scale = 1, robeColor = 0x15803d } = {}) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    const robeMat = new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.7 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.65 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.8 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.24), pantsMat);
    leftLeg.position.set(-0.14, 0.28, 0);
    leftLeg.castShadow = true;
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.24), pantsMat);
    rightLeg.position.set(0.14, 0.28, 0);
    rightLeg.castShadow = true;
    rig.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.76, 0.36), robeMat);
    torso.position.y = 0.94;
    torso.castShadow = true;
    rig.add(torso);

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.22), robeMat);
    leftArm.position.set(-0.4, 0.94, 0.08);
    leftArm.rotation.x = -0.35;
    leftArm.castShadow = true;
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.22), robeMat);
    rightArm.position.set(0.4, 0.94, 0.08);
    rightArm.rotation.x = -0.35;
    rightArm.castShadow = true;
    rig.add(leftArm, rightArm);

    // Tall blocky villager head + iconic big nose!
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.48), skinMat);
    head.position.y = 1.64;
    head.castShadow = true;
    rig.add(head);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.18), skinMat);
    nose.position.set(0, 1.54, 0.29);
    rig.add(nose);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.04), pantsMat);
    brow.position.set(0, 1.72, 0.25);
    rig.add(brow);

    for (const ex of [-0.12, 0.12]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.03), eyeMat);
      eye.position.set(ex, 1.64, 0.25);
      rig.add(eye);
    }

    group.userData = { rig, leftLeg, rightLeg, leftArm, rightArm };
    group.scale.setScalar(scale);
    return group;
  },

  /** Adorable blocky Minecraft-style wandering Sheep NPC. */
  createVoxelSheep({ scale = 1, woolColor = 0xf8fafc } = {}) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    const woolMat = new THREE.MeshStandardMaterial({ color: woolColor, roughness: 0.85 });
    const faceMat = new THREE.MeshStandardMaterial({ color: 0xfde2d2, roughness: 0.7 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.64, 1.05), woolMat);
    body.position.y = 0.74;
    body.castShadow = true;
    rig.add(body);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.5), faceMat);
    head.position.set(0, 0.92, 0.66);
    head.castShadow = true;
    rig.add(head);

    const woolCap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.46), woolMat);
    woolCap.position.set(0, 1.12, 0.62);
    rig.add(woolCap);

    for (const ex of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), eyeMat);
      eye.position.set(ex, 0.96, 0.92);
      rig.add(eye);
    }

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.18), faceMat);
    leftLeg.position.set(-0.22, 0.23, 0.34);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.18), faceMat);
    rightLeg.position.set(0.22, 0.23, 0.34);
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.18), faceMat);
    leftArm.position.set(-0.22, 0.23, -0.34);
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.18), faceMat);
    rightArm.position.set(0.22, 0.23, -0.34);
    rig.add(leftLeg, rightLeg, leftArm, rightArm);

    group.userData = { rig, leftLeg, rightLeg, leftArm, rightArm };
    group.scale.setScalar(scale);
    return group;
  },

  /** Friendly themed Town NPC villager / bender / robot / officer with animated walking rig. */
  createTownNPC({
    robeColor = 0x7c3aed,
    accentColor = 0xfbbf24,
    skinColor = 0xfde68a,
    hatType = 'cap', // 'cap' | 'tophat' | 'hood' | 'cone' | 'none'
    isRobot = false,
    scale = 0.9
  } = {}) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    const robeMat = new THREE.MeshStandardMaterial({
      color: robeColor,
      roughness: isRobot ? 0.3 : 0.5,
      metalness: isRobot ? 0.5 : 0.08
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.35,
      metalness: 0.25,
      emissive: isRobot ? accentColor : 0x000000,
      emissiveIntensity: isRobot ? 0.35 : 0
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: isRobot ? 0x94a3b8 : skinColor, roughness: 0.55 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: isRobot ? 0x38bdf8 : 0x0f172a });

    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.52, 10), robeMat);
    leftLeg.position.set(-0.15, 0.26, 0);
    leftLeg.castShadow = true;
    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.52, 10), robeMat);
    rightLeg.position.set(0.15, 0.26, 0);
    rightLeg.castShadow = true;
    rig.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.66, 0.36), robeMat);
    torso.position.y = 0.85;
    torso.castShadow = true;
    rig.add(torso);

    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.61, 0.14, 0.39), accentMat);
    sash.position.y = 0.82;
    rig.add(sash);

    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.48, 8), robeMat);
    leftArm.position.set(-0.39, 0.86, 0);
    leftArm.rotation.z = 0.24;
    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.48, 8), robeMat);
    rightArm.position.set(0.39, 0.86, 0);
    rightArm.rotation.z = -0.24;
    rig.add(leftArm, rightArm);

    const head = new THREE.Mesh(
      isRobot ? new THREE.BoxGeometry(0.58, 0.52, 0.52) : new THREE.SphereGeometry(0.33, 14, 14),
      skinMat
    );
    head.position.y = 1.48;
    head.castShadow = true;
    rig.add(head);

    for (const ex of [-0.11, 0.11]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
      eye.position.set(ex, 1.5, 0.29);
      rig.add(eye);
    }

    if (hatType === 'tophat') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.07, 16), accentMat);
      brim.position.y = 1.76;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.38, 16), robeMat);
      top.position.y = 1.97;
      rig.add(brim, top);
    } else if (hatType === 'cone') {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.58, 12), accentMat);
      cone.position.y = 1.98;
      rig.add(cone);
    } else if (hatType === 'cap') {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.36, 0.2, 14), accentMat);
      cap.position.y = 1.75;
      rig.add(cap);
    }

    group.userData = { rig, leftLeg, rightLeg, leftArm, rightArm };
    group.scale.setScalar(scale);
    return group;
  },

  /** 3D CPU Microchip with instanced metallic DIP pins & glowing golden core! */
  createMicrochip({ scale = 1, glowColor = 0x34d399 } = {}) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.25 });
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.82 });
    const coreMat = new THREE.MeshStandardMaterial({
      color: glowColor,
      emissive: glowColor,
      emissiveIntensity: 0.72,
      roughness: 0.25
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.36, 1.5), bodyMat);
    body.position.y = 0.26;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Recessed glowing core square on top of the chip
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.68), coreMat);
    core.position.y = 0.46;
    group.add(core);

    // Instanced golden DIP legs on all 4 sides (16 pins in 1 draw call!)
    const pinGeo = new THREE.BoxGeometry(0.11, 0.2, 0.28);
    const pinsInst = new THREE.InstancedMesh(pinGeo, pinMat, 16);
    const dummy = new THREE.Object3D();
    let idx = 0;
    const offsets = [-0.48, -0.16, 0.16, 0.48];
    for (const off of offsets) {
      // North & South sides
      for (const sz of [-0.84, 0.84]) {
        dummy.position.set(off, 0.14, sz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        pinsInst.setMatrixAt(idx++, dummy.matrix);
      }
      // East & West sides
      for (const sx of [-0.84, 0.84]) {
        dummy.position.set(sx, 0.14, off);
        dummy.rotation.set(0, Math.PI / 2, 0);
        dummy.updateMatrix();
        pinsInst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    pinsInst.instanceMatrix.needsUpdate = true;
    group.add(pinsInst);

    group.scale.setScalar(scale);
    return group;
  },

  /** 3D Circuit Board LED component (metallic legs + dome bulb). */
  createCircuitLED({ color = 0x22d3ee, lit = true, scale = 1 } = {}) {
    const group = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: lit ? color : 0x475569,
      emissive: lit ? color : 0x000000,
      emissiveIntensity: lit ? 0.95 : 0,
      roughness: 0.18,
      metalness: 0.1
    });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.14, 14), baseMat);
    base.position.y = 0.07;
    group.add(base);

    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.38, 14), bulbMat);
    cyl.position.y = 0.33;
    cyl.castShadow = true;
    group.add(cyl);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), bulbMat);
    dome.position.y = 0.52;
    group.add(dome);

    for (const lx of [-0.1, 0.1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 6), legMat);
      leg.position.set(lx, 0.02, 0);
      group.add(leg);
    }

    group.userData.bulbMat = bulbMat;
    group.userData.ledColor = color;
    group.scale.setScalar(scale);
    return group;
  },

  /** Adorable 3D programmable Code-Bot with glowing visor, antenna LED, and directional arrow! */
  createCodeBot({ scale = 1, accentColor = 0x38bdf8 } = {}) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.28 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.38, metalness: 0.35 });
    const visorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.4 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.85,
      roughness: 0.2
    });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });

    // Twin wheels/treads
    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 14), wheelMat);
    leftLeg.rotation.z = Math.PI / 2;
    leftLeg.position.set(-0.38, 0.22, 0);
    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 14), wheelMat);
    rightLeg.rotation.z = Math.PI / 2;
    rightLeg.position.set(0.38, 0.22, 0);
    rig.add(leftLeg, rightLeg);

    // Rounded chassis
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.56), bodyMat);
    torso.position.y = 0.56;
    torso.castShadow = true;
    rig.add(torso);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.6), trimMat);
    belt.position.y = 0.36;
    rig.add(belt);

    // Bright glowing forward-pointing arrow badge on front chest (+Z is forward!)
    const arrowCone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 3), glowMat);
    arrowCone.rotation.x = Math.PI / 2;
    arrowCone.position.set(0, 0.58, 0.34);
    rig.add(arrowCone);

    // Arms
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.16), trimMat);
    leftArm.position.set(-0.44, 0.6, 0.04);
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.16), trimMat);
    rightArm.position.set(0.44, 0.6, 0.04);
    rig.add(leftArm, rightArm);

    // Cute wide screen head with glowing cyan eyes
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.5), bodyMat);
    head.position.y = 1.12;
    head.castShadow = true;
    rig.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.08), visorMat);
    visor.position.set(0, 1.14, 0.24);
    rig.add(visor);

    for (const ex of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.04), glowMat);
      eye.position.set(ex, 1.14, 0.28);
      rig.add(eye);
    }

    // Antenna + blinking LED tip
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 6), trimMat);
    stem.position.y = 1.44;
    rig.add(stem);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), glowMat);
    tip.position.y = 1.6;
    rig.add(tip);

    group.userData = { rig, leftLeg, rightLeg, leftArm, rightArm, antennaTip: tip, glowMat };
    group.scale.setScalar(scale);
    return group;
  },

  /** Authentic Minecraft Redstone Torch (wood stick + glowing crimson crystal tip). */
  createRedstoneTorch({ scale = 1, lit = true } = {}) {
    const group = new THREE.Group();
    const stick = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.78, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    stick.position.y = 0.39;
    stick.castShadow = true;
    group.add(stick);

    const tipMat = new THREE.MeshStandardMaterial({
      color: lit ? 0xef4444 : 0x5c1a1a,
      emissive: lit ? 0xdc2626 : 0x000000,
      emissiveIntensity: lit ? 1.1 : 0,
      roughness: 0.25
    });
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), tipMat);
    tip.position.y = 0.86;
    group.add(tip);

    group.userData = { tipMat, tip };
    group.scale.setScalar(scale);
    return group;
  },

  /** Authentic Minecraft Redstone Lever (cobblestone base + pivoting handle). */
  createRedstoneLever({ scale = 1, on = false } = {}) {
    const group = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.22, 0.68),
      new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('stone'), roughness: 0.85 })
    );
    base.position.y = 0.11;
    base.castShadow = true;
    group.add(base);

    const pivot = new THREE.Group();
    pivot.position.y = 0.2;
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.72, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 })
    );
    handle.position.y = 0.34;
    handle.castShadow = true;
    pivot.add(handle);

    const knobMat = new THREE.MeshStandardMaterial({
      color: on ? 0xef4444 : 0x94a3b8,
      emissive: on ? 0xdc2626 : 0x000000,
      emissiveIntensity: on ? 0.9 : 0
    });
    const knob = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.2), knobMat);
    knob.position.y = 0.7;
    pivot.add(knob);

    pivot.rotation.x = on ? 0.55 : -0.55;
    group.add(pivot);

    group.userData = { pivot, knobMat };
    group.scale.setScalar(scale);
    return group;
  },

  /** Authentic Minecraft Redstone Lamp block (dark wood-framed glass when off -> warm golden glow when powered!). */
  createRedstoneLamp({ scale = 1, lit = false } = {}) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      map: this._getVoxelTexture(lit ? 'redstone_lamp_on' : 'redstone_lamp_off'),
      emissive: lit ? 0xf59e0b : 0x000000,
      emissiveIntensity: lit ? 0.85 : 0,
      roughness: lit ? 0.25 : 0.75
    });
    const box = new THREE.Mesh(this._getVoxelBoxGeo(0.92, false), mat);
    box.position.y = 0.46;
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);

    group.userData = {
      mat,
      box,
      setLit: (isLit) => {
        mat.map = this._getVoxelTexture(isLit ? 'redstone_lamp_on' : 'redstone_lamp_off');
        mat.emissive.setHex(isLit ? 0xf59e0b : 0x000000);
        mat.emissiveIntensity = isLit ? 0.88 : 0;
        mat.roughness = isLit ? 0.25 : 0.75;
        mat.needsUpdate = true;
      }
    };
    group.scale.setScalar(scale);
    return group;
  },

  /** Authentic Minecraft Redstone Repeater (stone slab + directional arrow + twin redstone torches). */
  createRedstoneRepeater({ scale = 1, powered = false } = {}) {
    const group = new THREE.Group();
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.2, 0.88),
      new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('stone'), roughness: 0.8 })
    );
    slab.position.y = 0.1;
    slab.castShadow = true;
    group.add(slab);

    const torchMat = new THREE.MeshStandardMaterial({
      color: powered ? 0xef4444 : 0x6b1d1d,
      emissive: powered ? 0xdc2626 : 0x000000,
      emissiveIntensity: powered ? 1.15 : 0
    });
    const arrowMat = new THREE.MeshStandardMaterial({
      color: powered ? 0xfef08a : 0x475569,
      emissive: powered ? 0xf59e0b : 0x000000,
      emissiveIntensity: powered ? 0.8 : 0
    });

    // Twin mini torches pointing forward (+Z)
    for (const tz of [-0.22, 0.22]) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), torchMat);
      t.position.set(0, 0.34, tz);
      group.add(t);
    }
    // Crisp directional chevron arrow pointing along +Z
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 3), arrowMat);
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.24, 0.02);
    group.add(arrow);

    group.userData = {
      torchMat,
      arrowMat,
      setPowered: (isOn) => {
        torchMat.color.setHex(isOn ? 0xef4444 : 0x6b1d1d);
        torchMat.emissive.setHex(isOn ? 0xdc2626 : 0x000000);
        torchMat.emissiveIntensity = isOn ? 1.15 : 0;
        arrowMat.color.setHex(isOn ? 0xfef08a : 0x475569);
        arrowMat.emissive.setHex(isOn ? 0xf59e0b : 0x000000);
        arrowMat.emissiveIntensity = isOn ? 0.8 : 0;
      }
    };
    group.scale.setScalar(scale);
    return group;
  }
};
