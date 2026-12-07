import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

// Grid directions: 0 = N (-Z), 1 = E (+X), 2 = S (+Z), 3 = W (-X)
const DIRS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0]
];
const DIR_YAW = [Math.PI, Math.PI / 2, 0, -Math.PI / 2];

const AI_PALETTES = [
  { name: 'Magenta Bot', hex: 0xf43f5e, css: '#f43f5e' },
  { name: 'Solar Bot', hex: 0xf97316, css: '#f97316' },
  { name: 'Violet Bot', hex: 0xa855f7, css: '#a855f7' },
  { name: 'Lime Bot', hex: 0x84cc16, css: '#84cc16' }
];

/**
 * Circuit & Code Isle — Game 3: Tron Number Cycles!
 * - Ride a glowing 3D neon Lightcycle on a cyber grid against smart AI Lightcycles!
 * - Collect floating +1, +2, +3 (and x2) powerups to grow your cycle's number.
 * - Larger numbers DEFEAT smaller AI cycles AND smash straight through smaller-number light trails!
 * - Equal or larger enemy trails block you — grow your number first to dominate the grid!
 */
export class CircuitTronGame extends MiniGame {
  static meta = {
    id: 'circuit-tron-cycles',
    title: 'Tron Number Cycles',
    subtitle: 'Grab powerups to grow your number — bigger numbers smash smaller trails & defeat AI cycles!',
    category: 'math',
    skills: ['number-comparison', 'addition', 'strategy', 'logic'],
    themes: ['circuit', 'coding', 'math'],
    icon: '🏍️',
    color: '#0ea5e9',
    rounds: 3,
    sticker: {
      id: 'sticker-tron-champion',
      name: 'Neon Grid Champion',
      emoji: '🏍️'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 23.2, 18.2),
      lookAt: new THREE.Vector3(0, 0.2, -1.8)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x020617,
      skyHorizon: 0x082f49,
      fogColor: 0x041a2b,
      sunStrength: 0.18,
      auroraColor: 0x38bdf8,
      auroraStrength: 0.48,
      starOpacity: 0.72,
      weather: 'none',
      weatherIntensity: 0
    };
  }

  onSetup() {
    this.gridSize = 24; // 24x24 cyber arena (-11.5..+11.5)
    this.cellSize = 0.86;
    const arenaSpan = this.gridSize * this.cellSize;

    // Dark glossy cyber grid floor with neon cyan gridlines!
    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = 512;
    floorCanvas.height = 512;
    const fctx = floorCanvas.getContext('2d');
    fctx.fillStyle = '#030c18';
    fctx.fillRect(0, 0, 512, 512);
    fctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
    fctx.lineWidth = 3;
    const step = 512 / 8;
    for (let i = 0; i <= 8; i++) {
      const p = i * step;
      fctx.beginPath();
      fctx.moveTo(p, 0);
      fctx.lineTo(p, 512);
      fctx.stroke();
      fctx.beginPath();
      fctx.moveTo(0, p);
      fctx.lineTo(512, p);
      fctx.stroke();
    }
    const gridTex = new THREE.CanvasTexture(floorCanvas);
    gridTex.colorSpace = THREE.SRGBColorSpace;
    gridTex.wrapS = THREE.RepeatWrapping;
    gridTex.wrapT = THREE.RepeatWrapping;
    gridTex.repeat.set(3, 3);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(arenaSpan, arenaSpan),
      new THREE.MeshStandardMaterial({ map: gridTex, roughness: 0.38, metalness: 0.35 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.group.add(floor);

    // Glowing neon arena perimeter walls
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.25
    });
    const half = arenaSpan / 2;
    const wallThick = 0.32;
    const wallH = 0.72;
    const walls = [
      [0, wallH / 2, -half - wallThick / 2, arenaSpan + wallThick * 2, wallH, wallThick],
      [0, wallH / 2, half + wallThick / 2, arenaSpan + wallThick * 2, wallH, wallThick],
      [-half - wallThick / 2, wallH / 2, 0, wallThick, wallH, arenaSpan],
      [half + wallThick / 2, wallH / 2, 0, wallThick, wallH, arenaSpan]
    ];
    for (const [wx, wy, wz, sx, sy, sz] of walls) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), wallMat);
      w.position.set(wx, wy, wz);
      this.group.add(w);
    }

    // Shared trail geometry for lightweight neon walls
    this._trailGeo = new THREE.BoxGeometry(this.cellSize * 0.52, 0.56, this.cellSize * 0.52);
    this._trailGeo.userData.__shared = true;
    this._badgeCache = new Map();
  }

  _cellToWorld(gx, gz) {
    const half = (this.gridSize - 1) / 2;
    return {
      x: (gx - half) * this.cellSize,
      z: (gz - half) * this.cellSize
    };
  }

  _getBadgeTexture(num, cssColor) {
    const key = `${num}|${cssColor}`;
    if (this._badgeCache.has(key)) return this._badgeCache.get(key);
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
    ctx.beginPath();
    ctx.arc(64, 64, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = cssColor;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 58px "Nunito", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), 64, 67);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.userData.__shared = true;
    this._badgeCache.set(key, tex);
    return tex;
  }

  _buildLightcycleMesh(hexColor, cssColor, startNum) {
    const root = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.25,
      metalness: 0.65
    });
    const neonMat = new THREE.MeshStandardMaterial({
      color: hexColor,
      emissive: hexColor,
      emissiveIntensity: 1.05,
      roughness: 0.2
    });

    // Sleek Tron bike body facing +Z
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 1.02), hullMat);
    chassis.position.y = 0.32;
    chassis.castShadow = true;
    root.add(chassis);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.52), neonMat);
    canopy.position.set(0, 0.54, -0.05);
    root.add(canopy);

    // Glowing front & rear Tron light-wheels
    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const frontWheel = new THREE.Mesh(wheelGeo, neonMat);
    frontWheel.position.set(0, 0.24, 0.42);
    const rearWheel = new THREE.Mesh(wheelGeo, neonMat);
    rearWheel.position.set(0, 0.24, -0.42);
    root.add(frontWheel, rearWheel);

    // Floating crisp number badge right above the Lightcycle
    const spriteMat = new THREE.SpriteMaterial({
      map: this._getBadgeTexture(startNum, cssColor),
      transparent: true,
      depthTest: false
    });
    const badge = new THREE.Sprite(spriteMat);
    badge.position.set(0, 1.55, 0);
    badge.scale.set(1.25, 1.25, 1);
    badge.renderOrder = 10;
    root.add(badge);

    // Optional shield ring (visible during brief respawn invulnerability)
    const shield = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.06, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.8 })
    );
    shield.rotation.x = Math.PI / 2;
    shield.position.y = 0.25;
    shield.visible = false;
    root.add(shield);

    root.userData = { badge, spriteMat, shield, cssColor };
    return root;
  }

  _updateCycleBadge(cycle) {
    const ud = cycle.mesh?.userData;
    if (!ud) return;
    ud.spriteMat.map = this._getBadgeTexture(cycle.value, ud.cssColor);
    ud.spriteMat.needsUpdate = true;
  }

  onRoundStart(roundIndex) {
    const configs = [
      {
        name: 'Neon Grid Warmup',
        playerStart: 2,
        aiNumbers: [3, 4],
        stepInterval: 0.24,
        maxPowerups: 6,
        powerupVals: [1, 1, 2]
      },
      {
        name: 'Cyber Speedway',
        playerStart: 3,
        aiNumbers: [4, 6, 7],
        stepInterval: 0.21,
        maxPowerups: 7,
        powerupVals: [1, 2, 2, 3]
      },
      {
        name: 'Grand Tron Arena',
        playerStart: 3,
        aiNumbers: [5, 7, 9, 10],
        stepInterval: 0.19,
        maxPowerups: 8,
        powerupVals: [1, 2, 3, 4]
      }
    ];

    this.cfg = configs[roundIndex % configs.length];
    this.stepAccum = 0;
    this.powerupTimer = 0;
    this.trailMap = new Map(); // "gx,gz" -> { ownerId, value, mesh, gx, gz }
    this.powerups = new Map(); // "gx,gz" -> { gx, gz, add, mesh }
    this.cycles = [];
    this.maxTrailLen = 22;

    // 1. Spawn Player Lightcycle (Cyan, bottom-center facing North)
    const pStart = { gx: 12, gz: 19, dir: 0 };
    const pMesh = this._buildLightcycleMesh(0x38bdf8, '#38bdf8', this.cfg.playerStart);
    const pPos = this._cellToWorld(pStart.gx, pStart.gz);
    pMesh.position.set(pPos.x, 0, pPos.z);
    pMesh.rotation.y = DIR_YAW[pStart.dir];
    this.roundGroup.add(pMesh);

    this.player = {
      id: 'player',
      isPlayer: true,
      name: 'You',
      hex: 0x38bdf8,
      css: '#38bdf8',
      gx: pStart.gx,
      gz: pStart.gz,
      prevX: pPos.x,
      prevZ: pPos.z,
      targetX: pPos.x,
      targetZ: pPos.z,
      dir: pStart.dir,
      nextDir: pStart.dir,
      value: this.cfg.playerStart,
      alive: true,
      shieldTime: 1.5,
      trailQueue: [],
      mesh: pMesh
    };
    this.cycles.push(this.player);

    // 2. Spawn AI Lightcycles in corners
    const aiSpawns = [
      { gx: 4, gz: 4, dir: 1 },
      { gx: 19, gz: 4, dir: 3 },
      { gx: 4, gz: 14, dir: 1 },
      { gx: 19, gz: 14, dir: 3 }
    ];
    this.cfg.aiNumbers.forEach((num, idx) => {
      const sp = aiSpawns[idx % aiSpawns.length];
      const pal = AI_PALETTES[idx % AI_PALETTES.length];
      const mesh = this._buildLightcycleMesh(pal.hex, pal.css, num);
      const pos = this._cellToWorld(sp.gx, sp.gz);
      mesh.position.set(pos.x, 0, pos.z);
      mesh.rotation.y = DIR_YAW[sp.dir];
      this.roundGroup.add(mesh);

      this.cycles.push({
        id: `ai_${idx}`,
        isPlayer: false,
        name: pal.name,
        hex: pal.hex,
        css: pal.css,
        gx: sp.gx,
        gz: sp.gz,
        prevX: pos.x,
        prevZ: pos.z,
        targetX: pos.x,
        targetZ: pos.z,
        dir: sp.dir,
        nextDir: sp.dir,
        value: num,
        alive: true,
        shieldTime: 0,
        trailQueue: [],
        mesh
      });
    });

    // 3. Spawn initial number powerups across the grid
    for (let i = 0; i < this.cfg.maxPowerups; i++) {
      this._spawnPowerup();
    }

    this._setupTouchControls();
    this._refreshHUD(
      `Round ${roundIndex + 1}: ${this.cfg.name}! Grab glowing powerups to make your number bigger, smash smaller trails, and defeat all AI cycles!`
    );
  }

  _setupTouchControls() {
    this.ctx.hud.setChoices([
      {
        label: '⬆️ Up',
        color: '#0284c7',
        onClick: () => this._steerPlayer(0)
      },
      {
        label: '⬅️ Left',
        color: '#0284c7',
        onClick: () => this._steerPlayer(3)
      },
      {
        label: '⬇️ Down',
        color: '#0284c7',
        onClick: () => this._steerPlayer(2)
      },
      {
        label: '➡️ Right',
        color: '#0284c7',
        onClick: () => this._steerPlayer(1)
      }
    ]);
  }

  _steerPlayer(dir) {
    if (!this.player || !this.player.alive || this.locked) return;
    // Prevent instant 180-degree self-reversal
    if ((dir + 2) % 4 === this.player.dir) return;
    this.player.nextDir = dir;
  }

  onKeyDown(code, ev) {
    if (this.locked) return;
    if (code === 'KeyW' || code === 'ArrowUp') {
      if (ev) ev.preventDefault();
      this._steerPlayer(0);
    } else if (code === 'KeyD' || code === 'ArrowRight') {
      if (ev) ev.preventDefault();
      this._steerPlayer(1);
    } else if (code === 'KeyS' || code === 'ArrowDown') {
      if (ev) ev.preventDefault();
      this._steerPlayer(2);
    } else if (code === 'KeyA' || code === 'ArrowLeft') {
      if (ev) ev.preventDefault();
      this._steerPlayer(3);
    }
  }

  _spawnPowerup() {
    if (this.powerups.size >= this.cfg.maxPowerups) return;
    for (let tries = 0; tries < 30; tries++) {
      const gx = 2 + Math.floor(Math.random() * (this.gridSize - 4));
      const gz = 2 + Math.floor(Math.random() * (this.gridSize - 4));
      const key = `${gx},${gz}`;
      if (this.powerups.has(key) || this.trailMap.has(key)) continue;
      if (this.cycles.some((c) => c.alive && c.gx === gx && c.gz === gz)) continue;

      const vals = this.cfg.powerupVals;
      const add = vals[Math.floor(Math.random() * vals.length)];
      const group = new THREE.Group();
      const orbColor = add >= 3 ? 0x4ade80 : add === 2 ? 0xfacc15 : 0x38bdf8;
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({
          color: orbColor,
          emissive: orbColor,
          emissiveIntensity: 0.9,
          roughness: 0.2
        })
      );
      orb.position.y = 0.5;
      group.add(orb);

      const labelTex = this._getBadgeTexture(`+${add}`, add >= 3 ? '#4ade80' : add === 2 ? '#facc15' : '#38bdf8');
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex, transparent: true, depthTest: false }));
      sp.position.y = 1.15;
      sp.scale.set(0.88, 0.88, 1);
      group.add(sp);

      const pos = this._cellToWorld(gx, gz);
      group.position.set(pos.x, 0, pos.z);
      this.roundGroup.add(group);
      this.powerups.set(key, { gx, gz, add, mesh: group });
      return;
    }
  }

  _dropTrail(cycle, gx, gz) {
    const key = `${gx},${gz}`;
    if (this.trailMap.has(key)) {
      this._removeTrailCell(key);
    }
    const mat = new THREE.MeshStandardMaterial({
      color: cycle.hex,
      emissive: cycle.hex,
      emissiveIntensity: 0.72,
      transparent: true,
      opacity: 0.78,
      roughness: 0.25
    });
    const mesh = new THREE.Mesh(this._trailGeo, mat);
    const pos = this._cellToWorld(gx, gz);
    mesh.position.set(pos.x, 0.28, pos.z);
    this.roundGroup.add(mesh);

    const rec = { ownerId: cycle.id, value: cycle.value, mesh, gx, gz };
    this.trailMap.set(key, rec);
    cycle.trailQueue.push(key);

    // Keep trails crisp & dynamic so the arena stays fun and navigable
    while (cycle.trailQueue.length > this.maxTrailLen) {
      const oldKey = cycle.trailQueue.shift();
      const oldRec = this.trailMap.get(oldKey);
      if (oldRec && oldRec.ownerId === cycle.id) {
        this._removeTrailCell(oldKey);
      }
    }
  }

  _removeTrailCell(key) {
    const rec = this.trailMap.get(key);
    if (!rec) return;
    this.trailMap.delete(key);
    this.roundGroup.remove(rec.mesh);
    if (rec.mesh.material) rec.mesh.material.dispose();
  }

  _clearOwnerTrails(ownerId) {
    for (const [k, rec] of Array.from(this.trailMap.entries())) {
      if (rec.ownerId === ownerId) {
        this._removeTrailCell(k);
      }
    }
  }

  /**
   * Smart AI steering:
   * - Never steers into arena walls or equal/larger enemy trails
   * - Actively hunts nearby powerups OR smaller cycles, and flees from larger cycles!
   */
  _chooseAIDirection(ai) {
    const candidates = [];
    for (let d = 0; d < 4; d++) {
      if ((d + 2) % 4 === ai.dir) continue; // no instant U-turn
      const nx = ai.gx + DIRS[d][0];
      const nz = ai.gz + DIRS[d][1];
      if (nx < 0 || nx >= this.gridSize || nz < 0 || nz >= this.gridSize) continue;

      const trail = this.trailMap.get(`${nx},${nz}`);
      let blocked = false;
      let score = 0;

      if (trail) {
        if (trail.ownerId === ai.id) {
          score -= 12; // prefer not crossing own trail
        } else if (ai.value > trail.value) {
          score += 3; // larger AI can smash right through smaller trails!
        } else {
          blocked = true;
        }
      }
      if (blocked) continue;

      // Look 1 step further ahead so AI doesn't box itself into a dead-end wall
      const nx2 = nx + DIRS[d][0];
      const nz2 = nz + DIRS[d][1];
      if (nx2 < 0 || nx2 >= this.gridSize || nz2 < 0 || nz2 >= this.gridSize) {
        score -= 6;
      }

      // Distance to nearest powerup (gentle preference so player still gets plenty!)
      let bestP = Infinity;
      for (const p of this.powerups.values()) {
        const dist = Math.abs(p.gx - nx) + Math.abs(p.gz - nz);
        if (dist < bestP) bestP = dist;
      }
      if (bestP < Infinity) score += Math.max(0, 10 - bestP) * 0.85;

      // React to Player cycle based on number comparison!
      if (this.player && this.player.alive) {
        const dp = Math.abs(this.player.gx - nx) + Math.abs(this.player.gz - nz);
        if (ai.value > this.player.value) {
          // Slightly pursue smaller player (kept kid-friendly!)
          score += Math.max(0, 10 - dp) * 0.45;
        } else if (ai.value < this.player.value) {
          // Flee from larger player!
          score += Math.min(12, dp) * 0.9;
        }
      }

      // Keep straight slightly preferred for smooth Tron feel + slight jitter
      if (d === ai.dir) score += 1.4;
      score += Math.random() * 1.6;
      candidates.push({ d, score });
    }

    if (!candidates.length) return ai.dir;
    candidates.sort((a, b) => b.score - a.score);
    return candidates[0].d;
  }

  _respawnPlayer(reasonText) {
    this.ctx.audio.playWrong();
    this.ctx.engine.shake(0.28, 0.25);
    this.ctx.hud.flashBanner(reasonText, 'hint');
    this._clearOwnerTrails('player');
    this.player.trailQueue = [];

    // Pick a safe respawn cell far from AI cycles
    let best = { gx: 12, gz: 19, dist: -1 };
    for (let tries = 0; tries < 25; tries++) {
      const gx = 3 + Math.floor(Math.random() * (this.gridSize - 6));
      const gz = 3 + Math.floor(Math.random() * (this.gridSize - 6));
      if (this.trailMap.has(`${gx},${gz}`)) continue;
      let minD = Infinity;
      for (const c of this.cycles) {
        if (!c.isPlayer && c.alive) {
          minD = Math.min(minD, Math.abs(c.gx - gx) + Math.abs(c.gz - gz));
        }
      }
      if (minD > best.dist) best = { gx, gz, dist: minD };
    }

    this.player.gx = best.gx;
    this.player.gz = best.gz;
    const pos = this._cellToWorld(best.gx, best.gz);
    this.player.prevX = pos.x;
    this.player.prevZ = pos.z;
    this.player.targetX = pos.x;
    this.player.targetZ = pos.z;
    this.player.mesh.position.set(pos.x, 0, pos.z);
    this.player.dir = 0;
    this.player.nextDir = 0;
    this.player.shieldTime = 2.0;
  }

  _defeatAI(ai) {
    if (!ai.alive) return;
    ai.alive = false;
    const pos = this._cellToWorld(ai.gx, ai.gz);
    this.ctx.fx.burstConfetti(new THREE.Vector3(pos.x, 0.8, pos.z), null, 24);
    this.ctx.audio.playSuccess();
    this.roundGroup.remove(ai.mesh);
    this._clearOwnerTrails(ai.id);

    // Reward player with +1 boost for defeating a smaller rival!
    this.player.value += 1;
    this._updateCycleBadge(this.player);

    const aliveAI = this.cycles.filter((c) => !c.isPlayer && c.alive);
    if (aliveAI.length === 0) {
      this.winRound({
        spokenPraise: `Awesome! Your number ${this.player.value} defeated every AI Lightcycle on the Neon Grid!`,
        bannerText: `🏍️⚡ Grid Cleared! Final Number: ${this.player.value}!`,
        burstPos: new THREE.Vector3(pos.x, 1.8, pos.z),
        burstType: 'confetti'
      });
    } else {
      this.ctx.hud.flashBanner(`💥 Defeated ${ai.name} (${ai.value})! +1 Power! (${aliveAI.length} left)`, 'success');
      this._refreshHUD();
    }
  }

  _stepSimulation() {
    if (this.locked) return;

    // 1. Choose directions & drop trails behind every active cycle
    for (const c of this.cycles) {
      if (!c.alive) continue;
      if (c.isPlayer) {
        c.dir = c.nextDir;
      } else {
        c.dir = this._chooseAIDirection(c);
      }
      this._dropTrail(c, c.gx, c.gz);
    }

    // 2. Advance every cycle 1 grid step & resolve walls, trails, & powerups
    for (const c of this.cycles) {
      if (!c.alive) continue;
      const oldPos = this._cellToWorld(c.gx, c.gz);
      c.prevX = oldPos.x;
      c.prevZ = oldPos.z;

      let nx = c.gx + DIRS[c.dir][0];
      let nz = c.gz + DIRS[c.dir][1];

      // Arena perimeter wall handling: steer along wall cleanly (kid-friendly!) instead of unfair instant death
      if (nx < 0 || nx >= this.gridSize || nz < 0 || nz >= this.gridSize) {
        const turnLeft = (c.dir + 3) % 4;
        const turnRight = (c.dir + 1) % 4;
        const lx = c.gx + DIRS[turnLeft][0];
        const lz = c.gz + DIRS[turnLeft][1];
        if (lx >= 0 && lx < this.gridSize && lz >= 0 && lz < this.gridSize) {
          c.dir = turnLeft;
          c.nextDir = turnLeft;
          nx = lx;
          nz = lz;
        } else {
          c.dir = turnRight;
          c.nextDir = turnRight;
          nx = c.gx + DIRS[turnRight][0];
          nz = c.gz + DIRS[turnRight][1];
        }
      }

      const key = `${nx},${nz}`;
      const trail = this.trailMap.get(key);
      if (trail && trail.ownerId !== c.id) {
        if (c.value > trail.value) {
          // CORE RULE: LARGER NUMBER SMASHES STRAIGHT THROUGH SMALLER NUMBER TRAILS!
          const tPos = this._cellToWorld(nx, nz);
          this._removeTrailCell(key);
          this.ctx.fx.burstStars(new THREE.Vector3(tPos.x, 0.5, tPos.z), 6);
          if (c.isPlayer) this.ctx.audio.playClick();
        } else if (c.shieldTime <= 0) {
          // Smaller or equal number is blocked by larger/equal enemy trail!
          if (c.isPlayer) {
            this._respawnPlayer(`⚡ Blocked by a ${trail.value} trail! Your number is ${c.value} — grab powerups to grow bigger!`);
            continue;
          } else if (trail.ownerId === 'player' && trail.value > c.value) {
            // Smaller AI crashed into the player's LARGER light trail -> defeated Tron-style!
            this._defeatAI(c);
            continue;
          } else {
            // AI bounces away safely from equal/other AI trails
            c.dir = (c.dir + 1) % 4;
            continue;
          }
        }
      }

      c.gx = nx;
      c.gz = nz;
      const newPos = this._cellToWorld(nx, nz);
      c.targetX = newPos.x;
      c.targetZ = newPos.z;
      c.mesh.rotation.y = DIR_YAW[c.dir];

      // Check Powerup collection!
      const pu = this.powerups.get(key);
      if (pu) {
        this.powerups.delete(key);
        this.roundGroup.remove(pu.mesh);
        c.value += pu.add;
        this._updateCycleBadge(c);
        this.ctx.fx.burstStars(new THREE.Vector3(newPos.x, 0.8, newPos.z), 10);
        if (c.isPlayer) {
          this.ctx.audio.playSuccess();
          this.ctx.hud.flashBanner(`⚡ +${pu.add}! Your cycle is now ${c.value}!`, 'success');
          this._refreshHUD();
        }
      }
    }

    // 3. Resolve Cycle-vs-Cycle collisions (STRICTLY LARGER NUMBER DEFEATS SMALLER NUMBER!)
    for (const ai of this.cycles) {
      if (ai.isPlayer || !ai.alive || !this.player.alive) continue;
      const dist = Math.abs(this.player.gx - ai.gx) + Math.abs(this.player.gz - ai.gz);
      if (dist <= 1) {
        if (this.player.value > ai.value) {
          this._defeatAI(ai);
        } else if (this.player.value < ai.value && this.player.shieldTime <= 0) {
          this._respawnPlayer(`🏍️ ${ai.name} (${ai.value}) is bigger than ${this.player.value}! Grab powerups first!`);
        } else if (this.player.value === ai.value && this.player.shieldTime <= 0) {
          this._respawnPlayer(`⚖️ Tie (${this.player.value} = ${ai.value})! You need a BIGGER number to defeat ${ai.name}!`);
        }
      }
    }

    // Keep powerups stocked
    if (this.powerups.size < this.cfg.maxPowerups) {
      this._spawnPowerup();
    }
  }

  _refreshHUD(spoken = null) {
    const aliveAI = this.cycles.filter((c) => !c.isPlayer && c.alive);
    const rivalStr = aliveAI.map((a) => `${a.value}`).join(', ');
    this.ctx.hud.setPrompt({
      display: `🏍️ You: ${this.player.value} • AI Rivals: [${rivalStr || 'None!'}] • Bigger number defeats smaller & smashes trails!`,
      spoken
    });
  }

  onUpdate(dt, elapsed) {
    if (this.locked) return;

    // Tick respawn invulnerability shields
    for (const c of this.cycles) {
      if (c.shieldTime > 0) {
        c.shieldTime = Math.max(0, c.shieldTime - dt);
      }
      if (c.mesh?.userData?.shield) {
        c.mesh.userData.shield.visible = c.shieldTime > 0;
        if (c.shieldTime > 0) {
          c.mesh.userData.shield.rotation.z = elapsed * 5;
        }
      }
    }

    // Step grid simulation smoothly
    this.stepAccum += dt;
    while (this.stepAccum >= this.cfg.stepInterval) {
      this.stepAccum -= this.cfg.stepInterval;
      this._stepSimulation();
      if (this.locked) return;
    }

    // Smooth visual interpolation between grid cells so Lightcycles glide like butter!
    const alpha = Math.min(1, this.stepAccum / this.cfg.stepInterval);
    for (const c of this.cycles) {
      if (!c.alive) continue;
      c.mesh.position.x = c.prevX + (c.targetX - c.prevX) * alpha;
      c.mesh.position.z = c.prevZ + (c.targetZ - c.prevZ) * alpha;
    }

    // Spin floating powerup orbs
    for (const pu of this.powerups.values()) {
      pu.mesh.children[0].rotation.y = elapsed * 2.8;
      pu.mesh.children[0].position.y = 0.5 + Math.sin(elapsed * 3.5 + pu.gx) * 0.12;
    }
  }
}
