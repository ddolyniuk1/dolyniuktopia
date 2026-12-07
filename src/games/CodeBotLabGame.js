import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

// Directions: 0 = N (-r), 1 = E (+c), 2 = S (+r), 3 = W (-c)
const DIR_DELTAS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0]
];
const DIR_YAW = [Math.PI, Math.PI / 2, 0, -Math.PI / 2];

const CMD_META = {
  F: { icon: '⬆️', label: 'Fwd' },
  F2: { icon: '🔁2×⬆️', label: 'Loop×2' },
  L: { icon: '↩️', label: 'Left' },
  R: { icon: '↪️', label: 'Right' }
};

/**
 * Circuit Board & Programming Isle — Game 2: Code-Bot Programmer!
 * Build visual step-by-step code sequences (Forward, Turn Left, Turn Right, Loop ×2)
 * and press RUN to watch your 3D Code-Bot execute every command live!
 */
export class CodeBotLabGame extends MiniGame {
  static meta = {
    id: 'circuit-code-bot',
    title: 'Code-Bot Programmer',
    subtitle: 'Write step-by-step code commands & loops to guide Code-Bot to the goal!',
    category: 'physics',
    skills: ['coding', 'sequencing', 'loops', 'logic'],
    themes: ['circuit', 'coding', 'programming'],
    icon: '🤖',
    color: '#06b6d4',
    rounds: 5,
    sticker: {
      id: 'sticker-code-programmer',
      name: 'Junior Code Programmer',
      emoji: '🤖'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 9.0, 9.6),
      lookAt: new THREE.Vector3(0, 0.4, 0.2)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x051b26,
      skyHorizon: 0x0d4f4f,
      fogColor: 0x0a3d3f,
      sunStrength: 0.38,
      auroraColor: 0x38bdf8,
      auroraStrength: 0.32,
      starOpacity: 0.45,
      weather: 'none',
      weatherIntensity: 0
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.8,
      topColor: 0x0f293a,
      rimColor: 0x06b6d4
    });
    this.group.add(stage);

    for (const [cx, cz] of [[-6.5, -4.2], [6.5, -4.2]]) {
      const chip = MeshFactory.createMicrochip({ scale: 0.88, glowColor: 0x38bdf8 });
      chip.position.set(cx, 0.1, cz);
      this.group.add(chip);
    }
  }

  onRoundStart(roundIndex) {
    const levels = [
      // Round 1: Straight line (3 Forward steps)
      {
        name: 'First Program',
        cols: 4,
        rows: 3,
        start: { c: 0, r: 1, dir: 1 },
        goal: { c: 3, r: 1 },
        walls: [],
        gems: [[2, 1]],
        allowLoop: false,
        hint: 'Add 3 Forward commands, then press RUN!'
      },
      // Round 2: Turn Left to Goal!
      {
        name: 'Turn the Corner',
        cols: 4,
        rows: 3,
        start: { c: 0, r: 2, dir: 1 },
        goal: { c: 2, r: 0 },
        walls: [[1, 1], [0, 0]],
        gems: [[2, 2]],
        allowLoop: false,
        hint: 'Move Forward twice to the gem, Turn Left, then Forward twice!'
      },
      // Round 3: Around the Microchip!
      {
        name: 'Microchip Detour',
        cols: 4,
        rows: 4,
        start: { c: 0, r: 3, dir: 0 },
        goal: { c: 3, r: 1 },
        walls: [[1, 2], [2, 2]],
        gems: [[0, 1]],
        allowLoop: true,
        hint: 'Go Forward twice to grab the gem, Turn Right, then go Forward 3 times!'
      },
      // Round 4: Loop Staircase!
      {
        name: 'Loop Power',
        cols: 5,
        rows: 4,
        start: { c: 0, r: 3, dir: 1 },
        goal: { c: 4, r: 1 },
        walls: [[1, 2], [3, 2]],
        gems: [[2, 3], [2, 1]],
        allowLoop: true,
        hint: 'Use Loop ×2 Forward, Turn Left, Loop ×2 Forward, Turn Right, Loop ×2 Forward!'
      },
      // Round 5: Super Coder Challenge!
      {
        name: 'Circuit Bridge Run',
        cols: 5,
        rows: 4,
        start: { c: 0, r: 3, dir: 1 },
        goal: { c: 4, r: 3 },
        walls: [[2, 3], [2, 2]],
        gems: [[1, 1], [3, 1]],
        allowLoop: true,
        hint: 'Go around the center chips: Forward, Left, Loop ×2, Right, Loop ×2, Right, Loop ×2, Left, Forward!'
      }
    ];

    this.level = levels[roundIndex % levels.length];
    this.tileSize = this.level.cols >= 5 ? 1.46 : 1.65;
    this.program = [];
    this.running = false;
    this.execStepIndex = -1;
    this.wallSet = new Set(this.level.walls.map(([c, r]) => `${c},${r}`));
    this.gemMeshes = new Map();
    this.collectedGems = new Set();

    // Glowing PCB code arena board
    const bw = this.level.cols * this.tileSize + 0.6;
    const bh = this.level.rows * this.tileSize + 0.6;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(bw, 0.24, bh),
      new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.55 })
    );
    board.position.set(0, 0.2, 0.15);
    board.receiveShadow = true;
    this.roundGroup.add(board);

    const border = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.2, 0.16, bh + 0.2),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35 })
    );
    border.position.set(0, 0.13, 0.15);
    this.roundGroup.add(border);

    // Tiles
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const pos = this._gridToWorld(c, r);
        const isGoal = c === this.level.goal.c && r === this.level.goal.r;
        const isWall = this.wallSet.has(`${c},${r}`);
        const tileColor = isGoal ? 0x10b981 : (c + r) % 2 === 0 ? 0x0f766e : 0x115e59;
        const tile = new THREE.Mesh(
          new THREE.BoxGeometry(this.tileSize * 0.9, 0.08, this.tileSize * 0.9),
          new THREE.MeshStandardMaterial({
            color: tileColor,
            emissive: isGoal ? 0x059669 : 0x000000,
            emissiveIntensity: isGoal ? 0.5 : 0,
            roughness: 0.55
          })
        );
        tile.position.set(pos.x, 0.36, pos.z);
        tile.receiveShadow = true;
        this.roundGroup.add(tile);

        if (isWall) {
          const chip = MeshFactory.createMicrochip({ scale: this.tileSize * 0.48, glowColor: 0xf97316 });
          chip.position.set(pos.x, 0.4, pos.z);
          this.roundGroup.add(chip);
        }

        if (isGoal) {
          const portal = new THREE.Mesh(
            new THREE.TorusGeometry(this.tileSize * 0.32, 0.09, 10, 24),
            new THREE.MeshStandardMaterial({
              color: 0xfef08a,
              emissive: 0xf59e0b,
              emissiveIntensity: 0.85
            })
          );
          portal.rotation.x = Math.PI / 2;
          portal.position.set(pos.x, 0.46, pos.z);
          this.roundGroup.add(portal);
          this.goalPortal = portal;
        }
      }
    }

    // Energy Gems
    for (const [gc, gr] of this.level.gems) {
      const pos = this._gridToWorld(gc, gr);
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.7,
          roughness: 0.18,
          metalness: 0.35
        })
      );
      gem.position.set(pos.x, 0.95, pos.z);
      gem.castShadow = true;
      this.roundGroup.add(gem);
      this.gemMeshes.set(`${gc},${gr}`, gem);
    }

    // 3D Code-Bot + glowing next-tile arrow indicator
    this.bot = MeshFactory.createCodeBot({ scale: 0.82, accentColor: 0x38bdf8 });
    this.roundGroup.add(this.bot);

    this.dirArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.42, 3),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.8
      })
    );
    this.dirArrow.rotation.x = Math.PI / 2;
    this.roundGroup.add(this.dirArrow);

    this._resetBotToStart();
    this._refreshHUD(`Round ${roundIndex + 1}: ${this.level.name}! ${this.level.hint}`);
  }

  _gridToWorld(c, r) {
    const x = (c - (this.level.cols - 1) / 2) * this.tileSize;
    const z = (r - (this.level.rows - 1) / 2) * this.tileSize + 0.15;
    return { x, z };
  }

  _resetBotToStart() {
    this.botC = this.level.start.c;
    this.botR = this.level.start.r;
    this.botDir = this.level.start.dir;
    this.collectedGems.clear();
    for (const gem of this.gemMeshes.values()) {
      gem.visible = true;
    }
    const pos = this._gridToWorld(this.botC, this.botR);
    this.bot.position.set(pos.x, 0.42, pos.z);
    this.bot.rotation.y = DIR_YAW[this.botDir];
    this._syncDirArrow();
  }

  _syncDirArrow() {
    if (!this.dirArrow) return;
    const [dc, dr] = DIR_DELTAS[this.botDir];
    const pos = this._gridToWorld(this.botC, this.botR);
    this.dirArrow.position.set(
      pos.x + dc * this.tileSize * 0.56,
      0.56,
      pos.z + dr * this.tileSize * 0.56
    );
    this.dirArrow.rotation.set(Math.PI / 2, 0, -DIR_YAW[this.botDir]);
  }

  _addCommand(cmd) {
    if (this.running || this.locked) return;
    if (this.program.length >= 14) {
      this.ctx.hud.flashBanner('Program is full (14 blocks)! Press RUN or Undo!', 'hint');
      return;
    }
    this.ctx.audio.playClick();
    this.program.push(cmd);
    this._refreshHUD();
  }

  _runProgram() {
    if (this.running || this.locked) return;
    if (this.program.length === 0) {
      this.ctx.audio.speak('Add some code blocks first, then press Run!', { interrupt: true });
      this.ctx.hud.flashBanner('Tap ⬆️ Forward / ↩️ Left / ↪️ Right first!', 'hint');
      return;
    }
    this.running = true;
    this._resetBotToStart();

    // Expand loop blocks (`F2` -> two `F` micro-steps referencing same program index)
    const steps = [];
    this.program.forEach((cmd, idx) => {
      if (cmd === 'F2') {
        steps.push({ cmd: 'F', progIdx: idx });
        steps.push({ cmd: 'F', progIdx: idx });
      } else {
        steps.push({ cmd, progIdx: idx });
      }
    });

    this.ctx.audio.playClick();
    this._executeSteps(steps, 0);
  }

  _executeSteps(steps, idx) {
    if (this._disposed || !this.running) return;
    if (idx >= steps.length) {
      this.running = false;
      this.execStepIndex = -1;
      this._checkGoalAtEnd();
      return;
    }

    const step = steps[idx];
    this.execStepIndex = step.progIdx;
    this._refreshHUD();

    if (step.cmd === 'L' || step.cmd === 'R') {
      const startYaw = this.bot.rotation.y;
      const deltaYaw = step.cmd === 'L' ? Math.PI / 2 : -Math.PI / 2;
      this.botDir = step.cmd === 'L' ? (this.botDir + 3) % 4 : (this.botDir + 1) % 4;
      this.ctx.audio.playClick();
      this.ctx.engine.tween({
        duration: 0.24,
        onUpdate: (t) => {
          this.bot.rotation.y = startYaw + deltaYaw * (1 - Math.pow(1 - t, 3));
        },
        onComplete: () => {
          this.bot.rotation.y = DIR_YAW[this.botDir];
          this._syncDirArrow();
          this.wait(80, () => this._executeSteps(steps, idx + 1));
        }
      });
      return;
    }

    // Move Forward 1 tile
    const [dc, dr] = DIR_DELTAS[this.botDir];
    const nc = this.botC + dc;
    const nr = this.botR + dr;
    const outOfBounds = nc < 0 || nc >= this.level.cols || nr < 0 || nr >= this.level.rows;
    const hitWall = this.wallSet.has(`${nc},${nr}`);

    if (outOfBounds || hitWall) {
      this.running = false;
      this.execStepIndex = -1;
      this.ctx.engine.shake(0.24, 0.22);
      this.ctx.audio.playWrong();
      this.ctx.hud.flashBanner('🤖 Bonk! Code-Bot hit an obstacle! Adjust your code and try again!', 'hint');
      this.wait(600, () => {
        this._resetBotToStart();
        this._refreshHUD();
      });
      return;
    }

    const fromPos = this._gridToWorld(this.botC, this.botR);
    const toPos = this._gridToWorld(nc, nr);
    this.botC = nc;
    this.botR = nr;

    this.ctx.engine.tween({
      duration: 0.28,
      onUpdate: (t) => {
        const ease = 1 - Math.pow(1 - t, 2);
        this.bot.position.set(
          fromPos.x + (toPos.x - fromPos.x) * ease,
          0.42 + Math.sin(t * Math.PI) * 0.26,
          fromPos.z + (toPos.z - fromPos.z) * ease
        );
      },
      onComplete: () => {
        this.bot.position.set(toPos.x, 0.42, toPos.z);
        this._syncDirArrow();
        const gKey = `${nc},${nr}`;
        if (this.gemMeshes.has(gKey) && !this.collectedGems.has(gKey)) {
          this.collectedGems.add(gKey);
          const gem = this.gemMeshes.get(gKey);
          gem.visible = false;
          this.ctx.audio.playSuccess();
          this.ctx.fx.burstStars(new THREE.Vector3(toPos.x, 0.9, toPos.z), 14);
        }
        // Check early win if landed on Goal with all gems!
        if (nc === this.level.goal.c && nr === this.level.goal.r && this.collectedGems.size === this.level.gems.length) {
          this.running = false;
          this.execStepIndex = -1;
          this._celebrateRoundWin();
          return;
        }
        this.wait(80, () => this._executeSteps(steps, idx + 1));
      }
    });
  }

  _checkGoalAtEnd() {
    const atGoal = this.botC === this.level.goal.c && this.botR === this.level.goal.r;
    const allGems = this.collectedGems.size === this.level.gems.length;
    if (atGoal && allGems) {
      this._celebrateRoundWin();
      return;
    }
    this.ctx.audio.playWrong();
    if (atGoal && !allGems) {
      this.ctx.hud.flashBanner('⚡ Almost! Grab the golden Energy Gem on the way!', 'hint');
    } else {
      this.ctx.hud.flashBanner('🤖 Almost there! Add or tweak your code blocks and press RUN!', 'hint');
    }
    this.wait(650, () => {
      this._resetBotToStart();
      this._refreshHUD();
    });
  }

  _celebrateRoundWin() {
    const pos = this._gridToWorld(this.level.goal.c, this.level.goal.r);
    this.winRound({
      spokenPraise: `Awesome coding! Code-Bot finished ${this.level.name}!`,
      bannerText: `🤖 Success! Code-Bot completed ${this.level.name}!`,
      burstPos: new THREE.Vector3(pos.x, 1.2, pos.z)
    });
  }

  _refreshHUD(spoken = null) {
    const codeDisplay = this.program.length
      ? this.program
          .map((c, i) => {
            const sym = CMD_META[c]?.icon || c;
            return i === this.execStepIndex ? `【${sym}】` : sym;
          })
          .join(' ')
      : '(empty — tap commands below!)';

    this.ctx.hud.setPrompt({
      display: `🤖 ${this.level.name} • Code: ${codeDisplay}`,
      spoken
    });

    const choices = [
      {
        label: '⬆️ Forward',
        color: '#0284c7',
        onClick: () => this._addCommand('F')
      },
      {
        label: '↩️ Left',
        color: '#7c3aed',
        onClick: () => this._addCommand('L')
      },
      {
        label: '↪️ Right',
        color: '#9333ea',
        onClick: () => this._addCommand('R')
      }
    ];
    if (this.level.allowLoop) {
      choices.push({
        label: '🔁 2× Fwd',
        color: '#0d9488',
        onClick: () => this._addCommand('F2')
      });
    }
    choices.push(
      {
        label: '▶️ RUN',
        color: '#16a34a',
        onClick: () => this._runProgram()
      },
      {
        label: '⌫ Undo',
        color: '#d97706',
        onClick: () => {
          if (this.running || !this.program.length) return;
          this.ctx.audio.playClick();
          this.program.pop();
          this._refreshHUD();
        }
      },
      {
        label: '🗑️ Clear',
        color: '#475569',
        onClick: () => {
          if (this.running) return;
          this.ctx.audio.playClick();
          this.program = [];
          this._resetBotToStart();
          this._refreshHUD();
        }
      }
    );
    this.ctx.hud.setChoices(choices);
  }

  onUpdate(dt, elapsed) {
    for (const gem of this.gemMeshes.values()) {
      if (gem.visible) {
        gem.rotation.y = elapsed * 2.2;
        gem.position.y = 0.95 + Math.sin(elapsed * 3.2) * 0.12;
      }
    }
    if (this.goalPortal) {
      this.goalPortal.rotation.z = elapsed * 1.4;
      const sc = 1 + Math.sin(elapsed * 3.5) * 0.06;
      this.goalPortal.scale.setScalar(sc);
    }
    if (this.dirArrow && !this.running) {
      this.dirArrow.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.1);
    }
  }
}
