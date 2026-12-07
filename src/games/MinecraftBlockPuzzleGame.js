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

function renderMiniShapeGlyph(cells) {
  const maxC = Math.max(...cells.map(([c]) => c));
  const maxR = Math.max(...cells.map(([, r]) => r));
  const set = new Set(cells.map(([c, r]) => `${c},${r}`));
  const rows = [];
  for (let r = 0; r <= maxR; r++) {
    let line = '';
    for (let c = 0; c <= maxC; c++) {
      line += set.has(`${c},${r}`) ? '■' : '·';
    }
    rows.push(line);
  }
  return rows.join(' / ');
}

/**
 * Minecraft Town Building Puzzle 2: Pixel Block Shape-Fit!
 * Features a dedicated side-by-side 3D Selected Shape Display Pedestal (click it to rotate!),
 * a live glowing green/red 3D ghost preview right on the crafting board as you hover/rotate,
 * and visual shape glyphs on every hotbar button.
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
      position: new THREE.Vector3(0, 8.6, 10.2),
      lookAt: new THREE.Vector3(0, 0.5, 0.5)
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

    for (const [tx, tz] of [[-6.8, -4.0], [6.8, -4.0]]) {
      const tree = MeshFactory.createVoxelTree({ scale: 0.8 });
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
          { id: 'p1', label: '🟧 Square', kind: 'plank', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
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
          { id: 'p3', label: '💚 2-Gem', kind: 'emerald', cells: [[0, 0], [1, 0]] }
        ]
      },
      // 2: 4x3 Cottage Foundation
      {
        name: 'Cottage Floor',
        cols: 4,
        rows: 3,
        blocked: [[3, 0]],
        pieces: [
          { id: 'p1', label: '🟧 Square', kind: 'plank', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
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
          { id: 'p1', label: '🟧 Square', kind: 'plank', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
          { id: 'p2', label: '🧱 T-Brick', kind: 'brick', cells: [[0, 0], [1, 0], [2, 0], [1, 1]] },
          { id: 'p3', label: '💎 L-Gem', kind: 'diamond', cells: [[0, 0], [1, 0], [0, 1]] },
          { id: 'p4', label: '🟨 1-Gold', kind: 'gold', cells: [[0, 0]] }
        ]
      }
    ];

    const p = puzzles[roundIndex % puzzles.length];
    this.puzzle = p;
    this.cols = p.cols;
    this.rows = p.rows;
    this.cellSize = 1.32;
    this.boardOffsetX = 1.45; // Shift crafting board slightly right so Selected Shape Pedestal sits clearly beside it!
    this.boardOffsetZ = 0.55;
    this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
    this.pieces = p.pieces.map((pc) => ({ ...pc, placed: false, rot: 0, placedCells: [], meshGroup: null }));
    this.selectedIdx = 0;
    this.hoverCell = null;

    // 1. Build wooden Minecraft Crafting Board (on the right/center)
    const boardW = this.cols * this.cellSize + 0.68;
    const boardD = this.rows * this.cellSize + 0.68;
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(boardW, 0.5, boardD),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 })
    );
    frame.position.set(this.boardOffsetX, 0.35, this.boardOffsetZ);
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
          rock.position.set(pos.x, 1.06, pos.z);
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

        // Register both hover (for live ghost preview!) and click (for placement!)
        const entry = this.ctx.engine.registerInteractive(pad, {
          hoverScale: 1.02,
          onHover: () => {
            if (!this.locked) {
              this.hoverCell = { c, r };
              this._rebuildBoardGhost();
            }
          },
          onClick: () => {
            if (!this.locked) this._handleCellClick(c, r);
          }
        });
        this._roundClickables.push(entry);
      }
    }

    // 2. Build dedicated 3D Selected Shape Display Pedestal clearly visible to the LEFT of the board!
    // Sits flat on the grass in the exact same orientation as the board — never covered by HUD!
    const pedX = -4.25;
    const pedZ = 0.55;
    const pedGroup = new THREE.Group();
    pedGroup.position.set(pedX, 0.35, pedZ);

    const pedBase = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.48, 3.4),
      new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.55, metalness: 0.15 })
    );
    pedBase.receiveShadow = true;
    pedGroup.add(pedBase);

    const pedRim = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(3.44, 0.5, 3.44)),
      new THREE.LineBasicMaterial({ color: 0xfde047 })
    );
    pedGroup.add(pedRim);

    const pedLabel = MeshFactory.createBlockTile('TAP TO ROTATE ↻', {
      width: 2.8,
      height: 0.66,
      depth: 0.14,
      color: 0x1e40af,
      bg: '#1e3a8a',
      fg: '#fef08a',
      border: '#38bdf8'
    });
    pedLabel.position.set(0, 0.42, 2.15);
    pedLabel.rotation.x = -0.55;
    pedGroup.add(pedLabel);

    this.roundGroup.add(pedGroup);
    this.makeClickable(pedGroup, () => this._rotateSelected(), { hoverScale: 1.04 });

    this.previewHolder = new THREE.Group();
    this.previewHolder.position.set(pedX, 1.15, pedZ);
    this.roundGroup.add(this.previewHolder);

    // 3. Live translucent 3D Ghost Preview Group directly ON the crafting board!
    this.boardGhostGroup = new THREE.Group();
    this.roundGroup.add(this.boardGhostGroup);

    this._rebuildSelectedPreview();
    this._rebuildBoardGhost();
    this._syncUI();
  }

  _cellToWorld(c, r) {
    return {
      x: this.boardOffsetX + (c - (this.cols - 1) * 0.5) * this.cellSize,
      z: this.boardOffsetZ + (r - (this.rows - 1) * 0.5) * this.cellSize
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
    this._rebuildBoardGhost();
    this._syncUI();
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
    const s = 0.86;
    for (const [c, r] of cells) {
      const b = MeshFactory.createVoxelBlock(piece.kind, { size: s });
      b.position.set((c - maxC * 0.5) * (s + 0.04), 0, (r - maxR * 0.5) * (s + 0.04));
      this.previewHolder.add(b);
    }
  }

  _resolveAnchor(cells, c, r) {
    if (this._canFit(cells, c, r)) return { ac: c, ar: r, fits: true };
    for (const [dc, dr] of cells) {
      if (this._canFit(cells, c - dc, r - dr)) {
        return { ac: c - dc, ar: r - dr, fits: true };
      }
    }
    return { ac: c, ar: r, fits: false };
  }

  /** Renders a crisp glowing emerald-green (valid) or coral-red (blocked) ghost right on the crafting board! */
  _rebuildBoardGhost() {
    while (this.boardGhostGroup.children.length > 0) {
      const ch = this.boardGhostGroup.children[0];
      this.boardGhostGroup.remove(ch);
      if (ch.geometry) ch.geometry.dispose();
      if (ch.material) ch.material.dispose();
    }
    const piece = this.pieces[this.selectedIdx];
    if (!piece || piece.placed || this.locked) return;
    if (!this.hoverCell) return;

    const cells = rotateCells(piece.cells, piece.rot);
    const { ac, ar, fits } = this._resolveAnchor(cells, this.hoverCell.c, this.hoverCell.r);
    const ghostColor = fits ? 0x4ade80 : 0xf87171;
    const mat = new THREE.MeshStandardMaterial({
      color: ghostColor,
      emissive: ghostColor,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.48,
      roughness: 0.3
    });

    for (const [dc, dr] of cells) {
      const nc = ac + dc;
      const nr = ar + dr;
      if (nc < 0 || nc >= this.cols || nr < 0 || nr >= this.rows) continue;
      const pos = this._cellToWorld(nc, nr);
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(this.cellSize * 0.88, this.cellSize * 0.72, this.cellSize * 0.88),
        mat
      );
      box.position.set(pos.x, 1.08, pos.z);
      this.boardGhostGroup.add(box);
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

    const existing = this.grid[r][c];
    if (existing && existing !== 'BLOCKED') {
      this._removePiece(existing);
      return;
    }

    const piece = this.pieces[this.selectedIdx];
    if (!piece || piece.placed) return;

    const cells = rotateCells(piece.cells, piece.rot);
    const { ac, ar, fits } = this._resolveAnchor(cells, c, r);

    if (!fits) {
      this.hoverCell = { c, r };
      this._rebuildBoardGhost();
      this.nudgeWrong({
        hint: 'That shape does not fit there! Tap the pedestal on the left or Rotate 90°!'
      });
      return;
    }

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
      voxel.position.set(pos.x, 1.1, pos.z);
      group.add(voxel);
    }
    this.roundGroup.add(group);
    piece.meshGroup = group;
    this.makeClickable(group, () => this._removePiece(piece), { hoverScale: 1.02 });

    this.ctx.audio.playWoodHit(0.75);
    const centerPos = this._cellToWorld(ac, ar);
    this.ctx.fx.burstStars(new THREE.Vector3(centerPos.x, 1.6, centerPos.z), 8);

    const nextIdx = this.pieces.findIndex((pc) => !pc.placed);
    if (nextIdx === -1) {
      this.previewHolder.visible = false;
      this._rebuildBoardGhost();
      this.winRound({
        spokenPraise: `Amazing crafting! You fit every Minecraft shape to build the ${this.puzzle.name}!`,
        bannerText: `🧱⭐ ${this.puzzle.name} Crafted!`,
        burstPos: new THREE.Vector3(this.boardOffsetX, 2.2, this.boardOffsetZ),
        burstType: 'confetti'
      });
      return;
    }
    this.selectedIdx = nextIdx;
    this.hoverCell = null;
    this._rebuildSelectedPreview();
    this._rebuildBoardGhost();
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
    this._rebuildBoardGhost();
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
      display: `🧱 Craft the ${this.puzzle.name}! Place ${piece ? piece.label : ''} (${left} left)`,
      spoken:
        left === this.pieces.length
          ? `Let's craft the ${this.puzzle.name}! Look at your shape on the blue pedestal on the left, rotate it if needed, and tap the board to place it!`
          : null
    });

    const choices = this.pieces.map((pc, idx) => {
      const glyph = renderMiniShapeGlyph(rotateCells(pc.cells, pc.rot));
      return {
        label: pc.label,
        sublabel: pc.placed ? '✅ Placed' : `${glyph}`,
        color: pc.placed ? '#475569' : idx === this.selectedIdx ? '#16a34a' : '#b45309',
        onClick: () => {
          if (pc.placed) {
            this._removePiece(pc);
          } else {
            this.ctx.audio.playClick();
            this.selectedIdx = idx;
            this._rebuildSelectedPreview();
            this._rebuildBoardGhost();
            this._syncUI();
          }
        }
      };
    });

    choices.push({
      label: '🔄 Rotate 90°',
      sublabel: 'Or tap pedestal',
      color: '#2563eb',
      onClick: () => this._rotateSelected()
    });

    this.ctx.hud.setChoices(choices);
  }

  onUpdate(_dt, elapsed) {
    if (this.previewHolder) {
      this.previewHolder.position.y = 1.12 + Math.sin(elapsed * 2.4) * 0.08;
    }
  }
}
