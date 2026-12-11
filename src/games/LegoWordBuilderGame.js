import * as THREE from 'three';
import { MiniGame, disposeObject3D } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

const WORD_BANKS = {
  1: [
    { word: 'CAT', emoji: '🐱', hint: 'Furry kitty!' },
    { word: 'DOG', emoji: '🐶', hint: 'Barking puppy!' },
    { word: 'BUS', emoji: '🚌', hint: 'Yellow school bus!' },
    { word: 'HAT', emoji: '🎩', hint: 'Worn on your head!' },
    { word: 'CAR', emoji: '🚗', hint: 'Drives on roads!' }
  ],
  2: [
    { word: 'STAR', emoji: '⭐', hint: 'Shines in the sky!' },
    { word: 'LEGO', emoji: '🧱', hint: 'Colorful building bricks!' },
    { word: 'BOAT', emoji: '⛵', hint: 'Floats on water!' },
    { word: 'FROG', emoji: '🐸', hint: 'Hops and ribbits!' },
    { word: 'TREE', emoji: '🌲', hint: 'Grows leaves!' }
  ],
  3: [
    { word: 'BRICK', emoji: '🧱', hint: 'Snap two together to build!' },
    { word: 'TRAIN', emoji: '🚂', hint: 'Rides on tracks!' },
    { word: 'HOUSE', emoji: '🏠', hint: 'Where a family lives!' },
    { word: 'PLANE', emoji: '✈️', hint: 'Flies in the clouds!' },
    { word: 'ROBOT', emoji: '🤖', hint: 'Beep boop machine!' }
  ],
  4: [
    { word: 'CASTLE', emoji: '🏰', hint: 'Home for knights and queens!' },
    { word: 'ROCKET', emoji: '🚀', hint: 'Blasts into outer space!' },
    { word: 'BRIDGE', emoji: '🌉', hint: 'Crosses over a river!' },
    { word: 'PLANET', emoji: '🪐', hint: 'Orbits around the sun!' },
    { word: 'DRAGON', emoji: '🐉', hint: 'Breathes friendly fire!' }
  ]
};

const BRICK_PALETTE = [0xef4444, 0x2563eb, 0xfacc15, 0x22c55e, 0xf97316, 0xa855f7];

/**
 * LEGOLAND Game 3: LEGO Brick Spelling Factory
 * Snap lettered LEGO bricks onto a studded baseplate left-to-right to spell words!
 */
export class LegoWordBuilderGame extends MiniGame {
  static meta = {
    id: 'lego-word-builder',
    title: 'LEGO Brick Spelling',
    subtitle: 'Snap lettered LEGO bricks onto the baseplate to build each word!',
    category: 'reading',
    skills: ['spelling', 'phonics', 'letter-order'],
    themes: ['legoland', 'lego'],
    icon: '🔤',
    color: '#2563eb',
    rounds: 5,
    sticker: {
      id: 'sticker-lego-speller',
      name: 'Master Word Builder',
      emoji: '🔤'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.4, 12.2),
      lookAt: new THREE.Vector3(0, 1.5, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0284c7,
      skyHorizon: 0x93c5fd,
      fogColor: 0x60a5fa,
      moonColor: 0xfde047
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.0,
      topColor: 0x16a34a,
      rimColor: 0x2563eb
    });
    this.group.add(stage);

    const baseplate = MeshFactory.createLegoBrick({
      cols: 12,
      rows: 3,
      heightUnits: 1,
      color: 0x94a3b8,
      scale: 1.25
    });
    baseplate.position.set(0, 0.08, -1.4);
    this.group.add(baseplate);
  }

  onRoundStart(_roundIndex, level) {
    const bank = WORD_BANKS[level] || WORD_BANKS[2];
    const target = bank[Math.floor(Math.random() * bank.length)];
    this.targetWord = target.word;
    this.targetEmoji = target.emoji;
    this.builtCount = 0;

    // Clue card above baseplate
    const clue = MeshFactory.createBlockTile(target.hint, {
      width: 4.8,
      height: 1.15,
      color: 0x1e293b,
      bg: '#0f172a',
      fg: '#ffffff',
      border: '#facc15',
      emoji: target.emoji
    });
    clue.position.set(0, 3.1, -1.8);
    this.roundGroup.add(clue);

    // Ghost brick slots along baseplate
    const len = target.word.length;
    this.slots = [];
    for (let i = 0; i < len; i++) {
      const x = (i - (len - 1) / 2) * 1.18;
      const ghost = MeshFactory.createLegoBrick({
        cols: 2,
        rows: 2,
        heightUnits: 2,
        color: BRICK_PALETTE[i % BRICK_PALETTE.length],
        ghost: true,
        scale: 1.05
      });
      ghost.position.set(x, 0.62, -1.4);
      this.roundGroup.add(ghost);
      this.slots.push({ x, ghost, color: BRICK_PALETTE[i % BRICK_PALETTE.length] });
    }

    this._spawnLetterChoices(level);
  }

  _spawnLetterChoices(level) {
    if (this._choiceClickables) {
      for (const entry of this._choiceClickables) {
        this.ctx.engine.unregisterInteractive(entry);
      }
    }
    this._choiceClickables = [];

    if (this.choiceGroup) {
      this.roundGroup.remove(this.choiceGroup);
      disposeObject3D(this.choiceGroup);
    }
    this.choiceGroup = new THREE.Group();
    this.roundGroup.add(this.choiceGroup);

    const neededLetter = this.targetWord[this.builtCount];
    const pool = new Set([neededLetter]);
    const extraCount = level === 1 ? 3 : 4;
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    while (pool.size < extraCount) {
      const randChar = this.builtCount + 1 < this.targetWord.length && Math.random() < 0.45
        ? this.targetWord[this.builtCount + 1]
        : alphabet[Math.floor(Math.random() * alphabet.length)];
      pool.add(randChar);
    }

    const letters = shuffle(Array.from(pool));
    const hudChoices = [];

    letters.forEach((ch, idx) => {
      const x = (idx - (letters.length - 1) / 2) * 2.25;
      const col = BRICK_PALETTE[idx % BRICK_PALETTE.length];
      const brick = MeshFactory.createLegoBrick({
        cols: 2,
        rows: 2,
        heightUnits: 2,
        color: col,
        label: ch,
        scale: 1.25
      });
      brick.position.set(x, 0.25, 2.35);
      this.choiceGroup.add(brick);

      const onPick = () => {
        if (ch === neededLetter) {
          const slot = this.slots[this.builtCount];
          slot.ghost.visible = false;
          const snapped = MeshFactory.createLegoBrick({
            cols: 2,
            rows: 2,
            heightUnits: 2,
            color: slot.color,
            label: ch,
            scale: 1.05
          });
          snapped.position.set(slot.x, 0.62, -1.4);
          this.roundGroup.add(snapped);

          this.ctx.audio.playBrickSnap();
          this.ctx.fx.burstConfetti(new THREE.Vector3(slot.x, 1.3, -1.4), [slot.color, 0xfacc15], 12);
          this.builtCount += 1;

          if (this.builtCount >= this.targetWord.length) {
            this.winRound({
              spokenPraise: `Awesome! You built ${this.targetWord}!`,
              bannerText: `${this.targetEmoji} ${this.targetWord}!`,
              burstPos: new THREE.Vector3(0, 1.8, -1.4)
            });
          } else {
            this._spawnLetterChoices(level);
          }
        } else {
          this.nudgeWrong({ hint: `Look for the letter ${neededLetter} next!`, mesh: brick });
        }
      };

      const entry = this.makeClickable(brick, onPick);
      this._choiceClickables.push(entry);
      hudChoices.push({
        label: ch,
        color: `#${new THREE.Color(col).getHexString()}`,
        onClick: onPick
      });
    });

    const builtStr = this.targetWord.slice(0, this.builtCount);
    const blanks = '_'.repeat(this.targetWord.length - this.builtCount);
    this.ctx.hud.setPrompt({
      display: `${this.targetEmoji} Snap letter "${neededLetter}"! Word: ${builtStr}${blanks}`,
      spoken: this.builtCount === 0
        ? `Let's build ${this.targetWord}! Tap the letter ${neededLetter} brick first!`
        : `Next tap the letter ${neededLetter}!`
    });
    this.ctx.hud.setChoices(hudChoices);
  }
}
