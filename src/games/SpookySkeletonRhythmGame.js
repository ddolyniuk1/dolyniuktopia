import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

const LANE_COLORS = [
  { key: '1', name: 'Bone C', color: 0x4ade80, css: '#16a34a', note: 0 },
  { key: '2', name: 'Slime E', color: 0x22d3ee, css: '#0891b2', note: 2 },
  { key: '3', name: 'Pumpkin G', color: 0xf97316, css: '#ea580c', note: 4 },
  { key: '4', name: 'Ghost B', color: 0xc084fc, css: '#9333ea', note: 6 }
];
const LANE_X = [-3.3, -1.1, 1.1, 3.3];
const HIT_Z = 3.2;

// Crafted spooky xylophone melodies per round (lane indices 0..3)
const SONG_PATTERNS = [
  [0, 1, 2, 1, 0, 2, 3, 2, 1, 0],
  [0, 2, 1, 3, 2, 0, 1, 2, 3, 1, 2, 0],
  [3, 2, 1, 0, 1, 2, 3, 3, 2, 1, 2, 0],
  [0, 0, 2, 3, 2, 1, 3, 2, 1, 0, 2, 3, 1],
  [0, 1, 2, 3, 2, 3, 1, 2, 0, 3, 2, 1, 3, 0]
];

/**
 * Spooky Goosebumps Isle — Skeleton Concert Hero!
 * 4-lane graveyard xylophone rhythm game! Hit notes in time with crafted spooky riffs
 * using keys 1-4 / A-S-D-F, tapping 3D bone keys, or pressing HUD beat pads!
 */
export class SpookySkeletonRhythmGame extends MiniGame {
  static meta = {
    id: 'spooky-skeleton-rhythm',
    title: 'Skeleton Concert Hero',
    subtitle: 'Tap the glowing xylophone bones on the beat to rock the haunted concert!',
    category: 'action',
    skills: ['rhythm', 'music', 'timing', 'coordination'],
    themes: ['halloween', 'skeletons', 'goosebumps'],
    icon: '🎸',
    color: '#a855f7',
    rounds: 5,
    sticker: {
      id: 'sticker-skeleton-concert',
      name: 'Graveyard Rock Star',
      emoji: '🎸'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 7.6, 11.4),
      lookAt: new THREE.Vector3(0, 0.8, -1.8)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0e061f,
      skyHorizon: 0x2e1065,
      fogColor: 0x1e1b4b,
      auroraColor: 0x4ade80,
      auroraStrength: 0.42
    };
  }

  onSetup() {
    this.notes = [];
    this.skeletons = [];
    this.hitPads = [];
    this.spotlights = [];
    this.padFlash = [0, 0, 0, 0];
    this.beatClock = 0;
    this.patternCursor = 0;
    this.combo = 0;

    // Shared note geometries for clean GPU reuse
    this._noteCoreGeo = new THREE.OctahedronGeometry(0.48, 0);
    this._noteCoreGeo.userData.__shared = true;
    this._noteHaloGeo = new THREE.TorusGeometry(0.56, 0.08, 8, 20);
    this._noteHaloGeo.userData.__shared = true;
    this._noteStemGeo = new THREE.CylinderGeometry(0.07, 0.09, 0.34, 8);
    this._noteStemGeo.userData.__shared = true;
    this._stemMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });

    // Concert fret highway deck
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(9.8, 0.32, 14.4),
      new THREE.MeshStandardMaterial({ color: 0x17133a, roughness: 0.42, metalness: 0.18 })
    );
    deck.position.set(0, -0.16, -2.5);
    this.group.add(deck);

    // Side glowing neon trim rails on fret highway
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x9333ea,
      emissiveIntensity: 0.7
    });
    for (const sx of [-4.85, 4.85]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 14.4), railMat);
      rail.position.set(sx, 0.12, -2.5);
      this.group.add(rail);
    }

    // Horizontal fret beat markers along the highway
    const fretMat = new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.22 });
    for (let fz = -7.5; fz <= 2.5; fz += 2.0) {
      const fret = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 0.07), fretMat);
      fret.rotation.x = -Math.PI / 2;
      fret.position.set(0, 0.015, fz);
      this.group.add(fret);
    }

    // Back concert stage riser behind skeletons
    const stageRiser = new THREE.Mesh(
      new THREE.BoxGeometry(10.8, 0.55, 2.8),
      new THREE.MeshStandardMaterial({ color: 0x2e1065, roughness: 0.55 })
    );
    stageRiser.position.set(0, 0.12, -9.2);
    this.group.add(stageRiser);

    // 4 colored lanes + pulsing concert spotlights + animated Skeleton musicians + tappable hit pads
    LANE_COLORS.forEach((lc, idx) => {
      const lx = LANE_X[idx];

      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(1.68, 13.4),
        new THREE.MeshBasicMaterial({ color: lc.color, transparent: true, opacity: 0.16 })
      );
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(lx, 0.02, -2.5);
      this.group.add(strip);

      // Concert stage volumetric spotlight cone behind skeleton
      const spotMat = new THREE.MeshBasicMaterial({
        color: lc.color,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const spotCone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 7.2, 16, 1, true), spotMat);
      spotCone.position.set(lx, 3.6, -9.0);
      spotCone.rotation.x = 0.16;
      this.group.add(spotCone);
      this.spotlights.push(spotCone);

      // Dancing skeleton musician on the riser
      const sk = MeshFactory.createSkeleton({ scale: 0.88, hatColor: lc.color });
      sk.position.set(lx, 0.4, -8.8);
      this.group.add(sk);
      this.skeletons.push(sk);

      // Glowing Strike Ring + 3D clickable bone key at HIT_Z
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.7, 0.11, 10, 24),
        new THREE.MeshStandardMaterial({ color: lc.color, emissive: lc.color, emissiveIntensity: 0.65 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(lx, 0.08, HIT_Z);
      this.group.add(ring);

      const boneBtn = new THREE.Mesh(
        new THREE.BoxGeometry(1.58, 0.25, 1.35),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: lc.color, emissiveIntensity: 0.26 })
      );
      boneBtn.position.set(lx, 0.125, HIT_Z + 0.65);
      this.group.add(boneBtn);
      this.hitPads.push({ ring, boneBtn, color: lc.color });

      this.makeClickable(boneBtn, () => this._strumLane(idx), { persistent: true, hoverScale: 1.07 });
    });
  }

  _nextPatternLane() {
    const seq = SONG_PATTERNS[this.roundIndex % SONG_PATTERNS.length];
    const lane = seq[this.patternCursor % seq.length];
    this.patternCursor += 1;
    return lane;
  }

  onRoundStart(roundIndex, level) {
    this.notes = [];
    this.scoreHits = 0;
    this.combo = 0;
    this.patternCursor = 0;
    this.needHits = 5 + roundIndex;
    this.noteSpeed = 4.6 + level * 0.72 + roundIndex * 0.42;
    this.spawnInterval = Math.max(0.56, 1.02 - level * 0.09 - roundIndex * 0.05);
    this.nextSpawnAt = 0.28;
    this.beatClock = 0;

    // Pre-seed two notes along the crafted melody so music starts right away
    this._spawnNote(this._nextPatternLane(), -1.8);
    this._spawnNote(this._nextPatternLane(), -5.2);

    this.ctx.hud.setPrompt({
      display: `🎸 Song ${roundIndex + 1}/5! Hit ${this.needHits} glowing notes (0/${this.needHits}) — Keys A/S/D/F or 1-4!`,
      spoken: roundIndex === 0 ? 'Skeleton Concert Hero! Tap the matching glowing lane button when spooky gems reach the front ring!' : `Encore song ${roundIndex + 1}! Play!`
    });

    this.ctx.hud.setChoices(
      LANE_COLORS.map((lc, idx) => ({
        label: `🎵 ${idx + 1}: ${lc.name}`,
        color: lc.css,
        onClick: () => this._strumLane(idx)
      }))
    );
  }

  _spawnNote(lane, startZ = -8.0) {
    const lc = LANE_COLORS[lane];
    const gemGroup = new THREE.Group();

    const core = new THREE.Mesh(
      this._noteCoreGeo,
      new THREE.MeshStandardMaterial({
        color: lc.color,
        emissive: lc.color,
        emissiveIntensity: 0.85,
        roughness: 0.2
      })
    );
    const halo = new THREE.Mesh(
      this._noteHaloGeo,
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 })
    );
    halo.rotation.x = Math.PI / 2;
    const stem = new THREE.Mesh(this._noteStemGeo, this._stemMat);
    stem.position.y = 0.46;

    gemGroup.add(core, halo, stem);
    gemGroup.position.set(LANE_X[lane], 0.58, startZ);
    this.roundGroup.add(gemGroup);

    const note = { lane, z: startZ, mesh: gemGroup, hit: false };
    this.notes.push(note);
    this.makeClickable(gemGroup, () => this._strumLane(lane));
  }

  _strumLane(lane) {
    if (this.locked) return;
    this.padFlash[lane] = 0.34;

    // Find closest active note in this lane near HIT_Z (generous kid-friendly window)
    let best = null;
    let bestDist = Infinity;
    for (const n of this.notes) {
      if (n.hit || n.lane !== lane) continue;
      const d = Math.abs(n.z - HIT_Z);
      if (d < 2.35 && d < bestDist) {
        best = n;
        bestDist = d;
      }
    }

    if (best) {
      best.hit = true;
      best.mesh.visible = false;
      this.scoreHits += 1;
      this.combo += 1;

      const quality = bestDist < 0.78 ? '🔥 PERFECT!' : bestDist < 1.55 ? '✨ GREAT!' : '👍 GOOD!';
      const lc = LANE_COLORS[lane];
      this.ctx.audio.playXylophone(lc.note + ((this.scoreHits + this.roundIndex) % 3));
      this.ctx.fx.burstStars(new THREE.Vector3(LANE_X[lane], 0.75, HIT_Z), Math.min(24, 12 + this.combo * 2));
      if (this.combo >= 3) {
        this.ctx.engine.shake(0.14, 0.12);
      }

      const sk = this.skeletons[lane];
      if (sk) sk.position.y = 1.25;

      const streakTxt = this.combo >= 2 ? ` • 🔥 x${this.combo} COMBO!` : '';
      this.ctx.hud.setPrompt({
        display: `🎸 Song ${this.roundIndex + 1}/5 • ${quality}${streakTxt} • Hits: ${this.scoreHits}/${this.needHits}`
      });

      if (this.scoreHits >= this.needHits) {
        this.winRound({
          spokenPraise: 'Rock star Skeletons! What an awesome solo!',
          bannerText: `🎸 SONG ${this.roundIndex + 1} ROCKED!`,
          burstPos: new THREE.Vector3(0, 1.5, 0)
        });
      }
    } else {
      this.combo = 0;
      this.ctx.audio.playClick();
    }
  }

  onKeyDown(code) {
    const map = {
      Digit1: 0, KeyA: 0, ArrowLeft: 0,
      Digit2: 1, KeyS: 1, ArrowDown: 1,
      Digit3: 2, KeyD: 2, ArrowUp: 2,
      Digit4: 3, KeyF: 3, ArrowRight: 3
    };
    if (code in map) this._strumLane(map[code]);
  }

  onUpdate(dt, elapsed) {
    const beatPulse = Math.pow(Math.abs(Math.sin(elapsed * 4.5)), 2);

    this.skeletons.forEach((sk, idx) => {
      sk.position.y += (0.4 - sk.position.y) * Math.min(1, dt * 8);
      if (sk.userData.leftArm && sk.userData.rightArm) {
        sk.userData.leftArm.rotation.z = 0.65 + Math.sin(elapsed * 7.5 + idx) * 0.52;
        sk.userData.rightArm.rotation.z = -0.65 - Math.sin(elapsed * 7.5 + idx) * 0.52;
      }
    });

    this.spotlights.forEach((spot, idx) => {
      const flash = this.padFlash[idx] > 0 ? 0.34 : 0;
      spot.material.opacity = 0.12 + beatPulse * 0.1 + flash;
      spot.rotation.z = Math.sin(elapsed * 1.8 + idx * 1.4) * 0.14;
    });

    this.hitPads.forEach((hp, idx) => {
      if (this.padFlash[idx] > 0) this.padFlash[idx] = Math.max(0, this.padFlash[idx] - dt);
      const active = this.padFlash[idx] > 0;
      hp.ring.material.emissiveIntensity = active ? 2.1 : 0.55 + beatPulse * 0.25;
      const ringScale = active ? 1.18 : 1.0;
      hp.ring.scale.set(ringScale, ringScale, 1);
      hp.boneBtn.position.y = active ? 0.04 : 0.125;
    });

    if (this.locked) return;

    this.beatClock += dt;
    if (this.beatClock >= this.nextSpawnAt) {
      this.nextSpawnAt = this.beatClock + this.spawnInterval;
      this._spawnNote(this._nextPatternLane());
    }

    for (let i = this.notes.length - 1; i >= 0; i--) {
      const n = this.notes[i];
      n.z += this.noteSpeed * dt;
      n.mesh.position.z = n.z;
      n.mesh.position.y = 0.58 + Math.abs(Math.sin(elapsed * 6 + n.lane)) * 0.14;
      n.mesh.rotation.y = elapsed * 3.8;
      if (n.z > HIT_Z + 2.6) {
        if (!n.hit) this.combo = 0;
        this.roundGroup.remove(n.mesh);
        this.notes.splice(i, 1);
      }
    }
  }
}
