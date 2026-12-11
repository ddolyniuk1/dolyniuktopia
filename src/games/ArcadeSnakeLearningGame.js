import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

const ARENA_COLS = 11;
const ARENA_ROWS = 9;
const CELL = 1.25;

const SPELL_WORDS = {
  1: ['CAT', 'DOG', 'SUN'],
  2: ['STAR', 'FROG', 'PLAY'],
  3: ['SNAKE', 'TRAIN', 'BLOCK'],
  4: ['PLANET', 'ROCKET', 'ARCADE']
};

function cellToWorld(c, r) {
  return {
    x: (c - (ARENA_COLS - 1) / 2) * CELL,
    z: (r - (ARENA_ROWS - 1) / 2) * CELL
  };
}

/**
 * Retro Arcade Game 6: Cyber Snake Byte (Snake Learning Spin!)
 * Slither your glowing neon 3D Cyber Snake across the grid (`WASD`, `Arrows`,
 * or click/tap any glowing answer apple or HUD choice) to eat skip-counting sequences,
 * spell words letter-by-letter, and solve math equations as your tail grows!
 */
export class ArcadeSnakeLearningGame extends MiniGame {
  static meta = {
    id: 'arcade-snake-math',
    title: 'Cyber Snake Byte',
    subtitle: 'Guide the glowing neon snake to eat number sequences, letters, & math apples!',
    category: 'both',
    skills: ['skip-counting', 'spelling', 'addition', 'multiplication'],
    themes: ['arcade', 'retro'],
    icon: '🐍',
    color: '#22c55e',
    rounds: 5,
    sticker: {
      id: 'sticker-arcade-snake',
      name: 'Cyber Snake Ace',
      emoji: '🐍'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 14.8, 10.8),
      lookAt: new THREE.Vector3(0, -0.3, -0.8)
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
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(ARENA_COLS * CELL + 0.8, 0.35, ARENA_ROWS * CELL + 0.8),
      new THREE.MeshStandardMaterial({ color: 0x090420, roughness: 0.72 })
    );
    floor.position.y = -0.18;
    floor.receiveShadow = true;
    this.group.add(floor);

    const railMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.45
    });
    const w = ARENA_COLS * CELL + 0.8;
    const d = ARENA_ROWS * CELL + 0.8;
    for (const sz of [-d / 2, d / 2]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 0.35), railMat);
      b.position.set(0, 0.25, sz);
      this.group.add(b);
    }
    for (const sx of [-w / 2, w / 2]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.5, d), railMat);
      b.position.set(sx, 0.25, 0);
      this.group.add(b);
    }

    this.makeClickable(floor, (hit) => {
      if (this.locked || !hit?.point) return;
      const tc = Math.max(0, Math.min(ARENA_COLS - 1, Math.round(hit.point.x / CELL + (ARENA_COLS - 1) / 2)));
      const tr = Math.max(0, Math.min(ARENA_ROWS - 1, Math.round(hit.point.z / CELL + (ARENA_ROWS - 1) / 2)));
      this.autoTarget = { c: tc, r: tr, apple: null };
    }, { persistent: true, hoverScale: 1.0, cursor: 'pointer' });
  }

  onRoundStart(roundIndex, level) {
    this.snake = [
      { c: 5, r: 6 },
      { c: 5, r: 7 },
      { c: 5, r: 8 }
    ];
    this.dir = { dc: 0, dr: -1 };
    this.nextDir = { dc: 0, dr: -1 };
    this.stepTimer = 0;
    this.stepInterval = level === 1 ? 0.25 : 0.21;
    this.autoTarget = null;
    this.appleCooldown = 0;
    this.growPending = 0;

    this.segmentMeshes = [];
    this._syncSnakeMeshes();

    if (roundIndex === 0 || roundIndex === 3) {
      this._setupSkipCountSnake(level);
    } else if (roundIndex === 2) {
      this._setupSpellSnake(level);
    } else {
      this._setupMathAppleSnake(level);
    }
  }

  _syncSnakeMeshes() {
    while (this.segmentMeshes.length < this.snake.length) {
      const idx = this.segmentMeshes.length;
      const isHead = idx === 0;
      const seg = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(CELL * (isHead ? 0.84 : 0.72), 0.55, CELL * (isHead ? 0.84 : 0.72)),
        new THREE.MeshStandardMaterial({
          color: isHead ? 0x4ade80 : idx % 2 === 0 ? 0x22c55e : 0x16a34a,
          emissive: 0x16a34a,
          emissiveIntensity: isHead ? 0.45 : 0.22
        })
      );
      body.position.y = 0.28;
      seg.add(body);
      if (isHead) {
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        for (const ex of [-0.22, 0.22]) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat);
          eye.position.set(ex, 0.48, -0.24);
          seg.add(eye);
        }
      }
      this.roundGroup.add(seg);
      this.segmentMeshes.push(seg);
    }

    this.snake.forEach((cell, idx) => {
      const { x, z } = cellToWorld(cell.c, cell.r);
      const mesh = this.segmentMeshes[idx];
      mesh.position.set(x, 0, z);
      if (idx === 0) {
        mesh.rotation.y = Math.atan2(-this.dir.dc, -this.dir.dr);
      }
    });
  }

  _spawnApples(entries) {
    const spots = shuffle([
      [2, 2], [8, 2], [2, 5], [8, 5], [5, 1], [1, 7], [9, 7]
    ]);
    const colors = [0xef4444, 0x22d3ee, 0xfacc15, 0xec4899, 0xa855f7, 0x38bdf8];
    this.apples = [];
    const hudChoices = [];

    entries.forEach((entry, idx) => {
      const [c, r] = spots[idx % spots.length];
      const { x, z } = cellToWorld(c, r);
      const col = colors[idx % colors.length];
      const tile = MeshFactory.createBlockTile(entry.label, {
        width: 1.15,
        height: 1.0,
        depth: 0.42,
        color: col,
        bg: '#090420',
        fg: '#ffffff',
        border: '#fde047'
      });
      tile.position.set(x, 0.65, z);
      tile.rotation.x = -0.35;
      this.roundGroup.add(tile);

      const apple = { c, r, x, z, label: entry.label, mesh: tile, eaten: false };
      this.apples.push(apple);

      const steerOrEat = () => {
        if (this.locked || apple.eaten) return;
        const head = this.snake[0];
        if (Math.abs(head.c - c) + Math.abs(head.r - r) <= 1) {
          this._eatApple(apple);
        } else {
          this.autoTarget = { c, r, apple };
        }
      };

      this.makeClickable(tile, steerOrEat, { hoverScale: 1.12 });
      hudChoices.push({
        label: entry.label,
        color: `#${new THREE.Color(col).getHexString()}`,
        onClick: () => this._eatApple(apple)
      });
    });

    this.ctx.hud.setChoices(hudChoices);
  }

  _setupSkipCountSnake(level) {
    this.snakeMode = 'sequence';
    const step = level === 1 ? 1 : level === 2 ? 2 : level === 3 ? 5 : 10;
    const start = step * (1 + Math.floor(Math.random() * 2));
    this.seqTargets = [start, start + step, start + step * 2].map(String);
    this.seqIdx = 0;

    const decoy = String(start + step * 3 + (step === 1 ? 1 : 0));
    const entries = shuffle([...this.seqTargets, decoy]).map((label) => ({ label }));
    this._spawnApples(entries);

    this.ctx.hud.setPrompt({
      display: `🐍 Skip-Count Snake! Eat ${this.seqTargets.join(' → ')} in order! Next: ${this.seqTargets[0]}`,
      spoken: `Cyber Snake! Eat the numbers in order: ${this.seqTargets.join(', ')}! First eat ${this.seqTargets[0]}!`
    });
  }

  _setupSpellSnake(level) {
    this.snakeMode = 'sequence';
    const pool = SPELL_WORDS[level] || SPELL_WORDS[2];
    const word = pool[Math.floor(Math.random() * pool.length)];
    this.spellWord = word;
    this.seqTargets = word.split('');
    this.seqIdx = 0;

    const decoy = 'XZQ'.split('').find((ch) => !word.includes(ch)) || 'Z';
    const entries = shuffle([...this.seqTargets, decoy]).map((label) => ({ label }));
    this._spawnApples(entries);

    this.ctx.hud.setPrompt({
      display: `🐍 Spell Snake! Eat letters to spell ${word}! Next: "${this.seqTargets[0]}"`,
      spoken: `Word Snake! Eat the letters in order to spell ${word}! First eat ${this.seqTargets[0]}!`
    });
  }

  _setupMathAppleSnake(level) {
    this.snakeMode = 'single';
    const a = level === 1 ? 2 + Math.floor(Math.random() * 5) : 4 + Math.floor(Math.random() * 8);
    const b = level === 1 ? 1 + Math.floor(Math.random() * 4) : 2 + Math.floor(Math.random() * 6);
    const isMul = level >= 3;
    const ans = isMul ? a * b : a + b;
    this.singleAnswer = String(ans);

    const opts = new Set([ans]);
    while (opts.size < 4) {
      const d = (Math.floor(Math.random() * 7) - 3) || 2;
      opts.add(Math.max(1, ans + d));
    }
    this._spawnApples(shuffle(Array.from(opts)).map((v) => ({ label: String(v) })));

    this.ctx.hud.setPrompt({
      display: `🐍 Cyber Snake Math: Eat the apple for ${isMul ? `${a} × ${b}` : `${a} + ${b}`}!`,
      spoken: `Cyber Snake Math! Slither to eat the apple equal to ${isMul ? `${a} times ${b}` : `${a} plus ${b}`}!`
    });
  }

  _eatApple(apple) {
    if (this.locked || apple.eaten) return;

    if (this.snakeMode === 'sequence') {
      const expected = this.seqTargets[this.seqIdx];
      if (apple.label === expected) {
        apple.eaten = true;
        apple.mesh.visible = false;
        this.growPending += 2;
        this.seqIdx += 1;
        this.ctx.audio.playArcadeChomp();
        this.ctx.fx.burstStars(apple.mesh.position.clone(), 12);

        if (this.seqIdx >= this.seqTargets.length) {
          this.winRound({
            spokenPraise: this.spellWord ? `Snake spelled ${this.spellWord}!` : `Awesome sequence!`,
            bannerText: this.spellWord ? `🐍 ${this.spellWord}!` : `🐍 ${this.seqTargets.join(' → ')}!`,
            burstPos: apple.mesh.position.clone()
          });
        } else {
          const nextTarget = this.seqTargets[this.seqIdx];
          this.ctx.hud.setPrompt({
            display: `🐍 Great! Next eat "${nextTarget}"! (${this.seqIdx}/${this.seqTargets.length})`,
            spoken: `Yum! Now eat ${nextTarget}!`
          });
        }
      } else if (this.appleCooldown <= 0) {
        this.appleCooldown = 0.75;
        this.nudgeWrong({ hint: `Eat ${expected} next!`, mesh: apple.mesh });
      }
      return;
    }

    if (apple.label === this.singleAnswer) {
      apple.eaten = true;
      apple.mesh.visible = false;
      this.ctx.audio.playArcadeChomp();
      this.winRound({
        spokenPraise: `Snake byte! ${this.singleAnswer}!`,
        bannerText: `🐍 ${this.singleAnswer}!`,
        burstPos: apple.mesh.position.clone()
      });
    } else if (this.appleCooldown <= 0) {
      this.appleCooldown = 0.75;
      this.nudgeWrong({ hint: `Not ${apple.label}! Try solving the equation again!`, mesh: apple.mesh });
    }
  }

  onKeyDown(code, ev) {
    if (this.locked) return;
    const setDir = (dc, dr) => {
      if (dc === -this.dir.dc && dr === -this.dir.dr) return; // Prevent 180 instant reverse
      this.nextDir = { dc, dr };
      this.autoTarget = null;
    };
    if (code === 'ArrowUp' || code === 'KeyW') {
      if (ev) ev.preventDefault();
      setDir(0, -1);
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      if (ev) ev.preventDefault();
      setDir(0, 1);
    } else if (code === 'ArrowLeft' || code === 'KeyA') {
      if (ev) ev.preventDefault();
      setDir(-1, 0);
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      if (ev) ev.preventDefault();
      setDir(1, 0);
    }
  }

  onUpdate(dt, elapsed) {
    if (this.appleCooldown > 0) this.appleCooldown = Math.max(0, this.appleCooldown - dt);

    for (const ap of this.apples) {
      if (!ap.eaten) {
        ap.mesh.position.y = 0.65 + Math.sin(elapsed * 3.4 + ap.c) * 0.14;
      }
    }

    if (this.locked) return;
    this.stepTimer += dt;
    if (this.stepTimer < this.stepInterval) return;
    this.stepTimer = 0;

    const head = this.snake[0];
    if (this.autoTarget) {
      const dc = this.autoTarget.c - head.c;
      const dr = this.autoTarget.r - head.r;
      if (dc === 0 && dr === 0) {
        const ap = this.autoTarget.apple;
        this.autoTarget = null;
        if (ap) this._eatApple(ap);
      } else if (Math.abs(dc) >= Math.abs(dr)) {
        const tryDc = Math.sign(dc);
        if (tryDc !== -this.dir.dc) this.nextDir = { dc: tryDc, dr: 0 };
        else if (dr !== 0) this.nextDir = { dc: 0, dr: Math.sign(dr) };
      } else {
        const tryDr = Math.sign(dr);
        if (tryDr !== -this.dir.dr) this.nextDir = { dc: 0, dr: tryDr };
        else if (dc !== 0) this.nextDir = { dc: Math.sign(dc), dr: 0 };
      }
    }

    this.dir = { ...this.nextDir };
    let nc = head.c + this.dir.dc;
    let nr = head.r + this.dir.dr;

    // Gentle wall steering so kids never get frustrated crashing into borders
    if (nc < 0 || nc >= ARENA_COLS || nr < 0 || nr >= ARENA_ROWS) {
      const candidates = [
        { dc: 1, dr: 0 },
        { dc: 0, dr: 1 },
        { dc: -1, dr: 0 },
        { dc: 0, dr: -1 }
      ].filter((d) => {
        const tc = head.c + d.dc;
        const tr = head.r + d.dr;
        return tc >= 0 && tc < ARENA_COLS && tr >= 0 && tr < ARENA_ROWS && !(d.dc === -this.dir.dc && d.dr === -this.dir.dr);
      });
      if (candidates.length > 0) {
        this.dir = candidates[0];
        this.nextDir = { ...this.dir };
        nc = head.c + this.dir.dc;
        nr = head.r + this.dir.dr;
      } else {
        return;
      }
    }

    this.snake.unshift({ c: nc, r: nr });
    if (this.growPending > 0) {
      this.growPending -= 1;
    } else {
      this.snake.pop();
    }
    this._syncSnakeMeshes();

    for (const ap of this.apples) {
      if (!ap.eaten && ap.c === nc && ap.r === nr) {
        this._eatApple(ap);
        break;
      }
    }
  }
}
