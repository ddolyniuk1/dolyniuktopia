import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

/**
 * Minigame 18: Monster Equation Lab
 * Teaches: Missing addends/subtrahends (7 + ? = 13), Comparison symbols (<, >, =), and Visual Multiplication (3 × 4)!
 */
export class MonsterMathEquationGame extends MiniGame {
  static meta = {
    id: 'monster-equation-lab',
    title: 'Monster Equation Lab',
    subtitle: 'Solve missing numbers, < > = signs, and multiplication crates!',
    category: 'math',
    skills: ['missing-addend', 'inequalities', 'multiplication', 'algebra-thinking'],
    themes: ['goosebumps', 'skeletons', 'metalbenders'],
    icon: '🧮',
    color: '#e11d48',
    rounds: 5,
    sticker: {
      id: 'sticker-equation-lab',
      name: 'Math Monster Scientist',
      emoji: '🧮'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.4, 12.4),
      lookAt: new THREE.Vector3(0, 1.6, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x1f102e,
      fogColor: 0x1f102e,
      moonColor: 0xfda4af
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.0,
      topColor: 0x2d1742,
      rimColor: 0x9f1239
    });
    this.group.add(stage);

    this.skeleton = MeshFactory.createSkeleton({ scale: 0.9 });
    this.skeleton.position.set(-5.4, 1.35, -1.9);
    this.skeleton.lookAt(0, 1.5, 3);
    this.group.add(this.skeleton);

    this.book = MeshFactory.createGoosebumpsBook({ scale: 0.82 });
    this.book.position.set(5.4, 2.2, -1.9);
    this.book.rotation.set(0.3, -0.4, 0);
    this.group.add(this.book);
  }

  onRoundStart(roundIndex, level) {
    // Rotate through 3 distinct higher-level math types!
    const mode = roundIndex % 3;
    if (mode === 0) {
      this._buildMissingNumberRound(level);
    } else if (mode === 1) {
      this._buildCompareSymbolRound(level);
    } else {
      this._buildMultiplicationRound(level);
    }
  }

  _buildMissingNumberRound(level) {
    const isSub = Math.random() < 0.45 && level >= 2;
    let leftTxt, rightTxt, answer, spoken;

    if (!isSub) {
      const a = level === 1 ? 2 + Math.floor(Math.random() * 4) : 4 + Math.floor(Math.random() * (level * 4));
      const ans = level === 1 ? 2 + Math.floor(Math.random() * 4) : 3 + Math.floor(Math.random() * (level * 4));
      const total = a + ans;
      leftTxt = `${a} + ?`;
      rightTxt = `= ${total}`;
      answer = ans;
      spoken = `${a} plus what number equals ${total}?`;
    } else {
      const ans = 2 + Math.floor(Math.random() * (level * 3 + 2));
      const rem = 3 + Math.floor(Math.random() * (level * 3 + 3));
      const start = ans + rem;
      leftTxt = `${start} − ?`;
      rightTxt = `= ${rem}`;
      answer = ans;
      spoken = `${start} minus what number equals ${rem}?`;
    }

    this.answerStr = String(answer);
    this._renderEquationBoard([leftTxt, rightTxt]);

    const options = new Set([answer]);
    while (options.size < (level === 1 ? 3 : 4)) {
      const delta = Math.floor(Math.random() * 7) - 3;
      const cand = Math.max(1, answer + (delta === 0 ? 2 : delta));
      options.add(cand);
    }
    const choices = shuffle(Array.from(options)).map((n) => ({
      value: String(n),
      sub: '🧩 Missing #'
    }));
    this._spawnChoices(choices);

    this.ctx.hud.setPrompt({
      display: `🧮 Solve: ${leftTxt} ${rightTxt}`,
      spoken
    });
  }

  _buildCompareSymbolRound(level) {
    const maxN = level === 1 ? 10 : level === 2 ? 20 : level === 3 ? 35 : 60;
    let a = 2 + Math.floor(Math.random() * maxN);
    let b = 2 + Math.floor(Math.random() * maxN);
    if (Math.random() < 0.22) b = a;

    const leftExpr = level >= 3 && Math.random() < 0.5 ? `${Math.floor(a / 2)} + ${a - Math.floor(a / 2)}` : String(a);
    const symbol = a > b ? '>' : a < b ? '<' : '=';
    this.answerStr = symbol;

    this._renderEquationBoard([leftExpr, '?', String(b)]);

    const choices = [
      { value: '<', sub: 'Less Than' },
      { value: '=', sub: 'Equal' },
      { value: '>', sub: 'Greater Than' }
    ];
    this._spawnChoices(choices);

    this.ctx.hud.setPrompt({
      display: `🧮 Compare: ${leftExpr}  [ ? ]  ${b}`,
      spoken: `Compare the numbers! Is ${a} less than, equal to, or greater than ${b}?`
    });
  }

  _buildMultiplicationRound(level) {
    const groups = level === 1 ? 2 : 2 + Math.floor(Math.random() * Math.min(4, level + 1));
    const perGroup = level === 1 ? 2 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * (level + 3));
    const product = groups * perGroup;
    this.answerStr = String(product);

    // Show visual pumpkin groups raised cleanly above front answer tiles!
    for (let g = 0; g < groups; g++) {
      const gx = (g - (groups - 1) / 2) * 2.2;
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.25, 1.5),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
      );
      crate.position.set(gx, 1.55, -1.85);
      this.roundGroup.add(crate);

      for (let i = 0; i < perGroup; i++) {
        const p = MeshFactory.createPumpkin({ scale: 0.36 });
        const col = i % 3;
        const row = Math.floor(i / 3);
        p.position.set(gx + (col - Math.min(2, perGroup - 1) / 2) * 0.48, 1.7 + row * 0.45, -1.85 + (row - 0.3) * 0.35);
        this.roundGroup.add(p);
      }
    }

    this._renderEquationBoard([`${groups} × ${perGroup}`, '= ?'], 3.25);

    const options = new Set([product]);
    while (options.size < (level === 1 ? 3 : 4)) {
      const delta = Math.floor(Math.random() * 7) - 3;
      const cand = Math.max(2, product + (delta === 0 ? 3 : delta));
      options.add(cand);
    }
    const choices = shuffle(Array.from(options)).map((n) => ({
      value: String(n),
      sub: `${groups} groups of ${perGroup}`
    }));
    this._spawnChoices(choices);

    this.ctx.hud.setPrompt({
      display: `🧮 ${groups} × ${perGroup} = ? (${groups} groups of ${perGroup})`,
      spoken: `${groups} groups of ${perGroup}! What is ${groups} times ${perGroup}?`
    });
  }

  _renderEquationBoard(parts, y = 2.85) {
    parts.forEach((txt, idx) => {
      const x = (idx - (parts.length - 1) / 2) * 2.6;
      const isQ = txt === '?';
      const tile = MeshFactory.createBlockTile(txt, {
        width: txt.length > 3 ? 2.4 : 1.75,
        height: 1.45,
        depth: 0.35,
        color: isQ ? 0xf59e0b : 0xbe123c,
        bg: isQ ? '#451a03' : '#1e1b4b',
        fg: isQ ? '#fef08a' : '#ffffff',
        border: isQ ? '#fde047' : '#fda4af'
      });
      tile.position.set(x, y, -1.9);
      this.roundGroup.add(tile);
    });
  }

  _spawnChoices(choices) {
    this.choiceMeshes = [];
    choices.forEach((c, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.45;
      const tile = MeshFactory.createBlockTile(c.value, {
        width: 1.68,
        height: 1.25,
        depth: 0.36,
        color: 0xe11d48,
        bg: '#4c0519',
        fg: '#ffffff',
        border: '#fda4af',
        subtext: c.sub
      });
      tile.position.set(x, 0.82, 2.95);
      this.roundGroup.add(tile);
      this.choiceMeshes.push({ mesh: tile, phase: idx * 0.8 });
      this.makeClickable(tile, () => this._submit(c.value, tile));
    });

    this.ctx.hud.setChoices(
      choices.map((c) => ({
        label: c.value,
        sublabel: c.sub,
        color: '#e11d48',
        onClick: () => this._submit(c.value, null)
      }))
    );
  }

  _submit(valStr, mesh) {
    if (valStr === this.answerStr) {
      this.ctx.audio.playMetalBend();
      this.winRound({
        spokenPraise: `Genius! ${this.answerStr} is right!`,
        bannerText: `🧮 Correct: ${this.answerStr}!`,
        burstPos: new THREE.Vector3(0, 2.3, 0),
        burstType: 'stars'
      });
    } else {
      this.nudgeWrong({
        hint: `Check the math carefully! Try another piece.`,
        mesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    if (this.skeleton.userData.leftArm && this.skeleton.userData.rightArm) {
      this.skeleton.userData.leftArm.rotation.z = 0.55 + Math.sin(elapsed * 4) * 0.3;
      this.skeleton.userData.rightArm.rotation.z = -0.55 - Math.sin(elapsed * 4) * 0.3;
    }
    this.book.position.y = 2.2 + Math.sin(elapsed * 2) * 0.12;
    for (const item of this.choiceMeshes || []) {
      item.mesh.position.y = 0.82 + Math.sin(elapsed * 2.3 + item.phase) * 0.08;
    }
  }
}
