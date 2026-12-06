import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { HANGMAN_WINTER_WORDS, pickRandom, shuffle } from '../data/curriculum.js';

/**
 * Minigame 10: Snowball Fight Hangman
 * Teaches: Letter guessing, word spelling & phonics clues in a playful Snowman snowball battle!
 */
export class SnowmanHangmanGame extends MiniGame {
  static meta = {
    id: 'snowman-hangman',
    title: 'Snowman Snowball Fight',
    subtitle: 'Throw letter snowballs to spell the secret winter word!',
    category: 'reading',
    skills: ['spelling', 'letter-guessing', 'hangman'],
    themes: ['christmas', 'halloween'],
    icon: '⛄',
    color: '#38bdf8',
    rounds: 5,
    sticker: {
      id: 'sticker-snowman-champ',
      name: 'Snowball Champion',
      emoji: '⛄'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.4, 12.6),
      lookAt: new THREE.Vector3(0, 1.7, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0f2542,
      fogColor: 0x0f2542,
      moonColor: 0xe0f2fe
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.0,
      topColor: 0xe2e8f0,
      rimColor: 0x38bdf8
    });
    this.group.add(stage);

    this.snowman = MeshFactory.createSnowman({ scale: 0.95 });
    this.snowman.position.set(0, 0.08, -2.5);
    this.group.add(this.snowman);

    for (const tx of [-5.2, 5.2]) {
      const tree = MeshFactory.createChristmasTree({ scale: 0.9 });
      tree.position.set(tx, 0.08, -2.5);
      this.group.add(tree);
    }

    this.hitBoost = 0;
  }

  onRoundStart(_roundIndex, level) {
    const bank = HANGMAN_WINTER_WORDS[level] || HANGMAN_WINTER_WORDS[1];
    const targetObj = pickRandom(bank);
    this.targetObj = targetObj;
    this.wordChars = targetObj.word.split('');
    this.revealed = this.wordChars.map(() => false);
    this.misses = 0;
    this.maxMisses = 5;
    this.slotMeshes = [];

    this._rebuildWordSlots();

    // Build clickable snowball letter pile (all unique letters in the word + 3-4 winter decoys)
    const uniqueLetters = Array.from(new Set(this.wordChars));
    const decoyPool = shuffle('ABCDEFGHJKLMNPRSTW'.split('')).filter((c) => !uniqueLetters.includes(c));
    const decoyCount = level === 1 ? 3 : 4;
    const pool = shuffle([...uniqueLetters, ...decoyPool.slice(0, decoyCount)]);

    this.snowballs = [];
    const cols = Math.min(pool.length, 6);
    pool.forEach((ch, idx) => {
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const inRow = row === Math.floor((pool.length - 1) / cols) ? pool.length - row * cols : cols;
      const x = (col - (inRow - 1) / 2) * 1.95;
      const z = 2.1 + row * 1.35;

      const ball = new THREE.Group();
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 })
      );
      sphere.castShadow = true;
      ball.add(sphere);

      const badge = MeshFactory.createBlockTile(ch, {
        width: 0.85,
        height: 0.85,
        depth: 0.16,
        color: 0x0284c7,
        bg: '#0c4a6e',
        fg: '#ffffff',
        border: '#7dd3fc'
      });
      badge.position.z = 0.54;
      ball.add(badge);

      ball.position.set(x, 0.9 + (1 - row) * 0.45, z);
      this.roundGroup.add(ball);

      const entry = { char: ch, mesh: ball, used: false, phase: idx * 0.7 };
      this.snowballs.push(entry);
      this.makeClickable(ball, () => this._throwSnowball(entry));
    });

    this._syncPromptAndChoices(true);
  }

  _rebuildWordSlots() {
    for (const s of this.slotMeshes) {
      this.roundGroup.remove(s);
    }
    this.slotMeshes = [];

    const len = this.wordChars.length;
    for (let i = 0; i < len; i++) {
      const shown = this.revealed[i];
      const tile = MeshFactory.createBlockTile(shown ? this.wordChars[i] : '_', {
        width: 1.15,
        height: 1.2,
        depth: 0.25,
        color: shown ? 0x0ea5e9 : 0x334155,
        bg: shown ? '#0369a1' : '#0f172a',
        fg: '#ffffff',
        border: shown ? '#fde047' : '#38bdf8'
      });
      tile.position.set((i - (len - 1) / 2) * 1.35, 3.35, -1.7);
      this.roundGroup.add(tile);
      this.slotMeshes.push(tile);
    }
  }

  _syncPromptAndChoices(speakIntro = false) {
    const pattern = this.wordChars.map((c, i) => (this.revealed[i] ? c : '_')).join(' ');
    const shields = '❄️'.repeat(Math.max(0, this.maxMisses - this.misses));
    this.ctx.hud.setPrompt({
      display: `${this.targetObj.emoji} Snowball Hangman: ${pattern}  (${shields || '⛄'})`,
      spoken: speakIntro
        ? `Snowball fight! Spell the secret word! Clue: ${this.targetObj.clue}`
        : null
    });

    this.ctx.hud.setChoices(
      this.snowballs
        .filter((b) => !b.used)
        .map((b) => ({
          label: b.char,
          sublabel: '❄️ Throw',
          color: '#0284c7',
          onClick: () => this._throwSnowball(b)
        }))
    );
  }

  _throwSnowball(entry) {
    if (entry.used || this.locked) return;
    entry.used = true;

    const ch = entry.char;
    const isHit = this.wordChars.includes(ch);

    if (isHit) {
      this.hitBoost = 0.8;
      this.ctx.audio.playSnowSplat();

      // Launch snowball straight into the Snowman!
      const startPos = entry.mesh.position.clone();
      const targetPos = new THREE.Vector3(0, 2.0, -2.0);
      this.ctx.engine.tween({
        duration: 0.34,
        onUpdate: (t) => {
          entry.mesh.position.lerpVectors(startPos, targetPos, t);
          entry.mesh.position.y += Math.sin(t * Math.PI) * 1.4;
          entry.mesh.scale.setScalar(1 - t * 0.5);
        },
        onComplete: () => {
          entry.mesh.visible = false;
          this.ctx.fx.burstConfetti(targetPos, [0xffffff, 0xbae6fd, 0x38bdf8], 16);
        }
      });

      this.wordChars.forEach((wc, idx) => {
        if (wc === ch) this.revealed[idx] = true;
      });
      this._rebuildWordSlots();

      if (this.revealed.every(Boolean)) {
        this.ctx.hud.setChoices([]);
        this.winRound({
          spokenPraise: `Snowball bullseye! You spelled ${this.targetObj.word}!`,
          bannerText: `⛄ ${this.targetObj.emoji} ${this.targetObj.word}! Snowman Splatted!`,
          burstPos: new THREE.Vector3(0, 2.2, -2.0),
          burstType: 'confetti'
        });
      } else {
        this.ctx.audio.speak(`Nice hit! ${ch} is in the word!`, { interrupt: true });
        this._syncPromptAndChoices(false);
      }
    } else {
      entry.mesh.visible = false;
      this.misses += 1;
      if (this.misses >= this.maxMisses) {
        this.revealed = this.wordChars.map(() => true);
        this._rebuildWordSlots();
        this.winRound({
          spokenPraise: `Good try! The secret word was ${this.targetObj.word}!`,
          bannerText: `⛄ The word was ${this.targetObj.emoji} ${this.targetObj.word}!`,
          burstPos: new THREE.Vector3(0, 2.2, -2.0),
          burstType: 'stars',
          delayMs: 1650
        });
      } else {
        this.nudgeWrong({
          hint: `No ${ch}! Try another snowball! Clue: ${this.targetObj.clue}`,
          mesh: this.snowman
        });
        this._syncPromptAndChoices(false);
      }
    }
  }

  onUpdate(dt, elapsed) {
    if (this.hitBoost > 0) this.hitBoost = Math.max(0, this.hitBoost - dt);
    this.snowman.rotation.z = this.hitBoost > 0 ? Math.sin(elapsed * 26) * 0.16 : Math.sin(elapsed * 2) * 0.04;
    if (this.snowman.userData.leftArm && this.snowman.userData.rightArm) {
      this.snowman.userData.leftArm.rotation.z = 0.7 + Math.sin(elapsed * 4) * 0.25;
      this.snowman.userData.rightArm.rotation.z = -0.7 - Math.sin(elapsed * 4) * 0.25;
    }
    for (const b of this.snowballs || []) {
      if (!b.used) {
        b.mesh.rotation.y = Math.sin(elapsed * 1.5 + b.phase) * 0.15;
      }
    }
  }
}
