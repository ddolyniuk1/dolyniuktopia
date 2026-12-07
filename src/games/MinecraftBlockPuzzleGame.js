import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

function rotateCells(cells, times) {
  let out = cells.map(([c, r]) => [c, r]);
  const n = ((times % 4) + 4) % 4;
  for (let i = 0; i < n; i++) {
    out = out.map(([c, r]) => [-r, c]);
  }
  const minC = Math.min(...out.map(([c]) => c));
  const minR = Math.min(...out.map(([, r]) => r));
  return out.map(([c, r]) => [c - minC, r - minR]);
}

/**
 * Minecraft Town Building Puzzle 2: Pixel Block Shape-Fit!
 * Fit 3D Minecraft polyomino voxel pieces (planks, L-bricks, 2x2 squares, beams, gems)
 * cleanly into the wooden crafting board to complete every blueprint!
 */
export class MinecraftBlockPuzzleGame extends MiniGame {
  static meta = {
    id: 'minecraft-block-puzzle',
    title: 'Minecraft Shape Craft',
    subtitle: 'Rotate & fit 3D Minecraft voxel block shapes to fill the crafting board!',
    category: 'physics',
    skills: ['shapes', 'spatial-reasoning', 'geometry', 'building'],
    themes: ['minecraft', 'voxel', 'building'],
    icon: '🧱',
    color: '#d97706',
    rounds: 5,
    sticker: {
      id: 'sticker-minecraft-crafter',
      name: 'Master Shape Crafter',
      emoji: '🧱'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 7.8, 8.6),
      lookAt: new THREE.Vector3(0, 0.4, 0.3)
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
      radius: 9.2,
      topColor: 0x22c55e,
      rimColor: 0x78350f
    });
    this.group.add(stage);

    for (const [tx, tz] of [[-5.8, -3.2], [5.8, -3.2]]) {
      const tree = MeshFactory.createVoxelTree({ scale: 0.85 });
      tree.position.set(tx, 0.1, tz);
      this.group.add(tree);
    }
  }

  onRoundStart(roundIndex) {
    const puzzles = [
      // 0: 3x3 Starter Board (3 easy pieces!)
      {
        name: 'Oak Floor',
        cols: 3,
        rows: 3,
        blocked: [],
        pieces: [
          { id: 'p1', label: '🟧 2×2 Square', kind: 'plank', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
          { id: 'p2', label: '🪨 3-Beam', kind: 'stone', cells: [[0, 0], [1, 0], [2, 0]] },
          { id: 'p3', label: '🟨 2-Bar', kind: 'gold', cells: [[0, 0], [1, 0]] }
        ]
      },
      // 1: 3x3 L-Brick Workshop
      {
        name: 'Brick Courtyard',
        cols: 3,
        rows: 3,
        blocked: [[1, 1]],
        pieces: [
          { id: 'p1', label: '🧱 L-Brick', kind: 'brick', cells: [[0, 0], [1, 0], [0, 1]] },
          { id: 'p2', label: '🟧 L-Plank', kind: 'plank', cells: [[0, 0], [1, 0], [0, 1]] },
          { id: 'p3', label: '💚 2-Emerald', kind: 'emerald', cells: [[0, 0], [1, 0]] }
        ]
      },
      // 2: 4x3 Cottage Foundation
      {
        name: 'Cottage Floor',
        cols: 4,
        rows: 3,
        blocked: [[3, 0]],
        pieces: [
          { id: 'p1', label: '🟧 2×2 Oak', kind: 'plank', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
          { id: 'p2', label: '🧱 Big L', kind: 'brick', cells: [[0, 0], [1, 0], [2, 0], [0, 1]] },
          { id: 'p3', label: '💎 3-Bar', kind: 'diamond', cells: [[0, 0], [1, 0], [2, 0]] }
        ]
      },
      // 3: 4x3 Castle Wall
      {
        name: 'Castle Wall',
        cols: 4,
        rows: 3,
        blocked: [[0, 0], [3, 0]],
        pieces: [
          { id: 'p1', label: '🪨 T-Block', kind: 'stone', cells: [[0, 0], [1, 0], [2, 0], [1, 1]] },
          { id: 'p2', label: '🟧 L-Plank', kind: 'plank', cells: [[0, 0], [1, 0], [0, 1]] },
          { id: 'p3', label: '🟨 2-Gold', kind: 'gold', cells: [[0, 0], [1, 0]] },
          { id: 'p4', label: '💚 1-Gem', kind: 'emerald', cells: [[0, 0]] }
        ]
      },
      // 4: 4x3 Diamond Vault
      {
        name: 'Diamond Vault',
        cols: 4,
        rows: 3,
        blocked: [],
        pieces: [
          { id: 'p1', label: '🟧 2×2 Oak', kind: 'plank', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
          { id: 'p2', label: '🧱 T-Brick', kind: 'brick', cells: [[0, 0], [1, 0], [2, 0], [1, 1]] },
          { id: 'p3', label: '💎 L-Diamond', kind: 'diamond', cells: [[0, 0], [1, 0], [0, 1]] },
          { id: 'p4', label: '🟨 1-Gold', kind: 'gold', cells: [[0, 0]] }
        ]
      }
    ];

    const p = puzzles[roundIndex % puzzles.length];
    this.puzzle = p;
    this.cols = p.cols;
    this.rows = p.rows;
    this.cellSize = 1.38;
    this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
    this.pieces = p.pieces.map((pc) => ({ ...pc, placed: false, rot: 0, placedCells: [], meshGroup: null }));
    this.selectedIdx = 0;

    // Build wooden Minecraft Crafting Table frame!
    const boardW = this.cols * this.cellSize + 0.7;
    const boardD = this.rows * this.cellSize + 0.7;
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(boardW, 0.5, boardD),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 })
    );
    frame.position.set(0, 0.35, 0);
    frame.receiveShadow = true;
    this.roundGroup.add(frame);

    const blockedSet = new Set(p.blocked.map(([c, r]) => `${c},${r}`));
    this.slotMeshes = [];

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const pos = this._cellToWorld(c, r);
        if (blockedSet.has(`${c},${r}`)) {
          this.grid[r][c] = 'BLOCKED';
          const rock = MeshFactory.createVoxelBlock('wood', { size: this.cellSize * 0.94 });
          rock.position.set(pos.x, 1.08, pos.z);
          this.roundGroup.add(rock);
          continue;
        }
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(this.cellSize * 0.92, 0.14, this.cellSize * 0.92),
          new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x0f172a, roughness: 0.6 })
        );
        pad.position.set(pos.x, 0.64, pos.z);
        pad.receiveShadow = true;
        this.roundGroup.add(pad);
        this.slotMeshes.push({ c, r, pad });
        this.makeClickable(pad, () => this._handleCellClick(c, r), { hoverScale: 1.03 });
      }
    }

    // Floating preview of the currently selected polyomino shape right above the back of the board!
    this.previewHolder = new THREE.Group();
    this.previewHolder.position.set(0, 2.75, -this.rows * this.cellSize * 0.65 - 1.1);
    this.roundGroup.add(this.previewHolder);
    this._rebuildSelectedPreview();
    this._syncUI();
  }

  _cellToWorld(c, r) {
    return {
      x: (c - (this.cols - 1) * 0.5) * this.cellSize,
      z: (r - (this.rows - 1) * 0.5) * this.cellSize
    };
  }

  onKeyDown(code) {
    if (this.locked) return;
    if (code === 'KeyR' || code === 'Space') this._rotateSelected();
    if (code === 'KeyZ' || code === 'Backspace') this._undoLast();
  }

  _rotateSelected() {
    const piece = this.pieces[this.selectedIdx];
    if (!piece || piece.placed || this.locked) return;
    this.ctx.audio.playClick();
    piece.rot = (piece.rot + 1) % 4;
    this._rebuildSelectedPreview();
  }

  _rebuildSelectedPreview() {
    while (this.previewHolder.children.length > 0) {
      this.previewHolder.remove(this.previewHolder.children[0]);
    }
    const piece = this.pieces[this.selectedIdx];
    if (!piece || piece.placed) return;
    const cells = rotateCells(piece.cells, piece.rot);
    const maxC = Math.max(...cells.map(([c]) => c));
    const maxR = Math.max(...cells.map(([, r]) => r));
    for (const [c, r] of cells) {
      const b = MeshFactory.createVoxelBlock(piece.kind, { size: 0.72 });
      b.position.set((c - maxC * 0.5) * 0.75, 0, (r - maxR * 0.5) * 0.75);
      this.previewHolder.add(b);
    }
  }

  _canFit(cells, baseC, baseR) {
    for (const [dc, dr] of cells) {
      const nc = baseC + dc;
      const nr = baseR + dr;
      if (nc < 0 || nc >= this.cols || nr < 0 || nr >= this.rows) return false;
      if (this.grid[nr][nc] !== null) return false;
    }
    return true;
  }

  _handleCellClick(c, r) {
    if (this.locked) return;

    // If cell already has a placed piece, pick it back up cleanly!
    const existing = this.grid[r][c];
    if (existing && existing !== 'BLOCKED') {
      this._removePiece(existing);
      return;
    }

    const piece = this.pieces[this.selectedIdx];
    if (!piece || piece.placed) return;

    const cells = rotateCells(piece.cells, piece.rot);
    // Try placing anchored at (c, r), OR try shifting by any cell of the piece so clicking ANY target cell feels forgiving!
    let anchor = null;
    if (this._canFit(cells, c, r)) {
      anchor = [c, r];
    } else {
      for (const [dc, dr] of cells) {
        if (this._canFit(cells, c - dc, r - dr)) {
          anchor = [c - dc, r - dr];
          break;
        }
      }
    }

    if (!anchor) {
      this.nudgeWrong({
        hint: 'That shape does not fit there! Try tapping Rotate 90° or a different empty square!'
      });
      return;
    }

    const [ac, ar] = anchor;
    piece.placed = true;
    piece.placedCells = [];
    const group = new THREE.Group();
    for (const [dc, dr] of cells) {
      const nc = ac + dc;
      const nr = ar + dr;
      this.grid[nr][nc] = piece;
      piece.placedCells.push([nc, nr]);
      const pos = this._cellToWorld(nc, nr);
      const voxel = MeshFactory.createVoxelBlock(piece.kind, { size: this.cellSize * 0.92 });
      voxel.position.set(pos.x, 1.12, pos.z);
      group.add(voxel);
    }
    this.roundGroup.add(group);
    piece.meshGroup = group;
    this.makeClickable(group, () => this._removePiece(piece), { hoverScale: 1.02 });

    this.ctx.audio.playWoodHit(0.75);
    const centerPos = this._cellToWorld(ac, ar);
    this.ctx.fx.burstStars(new THREE.Vector3(centerPos.x, 1.6, centerPos.z), 8);

    // Select next unplaced piece automatically
    const nextIdx = this.pieces.findIndex((pc) => !pc.placed);
    if (nextIdx === -1) {
      this.previewHolder.visible = false;
      this.winRound({
        spokenPraise: `Amazing crafting! You fit every Minecraft shape to build the ${this.puzzle.name}!`,
        bannerText: `🧱⭐ ${this.puzzle.name} Crafted!`,
        burstPos: new THREE.Vector3(0, 2.2, 0),
        burstType: 'confetti'
      });
      return;
    }
    this.selectedIdx = nextIdx;
    this._rebuildSelectedPreview();
    this._syncUI();
  }

  _removePiece(piece) {
    if (this.locked || !piece || !piece.placed) return;
    this.ctx.audio.playClick();
    for (const [c, r] of piece.placedCells) {
      if (this.grid[r][c] === piece) this.grid[r][c] = null;
    }
    piece.placedCells = [];
    piece.placed = false;
    if (piece.meshGroup) {
      this.roundGroup.remove(piece.meshGroup);
      piece.meshGroup = null;
    }
    this.selectedIdx = this.pieces.indexOf(piece);
    this._rebuildSelectedPreview();
    this._syncUI();
  }

  _undoLast() {
    const placed = this.pieces.filter((p) => p.placed);
    if (placed.length) this._removePiece(placed[placed.length - 1]);
  }

  _syncUI() {
    const piece = this.pieces[this.selectedIdx];
    const left = this.pieces.filter((p) => !p.placed).length;
    this.ctx.hud.setPrompt({
      display: `🧱 Craft the ${this.puzzle.name}! Tap the board to place ${piece ? piece.label : ''} (${left} left)`,
      spoken: left === this.pieces.length ? `Let's craft the ${this.puzzle.name}! Rotate and tap the empty squares to fit every block shape!` : null
    });

    const choices = this.pieces.map((pc, idx) => ({
      label: pc.label,
      sublabel: pc.placed ? '✅ Placed' : idx === this.selectedIdx ? '✓ Selected' : 'Pick',
      color: pc.placed ? '#475569' : idx === this.selectedIdx ? '#16a34a' : '#b45309',
      onClick: () => {
        if (pc.placed) {
          this._removePiece(pc);
        } else {
          this.ctx.audio.playClick();
          this.selectedIdx = idx;
          this._rebuildSelectedPreview();
          this._syncUI();
        }
      }
    }));

    choices.push({
      label: '🔄 Rotate 90°',
      sublabel: 'Or press R',
      color: '#2563eb',
      onClick: () => this._rotateSelected()
    });

    this.ctx.hud.setChoices(choices);
  }

  onUpdate(_dt, elapsed) {
    if (this.previewHolder) {
      this.previewHolder.position.y = 2.75 + Math.sin(elapsed * 2.5) * 0.12;
    }
  }
}
