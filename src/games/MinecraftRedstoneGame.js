import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

const NEIGHBORS = [
  [0, -1], // 0: N
  [1, 0],  // 1: E
  [0, 1],  // 2: S
  [-1, 0]  // 3: W
];

/**
 * Minecraft Town — Game 3: Minecraft Redstone Lab!
 * Authentic 3D voxel Redstone puzzles: flip Levers, lay glowing Redstone Dust,
 * boost fading signals with Redstone Repeaters, and trigger AND Gates to power Redstone Lamps!
 */
export class MinecraftRedstoneGame extends MiniGame {
  static meta = {
    id: 'minecraft-redstone-lab',
    title: 'Minecraft Redstone Lab',
    subtitle: 'Flip levers, lay glowing Redstone dust, place repeaters & light the Redstone Lamps!',
    category: 'physics',
    skills: ['circuits', 'logic', 'engineering', 'building'],
    themes: ['minecraft', 'voxel', 'redstone', 'circuit'],
    icon: '🔴',
    color: '#dc2626',
    rounds: 5,
    sticker: {
      id: 'sticker-redstone-master',
      name: 'Redstone Engineer',
      emoji: '🔴'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 8.8, 9.8),
      lookAt: new THREE.Vector3(0, 0.35, 0.15)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x2563eb,
      skyHorizon: 0x93c5fd,
      fogColor: 0x7dd3fc,
      sunStrength: 0.85,
      auroraStrength: 0,
      starOpacity: 0,
      weather: 'none',
      weatherIntensity: 0
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.8,
      topColor: 0x22c55e,
      rimColor: 0x78350f
    });
    this.group.add(stage);

    for (const [tx, tz] of [[-7.0, -4.1], [7.0, -4.1]]) {
      const tree = MeshFactory.createVoxelTree({ scale: 0.8 });
      tree.position.set(tx, 0.1, tz);
      this.group.add(tree);
    }
    for (const [ox, oz] of [[-6.8, 2.5], [6.8, 2.5]]) {
      const ore = MeshFactory.createVoxelBlock('redstone_ore', { size: 0.9 });
      ore.position.set(ox, 0.55, oz);
      this.group.add(ore);
    }
  }

  onRoundStart(roundIndex) {
    const puzzles = [
      // Round 1: Flip lever & lay Redstone Dust to light the Lamp!
      {
        name: 'First Redstone Lamp',
        cols: 5,
        rows: 3,
        sourcePower: 7,
        allowRepeater: false,
        hint: 'Flip the Lever ON and tap the 2 marked grass blocks to lay Redstone Dust!',
        cells: [
          { c: 0, r: 1, type: 'lever', on: false },
          { c: 1, r: 1, type: 'dust', fixed: true },
          { c: 2, r: 1, type: 'slot' },
          { c: 3, r: 1, type: 'slot' },
          { c: 4, r: 1, type: 'lamp' }
        ]
      },
      // Round 2: Branch Redstone Dust to power BOTH Lamps!
      {
        name: 'Twin Lamp Split',
        cols: 5,
        rows: 3,
        sourcePower: 8,
        allowRepeater: false,
        hint: 'Lay Redstone Dust on the 3 marked blocks to split power to BOTH Redstone Lamps!',
        cells: [
          { c: 0, r: 1, type: 'torch' },
          { c: 1, r: 1, type: 'dust', fixed: true },
          { c: 2, r: 1, type: 'slot' },
          { c: 2, r: 0, type: 'slot' },
          { c: 3, r: 0, type: 'dust', fixed: true },
          { c: 4, r: 0, type: 'lamp' },
          { c: 2, r: 2, type: 'slot' },
          { c: 3, r: 2, type: 'dust', fixed: true },
          { c: 4, r: 2, type: 'lamp' },
          { c: 3, r: 1, type: 'stone' }
        ]
      },
      // Round 3: Authentic Redstone Signal Decay + Repeater Boost!
      {
        name: 'Redstone Repeater Boost',
        cols: 6,
        rows: 3,
        sourcePower: 3,
        allowRepeater: true,
        defaultTool: 'repeater',
        hint: 'The Redstone signal faded! Select ⏩ Repeater and tap the glowing middle slot to boost it!',
        cells: [
          { c: 0, r: 1, type: 'lever', on: true },
          { c: 1, r: 1, type: 'dust', fixed: true },
          { c: 2, r: 1, type: 'dust', fixed: true },
          { c: 3, r: 1, type: 'slot', suggestRepeater: true },
          { c: 4, r: 1, type: 'dust', fixed: true },
          { c: 5, r: 1, type: 'lamp' }
        ]
      },
      // Round 4: Twin Lever AND Gate!
      {
        name: 'Redstone AND Gate',
        cols: 5,
        rows: 3,
        sourcePower: 7,
        allowRepeater: false,
        hint: 'Flip BOTH Levers ON and lay dust to feed BOTH sides of the AND Gate!',
        cells: [
          { c: 0, r: 0, type: 'lever', on: false },
          { c: 1, r: 0, type: 'dust', fixed: true },
          { c: 2, r: 0, type: 'slot' },
          { c: 0, r: 2, type: 'lever', on: false },
          { c: 1, r: 2, type: 'dust', fixed: true },
          { c: 2, r: 2, type: 'slot' },
          { c: 2, r: 1, type: 'and_gate' },
          { c: 3, r: 1, type: 'dust', fixed: true },
          { c: 4, r: 1, type: 'lamp' }
        ]
      },
      // Round 5: Diamond Vault — AND Gate + Repeater Boost + 3 Lamps!
      {
        name: 'Diamond Vault Circuit',
        cols: 6,
        rows: 3,
        sourcePower: 2,
        allowRepeater: true,
        defaultTool: 'dust',
        hint: 'Flip BOTH Levers ON, connect them with Dust, and place a ⏩ Repeater in the boost slot!',
        cells: [
          { c: 0, r: 0, type: 'lever', on: false },
          { c: 1, r: 0, type: 'slot' },
          { c: 0, r: 2, type: 'lever', on: false },
          { c: 1, r: 2, type: 'slot' },
          { c: 1, r: 1, type: 'and_gate' },
          { c: 2, r: 1, type: 'dust', fixed: true },
          { c: 3, r: 1, type: 'slot', suggestRepeater: true },
          { c: 4, r: 1, type: 'dust', fixed: true },
          { c: 4, r: 0, type: 'lamp' },
          { c: 5, r: 1, type: 'lamp' },
          { c: 4, r: 2, type: 'lamp' }
        ]
      }
    ];

    this.puzzle = puzzles[roundIndex % puzzles.length];
    this.solved = false;
    this.selectedTool = this.puzzle.defaultTool || 'dust';
    this.tileSize = this.puzzle.cols >= 6 ? 1.38 : 1.56;
    this.grid = new Map();
    this._sparkParticles = [];

    // Minecraft cobblestone & dirt circuit slab
    const bw = this.puzzle.cols * this.tileSize + 0.65;
    const bh = this.puzzle.rows * this.tileSize + 0.65;
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(bw, 0.34, bh),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 })
    );
    base.position.set(0, 0.22, 0.15);
    base.receiveShadow = true;
    this.roundGroup.add(base);

    const defMap = new Map();
    for (const d of this.puzzle.cells) {
      defMap.set(`${d.c},${d.r}`, { ...d, placed: null, power: 0 });
    }

    for (let r = 0; r < this.puzzle.rows; r++) {
      for (let c = 0; c < this.puzzle.cols; c++) {
        const key = `${c},${r}`;
        const pos = this._gridToWorld(c, r);
        const cell = defMap.get(key);

        const isSlot = cell && cell.type === 'slot';
        const padMat = new THREE.MeshStandardMaterial({
          color: isSlot
            ? cell.suggestRepeater
              ? 0xf59e0b
              : 0x4ade80
            : (c + r) % 2 === 0
            ? 0x475569
            : 0x334155,
          emissive: isSlot ? (cell.suggestRepeater ? 0xd97706 : 0x16a34a) : 0x000000,
          emissiveIntensity: isSlot ? 0.32 : 0,
          roughness: 0.72
        });
        const pad = new THREE.Mesh(new THREE.BoxGeometry(this.tileSize * 0.92, 0.1, this.tileSize * 0.92), padMat);
        pad.position.set(pos.x, 0.44, pos.z);
        pad.receiveShadow = true;
        this.roundGroup.add(pad);

        if (!cell) continue;
        cell.padMat = padMat;
        this.grid.set(key, cell);
        this._buildCellVisual(cell, pos);
      }
    }

    this._simulateRedstone(false);
    this._refreshHUD(`Round ${roundIndex + 1}: ${this.puzzle.name}! ${this.puzzle.hint}`);
  }

  _gridToWorld(c, r) {
    const x = (c - (this.puzzle.cols - 1) / 2) * this.tileSize;
    const z = (r - (this.puzzle.rows - 1) / 2) * this.tileSize + 0.15;
    return { x, z };
  }

  _buildDustMesh(s) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x5c1111,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.55
    });
    const center = new THREE.Mesh(new THREE.BoxGeometry(s * 0.28, 0.08, s * 0.28), mat);
    center.position.y = 0.05;
    g.add(center);

    const arms = [];
    for (let d = 0; d < 4; d++) {
      const [dc, dr] = NEIGHBORS[d];
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(dc !== 0 ? s * 0.44 : s * 0.2, 0.075, dr !== 0 ? s * 0.44 : s * 0.2),
        mat
      );
      arm.position.set(dc * s * 0.26, 0.048, dr * s * 0.26);
      arm.visible = false;
      g.add(arm);
      arms.push(arm);
    }
    g.userData = { mat, arms };
    return g;
  }

  _buildCellVisual(cell, pos) {
    const root = new THREE.Group();
    root.position.set(pos.x, 0.49, pos.z);
    this.roundGroup.add(root);
    cell.root = root;
    const s = this.tileSize;

    if (cell.type === 'lever') {
      const lever = MeshFactory.createRedstoneLever({ scale: s * 0.72, on: Boolean(cell.on) });
      root.add(lever);
      cell.leverMesh = lever;
      this.makeClickable(
        root,
        () => {
          if (this.solved) return;
          cell.on = !cell.on;
          this.ctx.audio.playClick();
          const { pivot, knobMat } = lever.userData;
          pivot.rotation.x = cell.on ? 0.55 : -0.55;
          knobMat.color.setHex(cell.on ? 0xef4444 : 0x94a3b8);
          knobMat.emissive.setHex(cell.on ? 0xdc2626 : 0x000000);
          knobMat.emissiveIntensity = cell.on ? 0.95 : 0;
          this.ctx.fx.burstStars(root.position.clone().add(new THREE.Vector3(0, 0.5, 0)), 8);
          this._simulateRedstone(true);
          this._refreshHUD();
        },
        { hoverScale: 1.1 }
      );
      return;
    }

    if (cell.type === 'torch') {
      const torch = MeshFactory.createRedstoneTorch({ scale: s * 0.72, lit: true });
      root.add(torch);
      cell.torchMesh = torch;
      return;
    }

    if (cell.type === 'lamp') {
      const lamp = MeshFactory.createRedstoneLamp({ scale: s * 0.78, lit: false });
      root.add(lamp);
      cell.lampMesh = lamp;
      return;
    }

    if (cell.type === 'stone') {
      const blk = MeshFactory.createVoxelBlock('stone', { size: s * 0.76 });
      blk.position.y = s * 0.38;
      root.add(blk);
      return;
    }

    if (cell.type === 'and_gate') {
      const gateTile = MeshFactory.createBlockTile('AND', {
        width: s * 0.82,
        height: 0.36,
        depth: s * 0.82,
        color: 0x334155,
        bg: '#1e293b',
        fg: '#fef08a',
        border: '#ef4444',
        castShadow: true
      });
      gateTile.position.y = 0.18;
      root.add(gateTile);

      // Twin input status bulbs (North & South) + Output East bulb!
      const makeInd = (ix, iz) => {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.24, 0.18),
          new THREE.MeshStandardMaterial({ color: 0x6b1d1d, emissive: 0x000000, emissiveIntensity: 0 })
        );
        m.position.set(ix, 0.44, iz);
        root.add(m);
        return m.material;
      };
      cell.andInN = makeInd(0, -s * 0.26);
      cell.andInS = makeInd(0, s * 0.26);
      cell.andOutE = makeInd(s * 0.28, 0);
      return;
    }

    if (cell.type === 'dust') {
      const dust = this._buildDustMesh(s);
      root.add(dust);
      cell.dustMesh = dust;
      return;
    }

    if (cell.type === 'slot') {
      // Interactive socket: tap to place/remove Redstone Dust or Redstone Repeater!
      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(s * 0.9, 0.35, s * 0.9),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBox.position.y = 0.16;
      root.add(hitBox);

      const dustMesh = this._buildDustMesh(s);
      dustMesh.visible = false;
      root.add(dustMesh);
      cell.dustMesh = dustMesh;

      const repMesh = MeshFactory.createRedstoneRepeater({ scale: s * 0.72, powered: false });
      // Point East (+X): local +Z rotated by +PI/2 around Y points along +X!
      repMesh.rotation.y = Math.PI / 2;
      repMesh.visible = false;
      root.add(repMesh);
      cell.repeaterMesh = repMesh;

      // Subtle floating plus / boost marker when empty
      const markerMat = new THREE.MeshStandardMaterial({
        color: cell.suggestRepeater ? 0xfde047 : 0x86efac,
        emissive: cell.suggestRepeater ? 0xf59e0b : 0x22c55e,
        emissiveIntensity: 0.65
      });
      const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), markerMat);
      marker.position.y = 0.38;
      root.add(marker);
      cell.emptyMarker = marker;

      this.makeClickable(root, () => this._onSlotClick(cell), { hoverScale: 1.08 });
    }
  }

  _onSlotClick(cell) {
    if (this.solved) return;
    this.ctx.audio.playClick();

    const want = this.puzzle.allowRepeater ? this.selectedTool : 'dust';
    if (cell.placed === want) {
      cell.placed = null;
    } else {
      cell.placed = want;
    }

    cell.dustMesh.visible = cell.placed === 'dust';
    cell.repeaterMesh.visible = cell.placed === 'repeater';
    if (cell.emptyMarker) cell.emptyMarker.visible = cell.placed === null;

    this.ctx.fx.burstStars(cell.root.position.clone().add(new THREE.Vector3(0, 0.3, 0)), 8);

    this._simulateRedstone(true);
    this._refreshHUD();
  }

  _isDustConductive(cell) {
    if (!cell) return false;
    return cell.type === 'dust' || (cell.type === 'slot' && cell.placed === 'dust');
  }

  _isConnectableNeighbor(cell) {
    if (!cell) return false;
    if (cell.type === 'stone') return false;
    if (cell.type === 'slot') return cell.placed !== null;
    return true;
  }

  _simulateRedstone(triggerWin) {
    const srcP = this.puzzle.sourcePower || 7;
    for (const cell of this.grid.values()) {
      cell.power = 0;
      cell.andActive = false;
    }

    // Iterative fixed-point propagation (handles repeaters & AND gates cleanly!)
    for (let iter = 0; iter < 12; iter++) {
      // 1. Direct sources (Torches & ON Levers)
      for (const cell of this.grid.values()) {
        if (cell.type === 'torch' || (cell.type === 'lever' && cell.on)) {
          if (srcP > cell.power) cell.power = srcP;
        }
      }

      // 2. AND gates: check North (0,-1) & South (0,+1) inputs -> output to East (+1, 0)
      for (const cell of this.grid.values()) {
        if (cell.type === 'and_gate') {
          const nCell = this.grid.get(`${cell.c},${cell.r - 1}`);
          const sCell = this.grid.get(`${cell.c},${cell.r + 1}`);
          const nOn = Boolean(nCell && nCell.power > 0);
          const sOn = Boolean(sCell && sCell.power > 0);
          cell.andNOn = nOn;
          cell.andSOn = sOn;
          cell.andActive = nOn && sOn;
          if (cell.andActive) {
            const eCell = this.grid.get(`${cell.c + 1},${cell.r}`);
            if (eCell && this._isDustConductive(eCell) && srcP > eCell.power) {
              eCell.power = srcP;
            }
          }
        }
      }

      // 3. Repeaters (facing East: read West (c-1, r), boost to full power 8 into East (c+1, r)!)
      for (const cell of this.grid.values()) {
        if (cell.type === 'slot' && cell.placed === 'repeater') {
          const wCell = this.grid.get(`${cell.c - 1},${cell.r}`);
          const powered = Boolean(wCell && wCell.power > 0);
          cell.power = powered ? 8 : 0;
          if (powered) {
            const eCell = this.grid.get(`${cell.c + 1},${cell.r}`);
            if (eCell && (this._isDustConductive(eCell) || eCell.type === 'lamp')) {
              if (8 > eCell.power) eCell.power = 8;
            }
          }
        }
      }

      // 4. Propagate from sources & dust into adjacent dust (losing 1 signal per dust block!)
      for (const cell of this.grid.values()) {
        const isSource = cell.type === 'torch' || (cell.type === 'lever' && cell.on);
        const isDust = this._isDustConductive(cell);
        if (!isSource && !isDust) continue;
        if (cell.power <= 0) continue;

        const nextPower = isSource ? cell.power : cell.power - 1;
        if (nextPower <= 0) continue;

        for (const [dc, dr] of NEIGHBORS) {
          const nb = this.grid.get(`${cell.c + dc},${cell.r + dr}`);
          if (!nb) continue;
          if (this._isDustConductive(nb) && nextPower > nb.power) {
            nb.power = nextPower;
          }
        }
      }
    }

    // 5. Lamps check if any adjacent powered dust, source, or repeater feeds them!
    let totalLamps = 0;
    let litLamps = 0;
    let fadedNearRepeaterSlot = false;

    for (const cell of this.grid.values()) {
      if (cell.type === 'lamp') {
        totalLamps += 1;
        let isPowered = cell.power > 0;
        if (!isPowered) {
          for (const [dc, dr] of NEIGHBORS) {
            const nb = this.grid.get(`${cell.c + dc},${cell.r + dr}`);
            if (!nb) continue;
            if ((this._isDustConductive(nb) || nb.type === 'torch' || (nb.type === 'lever' && nb.on)) && nb.power > 0) {
              isPowered = true;
              break;
            }
          }
        }
        cell.power = isPowered ? 8 : 0;
        if (isPowered) litLamps += 1;
        if (cell.lampMesh?.userData?.setLit) {
          cell.lampMesh.userData.setLit(isPowered);
        }
      }

      // Update Dust visuals & neighbor connection arms
      if (cell.dustMesh && this._isDustConductive(cell)) {
        const { mat, arms } = cell.dustMesh.userData;
        const frac = Math.min(1, cell.power / Math.max(1, srcP));
        if (cell.power > 0) {
          mat.color.setRGB(0.55 + frac * 0.45, 0.08 + frac * 0.14, 0.08 + frac * 0.1);
          mat.emissive.setHex(0xdc2626);
          mat.emissiveIntensity = 0.25 + frac * 1.05;
        } else {
          mat.color.setHex(0x4a1212);
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
        for (let d = 0; d < 4; d++) {
          const [dc, dr] = NEIGHBORS[d];
          const nb = this.grid.get(`${cell.c + dc},${cell.r + dr}`);
          arms[d].visible = this._isConnectableNeighbor(nb);
        }
      }

      if (cell.repeaterMesh && cell.placed === 'repeater') {
        cell.repeaterMesh.userData.setPowered(cell.power > 0);
      }

      if (cell.type === 'and_gate') {
        const setInd = (mat, on, hex) => {
          if (!mat) return;
          mat.color.setHex(on ? hex : 0x5c1a1a);
          mat.emissive.setHex(on ? hex : 0x000000);
          mat.emissiveIntensity = on ? 1.0 : 0;
        };
        setInd(cell.andInN, cell.andNOn, 0xef4444);
        setInd(cell.andInS, cell.andSOn, 0xef4444);
        setInd(cell.andOutE, cell.andActive, 0x22c55e);
      }

      if (cell.suggestRepeater && cell.placed === 'dust' && cell.power <= 1) {
        fadedNearRepeaterSlot = true;
      }
    }

    this._litLamps = litLamps;
    this._totalLamps = totalLamps;

    if (triggerWin && fadedNearRepeaterSlot && litLamps < totalLamps) {
      this.ctx.hud.flashBanner('⚡ Signal faded! Select ⏩ Repeater and tap the orange slot to boost it!', 'hint');
    }

    if (triggerWin && totalLamps > 0 && litLamps === totalLamps && !this.solved) {
      this.solved = true;
      for (const cell of this.grid.values()) {
        if (cell.type === 'lamp' && cell.root) {
          this.ctx.fx.burstStars(cell.root.position.clone().add(new THREE.Vector3(0, 0.85, 0)), 14);
        }
      }
      this.winRound({
        spokenPraise: `Redstone power! ${this.puzzle.name} is lit!`,
        bannerText: `🔴 Redstone Powered! All ${totalLamps} Lamp${totalLamps > 1 ? 's' : ''} glowing!`,
        burstPos: new THREE.Vector3(0, 1.5, 0)
      });
    }
  }

  _refreshHUD(spoken = null) {
    const toolName = this.selectedTool === 'repeater' ? '⏩ Repeater' : '🔴 Redstone Dust';
    const extra = this.puzzle.allowRepeater ? ` • Tool: ${toolName}` : '';
    this.ctx.hud.setPrompt({
      display: `🔴 ${this.puzzle.name}: Light ${this._litLamps}/${this._totalLamps} Lamp${this._totalLamps > 1 ? 's' : ''}${extra}`,
      spoken
    });

    const choices = [];
    if (this.puzzle.allowRepeater) {
      choices.push(
        {
          label: `${this.selectedTool === 'dust' ? '✅ ' : ''}🔴 Redstone Dust`,
          color: this.selectedTool === 'dust' ? '#dc2626' : '#7f1d1d',
          onClick: () => {
            this.ctx.audio.playClick();
            this.selectedTool = 'dust';
            this._refreshHUD();
          }
        },
        {
          label: `${this.selectedTool === 'repeater' ? '✅ ' : ''}⏩ Repeater (Boost!)`,
          color: this.selectedTool === 'repeater' ? '#d97706' : '#78350f',
          onClick: () => {
            this.ctx.audio.playClick();
            this.selectedTool = 'repeater';
            this._refreshHUD();
          }
        }
      );
    }
    choices.push(
      {
        label: '💡 Hint',
        color: '#15803d',
        onClick: () => {
          this.ctx.audio.speak(this.puzzle.hint, { interrupt: true });
          this.ctx.hud.flashBanner(`💡 ${this.puzzle.hint}`, 'hint');
        }
      },
      {
        label: '🔄 Reset',
        color: '#475569',
        onClick: () => {
          this.ctx.audio.playClick();
          this._startCurrentRound();
        }
      }
    );
    this.ctx.hud.setChoices(choices);
  }

  onUpdate(dt, elapsed) {
    for (const cell of this.grid.values()) {
      if (cell.emptyMarker && cell.emptyMarker.visible) {
        cell.emptyMarker.rotation.y = elapsed * 2.4;
        cell.emptyMarker.position.y = 0.38 + Math.sin(elapsed * 3.5) * 0.08;
      }
    }
  }
}
