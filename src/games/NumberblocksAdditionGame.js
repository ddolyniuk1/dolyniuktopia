import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { buildNumericChoices } from '../data/curriculum.js';

/**
 * Numberblocks Game 2: Numberblocks Combine & Add
 * Teaches: Block addition & number bonds (Two Numberblocks jump together into a bigger Numberblock!).
 */
export class NumberblocksAdditionGame extends MiniGame {
  static meta = {
    id: 'numberblocks-addition',
    title: 'Numberblocks Add!',
    subtitle: 'Combine two Numberblocks together to make a new Numberblock!',
    category: 'math',
    skills: ['addition', 'number-bonds', 'block-math'],
    themes: ['blocks', 'numberblocks'],
    icon: '🟧',
    color: '#f97316',
    rounds: 5,
    sticker: {
      id: 'sticker-numberblock-plus',
      name: 'Block Combiner',
      emoji: '🟧'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.5, 12.8),
      lookAt: new THREE.Vector3(0, 1.8, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x1e293b,
      fogColor: 0x1e293b,
      moonColor: 0xfde047
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.2,
      topColor: 0x1e3a5f,
      rimColor: 0xf97316
    });
    this.group.add(stage);
  }

  onRoundStart(_roundIndex, level) {
    const minA = level === 1 ? 1 : level === 2 ? 2 : level === 3 ? 4 : 6;
    const maxA = level === 1 ? 5 : level === 2 ? 8 : level === 3 ? 10 : 12;
    const a = minA + Math.floor(Math.random() * (maxA - minA + 1));
    const b = 1 + Math.floor(Math.random() * Math.min(8, 20 - a));
    const sum = a + b;
    this.a = a;
    this.b = b;
    this.sum = sum;

    // Float the entire addition equation high in the sky so selectable blocks below never block it!
    this.problemFloatGroup = new THREE.Group();
    this.problemFloatGroup.position.set(0, 2.45, -2.1);
    this.roundGroup.add(this.problemFloatGroup);

    const skyShelf = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.18, 1.6),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.78,
        roughness: 0.25
      })
    );
    skyShelf.position.set(0.25, -0.1, 0);
    this.problemFloatGroup.add(skyShelf);

    const cubeSizeA = a > 10 ? 0.23 : 0.3;
    const cubeSizeB = b > 10 ? 0.23 : 0.3;

    this.nbA = MeshFactory.createNumberblock(a, { scale: 0.78, cubeSize: cubeSizeA });
    this.nbA.position.set(-2.35, 0.05, 0);
    this.problemFloatGroup.add(this.nbA);

    const plusTile = MeshFactory.createBlockTile('+', {
      width: 0.9,
      height: 0.9,
      color: 0x22c55e,
      bg: '#14532d',
      fg: '#ffffff',
      border: '#86efac'
    });
    plusTile.position.set(-0.7, 0.85, 0);
    this.problemFloatGroup.add(plusTile);

    this.nbB = MeshFactory.createNumberblock(b, { scale: 0.78, cubeSize: cubeSizeB });
    this.nbB.position.set(0.95, 0.05, 0);
    this.problemFloatGroup.add(this.nbB);

    const eqTile = MeshFactory.createBlockTile('= ?', {
      width: 1.2,
      height: 0.95,
      color: 0xf59e0b,
      bg: '#451a03',
      fg: '#fef08a',
      border: '#fde047'
    });
    eqTile.position.set(2.85, 0.85, 0);
    this.problemFloatGroup.add(eqTile);

    // Candidate 3D Numberblocks standing clearly in front foreground
    const optionCount = level === 1 ? 3 : 4;
    const choices = buildNumericChoices(sum, optionCount, 2, 20);
    this.candidates = [];

    choices.forEach((val, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.55;
      const cScale = val > 10 ? 0.64 : val >= 7 ? 0.7 : 0.76;
      const nb = MeshFactory.createNumberblock(val, {
        scale: cScale,
        cubeSize: val > 10 ? 0.23 : 0.27
      });
      nb.position.set(x, 0.08, 2.85);
      this.roundGroup.add(nb);
      this.candidates.push({ mesh: nb, val, phase: idx * 0.8 });
      this.makeClickable(nb, () => this._pickSum(val, nb));
    });

    this.ctx.hud.setPrompt({
      display: `🟧 ${a} + ${b} = ?  (Which Numberblock do they make?)`,
      spoken: `Numberblock ${a} plus Numberblock ${b}! Which Numberblock do they make together?`
    });

    this.ctx.hud.setChoices(
      choices.map((val) => ({
        label: String(val),
        sublabel: '🧱 Numberblock',
        color: '#ea580c',
        onClick: () => this._pickSum(val, null)
      }))
    );
  }

  _pickSum(val, nbMesh) {
    if (val === this.sum) {
      this.ctx.audio.playSuccess();
      this.ctx.engine.tween({
        duration: 0.45,
        onUpdate: (t) => {
          this.nbA.position.x = -2.35 + t * 1.65;
          this.nbB.position.x = 0.95 - t * 1.65;
          this.nbA.position.y = 0.05 + Math.sin(t * Math.PI) * 0.9;
          this.nbB.position.y = 0.05 + Math.sin(t * Math.PI) * 0.9;
        }
      });
      this.winRound({
        spokenPraise: `${this.a} plus ${this.b} equals ${this.sum}!`,
        bannerText: `🟧 ${this.a} + ${this.b} = ${this.sum}!`,
        burstPos: new THREE.Vector3(0, 3.2, -2.0),
        burstType: 'confetti'
      });
    } else {
      this.nudgeWrong({
        hint: `Count the blocks in ${this.a} and ${this.b} all together!`,
        mesh: nbMesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    if (this.problemFloatGroup) {
      this.problemFloatGroup.position.y = 2.45 + Math.sin(elapsed * 1.8) * 0.08;
    }
    for (const c of this.candidates || []) {
      c.mesh.position.y = 0.08 + Math.abs(Math.sin(elapsed * 2.5 + c.phase)) * 0.14;
    }
  }
}
