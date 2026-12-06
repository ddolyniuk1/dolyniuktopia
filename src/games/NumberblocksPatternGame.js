import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { buildNumericChoices } from '../data/curriculum.js';

/**
 * Numberblocks Game 3: Numberblocks Step-Squad & Block Patterns
 * Teaches: Pattern matching with Numberblocks (ABAB, Step Squads +1, Odds/Evens, Square Numbers 1-4-9-16)!
 */
export class NumberblocksPatternGame extends MiniGame {
  static meta = {
    id: 'numberblocks-patterns',
    title: 'Numberblocks Patterns',
    subtitle: 'Find the Numberblock that finishes the Step Squad or block pattern!',
    category: 'math',
    skills: ['patterns', 'step-squads', 'square-numbers', 'skip-counting'],
    themes: ['blocks', 'numberblocks'],
    icon: '🌈',
    color: '#7c3aed',
    rounds: 5,
    sticker: {
      id: 'sticker-step-squad',
      name: 'Step Squad Captain',
      emoji: '🌈'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.6, 13.0),
      lookAt: new THREE.Vector3(0, 1.8, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x1e1b4b,
      fogColor: 0x1e1b4b,
      moonColor: 0xfde047
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.2,
      topColor: 0x2e1065,
      rimColor: 0x7c3aed
    });
    this.group.add(stage);
  }

  _buildPattern(level) {
    const bank = {
      1: [
        { seq: [1, 2, 1, 2], answer: 1, label: 'Red, Orange, Red, Orange' },
        { seq: [1, 2, 3, 4], answer: 5, label: 'Step Squad: 1, 2, 3, 4' },
        { seq: [2, 2, 4, 2, 2], answer: 4, label: 'Two, Two, Four, Two, Two' },
        { seq: [3, 1, 3, 1], answer: 3, label: 'Three, One, Three, One' }
      ],
      2: [
        { seq: [2, 4, 6, 8], answer: 10, label: 'Even Numberblocks: 2, 4, 6, 8' },
        { seq: [1, 3, 5, 7], answer: 9, label: 'Odd Numberblocks: 1, 3, 5, 7' },
        { seq: [3, 4, 5, 6], answer: 7, label: 'Step Squad: 3, 4, 5, 6' },
        { seq: [5, 4, 3, 2], answer: 1, label: 'Countdown: 5, 4, 3, 2' }
      ],
      3: [
        { seq: [1, 4, 9], answer: 16, label: 'Square Numberblocks: 1, 4, 9' },
        { seq: [3, 6, 9, 12], answer: 15, label: 'Count by 3s: 3, 6, 9, 12' },
        { seq: [10, 8, 6, 4], answer: 2, label: 'Count down by 2s: 10, 8, 6, 4' },
        { seq: [4, 5, 6, 7], answer: 8, label: 'Step Squad: 4, 5, 6, 7' }
      ],
      4: [
        { seq: [1, 4, 9], answer: 16, label: 'Square Club: 1, 4, 9' },
        { seq: [4, 8, 12, 16], answer: 20, label: 'Count by 4s: 4, 8, 12, 16' },
        { seq: [2, 5, 8, 11], answer: 14, label: 'Add 3 each time: 2, 5, 8, 11' },
        { seq: [5, 10, 15], answer: 20, label: 'Count by 5s: 5, 10, 15' }
      ]
    };
    const tier = bank[Math.min(4, level)] || bank[2];
    return tier[Math.floor(Math.random() * tier.length)];
  }

  onRoundStart(_roundIndex, level) {
    const pat = this._buildPattern(level);
    this.pat = pat;

    // Float the entire Numberblock pattern sequence high in the sky cleanly above front choices
    this.patternSkyGroup = new THREE.Group();
    this.patternSkyGroup.position.set(0, 2.45, -2.1);
    this.roundGroup.add(this.patternSkyGroup);

    const skyBar = new THREE.Mesh(
      new THREE.BoxGeometry(11.2, 0.2, 1.5),
      new THREE.MeshStandardMaterial({
        color: 0x7c3aed,
        emissive: 0x5b21b6,
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.82
      })
    );
    skyBar.position.set(0, -0.1, 0);
    this.patternSkyGroup.add(skyBar);

    const totalSlots = pat.seq.length + 1;
    pat.seq.forEach((n, idx) => {
      const x = (idx - (totalSlots - 1) / 2) * 2.15;
      const nb = MeshFactory.createNumberblock(n, {
        scale: n > 10 ? 0.56 : 0.66,
        cubeSize: n > 8 ? 0.24 : 0.28
      });
      nb.position.set(x, 0.04, 0);
      this.patternSkyGroup.add(nb);
    });

    // Mystery ? spot at end of sequence
    const qx = ((totalSlots - 1) - (totalSlots - 1) / 2) * 2.15;
    const qTile = MeshFactory.createBlockTile('?', {
      width: 1.35,
      height: 1.35,
      color: 0xf59e0b,
      bg: '#451a03',
      fg: '#fef08a',
      border: '#fde047'
    });
    qTile.position.set(qx, 0.9, 0);
    this.patternSkyGroup.add(qTile);
    this.qTile = qTile;

    const optionCount = level === 1 ? 3 : 4;
    const choices = buildNumericChoices(pat.answer, optionCount, 1, 20);
    this.choiceNbs = [];

    choices.forEach((val, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.55;
      const nb = MeshFactory.createNumberblock(val, {
        scale: val > 10 ? 0.58 : 0.68,
        cubeSize: val > 8 ? 0.23 : 0.27
      });
      nb.position.set(x, 0.08, 2.85);
      this.roundGroup.add(nb);
      this.choiceNbs.push({ mesh: nb, phase: idx * 0.75 });
      this.makeClickable(nb, () => this._choosePattern(val, nb));
    });

    const seqTxt = `${pat.seq.join(', ')}, ?`;
    this.ctx.hud.setPrompt({
      display: `🌈 Numberblocks Pattern: ${seqTxt}`,
      spoken: `${pat.label}! Which Numberblock comes next?`
    });

    this.ctx.hud.setChoices(
      choices.map((val) => ({
        label: String(val),
        sublabel: '🧱 Numberblock',
        color: '#7c3aed',
        onClick: () => this._choosePattern(val, null)
      }))
    );
  }

  _choosePattern(val, nbMesh) {
    if (val === this.pat.answer) {
      this.ctx.audio.playHolidayChime();
      this.winRound({
        spokenPraise: `Yes! ${this.pat.seq.join(', ')}, ${this.pat.answer}!`,
        bannerText: `🌈 ${this.pat.seq.join(' → ')} → ${this.pat.answer}!`,
        burstPos: new THREE.Vector3(0, 2.2, -1.5),
        burstType: 'stars'
      });
    } else {
      this.nudgeWrong({
        hint: `Look closely at the pattern: ${this.pat.seq.join(', ')}! Try another Numberblock!`,
        mesh: nbMesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    if (this.patternSkyGroup) {
      this.patternSkyGroup.position.y = 2.45 + Math.sin(elapsed * 1.6) * 0.08;
    }
    if (this.qTile) {
      this.qTile.rotation.y = Math.sin(elapsed * 2.4) * 0.25;
    }
    for (const c of this.choiceNbs || []) {
      c.mesh.position.y = 0.08 + Math.abs(Math.sin(elapsed * 2.3 + c.phase)) * 0.14;
    }
  }
}
