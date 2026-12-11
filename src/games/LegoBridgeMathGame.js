import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

const BRICK_COLORS = [0xef4444, 0x2563eb, 0xfacc15, 0x22c55e, 0xf97316];

/**
 * LEGOLAND Game 2: LEGO Stud & Tower Math
 * Teaches: Counting studs, brick-length addition, and multiplication arrays (`rows × cols`)!
 */
export class LegoBridgeMathGame extends MiniGame {
  static meta = {
    id: 'lego-brick-math',
    title: 'LEGO Stud & Tower Math',
    subtitle: 'Count studs, add brick lengths, and solve stud-grid arrays!',
    category: 'math',
    skills: ['counting', 'addition', 'arrays', 'multiplication'],
    themes: ['legoland', 'lego'],
    icon: '📐',
    color: '#eab308',
    rounds: 5,
    sticker: {
      id: 'sticker-lego-math',
      name: 'Master Brick Counter',
      emoji: '📐'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 6.2, 12.2),
      lookAt: new THREE.Vector3(0, 1.55, 0)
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
      rimColor: 0xef4444
    });
    this.group.add(stage);

    const mini = MeshFactory.createLegoMinifigure({ scale: 1.05 });
    mini.position.set(-5.6, 0.1, -1.6);
    mini.lookAt(0, 1.2, 2);
    this.group.add(mini);
  }

  onRoundStart(roundIndex, level) {
    let answer = 4;
    let display = '';
    let spoken = '';

    if (level === 1 || (level === 2 && roundIndex % 2 === 0)) {
      // Count total studs on a giant rotated LEGO brick!
      const rows = 2;
      const cols = 1 + Math.floor(Math.random() * (level === 1 ? 3 : 4));
      answer = rows * cols;
      const color = BRICK_COLORS[roundIndex % BRICK_COLORS.length];

      const bigBrick = MeshFactory.createLegoBrick({ cols, rows, heightUnits: 1, color, scale: 1.5 });
      bigBrick.position.set(0, 1.45, -1.2);
      bigBrick.rotation.x = 0.65;
      this.roundGroup.add(bigBrick);
      this.showcaseMesh = bigBrick;

      display = `🧱 How many studs are on top of this ${rows} × ${cols} LEGO brick?`;
      spoken = `Count all the round studs on top of this LEGO brick! How many studs altogether?`;
    } else if (level === 2 || (level === 3 && roundIndex % 2 === 0)) {
      // Add studs across two bricks!
      const c1 = 2 + Math.floor(Math.random() * 4);
      const c2 = 2 + Math.floor(Math.random() * 4);
      const s1 = c1 * 2;
      const s2 = c2 * 2;
      answer = s1 + s2;

      const b1 = MeshFactory.createLegoBrick({
        cols: c1,
        rows: 2,
        color: 0xef4444,
        label: String(s1),
        scale: 1.05
      });
      b1.position.set(-2.3, 1.35, -1.3);
      b1.rotation.x = 0.4;
      this.roundGroup.add(b1);

      const b2 = MeshFactory.createLegoBrick({
        cols: c2,
        rows: 2,
        color: 0x2563eb,
        label: String(s2),
        scale: 1.05
      });
      b2.position.set(2.3, 1.35, -1.3);
      b2.rotation.x = 0.4;
      this.roundGroup.add(b2);
      this.showcaseMesh = null;

      display = `🧱 Snap ${s1} studs + ${s2} studs together! How many total?`;
      spoken = `Snap the red ${s1}-stud brick and the blue ${s2}-stud brick together! What is ${s1} plus ${s2}?`;
    } else {
      // Array multiplication with rows × cols LEGO plate!
      const rows = level >= 4 ? 3 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 2);
      const cols = 3 + Math.floor(Math.random() * (level >= 4 ? 4 : 3));
      answer = rows * cols;
      const color = BRICK_COLORS[roundIndex % BRICK_COLORS.length];

      const plate = MeshFactory.createLegoBrick({ cols, rows, heightUnits: 1, color, scale: 1.15 });
      plate.position.set(0, 1.5, -1.2);
      plate.rotation.x = 0.72;
      this.roundGroup.add(plate);
      this.showcaseMesh = plate;

      display = `📐 LEGO Array: ${rows} rows × ${cols} columns! How many studs?`;
      spoken = `This LEGO plate has ${rows} rows of ${cols} studs! What is ${rows} times ${cols}?`;
    }

    const optCount = level === 1 ? 3 : 4;
    const opts = new Set([answer]);
    while (opts.size < optCount) {
      const delta = (Math.floor(Math.random() * 7) - 3) || 2;
      const cand = Math.max(2, answer + delta);
      opts.add(cand);
    }
    const choices = shuffle(Array.from(opts));

    const choiceData = [];
    choices.forEach((val, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.55;
      const tile = MeshFactory.createLegoBrick({
        cols: 3,
        rows: 2,
        heightUnits: 2,
        color: BRICK_COLORS[idx % BRICK_COLORS.length],
        label: String(val),
        scale: 1.05
      });
      tile.position.set(x, 0.25, 2.5);
      this.roundGroup.add(tile);

      const onPick = () => {
        if (val === answer) {
          this.winRound({
            spokenPraise: `Brick-tastic! ${answer} studs!`,
            bannerText: `🧱 ${answer} Studs!`,
            burstPos: tile.position.clone().add(new THREE.Vector3(0, 1, 0))
          });
        } else {
          this.nudgeWrong({ hint: `Count the rows and columns again!`, mesh: tile });
        }
      };

      this.makeClickable(tile, onPick);
      choiceData.push({
        label: String(val),
        sublabel: 'studs',
        color: `#${new THREE.Color(BRICK_COLORS[idx % BRICK_COLORS.length]).getHexString()}`,
        onClick: onPick
      });
    });

    this.ctx.hud.setPrompt({ display, spoken });
    this.ctx.hud.setChoices(choiceData);
  }

  onUpdate(_dt, elapsed) {
    if (this.showcaseMesh) {
      this.showcaseMesh.rotation.z = Math.sin(elapsed * 1.1) * 0.14;
    }
  }
}
