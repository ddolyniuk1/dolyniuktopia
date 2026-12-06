import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import {
  ALPHABLOCKS_WORDS,
  LETTER_SOUNDS_MAP,
  pickRandom,
  shuffle
} from '../data/curriculum.js';

/**
 * Alphablocks Game 1: Alphablocks Hold Hands & Spell!
 * Teaches: Phoneme-by-phoneme sounding out & spelling 3-, 4-, and 5-letter words!
 */
export class AlphablocksWordHoldGame extends MiniGame {
  static meta = {
    id: 'alphablocks-spell',
    title: 'Alphablocks Spell',
    subtitle: 'Line up the Alphablocks to hold hands and sound out the word!',
    category: 'reading',
    skills: ['spelling', 'phonics-blending', 'phonemic-awareness'],
    themes: ['blocks', 'alphablocks'],
    icon: '🅰️',
    color: '#3b82f6',
    rounds: 5,
    sticker: {
      id: 'sticker-alphablocks-a',
      name: 'Alphablocks Speller',
      emoji: '🅰️'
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
      skyTop: 0x172554,
      fogColor: 0x172554,
      moonColor: 0xfde047
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.2,
      topColor: 0x1e3a8a,
      rimColor: 0x3b82f6
    });
    this.group.add(stage);
  }

  onRoundStart(_roundIndex, level) {
    const tier = Math.min(3, Math.max(1, level >= 4 ? 3 : level));
    const item = pickRandom(ALPHABLOCKS_WORDS[tier]);
    this.item = item;
    this.letters = item.word.split('');
    this.nextIndex = 0;

    // Picture clue billboard above floating spelling bridge
    const clueBoard = MeshFactory.createBlockTile(level >= 3 ? '?' : item.word, {
      width: 2.15,
      height: 1.5,
      color: 0x1d4ed8,
      bg: '#0f172a',
      fg: '#fef08a',
      border: '#60a5fa',
      emoji: item.emoji
    });
    // Picture clue billboard clearly visible on the upper-left beside the floating spelling bridge
    clueBoard.position.set(-4.75, 2.95, -2.0);
    this.roundGroup.add(clueBoard);

    // Floating sky shelf so holding-hands letter slots stay 100% visible above selectable blocks
    const skyBar = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(4.6, this.letters.length * 1.55), 0.16, 1.4),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.85
      })
    );
    skyBar.position.set(0.35, 2.5, -1.95);
    this.roundGroup.add(skyBar);

    this.stageSlots = [];
    this.letters.forEach((_, idx) => {
      const x = 0.35 + (idx - (this.letters.length - 1) / 2) * 1.42;
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.66, 0.14, 16),
        new THREE.MeshStandardMaterial({
          color: 0xfde047,
          emissive: 0xd97706,
          emissiveIntensity: 0.4
        })
      );
      pad.position.set(x, 2.63, -1.95);
      this.roundGroup.add(pad);
      this.stageSlots.push(new THREE.Vector3(x, 2.7, -1.95));
    });

    // Alphablock characters standing in foreground
    const decoyCount = level === 1 ? 1 : 2;
    const pool = [...this.letters];
    const extraChars = 'BCDFGHLMNPRSTW';
    while (pool.length < this.letters.length + decoyCount) {
      const ch = extraChars[Math.floor(Math.random() * extraChars.length)];
      if (!pool.includes(ch)) pool.push(ch);
    }
    const choices = shuffle(pool);
    this.alphaChars = [];

    choices.forEach((ch, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 1.95;
      const ab = MeshFactory.createAlphablock(ch, { scale: 0.84 });
      ab.position.set(x, 0.08, 2.8);
      this.roundGroup.add(ab);
      const entry = { char: ch, mesh: ab, placed: false, phase: idx * 0.75 };
      this.alphaChars.push(entry);
      this.makeClickable(ab, () => this._tapAlphablock(entry));
    });

    this._syncHud(true);
  }

  _syncHud(speakStart = false) {
    const built = this.letters.map((c, i) => (i < this.nextIndex ? c : '_')).join(' ');
    const spoken = speakStart
      ? `Alphablocks hold hands! Sound out and spell ${this.item.word}!`
      : null;

    this.ctx.hud.setPrompt({
      display: `${this.item.emoji} Alphablocks Spell: [${built}]`,
      spoken
    });

    this.ctx.hud.setChoices(
      this.alphaChars
        .filter((a) => !a.placed)
        .map((a) => ({
          label: a.char,
          sublabel: '🅰️ Alphablock',
          color: 'AEIOU'.includes(a.char) ? '#dc2626' : '#2563eb',
          onClick: () => this._tapAlphablock(a)
        }))
    );
  }

  _tapAlphablock(entry) {
    if (entry.placed || this.locked) return;
    const expected = this.letters[this.nextIndex];
    if (entry.char === expected) {
      entry.placed = true;
      const targetSlot = this.stageSlots[this.nextIndex];
      const sound = this.item.phonics[this.nextIndex] || LETTER_SOUNDS_MAP[entry.char]?.phoneme || entry.char;
      this.ctx.audio.playXylophone(this.nextIndex);

      const startPos = entry.mesh.position.clone();
      this.ctx.engine.tween({
        duration: 0.35,
        onUpdate: (t) => {
          entry.mesh.position.lerpVectors(startPos, targetSlot, t);
          entry.mesh.position.y += Math.sin(t * Math.PI) * 1.1;
        }
      });

      this.nextIndex += 1;
      if (this.nextIndex >= this.letters.length) {
        this.ctx.hud.setChoices([]);
        const blendSpeech = `${this.item.phonics.join(', ')}... ${this.item.word}!`;
        this.winRound({
          spokenPraise: blendSpeech,
          bannerText: `🅰️ ${this.item.emoji} ${this.item.word}! Hold Hands & Read!`,
          burstPos: new THREE.Vector3(0, 2.2, -1.5),
          burstType: 'confetti',
          delayMs: 1700
        });
      } else {
        this.ctx.audio.speak(sound, { interrupt: true });
        this._syncHud(false);
      }
    } else {
      const hintSound = LETTER_SOUNDS_MAP[expected]?.phoneme || expected;
      this.nudgeWrong({
        hint: `That is ${entry.char}. Listen for ${hintSound} (${expected})!`,
        mesh: entry.mesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    for (const a of this.alphaChars || []) {
      if (!a.placed) {
        a.mesh.position.y = 0.08 + Math.abs(Math.sin(elapsed * 2.4 + a.phase)) * 0.14;
      }
    }
  }
}
