import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

// Directions: 0 = N (-r), 1 = E (+c), 2 = S (+r), 3 = W (-c)
const DIRS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0]
];

const BASE_PORTS = {
  straight: [1, 3],
  corner: [1, 2],
  tee: [0, 1, 2],
  cross: [0, 1, 2, 3],
  switch: [1, 3]
};

function getTilePorts(cell) {
  if (!cell) return [];
  if (cell.type === 'battery') return cell.ports || [1];
  if (cell.type === 'led') return [0, 1, 2, 3];
  if (cell.type === 'switch') return cell.on ? (BASE_PORTS.switch.map((d) => (d + (cell.rot || 0)) % 4)) : [];
  if (cell.type === 'chip') return [];
  const base = BASE_PORTS[cell.type];
  if (!base) return [];
  const r = ((cell.rot || 0) % 4 + 4) % 4;
  return base.map((d) => (d + r) % 4);
}

/**
 * Circuit Board & Programming Isle — Game 1: Circuit Board Lab!
 * Tap rotatable 3D copper traces & power switches on an emerald PCB to route electricity
 * from the Battery to light up every glowing LED bulb!
 */
export class CircuitWireBuilderGame extends MiniGame {
  static meta = {
    id: 'circuit-wire-builder',
    title: 'Circuit Board Lab',
    subtitle: 'Rotate golden copper traces & flip switches on a 3D PCB to light the LEDs!',
    category: 'physics',
    skills: ['circuits', 'logic', 'spatial-reasoning', 'engineering'],
    themes: ['circuit', 'coding', 'puzzles'],
    icon: '⚡',
    color: '#10b981',
    rounds: 5,
    sticker: {
      id: 'sticker-circuit-engineer',
      name: 'Circuit Board Engineer',
      emoji: '⚡'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 8.8, 9.2),
      lookAt: new THREE.Vector3(0, 0.35, 0.2)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x051b26,
      skyHorizon: 0x0d4f4f,
      fogColor: 0x0a3d3f,
      sunStrength: 0.35,
      auroraColor: 0x34d399,
      auroraStrength: 0.35,
      starOpacity: 0.45,
      weather: 'none',
      weatherIntensity: 0
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.8,
      topColor: 0x064e3b,
      rimColor: 0xd97706
    });
    this.group.add(stage);

    // Decorative corner microchips & LEDs framing the PCB workspace
    for (const [cx, cz] of [[-6.2, -4.4], [6.2, -4.4]]) {
      const chip = MeshFactory.createMicrochip({ scale: 0.9, glowColor: 0x34d399 });
      chip.position.set(cx, 0.1, cz);
      this.group.add(chip);
    }
    this._decorLeds = [];
    for (const [lx, lz, col] of [[-6.8, 2.2, 0x38bdf8], [6.8, 2.2, 0xfbbf24]]) {
      const led = MeshFactory.createCircuitLED({ color: col, lit: true, scale: 1.15 });
      led.position.set(lx, 0.1, lz);
      this.group.add(led);
      this._decorLeds.push(led);
    }
  }

  onRoundStart(roundIndex) {
    const puzzles = [
      // Round 1: Simple Battery -> Corner -> Straight -> LED (3x3)
      {
        name: 'First LED Circuit',
        cols: 3,
        rows: 3,
        hint: 'Tap the copper wires to connect the Battery to the glowing LED!',
        cells: [
          { c: 0, r: 2, type: 'battery', ports: [0] },
          { c: 0, r: 1, type: 'corner', rot: 2 },
          { c: 1, r: 1, type: 'straight', rot: 1 },
          { c: 2, r: 1, type: 'led', color: 0x22d3ee },
          { c: 1, r: 0, type: 'chip' }
        ]
      },
      // Round 2: Route Around the Microchip (4x3)
      {
        name: 'Microchip Bypass',
        cols: 4,
        rows: 3,
        hint: 'Route the golden trace UP and around the CPU chip!',
        cells: [
          { c: 0, r: 1, type: 'battery', ports: [0] },
          { c: 1, r: 1, type: 'chip' },
          { c: 0, r: 0, type: 'corner', rot: 1 },
          { c: 1, r: 0, type: 'straight', rot: 1 },
          { c: 2, r: 0, type: 'corner', rot: 3 },
          { c: 2, r: 1, type: 'corner', rot: 0 },
          { c: 3, r: 1, type: 'led', color: 0x34d399 }
        ]
      },
      // Round 3: Split Power to Two LEDs! (4x3)
      {
        name: 'Twin LED Splitter',
        cols: 4,
        rows: 3,
        hint: 'Use the T-junction trace to power BOTH LED bulbs!',
        cells: [
          { c: 0, r: 1, type: 'battery', ports: [1] },
          { c: 1, r: 1, type: 'straight', rot: 1 },
          { c: 2, r: 1, type: 'tee', rot: 0 },
          { c: 2, r: 0, type: 'corner', rot: 2 },
          { c: 3, r: 0, type: 'led', color: 0x22d3ee },
          { c: 2, r: 2, type: 'corner', rot: 1 },
          { c: 3, r: 2, type: 'led', color: 0xfbbf24 }
        ]
      },
      // Round 4: Flip the Power Switch + Route! (4x4)
      {
        name: 'Power Switch Lab',
        cols: 4,
        rows: 4,
        hint: 'Tap the Red Switch to turn it ON, then connect the traces!',
        cells: [
          { c: 0, r: 2, type: 'battery', ports: [1] },
          { c: 1, r: 2, type: 'switch', rot: 0, on: false },
          { c: 2, r: 2, type: 'corner', rot: 0 },
          { c: 2, r: 1, type: 'straight', rot: 0 },
          { c: 2, r: 0, type: 'corner', rot: 2 },
          { c: 3, r: 0, type: 'led', color: 0x4ade80 },
          { c: 1, r: 0, type: 'chip' }
        ]
      },
      // Round 5: Super Dual-LED Switchboard (4x4)
      {
        name: 'Super PCB Master',
        cols: 4,
        rows: 4,
        hint: 'Flip the Switch ON and split power to light BOTH LEDs!',
        cells: [
          { c: 0, r: 1, type: 'battery', ports: [1] },
          { c: 1, r: 1, type: 'switch', rot: 0, on: false },
          { c: 2, r: 1, type: 'tee', rot: 1 },
          { c: 2, r: 0, type: 'corner', rot: 1 },
          { c: 3, r: 0, type: 'led', color: 0xf472b6 },
          { c: 2, r: 2, type: 'straight', rot: 0 },
          { c: 2, r: 3, type: 'corner', rot: 1 },
          { c: 3, r: 3, type: 'led', color: 0x38bdf8 },
          { c: 1, r: 2, type: 'chip' }
        ]
      }
    ];

    this.puzzle = puzzles[roundIndex % puzzles.length];
    this.solved = false;
    this.tileSize = this.puzzle.rows >= 4 ? 1.52 : 1.72;
    this.grid = new Map();
    this.cellMeshes = [];
    this.pulseNodes = [];

    // PCB fiberglass board base
    const bw = this.puzzle.cols * this.tileSize + 0.7;
    const bh = this.puzzle.rows * this.tileSize + 0.7;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(bw, 0.28, bh),
      new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.55, metalness: 0.12 })
    );
    board.position.set(0, 0.22, 0.1);
    board.receiveShadow = true;
    this.roundGroup.add(board);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.22, 0.18, bh + 0.22),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.65 })
    );
    frame.position.set(0, 0.15, 0.1);
    this.roundGroup.add(frame);

    const cellMap = new Map();
    for (const def of this.puzzle.cells) {
      cellMap.set(`${def.c},${def.r}`, { ...def, powered: false });
    }

    for (let r = 0; r < this.puzzle.rows; r++) {
      for (let c = 0; c < this.puzzle.cols; c++) {
        const key = `${c},${r}`;
        const pos = this._gridToWorld(c, r);
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(this.tileSize * 0.9, 0.08, this.tileSize * 0.9),
          new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.65 })
        );
        pad.position.set(pos.x, 0.4, pos.z);
        pad.receiveShadow = true;
        this.roundGroup.add(pad);

        // Decorative gold corner solder dots on empty PCB cells
        const cell = cellMap.get(key);
        if (!cell) continue;
        this.grid.set(key, cell);
        this._buildCellMesh(cell, pos);
      }
    }

    this._evaluateCircuit(false);
    this._refreshHUD(`Round ${roundIndex + 1}: ${this.puzzle.name}! ${this.puzzle.hint}`);
  }

  _gridToWorld(c, r) {
    const x = (c - (this.puzzle.cols - 1) / 2) * this.tileSize;
    const z = (r - (this.puzzle.rows - 1) / 2) * this.tileSize + 0.1;
    return { x, z };
  }

  _buildCellMesh(cell, pos) {
    const root = new THREE.Group();
    root.position.set(pos.x, 0.44, pos.z);
    this.roundGroup.add(root);
    cell.root = root;
    const s = this.tileSize;

    if (cell.type === 'battery') {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(s * 0.64, 0.72, s * 0.64),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.35 })
      );
      body.position.y = 0.36;
      body.castShadow = true;
      root.add(body);

      const band = new THREE.Mesh(
        new THREE.BoxGeometry(s * 0.67, 0.24, s * 0.67),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.75,
          roughness: 0.25
        })
      );
      band.position.y = 0.48;
      root.add(band);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(s * 0.16, s * 0.16, 0.14, 12),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.2 })
      );
      cap.position.y = 0.78;
      root.add(cap);

      // Output copper leads
      const leadMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.85
      });
      for (const d of getTilePorts(cell)) {
        const [dc, dr] = DIRS[d];
        const seg = new THREE.Mesh(
          new THREE.BoxGeometry(dc !== 0 ? s * 0.5 : s * 0.18, 0.12, dr !== 0 ? s * 0.5 : s * 0.18),
          leadMat
        );
        seg.position.set(dc * s * 0.25, 0.08, dr * s * 0.25);
        root.add(seg);
      }
      return;
    }

    if (cell.type === 'led') {
      const led = MeshFactory.createCircuitLED({ color: cell.color || 0x22d3ee, lit: false, scale: s * 0.8 });
      led.position.y = 0.04;
      root.add(led);
      cell.ledMesh = led;
      return;
    }

    if (cell.type === 'chip') {
      const chip = MeshFactory.createMicrochip({ scale: s * 0.46, glowColor: 0x38bdf8 });
      chip.position.y = 0.02;
      root.add(chip);
      return;
    }

    // Rotatable copper wire tile OR clickable toggle switch!
    const tileMat = new THREE.MeshStandardMaterial({
      color: cell.type === 'switch' ? 0x1e293b : 0x0f766e,
      roughness: 0.45,
      metalness: 0.2
    });
    const baseTile = new THREE.Mesh(new THREE.BoxGeometry(s * 0.84, 0.12, s * 0.84), tileMat);
    baseTile.position.y = 0.06;
    baseTile.castShadow = true;
    root.add(baseTile);

    const traceMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.3,
      metalness: 0.72
    });
    cell.traceMat = traceMat;

    const rotGroup = new THREE.Group();
    rotGroup.position.y = 0.12;
    root.add(rotGroup);
    cell.rotGroup = rotGroup;

    // Central solder hub
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.15, s * 0.17, 0.12, 12), traceMat);
    hub.position.y = 0.05;
    rotGroup.add(hub);

    // Draw base port arms (at rot=0)
    const baseDirs = BASE_PORTS[cell.type] || [];
    for (const d of baseDirs) {
      const [dc, dr] = DIRS[d];
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(dc !== 0 ? s * 0.48 : s * 0.18, 0.1, dr !== 0 ? s * 0.48 : s * 0.18),
        traceMat
      );
      arm.position.set(dc * s * 0.24, 0.05, dr * s * 0.24);
      rotGroup.add(arm);
    }

    if (cell.type === 'switch') {
      const leverPivot = new THREE.Group();
      leverPivot.position.y = 0.12;
      const knobMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0x991b1b,
        emissiveIntensity: 0.4,
        roughness: 0.3
      });
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.44, 10), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.2 }));
      stick.position.y = 0.22;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), knobMat);
      knob.position.y = 0.46;
      leverPivot.add(stick, knob);
      rotGroup.add(leverPivot);
      cell.leverPivot = leverPivot;
      cell.knobMat = knobMat;
      this._syncSwitchVisual(cell);
    }

    rotGroup.rotation.y = -(cell.rot || 0) * (Math.PI / 2);

    this.makeClickable(root, () => this._onTileClick(cell), { hoverScale: 1.08 });
  }

  _syncSwitchVisual(cell) {
    if (!cell.leverPivot || !cell.knobMat) return;
    cell.leverPivot.rotation.z = cell.on ? -0.52 : 0.52;
    cell.knobMat.color.setHex(cell.on ? 0x22c55e : 0xef4444);
    cell.knobMat.emissive.setHex(cell.on ? 0x16a34a : 0x991b1b);
    cell.knobMat.emissiveIntensity = cell.on ? 0.85 : 0.45;
  }

  _onTileClick(cell) {
    if (this.solved) return;
    this.ctx.audio.playClick();

    if (cell.type === 'switch') {
      cell.on = !cell.on;
      this._syncSwitchVisual(cell);
      this.ctx.fx.burstStars(cell.root.position.clone().add(new THREE.Vector3(0, 0.45, 0)), 8);
    } else {
      cell.rot = ((cell.rot || 0) + 1) % 4;
      const startY = cell.rotGroup.rotation.y;
      const targetY = -cell.rot * (Math.PI / 2);
      const delta = -Math.PI / 2;
      this.ctx.engine.tween({
        duration: 0.16,
        onUpdate: (t) => {
          const ease = 1 - Math.pow(1 - t, 3);
          cell.rotGroup.rotation.y = startY + delta * ease;
        },
        onComplete: () => {
          cell.rotGroup.rotation.y = targetY;
        }
      });
    }

    this._evaluateCircuit(true);
    this._refreshHUD();
  }

  _evaluateCircuit(triggerWin) {
    // Reset all powered states
    for (const cell of this.grid.values()) {
      cell.powered = false;
    }

    // BFS from every battery cell
    const queue = [];
    for (const cell of this.grid.values()) {
      if (cell.type === 'battery') {
        cell.powered = true;
        queue.push(cell);
      }
    }

    while (queue.length > 0) {
      const cur = queue.shift();
      const ports = getTilePorts(cur);
      for (const d of ports) {
        const [dc, dr] = DIRS[d];
        const nc = cur.c + dc;
        const nr = cur.r + dr;
        const nb = this.grid.get(`${nc},${nr}`);
        if (!nb || nb.powered) continue;
        const opp = (d + 2) % 4;
        const nbPorts = getTilePorts(nb);
        if (nbPorts.includes(opp)) {
          nb.powered = true;
          queue.push(nb);
        }
      }
    }

    // Update glowing trace & LED visuals
    let totalLeds = 0;
    let litLeds = 0;
    for (const cell of this.grid.values()) {
      if (cell.traceMat) {
        if (cell.powered) {
          cell.traceMat.color.setHex(0xfef08a);
          cell.traceMat.emissive.setHex(0xf59e0b);
          cell.traceMat.emissiveIntensity = 0.92;
        } else {
          cell.traceMat.color.setHex(0xb45309);
          cell.traceMat.emissive.setHex(0x000000);
          cell.traceMat.emissiveIntensity = 0;
        }
      }
      if (cell.type === 'led') {
        totalLeds += 1;
        if (cell.powered) litLeds += 1;
        if (cell.ledMesh?.userData?.bulbMat) {
          const bm = cell.ledMesh.userData.bulbMat;
          const col = cell.ledMesh.userData.ledColor || 0x22d3ee;
          bm.color.setHex(cell.powered ? col : 0x475569);
          bm.emissive.setHex(cell.powered ? col : 0x000000);
          bm.emissiveIntensity = cell.powered ? 1.15 : 0;
        }
      }
    }

    this._litLeds = litLeds;
    this._totalLeds = totalLeds;

    if (triggerWin && totalLeds > 0 && litLeds === totalLeds && !this.solved) {
      this.solved = true;
      for (const cell of this.grid.values()) {
        if (cell.type === 'led' && cell.root) {
          this.ctx.fx.burstStars(cell.root.position.clone().add(new THREE.Vector3(0, 0.7, 0)), 14);
        }
      }
      this.winRound({
        spokenPraise: `Circuit complete! ${this.puzzle.name} powered up!`,
        bannerText: `⚡ Circuit Complete! All ${totalLeds} LED${totalLeds > 1 ? 's' : ''} glowing!`,
        burstPos: new THREE.Vector3(0, 1.5, 0)
      });
    }
  }

  _refreshHUD(spoken = null) {
    this.ctx.hud.setPrompt({
      display: `⚡ ${this.puzzle.name}: Light ${this._litLeds}/${this._totalLeds} LED${this._totalLeds > 1 ? 's' : ''} — Tap wires & switches!`,
      spoken
    });
    this.ctx.hud.setChoices([
      {
        label: '💡 Hint',
        color: '#0d9488',
        onClick: () => {
          this.ctx.audio.speak(this.puzzle.hint, { interrupt: true });
          this.ctx.hud.flashBanner(`💡 ${this.puzzle.hint}`, 'hint');
        }
      },
      {
        label: '🔄 Reset Board',
        color: '#475569',
        onClick: () => {
          this.ctx.audio.playClick();
          this._startCurrentRound();
        }
      }
    ]);
  }

  onUpdate(dt, elapsed) {
    if (this._decorLeds) {
      this._decorLeds.forEach((led, idx) => {
        if (led.userData?.bulbMat) {
          led.userData.bulbMat.emissiveIntensity = 0.7 + Math.sin(elapsed * 3.5 + idx * 2) * 0.25;
        }
      });
    }
  }
}
