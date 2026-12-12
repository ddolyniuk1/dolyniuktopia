import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

const RINK_W = 9.4;
const RINK_L = 13.6;
const HALF_W = RINK_W / 2;
const HALF_L = RINK_L / 2;
const GOAL_HALF_W = 2.05;
const MALLET_R = 0.68;
const PUCK_R = 0.42;
const TRAIL_DISCS = 6;

/**
 * Dolyniuktopia Plaza — Neon Air Hockey!
 * Play Solo vs Smart AI Bot OR 2-Player Local Multiplayer (WASD vs Arrow Keys),
 * or drag/tap straight on the glowing air-hockey rink!
 */
export class CenterNeonHockeyGame extends MiniGame {
  static meta = {
    id: 'center-neon-hockey',
    title: 'Neon Air Hockey',
    subtitle: 'Smash the glowing puck into the goal! Play Solo vs Bot, Mouse/Touch, or 2P WASD vs Arrows!',
    category: 'action',
    splitScreen: true,
    skills: ['reflexes', 'angles', 'physics', 'timing'],
    themes: ['center', 'arcade', 'split-screen'],
    icon: '🏒',
    color: '#06b6d4',
    rounds: 5,
    sticker: {
      id: 'sticker-neon-hockey',
      name: 'Neon Rink Striker',
      emoji: '🏒'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 15.8, 13.6),
      lookAt: new THREE.Vector3(0, 0.2, -0.4)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x090420,
      skyHorizon: 0x1e1b4b,
      fogColor: 0x110a33,
      sunStrength: 0.2,
      auroraColor: 0x22d3ee,
      auroraStrength: 0.52,
      starOpacity: 0.72,
      weather: 'none',
      weatherIntensity: 0
    };
  }

  onSetup() {
    this.p1Pos = new THREE.Vector2(0, HALF_L - 1.6);
    this.p2Pos = new THREE.Vector2(0, -HALF_L + 1.6);
    this.p1Vel = new THREE.Vector2();
    this.p2Vel = new THREE.Vector2();
    this.puckPos = new THREE.Vector2(0, 0);
    this.puckVel = new THREE.Vector2(0, 0);
    this.p2Manual = false;
    this.pointerTarget = null;
    this.p1Score = 0;
    this.p2Score = 0;
    this.railFlash = { left: 0, right: 0, top: 0, bottom: 0 };
    this.railMats = {};
    this.puckTrailHistory = [];

    // Glossy rink surface
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x08142b,
      roughness: 0.22,
      metalness: 0.35
    });
    const table = new THREE.Mesh(new THREE.BoxGeometry(RINK_W + 0.8, 0.5, RINK_L + 0.8), floorMat);
    table.position.y = -0.25;
    table.receiveShadow = true;
    this.group.add(table);

    // Center line, goal creases, & glowing face-off ring
    const lineMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.65 });
    const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(RINK_W - 0.3, 0.14), lineMat);
    centerLine.rotation.x = -Math.PI / 2;
    centerLine.position.y = 0.02;
    this.group.add(centerLine);

    const centerCircle = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.46, 36), lineMat);
    centerCircle.rotation.x = -Math.PI / 2;
    centerCircle.position.y = 0.02;
    this.group.add(centerCircle);

    for (const [cz, cCol] of [[-HALF_L, 0xec4899], [HALF_L, 0x38bdf8]]) {
      const crease = new THREE.Mesh(
        new THREE.RingGeometry(GOAL_HALF_W - 0.1, GOAL_HALF_W + 0.04, 24, 1, 0, Math.PI),
        new THREE.MeshBasicMaterial({ color: cCol, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
      );
      crease.rotation.x = -Math.PI / 2;
      crease.rotation.z = cz < 0 ? Math.PI : 0;
      crease.position.set(0, 0.02, cz);
      this.group.add(crease);
    }

    // Individual flashing Neon Rails around rink (left, right, top, bottom)
    const makeRailMat = (emissiveCol) =>
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        emissive: emissiveCol,
        emissiveIntensity: 0.48,
        roughness: 0.28
      });

    this.railMats.left = makeRailMat(0x0ea5e9);
    this.railMats.right = makeRailMat(0x0ea5e9);
    this.railMats.top = makeRailMat(0xec4899);
    this.railMats.bottom = makeRailMat(0x38bdf8);

    const addWall = (x, z, w, d, mat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.55, d), mat);
      m.position.set(x, 0.275, z);
      this.group.add(m);
    };
    addWall(-HALF_W - 0.2, 0, 0.4, RINK_L + 0.4, this.railMats.left);
    addWall(HALF_W + 0.2, 0, 0.4, RINK_L + 0.4, this.railMats.right);
    const wingW = (RINK_W - GOAL_HALF_W * 2) / 2;
    addWall(-HALF_W + wingW / 2, -HALF_L - 0.2, wingW, 0.4, this.railMats.top);
    addWall(HALF_W - wingW / 2, -HALF_L - 0.2, wingW, 0.4, this.railMats.top);
    addWall(-HALF_W + wingW / 2, HALF_L + 0.2, wingW, 0.4, this.railMats.bottom);
    addWall(HALF_W - wingW / 2, HALF_L + 0.2, wingW, 0.4, this.railMats.bottom);

    // Glowing goal nets
    for (const [z, col] of [[-HALF_L - 0.18, 0xec4899], [HALF_L + 0.18, 0x38bdf8]]) {
      const gBar = new THREE.Mesh(
        new THREE.BoxGeometry(GOAL_HALF_W * 2, 0.14, 0.2),
        new THREE.MeshBasicMaterial({ color: col })
      );
      gBar.position.set(0, 0.07, z);
      this.group.add(gBar);
    }

    // Player 1 Mallet (Cyan, front/bottom +Z half)
    this.p1Mesh = this._createMallet(0x38bdf8, 0x0284c7);
    this.group.add(this.p1Mesh);

    // Player 2 / AI Mallet (Magenta, back/top -Z half)
    this.p2Mesh = this._createMallet(0xf43f5e, 0xbe123c);
    this.group.add(this.p2Mesh);

    // Glowing Puck + 6-Disc Fading Neon Afterimage Ribbon Trail
    this.puckMesh = new THREE.Group();
    const puckBody = new THREE.Mesh(
      new THREE.CylinderGeometry(PUCK_R, PUCK_R, 0.22, 24),
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.85,
        roughness: 0.18
      })
    );
    puckBody.position.y = 0.11;
    this.puckMesh.add(puckBody);
    this.group.add(this.puckMesh);

    const trailGeo = new THREE.CircleGeometry(PUCK_R * 0.92, 16);
    trailGeo.userData.__shared = true;
    this.trailDiscs = [];
    for (let i = 0; i < TRAIL_DISCS; i++) {
      const disc = new THREE.Mesh(
        trailGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.42 * (1 - i / TRAIL_DISCS),
          depthWrite: false
        })
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.03;
      this.group.add(disc);
      this.trailDiscs.push(disc);
    }

    // Invisible click/drag capture surface across P1 half & rink
    const hitPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(RINK_W, RINK_L),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitPlane.rotation.x = -Math.PI / 2;
    hitPlane.position.y = 0.05;
    this.group.add(hitPlane);
    this.makeClickable(
      hitPlane,
      (hit) => {
        if (!hit?.point) return;
        this.pointerTarget = {
          x: THREE.MathUtils.clamp(hit.point.x, -HALF_W + MALLET_R, HALF_W - MALLET_R),
          z: THREE.MathUtils.clamp(hit.point.z, MALLET_R + 0.2, HALF_L - MALLET_R)
        };
      },
      { persistent: true, hoverScale: 1.0, cursor: 'pointer' }
    );
    const entry = this._persistentClickables[this._persistentClickables.length - 1];
    if (entry) {
      entry.onHover = (hit) => {
        if (!hit?.point) return;
        this.pointerTarget = {
          x: THREE.MathUtils.clamp(hit.point.x, -HALF_W + MALLET_R, HALF_W - MALLET_R),
          z: THREE.MathUtils.clamp(hit.point.z, MALLET_R + 0.2, HALF_L - MALLET_R)
        };
      };
    }

    this.bumpers = [];
  }

  _createMallet(color, emissive) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(MALLET_R, MALLET_R * 1.04, 0.26, 24),
      new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: 0.5, roughness: 0.22 })
    );
    base.position.y = 0.13;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(MALLET_R * 0.85, 0.05, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.26;
    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.34, 16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    knob.position.y = 0.38;
    g.add(base, ring, knob);
    return g;
  }

  onRoundStart(roundIndex, level) {
    this.p2Manual = false;
    this.bumpers = [];
    this.puckTrailHistory = [];

    if (roundIndex >= 2 || level >= 3) {
      const bxList = roundIndex >= 4 ? [-2.1, 2.1] : [0];
      for (const bx of bxList) {
        const b = MeshFactory.createElementOrb('air', { scale: 0.55 });
        b.position.set(bx, 0.45, -1.2 + roundIndex * 0.15);
        this.roundGroup.add(b);
        this.bumpers.push({ x: bx, z: b.position.z, r: 0.58, mesh: b });
      }
    }

    this._resetFaceoff(roundIndex, level);
    this.ctx.hud.setPrompt({
      display: `🏒 Goal ${roundIndex + 1}/5 (${this.p1Score} - ${this.p2Score})! Move WASD / Mouse to smash the puck! (P2: Arrows)`,
      spoken: roundIndex === 0 ? 'Neon Air Hockey! Hit the glowing puck into the pink goal!' : 'Face off! Go!'
    });

    this.ctx.hud.setChoices([
      {
        label: '⬅️ Left',
        color: '#0284c7',
        onClick: () => {
          this.pointerTarget = null;
          this.p1Pos.x = Math.max(-HALF_W + MALLET_R, this.p1Pos.x - 1.4);
        }
      },
      {
        label: '⚡ Smash Puck!',
        color: '#ec4899',
        onClick: () => this._dashSmash()
      },
      {
        label: '➡️ Right',
        color: '#0284c7',
        onClick: () => {
          this.pointerTarget = null;
          this.p1Pos.x = Math.min(HALF_W - MALLET_R, this.p1Pos.x + 1.4);
        }
      }
    ]);
  }

  _resetFaceoff(roundIndex, level) {
    this.p1Pos.set(0, HALF_L - 1.8);
    this.p2Pos.set(0, -HALF_L + 1.8);
    this.p1Vel.set(0, 0);
    this.p2Vel.set(0, 0);
    this.puckPos.set(0, 0);
    this.puckTrailHistory = [];
    const speed = 3.2 + (level - 1) * 0.7 + roundIndex * 0.4;
    const dirX = (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.5);
    this.puckVel.set(dirX * speed, speed * 0.65);
  }

  _dashSmash() {
    if (this.locked) return;
    const dx = this.puckPos.x - this.p1Pos.x;
    const dz = this.puckPos.y - this.p1Pos.y;
    const d = Math.hypot(dx, dz) || 1;
    const aimX = this.p2Pos.x >= 0 ? -1.6 : 1.6;
    if (d < 4.5 && this.puckPos.y > -1.0) {
      this.p1Pos.set(
        THREE.MathUtils.clamp(this.puckPos.x, -HALF_W + MALLET_R, HALF_W - MALLET_R),
        THREE.MathUtils.clamp(this.puckPos.y + 0.5, MALLET_R + 0.2, HALF_L - MALLET_R)
      );
      const svx = aimX - this.puckPos.x;
      const svz = -HALF_L - 0.5 - this.puckPos.y;
      const sL = Math.hypot(svx, svz) || 1;
      const spd = 15.2 + this.getLevel() * 1.1;
      this.puckVel.set((svx / sL) * spd, (svz / sL) * spd);
      this.ctx.audio.playWoodHit(0.95);
      this.ctx.engine.shake(0.22, 0.16);
      this.ctx.fx.burstStars(new THREE.Vector3(this.puckPos.x, 0.35, this.puckPos.y), 14);
    } else {
      const vx = aimX - this.puckPos.x;
      const vz = -HALF_L - 0.5 - this.puckPos.y;
      const L = Math.hypot(vx, vz) || 1;
      this.puckVel.set((vx / L) * 15.8, (vz / L) * 15.8);
      this.ctx.audio.playBoing();
      this.ctx.fx.burstStars(new THREE.Vector3(this.puckPos.x, 0.35, this.puckPos.y), 10);
    }
  }

  onKeyDown(code) {
    if (code === 'Space') this._dashSmash();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      this.p2Manual = true;
    }
  }

  _collideCircle(pos, vel, cx, cz, cvx, cvz, sumR, restitution = 1.05) {
    const dx = pos.x - cx;
    const dz = pos.y - cz;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.0001 && dist < sumR) {
      const nx = dx / dist;
      const nz = dz / dist;
      pos.x = cx + nx * (sumR + 0.01);
      pos.y = cz + nz * (sumR + 0.01);
      const rvx = vel.x - cvx;
      const rvz = vel.y - cvz;
      const rel = rvx * nx + rvz * nz;
      if (rel < 0) {
        vel.x -= (1 + restitution) * rel * nx;
        vel.y -= (1 + restitution) * rel * nz;
      }
      vel.x += cvx * 0.42;
      vel.y += cvz * 0.42;
      const spd = Math.hypot(vel.x, vel.y);
      if (spd < 6.8) {
        const s = 6.8 / Math.max(0.01, spd);
        vel.x *= s;
        vel.y *= s;
      } else if (spd > 17.5) {
        const s = 17.5 / spd;
        vel.x *= s;
        vel.y *= s;
      }
      return true;
    }
    return false;
  }

  onUpdate(dt, elapsed) {
    // Decay flashing neon walls smoothly
    for (const side of ['left', 'right', 'top', 'bottom']) {
      if (this.railFlash[side] > 0) this.railFlash[side] = Math.max(0, this.railFlash[side] - dt * 3.5);
      this.railMats[side].emissiveIntensity = 0.48 + this.railFlash[side] * 2.2;
    }

    if (this.locked) return;

    // 1. Move P1 (WASD / VirtualStick / Pointer)
    const old1x = this.p1Pos.x;
    const old1z = this.p1Pos.y;
    const stick = this.ctx.engine.virtualStick;
    let ax1 = (this.isKeyDown('KeyD') ? 1 : 0) - (this.isKeyDown('KeyA') ? 1 : 0);
    let az1 = (this.isKeyDown('KeyS') ? 1 : 0) - (this.isKeyDown('KeyW') ? 1 : 0);
    if (ax1 === 0 && az1 === 0 && stick && Math.hypot(stick.x, stick.z) > 0.12) {
      ax1 = stick.x;
      az1 = stick.z;
    }
    if (Math.abs(ax1) > 0.05 || Math.abs(az1) > 0.05) {
      this.pointerTarget = null;
      const L = Math.hypot(ax1, az1) || 1;
      this.p1Pos.x += (ax1 / L) * 10.8 * dt;
      this.p1Pos.y += (az1 / L) * 10.8 * dt;
    } else if (this.pointerTarget) {
      this.p1Pos.x += (this.pointerTarget.x - this.p1Pos.x) * Math.min(1, dt * 14);
      this.p1Pos.y += (this.pointerTarget.z - this.p1Pos.y) * Math.min(1, dt * 14);
    }
    this.p1Pos.x = THREE.MathUtils.clamp(this.p1Pos.x, -HALF_W + MALLET_R, HALF_W - MALLET_R);
    this.p1Pos.y = THREE.MathUtils.clamp(this.p1Pos.y, MALLET_R + 0.15, HALF_L - MALLET_R);
    this.p1Vel.set((this.p1Pos.x - old1x) / Math.max(0.008, dt), (this.p1Pos.y - old1z) / Math.max(0.008, dt));

    // 2. Move P2 (Arrow Keys if used, otherwise responsive AI goalie/striker)
    const old2x = this.p2Pos.x;
    const old2z = this.p2Pos.y;
    const ax2 = (this.isKeyDown('ArrowRight') ? 1 : 0) - (this.isKeyDown('ArrowLeft') ? 1 : 0);
    const az2 = (this.isKeyDown('ArrowDown') ? 1 : 0) - (this.isKeyDown('ArrowUp') ? 1 : 0);
    if (ax2 !== 0 || az2 !== 0) {
      this.p2Manual = true;
      const L = Math.hypot(ax2, az2);
      this.p2Pos.x += (ax2 / L) * 10.5 * dt;
      this.p2Pos.y += (az2 / L) * 10.5 * dt;
    } else if (!this.p2Manual) {
      const lv = this.getLevel();
      const aiSpd = 2.6 + lv * 0.72;
      const targetX = this.puckPos.y < 1.0 ? THREE.MathUtils.clamp(this.puckPos.x * 0.85, -1.6, 1.6) : Math.sin(elapsed * 1.4) * 1.6;
      const targetZ = this.puckPos.y < -0.5 && this.puckPos.y > -HALF_L + 1.0 ? this.puckPos.y - 0.6 : -HALF_L + 1.4;
      const dx = targetX - this.p2Pos.x;
      const dz = targetZ - this.p2Pos.y;
      const d = Math.hypot(dx, dz);
      if (d > 0.05) {
        const step = Math.min(d, aiSpd * dt);
        this.p2Pos.x += (dx / d) * step;
        this.p2Pos.y += (dz / d) * step;
      }
    }
    this.p2Pos.x = THREE.MathUtils.clamp(this.p2Pos.x, -HALF_W + MALLET_R, HALF_W - MALLET_R);
    this.p2Pos.y = THREE.MathUtils.clamp(this.p2Pos.y, -HALF_L + MALLET_R, -MALLET_R - 0.15);
    this.p2Vel.set((this.p2Pos.x - old2x) / Math.max(0.008, dt), (this.p2Pos.y - old2z) / Math.max(0.008, dt));

    // 3. Integrate puck & air friction
    this.puckPos.x += this.puckVel.x * dt;
    this.puckPos.y += this.puckVel.y * dt;
    const damp = Math.exp(-0.22 * dt);
    this.puckVel.multiplyScalar(damp);

    // Side rails with neon bank-shot flashes!
    if (this.puckPos.x < -HALF_W + PUCK_R) {
      this.puckPos.x = -HALF_W + PUCK_R;
      this.puckVel.x = Math.abs(this.puckVel.x) * 0.96;
      this.railFlash.left = 1.0;
      this.ctx.audio.playWoodHit(0.5);
      this.ctx.fx.burstStars(new THREE.Vector3(-HALF_W, 0.35, this.puckPos.y), 6);
    } else if (this.puckPos.x > HALF_W - PUCK_R) {
      this.puckPos.x = HALF_W - PUCK_R;
      this.puckVel.x = -Math.abs(this.puckVel.x) * 0.96;
      this.railFlash.right = 1.0;
      this.ctx.audio.playWoodHit(0.5);
      this.ctx.fx.burstStars(new THREE.Vector3(HALF_W, 0.35, this.puckPos.y), 6);
    }

    // End walls & goals!
    const inGoalX = Math.abs(this.puckPos.x) < GOAL_HALF_W - PUCK_R * 0.35;
    if (this.puckPos.y < -HALF_L + PUCK_R) {
      if (inGoalX) {
        this.p1Score += 1;
        this.ctx.audio.playVictory();
        this.ctx.engine.shake(0.35, 0.25);
        this.winRound({
          spokenPraise: 'GOOOAL! What a shot!',
          bannerText: `🏒 BLUE GOAL! (${this.p1Score} - ${this.p2Score})`,
          burstPos: new THREE.Vector3(this.puckPos.x, 0.5, -HALF_L)
        });
        return;
      }
      this.puckPos.y = -HALF_L + PUCK_R;
      this.puckVel.y = Math.abs(this.puckVel.y) * 0.96;
      this.railFlash.top = 1.0;
      this.ctx.audio.playWoodHit(0.5);
    } else if (this.puckPos.y > HALF_L - PUCK_R) {
      if (inGoalX) {
        this.p2Score += 1;
        this.ctx.audio.playWrong();
        this.ctx.hud.flashBanner(`🔴 Rival Scored! Face-off! (${this.p1Score} - ${this.p2Score})`, 'hint');
        this.ctx.hud.setPrompt({
          display: `🏒 Goal ${this.roundIndex + 1}/5 (${this.p1Score} - ${this.p2Score})! Smash the puck past the rival!`
        });
        this._resetFaceoff(this.roundIndex, this.getLevel());
      } else {
        this.puckPos.y = HALF_L - PUCK_R;
        this.puckVel.y = -Math.abs(this.puckVel.y) * 0.96;
        this.railFlash.bottom = 1.0;
        this.ctx.audio.playWoodHit(0.5);
      }
    }

    if (this._collideCircle(this.puckPos, this.puckVel, this.p1Pos.x, this.p1Pos.y, this.p1Vel.x, this.p1Vel.y, MALLET_R + PUCK_R)) {
      this.ctx.audio.playBoing();
      this.ctx.fx.burstStars(new THREE.Vector3(this.puckPos.x, 0.3, this.puckPos.y), 8);
    }
    if (this._collideCircle(this.puckPos, this.puckVel, this.p2Pos.x, this.p2Pos.y, this.p2Vel.x, this.p2Vel.y, MALLET_R + PUCK_R)) {
      this.ctx.audio.playBoing();
      this.ctx.fx.burstStars(new THREE.Vector3(this.puckPos.x, 0.3, this.puckPos.y), 8);
    }
    for (const b of this.bumpers) {
      b.mesh.rotation.y = elapsed * 2.2;
      if (this._collideCircle(this.puckPos, this.puckVel, b.x, b.z, 0, 0, b.r + PUCK_R, 1.15)) {
        this.ctx.audio.playHolidayChime();
        this.ctx.fx.burstStars(new THREE.Vector3(b.x, 0.55, b.z), 10);
      }
    }

    // Update glowing puck afterimage ribbon trail
    this.puckTrailHistory.unshift({ x: this.puckPos.x, z: this.puckPos.y });
    if (this.puckTrailHistory.length > TRAIL_DISCS * 2) this.puckTrailHistory.pop();
    for (let i = 0; i < TRAIL_DISCS; i++) {
      const pt = this.puckTrailHistory[Math.min(this.puckTrailHistory.length - 1, (i + 1) * 2 - 1)] || {
        x: this.puckPos.x,
        z: this.puckPos.y
      };
      const disc = this.trailDiscs[i];
      disc.position.set(pt.x, 0.03, pt.z);
      const s = Math.max(0.28, 0.95 - i * 0.13);
      disc.scale.set(s, s, 1);
    }

    this.p1Mesh.position.set(this.p1Pos.x, 0, this.p1Pos.y);
    this.p2Mesh.position.set(this.p2Pos.x, 0, this.p2Pos.y);
    this.puckMesh.position.set(this.puckPos.x, 0, this.puckPos.y);
  }
}
