import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

const PATTERN_TOKENS = [
  {
    id: 'cane',
    label: 'Candy Cane',
    emoji: '🍬',
    build: () => MeshFactory.createCandyCane({ scale: 0.95 })
  },
  {
    id: 'red-bulb',
    label: 'Red Bulb',
    emoji: '🔴',
    build: () => MeshFactory.createOrnament(0xef4444, { scale: 0.85 })
  },
  {
    id: 'green-bulb',
    label: 'Green Bulb',
    emoji: '🟢',
    build: () => MeshFactory.createOrnament(0x22c55e, { scale: 0.85 })
  },
  {
    id: 'snowman',
    label: 'Snowman',
    emoji: '⛄',
    build: () => MeshFactory.createSnowman({ scale: 0.45 })
  },
  {
    id: 'pumpkin',
    label: 'Pumpkin',
    emoji: '🎃',
    build: () => MeshFactory.createPumpkin({ scale: 0.75 })
  },
  {
    id: 'cocoa',
    label: 'Hot Cocoa',
    emoji: '☕',
    build: () => MeshFactory.createHotChocolateMug({ scale: 0.48, cupColor: 0x2563eb })
  }
];

/**
 * Minigame 14: Gingerbread Candy Patterns
 * Teaches: Logical pattern recognition (ABAB, AABB, ABC) on a festive Gingerbread display!
 */
export class GingerbreadPatternGame extends MiniGame {
  static meta = {
    id: 'gingerbread-patterns',
    title: 'Gingerbread Patterns',
    subtitle: 'What treat comes next in the Gingerbread pattern?',
    category: 'math',
    skills: ['patterns', 'logic', 'sequencing'],
    themes: ['christmas', 'gingerbread', 'hot-chocolate'],
    icon: '🍬',
    color: '#f43f5e',
    rounds: 5,
    sticker: {
      id: 'sticker-candy-pattern',
      name: 'Pattern Baker',
      emoji: '🍬'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.4, 12.6),
      lookAt: new THREE.Vector3(0, 1.5, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x291528,
      fogColor: 0x291528,
      moonColor: 0xfda4af
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.0,
      topColor: 0xf1f5f9,
      rimColor: 0xbe123c
    });
    this.group.add(stage);

    const house = MeshFactory.createGingerbreadHouse({ scale: 0.9 });
    house.position.set(-5.6, 0.08, -2.5);
    this.group.add(house);

    // Floating garland sky shelf holding the pattern row high above choices
    const shelf = new THREE.Mesh(
      new THREE.BoxGeometry(10.8, 0.3, 1.7),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
    );
    shelf.position.set(0, 2.45, -1.85);
    shelf.receiveShadow = true;
    this.group.add(shelf);
  }

  onRoundStart(_roundIndex, level) {
    const picked = shuffle(PATTERN_TOKENS);
    const A = picked[0];
    const B = picked[1];
    const C = picked[2];

    let sequence;
    let answer;
    if (level === 1) {
      // ABAB -> ? (A)
      sequence = [A, B, A, B];
      answer = A;
    } else if (level === 2) {
      // Alternates AABB->A or ABABA->B
      if (Math.random() < 0.5) {
        sequence = [A, A, B, B, A];
        answer = A;
      } else {
        sequence = [A, B, C, A, B];
        answer = C;
      }
    } else {
      // ABC or AAB patterns
      if (Math.random() < 0.5) {
        sequence = [A, B, C, A, B];
        answer = C;
      } else {
        sequence = [A, A, B, A, A];
        answer = B;
      }
    }

    this.answer = answer;
    this.sequenceNames = sequence.map((t) => t.label);

    const totalSlots = sequence.length + 1;
    sequence.forEach((tok, idx) => {
      const x = (idx - (totalSlots - 1) / 2) * 1.75;
      const prop = tok.build();
      prop.position.set(x, 2.68, -1.85);
      this.roundGroup.add(prop);
    });

    // Mystery "?" block at the end of the sequence
    const qx = ((totalSlots - 1) - (totalSlots - 1) / 2) * 1.75;
    const qBlock = MeshFactory.createBlockTile('?', {
      width: 1.25,
      height: 1.25,
      depth: 0.35,
      color: 0xf59e0b,
      bg: '#451a03',
      fg: '#fef08a',
      border: '#fde047'
    });
    qBlock.position.set(qx, 3.3, -1.85);
    this.roundGroup.add(qBlock);
    this.qBlock = qBlock;

    // Answer choices cleanly down on stage floor in front
    const optionCount = level === 1 ? 2 : 3;
    const distractors = shuffle([A, B, C, picked[3]].filter((t) => t.id !== answer.id));
    const options = shuffle([answer, ...distractors.slice(0, optionCount - 1)]);
    this.choiceMeshes = [];

    options.forEach((tok, idx) => {
      const x = (idx - (options.length - 1) / 2) * 2.8;
      const pad = new THREE.Group();
      pad.position.set(x, 0.16, 2.9);

      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.0, 1.1, 0.25, 20),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 })
      );
      pad.add(pedestal);

      const model = tok.build();
      model.position.y = 0.2;
      pad.add(model);

      this.roundGroup.add(pad);
      this.choiceMeshes.push({ pad, phase: idx * 0.8 });
      this.makeClickable(pad, () => this._chooseToken(tok, pad));
    });

    const patternEmoji = `${sequence.map((t) => t.emoji).join(' ')} ❓`;
    this.ctx.hud.setPrompt({
      display: `🍬 Finish the pattern: ${patternEmoji}`,
      spoken: `Look at the gingerbread pattern: ${this.sequenceNames.join(', ')}... What comes next?`
    });

    this.ctx.hud.setChoices(
      options.map((tok) => ({
        label: tok.emoji,
        sublabel: tok.label,
        color: '#e11d48',
        onClick: () => this._chooseToken(tok, null)
      }))
    );
  }

  _chooseToken(tok, padMesh) {
    if (tok.id === this.answer.id) {
      this.ctx.audio.playHolidayChime();
      this.winRound({
        spokenPraise: `Sweet pattern! ${this.answer.label} comes next!`,
        bannerText: `🍬 ${this.answer.emoji} ${this.answer.label}! Pattern Complete!`,
        burstPos: new THREE.Vector3(0, 2.3, -0.8),
        burstType: 'confetti'
      });
    } else {
      this.nudgeWrong({
        hint: `Say the pattern out loud: ${this.sequenceNames.join(', ')}... Try another treat!`,
        mesh: padMesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    if (this.qBlock) {
      this.qBlock.rotation.y = Math.sin(elapsed * 2.5) * 0.3;
    }
    for (const item of this.choiceMeshes || []) {
      item.pad.position.y = 0.16 + Math.sin(elapsed * 2.2 + item.phase) * 0.08;
    }
  }
}
