import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { LETTER_SOUNDS_MAP, SPELLING_WORDS, pickRandom, shuffle } from '../data/curriculum.js';

/**
 * Minigame 4: Goosebumps Slime Words
 * Teaches: CVC & short word spelling, letter sequencing, and phonics blending!
 */
export class GoosebumpsSpellSlimeGame extends MiniGame {
  static meta = {
    id: 'goosebumps-slime-words',
    title: 'Goosebumps Slime Words',
    subtitle: 'Tap the glowing slime letters in order to spell the word!',
    category: 'reading',
    skills: ['spelling', 'phonics-blending', 'sight-words'],
    themes: ['goosebumps', 'halloween'],
    icon: '🧪',
    color: '#22c55e',
    rounds: 5,
    sticker: {
      id: 'sticker-slime-book',
      name: 'Monster Slime Spellbook',
      emoji: '🧪'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.2, 12.0),
      lookAt: new THREE.Vector3(0, 1.5, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x132a1e,
      fogColor: 0x132a1e,
      moonColor: 0x86efac
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 8.5,
      topColor: 0x1f2937,
      rimColor: 0x166534
    });
    this.group.add(stage);

    this.cauldron = MeshFactory.createCauldron({ scale: 1.08 });
    this.cauldron.position.set(0, 0.45, -1.6);
    this.group.add(this.cauldron);

    this.book = MeshFactory.createGoosebumpsBook({ scale: 0.95 });
    this.book.position.set(-4.3, 1.15, -1.3);
    this.book.rotation.set(0.35, 0.45, 0);
    this.group.add(this.book);

    const ghost = MeshFactory.createGhost({ scale: 0.85, color: 0xbef264 });
    ghost.position.set(4.3, 0.65, -1.3);
    this.group.add(ghost);
    this.ghost = ghost;
  }

  onRoundStart(_roundIndex, level) {
    const bank = SPELLING_WORDS[Math.min(3, level)] || SPELLING_WORDS[2];
    const targetObj = pickRandom(bank);
    this.targetObj = targetObj;
    this.letters = targetObj.word.split('');
    this.nextIndex = 0;

    // Build word slot cards hovering above the cauldron
    this.slotMeshes = [];
    this._rebuildSlots();

    // Build floating slime letter tiles in front (include 1-3 decoy letters depending on level)
    const decoyCount = level === 1 ? 1 : level === 2 ? 2 : 3;
    const pool = [...this.letters];
    const alphabet = 'ABCDEFGHLMNOPRSTW';
    while (pool.length < this.letters.length + decoyCount) {
      const ch = alphabet[Math.floor(Math.random() * alphabet.length)];
      if (!pool.includes(ch)) pool.push(ch);
    }
    const choices = shuffle(pool);
    this.slimeTiles = [];

    choices.forEach((ch, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.15;
      const tile = MeshFactory.createBlockTile(ch, {
        width: 1.55,
        height: 1.28,
        depth: 0.36,
        color: 0x15803d,
        bg: '#052e16',
        fg: '#bbf7d0',
        border: '#4ade80'
      });
      tile.position.set(x, 0.82, 2.9);
      this.roundGroup.add(tile);
      const item = { char: ch, mesh: tile, used: false, phase: idx * 0.8 };
      this.slimeTiles.push(item);
      this.makeClickable(tile, () => this._pickLetter(item));
    });

    this._updateHudPrompt(true);
    this._syncHudButtons();
  }

  _rebuildSlots() {
    for (const s of this.slotMeshes) {
      this.roundGroup.remove(s);
    }
    this.slotMeshes = [];

    const len = this.letters.length;
    for (let i = 0; i < len; i++) {
      const filled = i < this.nextIndex;
      const isCurrent = i === this.nextIndex;
      const showGhostLetter = this.getLevel() === 1 && !filled;
      const label = filled ? this.letters[i] : showGhostLetter ? this.letters[i] : '?';
      const slot = MeshFactory.createBlockTile(label, {
        width: 1.2,
        height: 1.25,
        depth: 0.28,
        color: filled ? 0x22c55e : isCurrent ? 0x9333ea : 0x334155,
        bg: filled ? '#14532d' : isCurrent ? '#3b0764' : '#1e293b',
        fg: filled ? '#ffffff' : showGhostLetter ? '#a78bfa' : '#94a3b8',
        border: isCurrent ? '#4ade80' : '#64748b'
      });
      slot.position.set((i - (len - 1) / 2) * 1.45, 3.35, -1.4);
      this.roundGroup.add(slot);
      this.slotMeshes.push(slot);
    }
  }

  _updateHudPrompt(speakWord = false) {
    const built = this.letters
      .map((ch, idx) => (idx < this.nextIndex ? ch : '_'))
      .join(' ');
    const needed = this.letters[this.nextIndex];
    const level = this.getLevel();
    const spoken = speakWord
      ? level >= 3
        ? `Spell ${this.targetObj.word}! ${this.targetObj.clue}`
        : `Spell ${this.targetObj.word}! ${this.targetObj.clue} Tap the letter ${needed}!`
      : level >= 3
      ? `Keep spelling ${this.targetObj.word}!`
      : `Next letter: ${needed}!`;

    this.ctx.hud.setPrompt({
      display: `${this.targetObj.emoji} Spell: ${level >= 3 ? '' : `${this.targetObj.word} `}[${built}]`,
      spoken
    });
  }

  _syncHudButtons() {
    this.ctx.hud.setChoices(
      this.slimeTiles
        .filter((t) => !t.used)
        .map((item) => ({
          label: item.char,
          sublabel: '🧪 Slime Tile',
          color: '#16a34a',
          onClick: () => this._pickLetter(item)
        }))
    );
  }

  _pickLetter(item) {
    if (item.used || this.locked) return;
    const expected = this.letters[this.nextIndex];
    if (item.char === expected) {
      item.used = true;
      this.ctx.audio.playSlimePop();
      this.ctx.fx.burstSlime(new THREE.Vector3(0, 1.6, -1.6), 12);

      // Fly tile into the cauldron
      this.ctx.engine.tween({
        duration: 0.36,
        onUpdate: (t) => {
          item.mesh.position.lerp(new THREE.Vector3(0, 1.5, -1.6), t);
          item.mesh.scale.setScalar(Math.max(0.05, 1 - t));
        },
        onComplete: () => {
          item.mesh.visible = false;
        }
      });

      this.nextIndex += 1;
      this._rebuildSlots();

      if (this.nextIndex >= this.letters.length) {
        this.ctx.hud.setChoices([]);
        this.winRound({
          spokenPraise: `${this.targetObj.word}! You spelled ${this.targetObj.word}!`,
          bannerText: `🧪 ${this.targetObj.emoji} ${this.targetObj.word}! Monster Brew Complete!`,
          burstPos: new THREE.Vector3(0, 2.0, -1.6),
          burstType: 'slime'
        });
      } else {
        const nextChar = this.letters[this.nextIndex];
        this.ctx.audio.speak(`${item.char}! Now find ${nextChar}!`, { interrupt: true });
        this._updateHudPrompt(false);
        this._syncHudButtons();
      }
    } else {
      this.nudgeWrong({
        hint: `That is ${item.char}. Look for the letter ${expected}!`,
        mesh: item.mesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    this.book.position.y = 1.25 + Math.sin(elapsed * 2) * 0.14;
    this.ghost.position.y = 0.75 + Math.sin(elapsed * 2.5 + 1) * 0.25;
    for (const item of this.slimeTiles || []) {
      if (!item.used) {
        item.mesh.position.y = 0.82 + Math.sin(elapsed * 2.5 + item.phase) * 0.08;
      }
    }
  }
}
