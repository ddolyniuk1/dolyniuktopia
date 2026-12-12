import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

// Grid directions: 0: N (-Z), 1: E (+X), 2: S (+Z), 3: W (-X)
const DX = [0, 1, 0, -1];
const DZ = [-1, 0, 1, 0];
const PHOTON_COUNT = 14;

/**
 * Reflection helper (XZ plane: +X=E, -Z=N, +Z=S, -X=W):
 * - state 0 ('/', rot.y = +PI/4): swaps N(0) <-> E(1) and S(2) <-> W(3)
 * - state 1 ('\', rot.y = -PI/4): swaps N(0) <-> W(3) and S(2) <-> E(1)
 */
function reflectDir(dir, state) {
  if (state === 0) {
    return dir === 0 ? 1 : dir === 1 ? 0 : dir === 2 ? 3 : 2;
  }
  return dir === 0 ? 3 : dir === 3 ? 0 : dir === 1 ? 2 : 1;
}

// Verified solvable 1-to-3 mirror & crystal prism splitter optical chambers
const VERIFIED_PUZZLES = [
  // R0: 1 mirror (E -> N -> Target)
  {
    cols: 6, rows: 5,
    emitter: { c: 0, r: 2, dir: 1 },
    targets: [{ c: 4, r: 0 }],
    walls: [[2, 0], [3, 4]],
    mirrors: [{ c: 4, r: 2, init: 1, splitter: false }]
  },
  // R1: 2 mirrors (E -> N -> E)
  {
    cols: 6, rows: 5,
    emitter: { c: 0, r: 3, dir: 1 },
    targets: [{ c: 5, r: 1 }],
    walls: [[3, 3], [2, 2]],
    mirrors: [
      { c: 1, r: 3, init: 1, splitter: false },
      { c: 1, r: 1, init: 1, splitter: false }
    ]
  },
  // R2: 3 mirrors (E -> S -> E -> N)
  {
    cols: 6, rows: 5,
    emitter: { c: 0, r: 1, dir: 1 },
    targets: [{ c: 5, r: 0 }],
    walls: [[3, 1], [3, 3]],
    mirrors: [
      { c: 1, r: 1, init: 0, splitter: false },
      { c: 1, r: 4, init: 0, splitter: false },
      { c: 5, r: 4, init: 1, splitter: false }
    ]
  },
  // R3: Crystal Prism Splitter hitting 2 targets!
  {
    cols: 6, rows: 5,
    emitter: { c: 0, r: 2, dir: 1 },
    targets: [{ c: 5, r: 2 }, { c: 3, r: 0 }],
    walls: [[3, 4], [1, 0]],
    mirrors: [
      { c: 3, r: 2, init: 1, splitter: true }
    ]
  },
  // R4: Mirror + Crystal Prism Splitter hitting 2 targets!
  {
    cols: 6, rows: 5,
    emitter: { c: 0, r: 4, dir: 1 },
    targets: [{ c: 5, r: 1 }, { c: 1, r: 0 }],
    walls: [[3, 4], [4, 3]],
    mirrors: [
      { c: 1, r: 4, init: 1, splitter: false },
      { c: 1, r: 1, init: 1, splitter: true }
    ]
  }
];

/**
 * Circuit & Code Isle — Laser Prism Mirror Lab!
 * Real-time raytraced 3D laser optics puzzle with glowing additive laser halos,
 * streaming photon energy beads, reflection flares, and crystal prism splitters!
 */
export class CircuitLaserOpticsGame extends MiniGame {
  static meta = {
    id: 'circuit-laser-optics',
    title: 'Laser Prism Mirror Lab',
    subtitle: 'Rotate 3D mirrors & crystal prisms to bounce live laser beams into every core!',
    category: 'physics',
    skills: ['optics', 'angles', 'spatial-logic', 'problem-solving'],
    themes: ['circuit', 'physics'],
    icon: '🔦',
    color: '#10b981',
    rounds: 5,
    sticker: {
      id: 'sticker-laser-optics',
      name: 'Optics Laser Scientist',
      emoji: '🔦'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 9.6, 8.2),
      lookAt: new THREE.Vector3(0, 0.2, 0.2)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x041a24,
      skyHorizon: 0x0d5454,
      fogColor: 0x0a4042,
      auroraColor: 0x34d399,
      auroraStrength: 0.48
    };
  }

  onSetup() {
    this.cellSize = 1.45;
    this.beamGroup = new THREE.Group();
    this.group.add(this.beamGroup);
    this.beamSegments = [];
    this.prismCrystals = [];
    this.flareNodes = [];

    // Shared reusable laser & flare geometries
    this._beamGeo = new THREE.CylinderGeometry(0.06, 0.06, 1, 8);
    this._beamGeo.userData.__shared = true;
    this._beamHaloGeo = new THREE.CylinderGeometry(0.16, 0.16, 1, 10);
    this._beamHaloGeo.userData.__shared = true;
    this._flareGeo = new THREE.SphereGeometry(0.2, 10, 10);
    this._flareGeo.userData.__shared = true;

    this._beamCoreMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    this._beamHaloMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this._flareMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    // Optical bench + cyan glowing trim frame
    const benchW = 6 * this.cellSize + 0.8;
    const benchD = 5 * this.cellSize + 0.8;
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(benchW, 0.42, benchD),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.45 })
    );
    bench.position.y = -0.21;
    bench.receiveShadow = true;
    this.group.add(bench);

    // Optical socket dots
    const dotGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.04, 12);
    dotGeo.userData.__shared = true;
    const dotMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    for (let c = 0; c < 6; c++) {
      for (let r = 0; r < 5; r++) {
        const { x, z } = this._cellToWorld(c, r);
        const dot = new THREE.Mesh(dotGeo, dotMat);
        dot.position.set(x, 0.02, z);
        this.group.add(dot);
      }
    }

    // Pre-allocated animated Photon Energy Beads streaming along live laser paths!
    const beadGeo = new THREE.SphereGeometry(0.13, 10, 8);
    beadGeo.userData.__shared = true;
    const beadMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.photonBeads = [];
    for (let i = 0; i < PHOTON_COUNT; i++) {
      const bead = new THREE.Mesh(beadGeo, beadMat);
      bead.visible = false;
      this.group.add(bead);
      this.photonBeads.push(bead);
    }
  }

  _cellToWorld(c, r) {
    return {
      x: (c - 2.5) * this.cellSize,
      z: (r - 2.0) * this.cellSize
    };
  }

  onRoundStart(roundIndex, _level) {
    this.puzzle = VERIFIED_PUZZLES[roundIndex % VERIFIED_PUZZLES.length];
    this.mirrors = [];
    this.targets = [];
    this.walls = new Set();
    this.prismCrystals = [];

    // Laser Emitter
    const emPos = this._cellToWorld(this.puzzle.emitter.c, this.puzzle.emitter.r);
    const turret = MeshFactory.createMicrochip({ scale: 0.72, glowColor: 0x22d3ee });
    turret.position.set(emPos.x, 0.1, emPos.z);
    this.roundGroup.add(turret);

    // Blocker walls
    for (const [wc, wr] of this.puzzle.walls) {
      this.walls.add(`${wc},${wr}`);
      const wp = this._cellToWorld(wc, wr);
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.9, 1.05),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 })
      );
      wall.position.set(wp.x, 0.45, wp.z);
      this.roundGroup.add(wall);
    }

    // Target Photo-Cores
    for (const tg of this.puzzle.targets) {
      const tp = this._cellToWorld(tg.c, tg.r);
      const led = MeshFactory.createCircuitLED({ color: 0x22d3ee, lit: false, scale: 1.25 });
      led.position.set(tp.x, 0.05, tp.z);
      this.roundGroup.add(led);
      this.targets.push({ c: tg.c, r: tg.r, lit: false, mesh: led });
    }

    // Interactive Mirrors & Crystal Prism Splitters
    this.puzzle.mirrors.forEach((ms, idx) => {
      const mp = this._cellToWorld(ms.c, ms.r);
      const grp = new THREE.Group();
      grp.position.set(mp.x, 0, mp.z);

      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.52, 0.18, 16),
        new THREE.MeshStandardMaterial({ color: ms.splitter ? 0x9333ea : 0xfbbf24, roughness: 0.3 })
      );
      ped.position.y = 0.09;
      grp.add(ped);

      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.76, 0.14),
        new THREE.MeshStandardMaterial({
          color: ms.splitter ? 0xe879f9 : 0xe2e8f0,
          emissive: ms.splitter ? 0xa855f7 : 0x38bdf8,
          emissiveIntensity: 0.52,
          metalness: 0.65,
          roughness: 0.18
        })
      );
      blade.position.y = 0.52;
      grp.add(blade);

      if (ms.splitter) {
        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.28, 0),
          new THREE.MeshStandardMaterial({
            color: 0xf0abfc,
            emissive: 0xc026d3,
            emissiveIntensity: 0.85,
            roughness: 0.15
          })
        );
        crystal.position.y = 1.18;
        grp.add(crystal);
        this.prismCrystals.push(crystal);
      }

      grp.rotation.y = ms.init === 0 ? Math.PI / 4 : -Math.PI / 4;
      this.roundGroup.add(grp);

      const mirrorObj = {
        idx,
        c: ms.c,
        r: ms.r,
        state: ms.init,
        splitter: ms.splitter,
        mesh: grp
      };
      this.mirrors.push(mirrorObj);
      this.makeClickable(grp, () => this._flipMirror(mirrorObj));
    });

    this.ctx.hud.setPrompt({
      display: `🔦 Chamber ${roundIndex + 1}/5! Click 3D Mirrors / Prisms to steer beams into every Core (0/${this.targets.length})!`,
      spoken: roundIndex === 0 ? 'Laser Optics Lab! Tap a mirror or prism button to bounce the glowing cyan laser into the LED cores!' : `Optics chamber ${roundIndex + 1}!`
    });

    this.ctx.hud.setChoices(
      this.mirrors.map((m) => ({
        label: m.splitter ? `💎 Rotate Prism ${m.idx + 1}` : `🪞 Flip Mirror ${m.idx + 1}`,
        color: m.splitter ? '#9333ea' : '#0284c7',
        onClick: () => this._flipMirror(m)
      }))
    );

    this._retraceLasers(false);
  }

  _flipMirror(m) {
    if (this.locked) return;
    m.state = m.state === 0 ? 1 : 0;
    m.mesh.rotation.y = m.state === 0 ? Math.PI / 4 : -Math.PI / 4;
    this.ctx.audio.playLaserPew();
    const mp = this._cellToWorld(m.c, m.r);
    this.ctx.fx.burstStars(new THREE.Vector3(mp.x, 0.7, mp.z), 8);
    this._retraceLasers(true);
  }

  onKeyDown(code) {
    if (code === 'Space' || code === 'KeyR') {
      if (this.mirrors[0]) this._flipMirror(this.mirrors[0]);
    }
  }

  _clearBeams() {
    while (this.beamGroup.children.length > 0) {
      this.beamGroup.remove(this.beamGroup.children[0]);
    }
    this.beamSegments = [];
    this.flareNodes = [];
  }

  _addBeamSeg(c0, r0, c1, r1) {
    const p0 = this._cellToWorld(c0, r0);
    const p1 = this._cellToWorld(c1, r1);
    const len = Math.hypot(p1.x - p0.x, p1.z - p0.z);
    if (len < 0.05) return;

    const midX = (p0.x + p1.x) / 2;
    const midZ = (p0.z + p1.z) / 2;
    const horiz = Math.abs(p1.x - p0.x) > Math.abs(p1.z - p0.z);

    for (const [geo, mat] of [[this._beamGeo, this._beamCoreMat], [this._beamHaloGeo, this._beamHaloMat]]) {
      const beam = new THREE.Mesh(geo, mat);
      beam.scale.set(1, len, 1);
      beam.position.set(midX, 0.52, midZ);
      beam.rotation.order = 'YXZ';
      if (horiz) beam.rotation.z = Math.PI / 2;
      else beam.rotation.x = Math.PI / 2;
      this.beamGroup.add(beam);
    }

    this.beamSegments.push({ x0: p0.x, z0: p0.z, x1: p1.x, z1: p1.z, len });
  }

  _addFlare(c, r) {
    const p = this._cellToWorld(c, r);
    const flare = new THREE.Mesh(this._flareGeo, this._flareMat);
    flare.position.set(p.x, 0.52, p.z);
    this.beamGroup.add(flare);
    this.flareNodes.push(flare);
  }

  _retraceLasers(allowWin) {
    this._clearBeams();
    for (const tg of this.targets) {
      tg.lit = false;
      tg.mesh.userData?.setLit?.(false);
    }

    const queue = [{ c: this.puzzle.emitter.c, r: this.puzzle.emitter.r, dir: this.puzzle.emitter.dir }];
    const visitedRays = new Set();

    while (queue.length > 0) {
      let { c, r, dir } = queue.shift();
      let steps = 0;
      while (steps < 20) {
        steps += 1;
        const rayKey = `${c},${r},${dir}`;
        if (visitedRays.has(rayKey)) break;
        visitedRays.add(rayKey);

        const nc = c + DX[dir];
        const nr = r + DZ[dir];
        this._addBeamSeg(c, r, nc, nr);

        if (nc < 0 || nc >= 6 || nr < 0 || nr >= 5) break;
        if (this.walls.has(`${nc},${nr}`)) {
          this._addFlare(nc, nr);
          break;
        }

        for (const tg of this.targets) {
          if (tg.c === nc && tg.r === nr) {
            tg.lit = true;
            tg.mesh.userData?.setLit?.(true);
            this._addFlare(nc, nr);
          }
        }

        const mir = this.mirrors.find((m) => m.c === nc && m.r === nr);
        if (mir) {
          this._addFlare(nc, nr);
          const rDir = reflectDir(dir, mir.state);
          queue.push({ c: nc, r: nr, dir: rDir });
          if (mir.splitter) {
            queue.push({ c: nc, r: nr, dir });
          }
          break;
        }
        c = nc;
        r = nr;
      }
    }

    const litCount = this.targets.filter((t) => t.lit).length;
    if (allowWin) {
      this.ctx.hud.setPrompt({
        display: `🔦 Chamber ${this.roundIndex + 1}/5 • Cores Lit: ${litCount}/${this.targets.length}!`
      });
    }

    if (allowWin && this.targets.length > 0 && litCount === this.targets.length) {
      this.ctx.audio.playSuccess();
      this.winRound({
        spokenPraise: 'Laser circuit complete! Full power!',
        bannerText: '🔦 FULL LASER POWER!',
        burstPos: new THREE.Vector3(0, 1.2, 0)
      });
    }
  }

  onUpdate(_dt, elapsed) {
    // Spin crystal prisms floating above splitters
    for (const c of this.prismCrystals) {
      c.rotation.y = elapsed * 2.6;
      c.position.y = 1.18 + Math.sin(elapsed * 4) * 0.08;
    }

    // Pulse reflection flare orbs
    for (let i = 0; i < this.flareNodes.length; i++) {
      const s = 0.85 + Math.sin(elapsed * 14 + i) * 0.25;
      this.flareNodes[i].scale.setScalar(s);
    }

    // Animate glowing Photon Energy Beads streaming smoothly along every active laser segment!
    const segCount = this.beamSegments.length;
    for (let i = 0; i < this.photonBeads.length; i++) {
      const bead = this.photonBeads[i];
      if (segCount === 0) {
        bead.visible = false;
        continue;
      }
      bead.visible = true;
      const seg = this.beamSegments[i % segCount];
      const phase = (elapsed * 2.4 + (i / this.photonBeads.length) * 3.0) % 1;
      bead.position.set(
        seg.x0 + (seg.x1 - seg.x0) * phase,
        0.52,
        seg.z0 + (seg.z1 - seg.z0) * phase
      );
    }
  }

  onExit() {
    this._clearBeams();
  }
}
