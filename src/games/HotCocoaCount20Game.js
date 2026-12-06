import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

/**
 * Minigame 9: Hot Cocoa Count to 20
 * Teaches: Counting 1–20 using double-10-frame marshmallow rows over a steaming Christmas cocoa mug!
 */
export class HotCocoaCount20Game extends MiniGame {
  static meta = {
    id: 'hot-cocoa-count-20',
    title: 'Hot Cocoa Count 20',
    subtitle: 'Count the marshmallows up to 20 in the hot chocolate!',
    category: 'math',
    skills: ['counting-to-20', 'ten-frames', 'number-recognition'],
    themes: ['christmas', 'hot-chocolate'],
    icon: '☕',
    color: '#ef4444',
    rounds: 5,
    sticker: {
      id: 'sticker-hot-cocoa',
      name: 'Marshmallow Master',
      emoji: '☕'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 6.8, 12.8),
      lookAt: new THREE.Vector3(0, 1.3, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x132238,
      fogColor: 0x132238,
      moonColor: 0xfef3c7
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.0,
      topColor: 0xe2e8f0,
      rimColor: 0x94a3b8
    });
    this.group.add(stage);

    this.mug = MeshFactory.createHotChocolateMug({ scale: 1.25, cupColor: 0xdc2626 });
    this.mug.position.set(0, 0.08, -2.4);
    this.group.add(this.mug);

    const tree = MeshFactory.createChristmasTree({ scale: 0.95 });
    tree.position.set(-5.2, 0.08, -2.2);
    this.group.add(tree);

    const house = MeshFactory.createGingerbreadHouse({ scale: 0.72 });
    house.position.set(5.2, 0.08, -2.2);
    house.rotation.y = -0.35;
    this.group.add(house);

    this.marshmallows = [];
    this.countedSet = new Set();
  }

  onRoundStart(roundIndex, level) {
    this.marshmallows = [];
    this.countedSet = new Set();

    const minVal = level === 1 ? 6 : level === 2 ? 11 : level === 3 ? 15 : 18;
    const maxVal = level === 1 ? 12 : level === 2 ? 17 : level === 3 ? 20 : 25;
    const target = minVal + Math.floor(Math.random() * (maxVal - minVal + 1));
    this.target = target;

    // Arrange marshmallows in clear 5-per-row grid right in front/above cocoa mug (completely below top prompt pill!)
    const cols = target > 15 ? 7 : 5;
    const rows = Math.ceil(target / cols);
    for (let i = 0; i < target; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, target - row * cols);
      const m = MeshFactory.createMarshmallow({ scale: target > 15 ? 0.95 : 1.05 });
      const x = (col - (inRow - 1) / 2) * 0.82;
      const y = 2.45 + (rows - 1 - row) * 0.56;
      const z = -1.7 + row * 0.28;
      m.position.set(x, y, z);
      this.roundGroup.add(m);
      this.marshmallows.push({ mesh: m, baseY: y, phase: i * 0.4 });
      this.makeClickable(m, () => this._tapMarshmallow(i, m), { hoverScale: 1.2 });
    }

    // Peppermint-style answer blocks
    const optionCount = level === 1 ? 3 : 4;
    const options = new Set([target]);
    while (options.size < optionCount) {
      const offset = Math.floor(Math.random() * 5) - 2;
      const cand = Math.max(1, Math.min(28, target + (offset === 0 ? 2 : offset)));
      options.add(cand);
    }
    const choices = shuffle(Array.from(options));

    choices.forEach((num, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.4;
      const tile = MeshFactory.createBlockTile(String(num), {
        width: 1.65,
        height: 1.25,
        depth: 0.36,
        color: 0xdc2626,
        bg: '#450a0a',
        fg: '#ffffff',
        border: '#fca5a5',
        subtext: level <= 2 && num > 10 ? `10 + ${num - 10}` : ''
      });
      tile.position.set(x, 0.82, 3.0);
      this.roundGroup.add(tile);
      this.makeClickable(tile, () => this._checkAnswer(num, tile));
    });

    const spoken =
      roundIndex === 0
        ? `Let us count to 20! Count the marshmallows in the hot chocolate! Tap marshmallows to count along!`
        : `Count all the marshmallows! How many marshmallows are there?`;

    this.ctx.hud.setPrompt({
      display: `☕ Count the marshmallows (1–20)!`,
      spoken
    });

    this.ctx.hud.setChoices(
      choices.map((num) => ({
        label: String(num),
        sublabel: '☕ Marshmallows',
        color: '#dc2626',
        onClick: () => this._checkAnswer(num, null)
      }))
    );
  }

  _tapMarshmallow(idx, mesh) {
    this.countedSet.add(idx);
    const n = this.countedSet.size;
    this.ctx.audio.playHolidayChime();
    this.ctx.audio.speak(String(n), { interrupt: true, pitch: 1.18 });
    this.ctx.fx.burstStars(mesh.position.clone(), 5);
  }

  _checkAnswer(num, tileMesh) {
    if (num === this.target) {
      this.ctx.audio.playHolidayChime();
      this.winRound({
        spokenPraise: `Sweet! ${this.target} marshmallows in the hot chocolate!`,
        bannerText: `☕ ${this.target} Marshmallows! Cozy Perfect!`,
        burstPos: new THREE.Vector3(0, 3.2, -1.6),
        burstType: 'confetti'
      });
    } else {
      const hint =
        num < this.target
          ? `That is ${num}. Count all the rows—there are more marshmallows!`
          : `That is ${num}. Try a smaller number!`;
      this.nudgeWrong({ hint, mesh: tileMesh });
    }
  }

  onUpdate(_dt, elapsed) {
    for (const item of this.marshmallows) {
      item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.2 + item.phase) * 0.08;
    }
  }
}
