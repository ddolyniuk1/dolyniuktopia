import * as THREE from 'three';
import { MiniGame, disposeObject3D } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { RHYME_FAMILIES, shuffle } from '../data/curriculum.js';

const WELL_COLS = 7;
const WELL_ROWS = 8;
const CELL = 0.78;

const PIECE_SHAPES = {
  I2: [
    [[0, 0], [1, 0]],
    [[0, 0], [0, 1]]
  ],
  I3: [
    [[0, 0], [1, 0], [2, 0]],
    [[0, 0], [0, 1], [0, 2]]
  ],
  O4: [
    [[0, 0], [1, 0], [0, 1], [1, 1]]
  ],
  L3: [
    [[0, 0], [1, 0], [0, 1]],
    [[0, 0], [0, 1], [1, 1]],
    [[0, 1], [1, 1], [1, 0]],
    [[0, 0], [1, 0], [1, 1]]
  ]
};

/**
 * Retro Arcade Game 5: Block Stack Tetris (Tetris Learning Spin!)
 * Steer & rotate falling 3D tetrominoes (`A/D`, `W` to rotate, `S/Space` to drop,
 * or tap columns/HUD controls) to fill math line-clear gaps or drop into matching answer bins!
 */
export class ArcadeTetrisMathGame extends MiniGame {
  static meta = {
    id: 'arcade-tetris-math',
    title: 'Block Stack Tetris',
    subtitle: 'Rotate & drop falling tetrominoes to clear math lines and word bins!',
    category: 'both',
    skills: ['subtraction', 'area-arrays', 'addition', 'rhyming', 'spatial-rotation'],
    themes: ['arcade', 'retro'],
    icon: '🟦',
    color: '#38bdf8',
    rounds: 5,
    sticker: {
      id: 'sticker-arcade-tetris',
      name: 'Tetris Line Wizard',
      emoji: '🟦'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 4.6, 15.6),
      lookAt: new THREE.Vector3(0, 3.85, -0.8)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0c0324,
      skyHorizon: 0x581c87,
      fogColor: 0x2e1065,
      moonColor: 0x38bdf8
    };
  }

  onSetup() {
    const wellW = WELL_COLS * CELL;
    const wellH = WELL_ROWS * CELL;

    // Back grid plate
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(wellW + 0.4, wellH + 0.4, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x090420, roughness: 0.7 })
    );
    back.position.set(0, wellH / 2 + 0.2, -1.65);
    this.group.add(back);

    // Neon frame borders (left, right, bottom)
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.55
    });
    for (const sx of [-wellW / 2 - 0.22, wellW / 2 + 0.22]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.32, wellH + 0.4, 0.9), railMat);
      side.position.set(sx, wellH / 2 + 0.2, -1.2);
      this.group.add(side);
    }
    const bottom = new THREE.Mesh(new THREE.BoxGeometry(wellW + 0.76, 0.36, 0.95), railMat);
    bottom.position.set(0, 0.02, -1.2);
    this.group.add(bottom);

    // Clickable board backdrop to move/drop piece into clicked column
    this.makeClickable(back, (hit) => {
      if (this.locked || !hit?.point) return;
      const col = Math.round(hit.point.x / CELL + (WELL_COLS - 1) / 2);
      this._steerToColAndDrop(col);
    }, { persistent: true, hoverScale: 1.0, cursor: 'pointer' });
  }

  _cellToWorld(col, row) {
    return {
      x: (col - (WELL_COLS - 1) / 2) * CELL,
      y: 0.2 + (row + 0.5) * CELL,
      z: -1.2
    };
  }

  _makeCube(colorHex, label = '') {
    if (label) {
      return MeshFactory.createBlockTile(label, {
        width: CELL * 0.94,
        height: CELL * 0.94,
        depth: CELL * 0.88,
        color: colorHex,
        bg: '#090420',
        fg: '#ffffff',
        border: '#fde047'
      });
    }
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(CELL * 0.92, CELL * 0.92, CELL * 0.86),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.22,
        roughness: 0.28
      })
    );
    m.castShadow = true;
    return m;
  }

  onRoundStart(roundIndex, level) {
    this.fallTimer = 0;
    this.lockTimer = 0;
    this.isGrounded = false;
    this.dropSpeed = level === 1 ? 1.45 : level === 2 ? 1.25 : 1.05;
    this.ghostGroup = new THREE.Group();
    this.roundGroup.add(this.ghostGroup);
    this.pieceGroup = new THREE.Group();
    this.roundGroup.add(this.pieceGroup);

    if (roundIndex % 2 === 0) {
      this._setupLineClearRound(roundIndex, level);
    } else {
      this._setupBinDropRound(roundIndex, level);
    }
  }

  _setupLineClearRound(roundIndex, level) {
    this.roundMode = 'line-clear';
    const specs = [
      { shapeKey: 'I2', gapCols: [2, 3], gapRows: [0], rotIdx: 1, color: 0x22d3ee, label: '2-block bar' },
      { shapeKey: 'I3', gapCols: [2, 3, 4], gapRows: [0], rotIdx: 1, color: 0xec4899, label: '3-block bar' },
      { shapeKey: 'O4', gapCols: [3, 4], gapRows: [0, 1], rotIdx: 0, color: 0xfacc15, label: '2×2 square (4 blocks)' },
      { shapeKey: 'L3', gapCols: [2, 3], gapRows: [0, 1], rotIdx: 3, color: 0x4ade80, label: 'L-corner (3 blocks)' }
    ];
    const spec = specs[(roundIndex + (level > 1 ? 1 : 0)) % specs.length];
    this.lineSpec = spec;
    this.occupied = new Set();

    // Fill bottom target row(s) leaving exact overhang-free tetromino gap!
    const rowColors = [0x6366f1, 0xa855f7, 0x3b82f6, 0xec4899, 0xf97316, 0x10b981, 0xeab308];
    const fillRows = spec.gapRows;
    const gapCells = new Set();

    if (spec.shapeKey === 'L3') {
      // Use L3[1] = [[0,0],[0,1],[1,1]] (open from top — ZERO overhang!) so piece drops cleanly into the L-gap!
      for (const [dc, dr] of PIECE_SHAPES.L3[1]) {
        gapCells.add(`${spec.gapCols[0] + dc},${dr}`);
      }
    } else {
      for (const r of fillRows) {
        for (const c of spec.gapCols) gapCells.add(`${c},${r}`);
      }
    }

    for (const r of fillRows) {
      for (let c = 0; c < WELL_COLS; c++) {
        const key = `${c},${r}`;
        if (gapCells.has(key)) continue;
        this.occupied.add(key);
        const cube = this._makeCube(rowColors[(c + r) % rowColors.length]);
        const pos = this._cellToWorld(c, r);
        cube.position.set(pos.x, pos.y, pos.z);
        this.roundGroup.add(cube);
      }
    }
    this.gapCells = gapCells;

    // Highlight glowing ghost slots in the gap
    for (const key of gapCells) {
      const [gc, gr] = key.split(',').map(Number);
      const ghost = new THREE.Mesh(
        new THREE.BoxGeometry(CELL * 0.86, CELL * 0.86, CELL * 0.78),
        new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.25, wireframe: true })
      );
      const pos = this._cellToWorld(gc, gr);
      ghost.position.set(pos.x, pos.y, pos.z);
      this.roundGroup.add(ghost);
    }

    this.shapeKey = spec.shapeKey;
    this.rotIndex = spec.rotIdx;
    this.pieceColor = spec.color;
    this._respawnPiece();

    const totalSlots = fillRows.length * WELL_COLS;
    const filledTotal = totalSlots - gapCells.size;
    const filledInRow0 = WELL_COLS - Array.from(gapCells).filter((k) => k.endsWith(',0')).length;
    const neededInRow0 = WELL_COLS - filledInRow0;
    const promptDisp = spec.shapeKey === 'O4'
      ? `🟦 Tetris Math: 2 rows × 2 cols = 4 blocks! Rotate & drop into the 2×2 gap!`
      : spec.shapeKey === 'L3'
      ? `🟦 Tetris L-Fit! ${totalSlots} spots & ${filledTotal} filled (${totalSlots} − ${filledTotal} = ${gapCells.size})! Rotate (W) & Drop!`
      : `🟦 Tetris Clear! Row has ${WELL_COLS} spots & ${filledInRow0} filled (${WELL_COLS} − ${filledInRow0} = ${neededInRow0})! Fit & clear!`;
    const promptSpoken = spec.shapeKey === 'O4'
      ? `Tetris time! Steer the 2 by 2 square block into the 4-block gap to clear the lines!`
      : spec.shapeKey === 'L3'
      ? `Tetris L-Fit! Rotate your 3-block L-piece to match the glowing L-shaped gap and drop it right in!`
      : `Tetris math! The bottom row has ${WELL_COLS} spots and ${filledInRow0} are filled! Rotate and drop your piece into the ${neededInRow0}-block gap!`;

    this.ctx.hud.setPrompt({ display: promptDisp, spoken: promptSpoken });
    this.ctx.hud.setChoices([
      { label: '⬅️ Left', color: '#3b82f6', onClick: () => this._movePiece(-1) },
      { label: '🔄 Rotate', color: '#a855f7', onClick: () => this._rotatePiece() },
      { label: '➡️ Right', color: '#3b82f6', onClick: () => this._movePiece(1) },
      { label: '⬇️ Drop!', color: '#22c55e', onClick: () => this._hardDrop() }
    ]);
  }

  _setupBinDropRound(roundIndex, level) {
    this.roundMode = 'bin-drop';
    this.occupied = new Set();

    let clueLabel, promptDisp, promptSpoken, answer, options;
    if (roundIndex === 3) {
      const fam = RHYME_FAMILIES[Math.floor(Math.random() * RHYME_FAMILIES.length)];
      const [cue, ans] = shuffle([...fam.words]);
      const others = RHYME_FAMILIES.filter((f) => f.family !== fam.family).flatMap((f) => f.words.map((w) => w.word));
      clueLabel = cue.word;
      answer = ans.word;
      options = shuffle([ans.word, ...shuffle(others).slice(0, 2)]);
      promptDisp = `🟦 Drop the "${cue.word}" block into the rhyming bin!`;
      promptSpoken = `Drop the falling ${cue.word} block into the bin that rhymes with ${cue.word}!`;
    } else {
      const a = level === 1 ? 2 + Math.floor(Math.random() * 4) : 4 + Math.floor(Math.random() * 7);
      const b = level === 1 ? 1 + Math.floor(Math.random() * 4) : 2 + Math.floor(Math.random() * 6);
      const isMul = level >= 3;
      const ansNum = isMul ? a * b : a + b;
      clueLabel = isMul ? `${a}×${b}` : `${a}+${b}`;
      answer = String(ansNum);
      const opts = new Set([ansNum]);
      while (opts.size < 3) {
        const d = (Math.floor(Math.random() * 5) - 2) || 2;
        opts.add(Math.max(1, ansNum + d));
      }
      options = shuffle(Array.from(opts).map(String));
      promptDisp = `🟦 Steer & drop [${clueLabel}] onto the right answer bin!`;
      promptSpoken = `Drop the falling ${isMul ? `${a} times ${b}` : `${a} plus ${b}`} block onto the matching answer bin!`;
    }

    this.binAnswer = answer;
    const binCols = [1, 3, 5]; // 3 well-spaced target bins across cols 0..6
    const binColors = [0xec4899, 0x22d3ee, 0xfacc15];
    this.bins = [];
    const hudChoices = [];

    options.forEach((opt, idx) => {
      const col = binCols[idx];
      const pos = this._cellToWorld(col, 0);
      const binTile = MeshFactory.createBlockTile(opt, {
        width: CELL * 1.65,
        height: CELL * 1.1,
        depth: CELL * 0.85,
        color: binColors[idx],
        bg: '#090420',
        fg: '#ffffff',
        border: '#fde047'
      });
      binTile.position.set(pos.x, pos.y + 0.1, pos.z);
      this.roundGroup.add(binTile);

      const binObj = { col, label: opt, mesh: binTile };
      this.bins.push(binObj);

      const dropIntoBin = () => this._steerToColAndDrop(col);
      this.makeClickable(binTile, dropIntoBin, { hoverScale: 1.1 });
      hudChoices.push({
        label: opt,
        color: `#${new THREE.Color(binColors[idx]).getHexString()}`,
        onClick: dropIntoBin
      });
    });

    this.shapeKey = 'I2';
    this.rotIndex = 1; // 1-wide vertical pill block so it hits exact bin column cleanly!
    this.pieceColor = 0xf97316;
    this.pieceLabel = clueLabel;
    this._respawnPiece();

    this.ctx.hud.setPrompt({ display: promptDisp, spoken: promptSpoken });
    this.ctx.hud.setChoices(hudChoices);
  }

  _respawnPiece() {
    this.pieceCol = this.roundMode === 'bin-drop' ? 3 : 2;
    this.pieceRow = WELL_ROWS - 2;
    this.fallTimer = 0;
    this.lockTimer = 0;
    this.isGrounded = false;
    this._renderFallingPiece();
  }

  _getCurrentCells(col = this.pieceCol, row = this.pieceRow, rot = this.rotIndex) {
    const rots = PIECE_SHAPES[this.shapeKey];
    const shape = rots[rot % rots.length];
    return shape.map(([dc, dr]) => [col + dc, row + dr]);
  }

  _getGhostRow() {
    const minRowStop = this.roundMode === 'bin-drop' ? 1 : 0;
    let gr = this.pieceRow;
    while (gr > minRowStop && this._canPlaceAt(this.pieceCol, gr - 1)) {
      gr -= 1;
    }
    return gr;
  }

  _renderFallingPiece() {
    while (this.pieceGroup.children.length > 0) {
      const ch = this.pieceGroup.children[0];
      this.pieceGroup.remove(ch);
      disposeObject3D(ch);
    }
    if (this.ghostGroup) {
      while (this.ghostGroup.children.length > 0) {
        const ch = this.ghostGroup.children[0];
        this.ghostGroup.remove(ch);
        disposeObject3D(ch);
      }
      const ghostRow = this._getGhostRow();
      if (ghostRow < this.pieceRow) {
        const ghostCells = this._getCurrentCells(this.pieceCol, ghostRow);
        for (const [c, r] of ghostCells) {
          const gm = new THREE.Mesh(
            new THREE.BoxGeometry(CELL * 0.88, CELL * 0.88, CELL * 0.8),
            new THREE.MeshBasicMaterial({ color: this.pieceColor, transparent: true, opacity: 0.24 })
          );
          const pos = this._cellToWorld(c, r);
          gm.position.set(pos.x, pos.y, pos.z);
          this.ghostGroup.add(gm);
        }
      }
    }

    const cells = this._getCurrentCells();
    cells.forEach(([c, r], idx) => {
      const lbl = this.roundMode === 'bin-drop' && idx === 0 ? this.pieceLabel : '';
      const cube = this._makeCube(this.pieceColor, lbl);
      const pos = this._cellToWorld(c, r);
      cube.position.set(pos.x, pos.y, pos.z);
      this.pieceGroup.add(cube);
    });
  }

  _canPlaceAt(col, row, rot = this.rotIndex) {
    const cells = this._getCurrentCells(col, row, rot);
    for (const [c, r] of cells) {
      if (c < 0 || c >= WELL_COLS || r < 0) return false;
      if (this.occupied.has(`${c},${r}`)) return false;
    }
    return true;
  }

  _movePiece(dc) {
    if (this.locked) return;
    if (this._canPlaceAt(this.pieceCol + dc, this.pieceRow)) {
      this.pieceCol += dc;
      // Moving while landed refreshes lock delay so player can adjust smoothly!
      if (this.isGrounded) this.lockTimer = 0;
      this.ctx.audio.playClick();
      this._renderFallingPiece();
    }
  }

  _rotatePiece() {
    if (this.locked || this.roundMode === 'bin-drop') return;
    const nextRot = (this.rotIndex + 1) % PIECE_SHAPES[this.shapeKey].length;
    // Full 2D SRS wall, floor, and tuck kicks so you can ALWAYS rotate even after landing on the stack!
    const kicks = [
      [0, 0], [0, -1], [-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [-2, 0], [2, 0], [0, 2]
    ];
    for (const [dc, dr] of kicks) {
      if (this._canPlaceAt(this.pieceCol + dc, this.pieceRow + dr, nextRot)) {
        this.rotIndex = nextRot;
        this.pieceCol += dc;
        this.pieceRow += dr;
        // Rotating refreshes lock delay so player can rotate after landing!
        this.lockTimer = 0;
        this.isGrounded = false;
        this.ctx.audio.playHop();
        this._renderFallingPiece();
        return;
      }
    }
  }

  _steerToColAndDrop(targetCol) {
    if (this.locked) return;
    const clamped = THREE.MathUtils.clamp(targetCol, 0, WELL_COLS - 1);
    const cells = this._getCurrentCells(clamped, this.pieceRow);
    const maxC = Math.max(...cells.map(([c]) => c));
    const adjCol = maxC >= WELL_COLS ? clamped - (maxC - (WELL_COLS - 1)) : clamped;
    if (this._canPlaceAt(adjCol, this.pieceRow)) {
      this.pieceCol = adjCol;
      if (this.isGrounded) this.lockTimer = 0;
      this._renderFallingPiece();
    }
    if (this.roundMode === 'bin-drop') {
      this._hardDrop();
    }
  }

  _hardDrop() {
    if (this.locked) return;
    const minRowStop = this.roundMode === 'bin-drop' ? 1 : 0;
    while (this.pieceRow > minRowStop && this._canPlaceAt(this.pieceCol, this.pieceRow - 1)) {
      this.pieceRow -= 1;
    }
    this._renderFallingPiece();
    this._lockPiece();
  }

  _lockPiece() {
    const cells = this._getCurrentCells();
    if (this.roundMode === 'bin-drop') {
      const landedCol = cells[0][0];
      let bestBin = null;
      let bestDist = Infinity;
      for (const b of this.bins) {
        const d = Math.abs(b.col - landedCol);
        if (d < bestDist) {
          bestDist = d;
          bestBin = b;
        }
      }
      if (bestBin && bestDist <= 1 && bestBin.label === this.binAnswer) {
        this.ctx.audio.playBrickSnap();
        this.winRound({
          spokenPraise: `Tetris drop! ${this.binAnswer}!`,
          bannerText: `🟦 ${this.binAnswer}!`,
          burstPos: bestBin.mesh.position.clone().add(new THREE.Vector3(0, 0.8, 0))
        });
      } else {
        this.nudgeWrong({ hint: `Steer left or right to match ${this.binAnswer}!`, mesh: this.pieceGroup });
        this._respawnPiece();
      }
      return;
    }

    // Line-clear validation: did landed cells match the exact missing gap?
    const landedKeys = new Set(cells.map(([c, r]) => `${c},${r}`));
    const exactMatch =
      landedKeys.size === this.gapCells.size &&
      Array.from(landedKeys).every((k) => this.gapCells.has(k));

    if (exactMatch) {
      this.ctx.audio.playBrickSnap();
      this.winRound({
        spokenPraise: 'Line cleared! Awesome Tetris fit!',
        bannerText: '🟦 LINE CLEAR!',
        burstPos: new THREE.Vector3(0, 1.2, -1.2)
      });
    } else {
      this.nudgeWrong({ hint: 'Rotate or slide the piece to fit neatly inside the glowing gap!', mesh: this.pieceGroup });
      this._respawnPiece();
    }
  }

  onKeyDown(code, ev) {
    if (this.locked) return;
    if (code === 'ArrowLeft' || code === 'KeyA') {
      if (ev) ev.preventDefault();
      this._movePiece(-1);
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      if (ev) ev.preventDefault();
      this._movePiece(1);
    } else if (code === 'ArrowUp' || code === 'KeyW') {
      if (ev) ev.preventDefault();
      this._rotatePiece();
    } else if (code === 'ArrowDown' || code === 'KeyS' || code === 'Space') {
      if (ev) ev.preventDefault();
      this._hardDrop();
    }
  }

  onUpdate(dt) {
    if (this.locked) return;
    const minRowStop = this.roundMode === 'bin-drop' ? 1 : 0;
    const canFall = this.pieceRow > minRowStop && this._canPlaceAt(this.pieceCol, this.pieceRow - 1);

    if (canFall) {
      this.isGrounded = false;
      this.lockTimer = 0;
      this.fallTimer += dt;
      if (this.fallTimer >= this.dropSpeed) {
        this.fallTimer = 0;
        this.pieceRow -= 1;
        this._renderFallingPiece();
      }
    } else {
      // Generous SRS lock delay (1.6s) after landing so player can still rotate & slide into the gap!
      this.isGrounded = true;
      this.lockTimer += dt;
      if (this.lockTimer >= 1.6) {
        this.lockTimer = 0;
        this._lockPiece();
      }
    }
  }
}
