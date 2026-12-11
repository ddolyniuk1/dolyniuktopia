import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

const LANES_Z = [5.2, 3.6, 2.0, 0.4, -1.2, -2.8, -4.6];
// 0: Start Bank (5.2)
// 1: Road Lane 1 (3.6) - cars moving right
// 2: Road Lane 2 (2.0) - cars moving left
// 3: Median Bank (0.4)
// 4: River Log 1 (-1.2) - logs moving right
// 5: River Log 2 (-2.8) - logs moving left
// 6: Lilypad Goal Bank (-4.6)

const SIGHT_PROMPTS = [
  { clue: 'Hop to the word THE!', ans: 'THE', decoys: ['CAT', 'RUN'] },
  { clue: 'Hop to the word PLAY!', ans: 'PLAY', decoys: ['BLUE', 'STOP'] },
  { clue: 'Hop to the word JUMP!', ans: 'JUMP', decoys: ['BOOK', 'TREE'] },
  { clue: 'Hop to the word STAR!', ans: 'STAR', decoys: ['MOON', 'FROG'] }
];

/**
 * Retro Arcade Game 4: Frog Hopper Crossing (Frogger Learning Spin!)
 * Hop lane-by-lane across neon cyber-cars and floating logs to land on the lilypad
 * carrying the right skip-count number, math answer, or sight word!
 */
export class ArcadeFroggerJumpGame extends MiniGame {
  static meta = {
    id: 'arcade-frogger-leap',
    title: 'Frog Hopper Crossing',
    subtitle: 'Leap across cyber lanes & logs onto the right math or word lilypad!',
    category: 'both',
    skills: ['skip-counting', 'addition', 'multiplication', 'sight-words'],
    themes: ['arcade', 'retro'],
    icon: '🐸',
    color: '#22c55e',
    rounds: 5,
    sticker: {
      id: 'sticker-arcade-frogger',
      name: 'Cyber Frog Hopper',
      emoji: '🐸'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 14.2, 16.0),
      lookAt: new THREE.Vector3(0, -0.4, -2.0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0c0324,
      skyHorizon: 0x581c87,
      fogColor: 0x2e1065,
      moonColor: 0x4ade80
    };
  }

  onSetup() {
    const laneConfigs = [
      { z: 5.2, w: 15.6, d: 1.6, color: 0x15803d },
      { z: 3.6, w: 15.6, d: 1.6, color: 0x1e293b },
      { z: 2.0, w: 15.6, d: 1.6, color: 0x1e293b },
      { z: 0.4, w: 15.6, d: 1.6, color: 0x4c1d95 },
      { z: -1.2, w: 15.6, d: 1.6, color: 0x0284c7 },
      { z: -2.8, w: 15.6, d: 1.6, color: 0x0284c7 },
      { z: -4.6, w: 15.6, d: 2.0, color: 0x15803d }
    ];

    laneConfigs.forEach((lc, laneIdx) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(lc.w, 0.3, lc.d),
        new THREE.MeshStandardMaterial({ color: lc.color, roughness: 0.65 })
      );
      mesh.position.set(0, -0.15, lc.z);
      mesh.receiveShadow = true;
      this.group.add(mesh);

      this.makeClickable(mesh, (hit) => {
        if (this.locked) return;
        const targetX = hit?.point ? THREE.MathUtils.clamp(hit.point.x, -5.8, 5.8) : this.frogX;
        this._hopToLane(laneIdx, targetX);
      }, { persistent: true, hoverScale: 1.0, cursor: 'pointer' });
    });

    this.frog = MeshFactory.createArcadeFrog({ scale: 0.92 });
    this.group.add(this.frog);
  }

  _buildChallenge(roundIndex, level) {
    if (roundIndex === 2) {
      const sp = SIGHT_PROMPTS[Math.floor(Math.random() * SIGHT_PROMPTS.length)];
      return {
        display: `🐸 ${sp.clue} (WASD/Arrows or Click Goal Pad!)`,
        spoken: sp.clue,
        answer: sp.ans,
        options: shuffle([sp.ans, ...sp.decoys])
      };
    }

    if (roundIndex % 2 === 0) {
      const step = level === 1 ? 2 : level === 2 ? 5 : level === 3 ? 3 : 4;
      const start = step * (1 + Math.floor(Math.random() * 2));
      const seq = [start, start + step, start + step * 2, start + step * 3];
      const ans = seq[2];
      const opts = shuffle([ans, ans + step, Math.max(1, ans - step)]);
      return {
        display: `🐸 Hop onto the missing number: ${seq[0]}, ${seq[1]}, [?], ${seq[3]}`,
        spoken: `Skip count by ${step}s! Hop to the missing number between ${seq[1]} and ${seq[3]}!`,
        answer: String(ans),
        options: opts.map(String)
      };
    }

    const a = level === 1 ? 2 + Math.floor(Math.random() * 4) : 4 + Math.floor(Math.random() * 7);
    const b = level === 1 ? 1 + Math.floor(Math.random() * 4) : 3 + Math.floor(Math.random() * 5);
    const isMul = level >= 3;
    const ans = isMul ? a * b : a + b;
    const opts = new Set([ans]);
    while (opts.size < 3) {
      const d = (Math.floor(Math.random() * 5) - 2) || 2;
      opts.add(Math.max(1, ans + d));
    }
    return {
      display: `🐸 Hop across to ${isMul ? `${a} × ${b}` : `${a} + ${b}`}!`,
      spoken: `Hop across the highway and river onto the answer to ${isMul ? `${a} times ${b}` : `${a} plus ${b}`}!`,
      answer: String(ans),
      options: shuffle(Array.from(opts).map(String))
    };
  }

  onRoundStart(roundIndex, level) {
    this.challenge = this._buildChallenge(roundIndex, level);
    this.laneIdx = 0;
    this.frogX = 0;
    this.frogY = 0.05;
    this.hopCooldown = 0;
    this.hazardCooldown = 0;

    // Cars on lanes 1 and 2
    this.cars = [];
    const carSpecs = [
      { lane: 1, dir: 1, speed: level === 1 ? 2.4 : 3.2, xs: [-5, 1.5], color: 0xef4444 },
      { lane: 2, dir: -1, speed: level === 1 ? 2.6 : 3.6, xs: [-2.5, 4.5], color: 0xec4899 }
    ];
    for (const cs of carSpecs) {
      for (const sx of cs.xs) {
        const car = MeshFactory.createPoliceCruiser({ scale: 0.68, bodyColor: cs.color });
        car.rotation.y = cs.dir > 0 ? 0 : Math.PI;
        car.position.set(sx, 0.05, LANES_Z[cs.lane]);
        this.roundGroup.add(car);
        this.cars.push({ mesh: car, lane: cs.lane, x: sx, dir: cs.dir, speed: cs.speed });
      }
    }

    // Floating cyber logs on river lanes 4 and 5
    this.logs = [];
    const logSpecs = [
      { lane: 4, dir: 1, speed: 1.9, xs: [-4.5, 0.5, 5.5] },
      { lane: 5, dir: -1, speed: 2.1, xs: [-5.0, 0.0, 5.0] }
    ];
    const logMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 });
    for (const ls of logSpecs) {
      for (const sx of ls.xs) {
        const log = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 1.25), logMat);
        log.position.set(sx, 0.04, LANES_Z[ls.lane]);
        this.roundGroup.add(log);
        this.logs.push({ mesh: log, lane: ls.lane, x: sx, dir: ls.dir, speed: ls.speed, halfW: 1.85 });
      }
    }

    // 3 Lilypad Goal Gates along lane 6
    this.goals = [];
    const hudChoices = [];
    const padColors = [0x22d3ee, 0xec4899, 0xfacc15];

    this.challenge.options.forEach((opt, idx) => {
      const gx = (idx - 1) * 4.4;
      const wrap = new THREE.Group();
      wrap.position.set(gx, 0.06, LANES_Z[6]);

      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.55, 0.16, 22),
        new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.4 })
      );
      wrap.add(pad);

      const tile = MeshFactory.createBlockTile(opt, {
        width: 2.0,
        height: 1.05,
        depth: 0.25,
        color: padColors[idx],
        bg: '#090420',
        fg: '#ffffff',
        border: '#fde047'
      });
      tile.position.set(0, 0.82, -0.15);
      tile.rotation.x = -0.42;
      wrap.add(tile);
      this.roundGroup.add(wrap);

      const goalObj = { wrap, label: opt, x: gx, z: LANES_Z[6] };
      this.goals.push(goalObj);

      const pickGoal = () => {
        if (this.locked) return;
        this.frogX = gx;
        this.laneIdx = 6;
        this._checkGoal(goalObj);
      };

      this.makeClickable(wrap, pickGoal, { hoverScale: 1.08 });
      hudChoices.push({
        label: opt,
        color: `#${new THREE.Color(padColors[idx]).getHexString()}`,
        onClick: pickGoal
      });
    });

    this.frog.position.set(this.frogX, this.frogY, LANES_Z[0]);
    this.ctx.hud.setPrompt({ display: this.challenge.display, spoken: this.challenge.spoken });
    this.ctx.hud.setChoices(hudChoices);
  }

  _hopToLane(nextLane, targetX = this.frogX) {
    if (this.locked || this.hopCooldown > 0) return;
    this.hopCooldown = 0.16;
    this.laneIdx = THREE.MathUtils.clamp(nextLane, 0, LANES_Z.length - 1);
    this.frogX = THREE.MathUtils.clamp(targetX, -6.2, 6.2);
    this.ctx.audio.playHop();

    // Quick vertical hop tween
    this.ctx.engine.tween({
      duration: 0.16,
      onUpdate: (t) => {
        this.frogY = 0.05 + Math.sin(t * Math.PI) * 0.85;
      },
      onComplete: () => {
        this.frogY = 0.05;
        if (this.laneIdx === 6) {
          this._checkNearestGoal();
        }
      }
    });
  }

  _checkNearestGoal() {
    let best = null;
    let bestD = Infinity;
    for (const g of this.goals) {
      const d = Math.abs(this.frogX - g.x);
      if (d < bestD) {
        bestD = d;
        best = g;
      }
    }
    if (best && bestD <= 2.1) {
      this._checkGoal(best);
    } else {
      this._hopToLane(3, 0);
      this.nudgeWrong({ hint: 'Aim for one of the 3 lilypad gates!', mesh: this.frog });
    }
  }

  _checkGoal(goalObj) {
    if (this.locked) return;
    if (goalObj.label === this.challenge.answer) {
      this.winRound({
        spokenPraise: `Ribbit! Awesome leap to ${this.challenge.answer}!`,
        bannerText: `🐸 ${this.challenge.answer}!`,
        burstPos: goalObj.wrap.position.clone().add(new THREE.Vector3(0, 1.2, 0))
      });
    } else {
      this.laneIdx = 3;
      this.frogX = 0;
      this.nudgeWrong({ hint: `Not ${goalObj.label}! Try another lilypad!`, mesh: goalObj.wrap });
    }
  }

  onKeyDown(code, ev) {
    if (this.locked) return;
    if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
      if (ev) ev.preventDefault();
      this._hopToLane(this.laneIdx + 1, this.frogX);
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      if (ev) ev.preventDefault();
      this._hopToLane(this.laneIdx - 1, this.frogX);
    } else if (code === 'ArrowLeft' || code === 'KeyA') {
      if (ev) ev.preventDefault();
      this._hopToLane(this.laneIdx, this.frogX - 1.7);
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      if (ev) ev.preventDefault();
      this._hopToLane(this.laneIdx, this.frogX + 1.7);
    }
  }

  onUpdate(dt) {
    if (this.hopCooldown > 0) this.hopCooldown = Math.max(0, this.hopCooldown - dt);
    if (this.hazardCooldown > 0) this.hazardCooldown = Math.max(0, this.hazardCooldown - dt);

    // Move cars
    for (const c of this.cars) {
      c.x += c.dir * c.speed * dt;
      if (c.x > 8.2) c.x = -8.2;
      if (c.x < -8.2) c.x = 8.2;
      c.mesh.position.x = c.x;

      if (!this.locked && this.hazardCooldown <= 0 && this.laneIdx === c.lane && Math.abs(this.frogX - c.x) < 1.35) {
        this.hazardCooldown = 0.9;
        this.laneIdx = 0;
        this.frogX = 0;
        this.nudgeWrong({ hint: 'Beep beep! Watch for cyber cars!', mesh: this.frog });
      }
    }

    // Move floating logs & carry frog if standing on one
    let onLog = false;
    for (const l of this.logs) {
      l.x += l.dir * l.speed * dt;
      if (l.x > 8.5) l.x = -8.5;
      if (l.x < -8.5) l.x = 8.5;
      l.mesh.position.x = l.x;

      if (this.laneIdx === l.lane && Math.abs(this.frogX - l.x) <= l.halfW) {
        onLog = true;
        this.frogX = THREE.MathUtils.clamp(this.frogX + l.dir * l.speed * dt, -6.5, 6.5);
      }
    }

    if (!this.locked && this.hazardCooldown <= 0 && (this.laneIdx === 4 || this.laneIdx === 5) && !onLog && this.frogY <= 0.1) {
      this.hazardCooldown = 0.9;
      this.laneIdx = 3;
      this.frogX = 0;
      this.nudgeWrong({ hint: 'Splash! Hop onto a floating brown log!', mesh: this.frog });
    }

    this.frog.position.set(this.frogX, this.frogY, LANES_Z[this.laneIdx]);
  }
}
