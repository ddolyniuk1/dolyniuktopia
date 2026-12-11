import * as THREE from 'three';
import { MiniGame, disposeObject3D } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

const GRID_N = 21; // 21x21 cells (-10..+10)
const HALF_N = 10;
const CELL_SIZE = 1.6;
const BLOCK_H = 0.65;

const BUILD_COLORS = [
  { name: 'Red', hex: 0xef4444, css: '#ef4444' },
  { name: 'Blue', hex: 0x2563eb, css: '#2563eb' },
  { name: 'Yellow', hex: 0xfacc15, css: '#eab308' },
  { name: 'Green', hex: 0x22c55e, css: '#16a34a' }
];

const LEGO_WORDS = {
  1: [
    { word: 'CAT', emoji: '🐱' },
    { word: 'DOG', emoji: '🐶' },
    { word: 'HAT', emoji: '🎩' }
  ],
  2: [
    { word: 'STAR', emoji: '⭐' },
    { word: 'TREE', emoji: '🌲' },
    { word: 'LEGO', emoji: '🧱' }
  ],
  3: [
    { word: 'BRICK', emoji: '🧱' },
    { word: 'BLOCK', emoji: '🟨' },
    { word: 'HOUSE', emoji: '🏠' }
  ],
  4: [
    { word: 'ROCKET', emoji: '🚀' },
    { word: 'CASTLE', emoji: '🏰' },
    { word: 'BRIDGE', emoji: '🌉' }
  ]
};

/**
 * LEGOLAND Open World (Minecraft-style LEGO Open World!):
 * Explore a 3D studded LEGO terrain with hills, river bridge, forest & quarry,
 * jump onto brick ledges, mine/collect LEGO bricks, build freely on any tile,
 * and complete 5 educational Master Builder quests!
 */
export class LegoOpenWorldGame extends MiniGame {
  static meta = {
    id: 'lego-open-world',
    title: 'LEGO Brick World',
    subtitle: 'Minecraft-style LEGO open world! Roam, jump, mine & snap bricks!',
    category: 'both',
    skills: ['counting', 'addition', 'multiplication', 'spelling', 'spatial-building'],
    themes: ['legoland', 'lego'],
    icon: '🧱',
    color: '#ef4444',
    rounds: 5,
    sticker: {
      id: 'sticker-lego-open-world',
      name: 'LEGO Open-World Master',
      emoji: '🧱'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 9.6, 17.5),
      lookAt: new THREE.Vector3(0, 1.2, 4.0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0284c7,
      skyHorizon: 0x93c5fd,
      fogColor: 0x60a5fa,
      fogDensity: 0.0085,
      moonColor: 0xfde047
    };
  }

  onSetup() {
    this.grid = [];
    this.placedGroup = new THREE.Group();
    this.group.add(this.placedGroup);

    this.buildModeColorIdx = -1; // -1 = Mine/Explore, 0..3 = Place Brick Color
    this.playerPos = new THREE.Vector3(0, 0, 6.4);
    this.playerVelY = 0;
    this.playerFacing = Math.PI;
    this.walkTime = 0;
    this.walkTarget = null;
    this.pendingAction = null;

    this._initTerrainGrid();
    this._buildTerrainMeshes();
    this._buildOpenWorldLandmarks();

    this.player = MeshFactory.createLegoMinifigure({
      shirtColor: 0xef4444,
      pantsColor: 0x2563eb,
      hatColor: 0xfacc15,
      scale: 0.95
    });
    this.player.position.copy(this.playerPos);
    this.group.add(this.player);

    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.88, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide })
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.visible = false;
    this.group.add(this.selectionRing);
  }

  _cellKey(gx, gz) {
    return `${gx},${gz}`;
  }

  _gridToWorld(gx, gz) {
    return {
      x: (gx - HALF_N) * CELL_SIZE,
      z: (gz - HALF_N) * CELL_SIZE
    };
  }

  _worldToGrid(wx, wz) {
    return {
      gx: Math.max(0, Math.min(GRID_N - 1, Math.round(wx / CELL_SIZE + HALF_N))),
      gz: Math.max(0, Math.min(GRID_N - 1, Math.round(wz / CELL_SIZE + HALF_N)))
    };
  }

  _initTerrainGrid() {
    for (let gx = 0; gx < GRID_N; gx++) {
      this.grid[gx] = [];
      for (let gz = 0; gz < GRID_N; gz++) {
        let baseH = 1;
        let color = 0x22c55e; // Green LEGO base meadow
        let isWater = false;

        // River running west-to-east around gz = 9..10, bridged at gx = 9..11
        if (gz === 9) {
          if (gx >= 9 && gx <= 11) {
            baseH = 1;
            color = 0x92400e; // Brown brick bridge
          } else {
            baseH = 0;
            color = 0x0ea5e9; // Blue LEGO river
            isWater = true;
          }
        } else if (gx <= 5 && gz <= 6) {
          // NW Forest stepped hills
          baseH = gx <= 2 && gz <= 3 ? 3 : 2;
          color = baseH === 3 ? 0x15803d : 0x4ade80;
        } else if (gx >= 15 && gz <= 7) {
          // NE Brick Quarry plateau
          baseH = gx >= 17 && gz <= 4 ? 3 : 2;
          color = baseH === 3 ? 0xd97706 : 0xfbbf24;
        } else if (gx >= 15 && gz >= 14) {
          // SE Sandy LEGO Beach Hill
          baseH = 2;
          color = 0xfde047;
        } else if (gx <= 4 && gz >= 14) {
          // SW Hill
          baseH = 2;
          color = 0x16a34a;
        } else if (gx >= 8 && gx <= 12 && gz >= 12 && gz <= 16) {
          // Flat Builder Plaza
          baseH = 1;
          color = 0x94a3b8;
        }

        this.grid[gx][gz] = {
          gx,
          gz,
          baseH,
          color,
          isWater,
          placed: [] // user-placed bricks!
        };
      }
    }
  }

  _getSurfaceY(gx, gz) {
    const cell = this.grid[gx]?.[gz];
    if (!cell) return BLOCK_H;
    return (cell.baseH + cell.placed.length) * BLOCK_H;
  }

  _getSurfaceYAtWorld(wx, wz) {
    const { gx, gz } = this._worldToGrid(wx, wz);
    return this._getSurfaceY(gx, gz);
  }

  _buildTerrainMeshes() {
    const totalCells = GRID_N * GRID_N;
    const blockGeo = new THREE.BoxGeometry(CELL_SIZE * 0.98, 1, CELL_SIZE * 0.98);
    const blockMat = new THREE.MeshStandardMaterial({ roughness: 0.34, metalness: 0.06 });
    const blockInst = new THREE.InstancedMesh(blockGeo, blockMat, totalCells);
    blockInst.receiveShadow = true;
    blockInst.castShadow = true;

    const studGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.09, 10);
    const studMat = new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.06 });
    const studInst = new THREE.InstancedMesh(studGeo, studMat, totalCells * 4);
    studInst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let bi = 0;
    let si = 0;

    for (let gx = 0; gx < GRID_N; gx++) {
      for (let gz = 0; gz < GRID_N; gz++) {
        const cell = this.grid[gx][gz];
        const { x, z } = this._gridToWorld(gx, gz);
        const h = Math.max(0.32, cell.baseH * BLOCK_H);
        const topY = cell.baseH * BLOCK_H;

        dummy.position.set(x, topY - h / 2, z);
        dummy.scale.set(1, h, 1);
        dummy.updateMatrix();
        blockInst.setMatrixAt(bi, dummy.matrix);
        col.setHex(cell.color);
        blockInst.setColorAt(bi, col);
        bi++;

        for (const sx of [-0.36, 0.36]) {
          for (const sz of [-0.36, 0.36]) {
            dummy.position.set(x + sx, topY + 0.04, z + sz);
            dummy.scale.set(1, cell.isWater ? 0.2 : 1, 1);
            dummy.updateMatrix();
            studInst.setMatrixAt(si, dummy.matrix);
            studInst.setColorAt(si, col);
            si++;
          }
        }
      }
    }

    blockInst.instanceMatrix.needsUpdate = true;
    if (blockInst.instanceColor) blockInst.instanceColor.needsUpdate = true;
    studInst.instanceMatrix.needsUpdate = true;
    if (studInst.instanceColor) studInst.instanceColor.needsUpdate = true;

    this.terrainGroup = new THREE.Group();
    this.terrainGroup.add(blockInst, studInst);
    this.group.add(this.terrainGroup);

    this.makeClickable(
      this.terrainGroup,
      (hit) => this._onTerrainClick(hit),
      { persistent: true, hoverScale: 1.0, cursor: 'pointer' }
    );
  }

  _buildOpenWorldLandmarks() {
    // Builder Pad at grid (10, 14) => x = 0, z = +6.4
    const padPos = this._gridToWorld(10, 14);
    const padY = this._getSurfaceY(10, 14);

    this.builderPad = new THREE.Group();
    this.builderPad.position.set(padPos.x, padY, padPos.z);
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.7, 1.9, 0.16, 24),
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x16a34a,
        emissiveIntensity: 0.5
      })
    );
    baseDisc.position.y = 0.08;
    this.builderPad.add(baseDisc);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.6, 0.1, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0x86efac })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.22;
    this.builderPad.add(ring);
    this.group.add(this.builderPad);
    this.makeClickable(
      this.builderPad,
      () => this._walkToAndAction(padPos.x, padPos.z, () => this._trySubmitBuilderPad()),
      { persistent: true, hoverScale: 1.05 }
    );

    // Drop-1 Recycle Pad at (7, 14) => x = -4.8, z = +6.4
    const dropPos = this._gridToWorld(7, 14);
    this.recyclePad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.2, 0.16, 20),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.45 })
    );
    this.recyclePad.position.set(dropPos.x, this._getSurfaceY(7, 14) + 0.08, dropPos.z);
    this.group.add(this.recyclePad);
    this.makeClickable(
      this.recyclePad,
      () => this._walkToAndAction(dropPos.x, dropPos.z, () => this._dropOneBrick()),
      { persistent: true, hoverScale: 1.06 }
    );

    // Decorative LEGO trees around hills & borders
    const treeCoords = [
      [1, 2],
      [4, 4],
      [2, 16],
      [17, 16],
      [18, 12],
      [6, 1]
    ];
    for (const [gx, gz] of treeCoords) {
      const { x, z } = this._gridToWorld(gx, gz);
      const y = this._getSurfaceY(gx, gz);
      const tree = MeshFactory.createLegoTree({ scale: 1.05 });
      tree.position.set(x, y, z);
      this.group.add(tree);
    }
  }

  _onTerrainClick(hit) {
    if (!hit?.point) return;
    const { gx, gz } = this._worldToGrid(hit.point.x, hit.point.z);
    const { x, z } = this._gridToWorld(gx, gz);

    if (this.buildModeColorIdx >= 0) {
      const colSpec = BUILD_COLORS[this.buildModeColorIdx];
      this._walkToAndAction(x, z, () => this._placeUserBrick(gx, gz, colSpec.hex), 4.6);
    } else {
      this.pendingAction = null;
      this.walkTarget = { x: hit.point.x, z: hit.point.z };
    }
  }

  _placeUserBrick(gx, gz, colorHex) {
    const cell = this.grid[gx]?.[gz];
    if (!cell || cell.isWater || cell.placed.length >= 4) {
      this.ctx.audio.playWrong();
      return;
    }
    const { x, z } = this._gridToWorld(gx, gz);
    const baseY = this._getSurfaceY(gx, gz);
    const brick = MeshFactory.createLegoBrick({
      cols: 2,
      rows: 2,
      heightUnits: 1,
      color: colorHex,
      scale: 1.38
    });
    // Adjust exact height to match BLOCK_H for clean stacking
    const dims = brick.userData.brickDims;
    const sy = BLOCK_H / Math.max(0.1, dims.height * 1.38);
    brick.scale.set(1.38, 1.38 * sy, 1.38);
    brick.position.set(x, baseY, z);
    this.placedGroup.add(brick);
    const brickEntry = this.makeClickable(brick, () => {
      if (this.buildModeColorIdx >= 0) {
        const colSpec = BUILD_COLORS[this.buildModeColorIdx];
        this._walkToAndAction(x, z, () => this._placeUserBrick(gx, gz, colSpec.hex), 4.6);
      } else {
        this._walkToAndAction(x, z, () => this._removeUserBrick(gx, gz), 4.2);
      }
    }, { persistent: true, hoverScale: 1.04 });
    cell.placed.push({ color: colorHex, mesh: brick, entry: brickEntry });

    this.ctx.audio.playBrickSnap();
    this.ctx.fx.burstConfetti(new THREE.Vector3(x, baseY + 0.6, z), [colorHex], 10);
  }

  _removeUserBrick(gx, gz) {
    const cell = this.grid[gx]?.[gz];
    if (!cell || cell.placed.length === 0) return;
    const item = cell.placed.pop();
    if (item.entry) this.ctx.engine.unregisterInteractive(item.entry);
    this.placedGroup.remove(item.mesh);
    disposeObject3D(item.mesh);
    this.ctx.audio.playBrickSnap();
  }

  _walkToAndAction(tx, tz, actionFn, reach = 3.2) {
    const dist = Math.hypot(tx - this.playerPos.x, tz - this.playerPos.z);
    if (dist <= reach) {
      this.walkTarget = null;
      this.pendingAction = null;
      actionFn();
    } else {
      this.walkTarget = { x: tx, z: tz };
      this.pendingAction = { x: tx, z: tz, reach, fn: actionFn };
    }
  }

  _syncModeChoices() {
    const choices = [
      {
        label: this.buildModeColorIdx === -1 ? '⛏️ Mine (Active)' : '⛏️ Mine Mode',
        color: '#475569',
        onClick: () => {
          this.buildModeColorIdx = -1;
          this.ctx.audio.playClick();
          this._syncModeChoices();
        }
      },
      ...BUILD_COLORS.map((c, idx) => ({
        label: this.buildModeColorIdx === idx ? `🧱 ${c.name} ✓` : `🧱 ${c.name}`,
        color: c.css,
        onClick: () => {
          this.buildModeColorIdx = idx;
          this.ctx.audio.playClick();
          this._syncModeChoices();
        }
      }))
    ];
    this.ctx.hud.setChoices(choices);
  }

  onRoundStart(roundIndex, level) {
    this.questCollectibles = [];
    this.blueprintSlots = [];
    this.bagCount = 0;
    this.padExisting = 0;
    this.questType = 'collect';
    this.padCooldown = 0;

    // Reset player near Builder Plaza safely
    this.playerPos.set(0, this._getSurfaceY(10, 13), 4.8);
    this.playerVelY = 0;
    this.walkTarget = null;
    this.pendingAction = null;

    if (roundIndex === 0) {
      this._setupCollectQuest(level);
    } else if (roundIndex === 1) {
      this._setupMathSupplyQuest(level);
    } else if (roundIndex === 2) {
      this._setupBlueprintQuest(level);
    } else if (roundIndex === 3) {
      this._setupWordHuntQuest(level);
    } else {
      this._setupArrayFinaleQuest(level);
    }

    this._syncModeChoices();
  }

  _spawnWorldBrick(gx, gz, { color, label = '', onCollect, sub = '' }) {
    const { x, z } = this._gridToWorld(gx, gz);
    const y = this._getSurfaceY(gx, gz);
    const brick = MeshFactory.createLegoBrick({
      cols: 2,
      rows: 2,
      heightUnits: 1,
      color,
      label,
      subtext: sub,
      scale: 1.4
    });
    brick.position.set(x, y + 0.25, z);
    this.roundGroup.add(brick);

    const item = { mesh: brick, x, z, baseY: y + 0.25, collected: false, onCollect };
    this.questCollectibles.push(item);

    this.makeClickable(brick, () => {
      if (item.collected) return;
      this._walkToAndAction(x, z, () => {
        if (!item.collected) onCollect(item);
      }, 3.6);
    }, { hoverScale: 1.12 });

    return item;
  }

  _setupCollectQuest(level) {
    this.questType = 'collect';
    this.targetNeed = level === 1 ? 3 : level === 2 ? 5 : level === 3 ? 7 : 9;

    const spots = shuffle([
      [4, 4], [2, 2], [6, 5], [14, 5], [17, 3], [16, 6],
      [3, 15], [5, 17], [16, 15], [18, 13], [10, 6], [12, 4]
    ]);
    const total = Math.min(spots.length, this.targetNeed + 3);
    for (let i = 0; i < total; i++) {
      const [gx, gz] = spots[i];
      this._spawnWorldBrick(gx, gz, {
        color: 0xef4444,
        onCollect: (item) => {
          item.collected = true;
          item.mesh.visible = false;
          this.bagCount += 1;
          this.ctx.audio.playBrickSnap();
          this.ctx.fx.burstConfetti(new THREE.Vector3(item.x, item.baseY + 0.5, item.z), [0xef4444, 0xfacc15], 14);
          this._updateQuestBanner();
        }
      });
    }

    this.ctx.hud.setPrompt({
      display: `🧱 Explore & mine ${this.targetNeed} Red LEGO Bricks (0/${this.targetNeed}), then step on the Green Pad!`,
      spoken: `Explore the LEGO open world! Collect ${this.targetNeed} red LEGO bricks, then step onto the green builder pad!`
    });
  }

  _setupMathSupplyQuest(level) {
    this.questType = 'collect';
    this.padExisting = level === 1 ? 2 : level === 2 ? 3 : level === 3 ? 5 : 6;
    const needMore = level === 1 ? 2 : level === 2 ? 4 : level === 3 ? 5 : 7;
    this.targetNeed = needMore;
    const goalTotal = this.padExisting + needMore;

    const crateTile = MeshFactory.createBlockTile(`${this.padExisting} + ? = ${goalTotal}`, {
      width: 2.8,
      height: 1.2,
      color: 0x2563eb,
      bg: '#0f172a',
      border: '#93c5fd'
    });
    const padPos = this._gridToWorld(10, 14);
    crateTile.position.set(padPos.x, this._getSurfaceY(10, 14) + 2.2, padPos.z - 1.5);
    this.roundGroup.add(crateTile);

    const spots = shuffle([
      [3, 5], [1, 3], [5, 2], [15, 4], [18, 2], [16, 7],
      [4, 13], [2, 17], [17, 15], [15, 17], [10, 4], [12, 7]
    ]);
    for (let i = 0; i < Math.min(spots.length, needMore + 3); i++) {
      const [gx, gz] = spots[i];
      this._spawnWorldBrick(gx, gz, {
        color: 0x2563eb,
        onCollect: (item) => {
          item.collected = true;
          item.mesh.visible = false;
          this.bagCount += 1;
          this.ctx.audio.playBrickSnap();
          this.ctx.fx.burstStars(new THREE.Vector3(item.x, item.baseY + 0.5, item.z), 10);
          this._updateQuestBanner(goalTotal);
        }
      });
    }

    this.goalTotal = goalTotal;
    this.ctx.hud.setPrompt({
      display: `🧱 Builder Pad has ${this.padExisting} Blue Bricks & needs ${goalTotal}! Mine ${needMore} more (0/${needMore})!`,
      spoken: `The builder pad already has ${this.padExisting} blue bricks, and needs ${goalTotal} total! Mine enough more bricks and bring them to the green pad!`
    });
  }

  _setupBlueprintQuest(level) {
    this.questType = 'blueprint';
    const slotsCount = level === 1 ? 4 : level === 2 ? 5 : level === 3 ? 6 : 8;
    const padPos = this._gridToWorld(10, 14);
    const padY = this._getSurfaceY(10, 14);
    this.blueprintIdx = 0;

    // Build a 3D LEGO Rocket / Tower blueprint right on the Builder Pad!
    const blueprintColors = [0xef4444, 0x2563eb, 0xfacc15, 0x22c55e, 0xf97316, 0xa855f7, 0x38bdf8, 0xef4444];
    for (let i = 0; i < slotsCount; i++) {
      const col = blueprintColors[i % blueprintColors.length];
      const bx = padPos.x + (i % 2 === 0 ? -0.45 : 0.45);
      const bz = padPos.z - 2.4;
      const by = padY + Math.floor(i / 2) * 0.46;
      const ghost = MeshFactory.createLegoBrick({
        cols: 2,
        rows: 2,
        heightUnits: 1,
        color: col,
        scale: 1.08,
        ghost: true
      });
      ghost.position.set(bx, by, bz);
      this.roundGroup.add(ghost);

      const slotObj = { index: i, color: col, x: bx, y: by, z: bz, ghost, built: false };
      this.blueprintSlots.push(slotObj);

      this.makeClickable(ghost, () => {
        if (slotObj.built) return;
        this._walkToAndAction(padPos.x, padPos.z, () => this._snapNextBlueprint(slotObj), 4.0);
      }, { hoverScale: 1.1 });
    }

    this.ctx.hud.setPrompt({
      display: `🏗️ Blueprint Quest! Tap the glowing LEGO slots (or press E) to snap ${slotsCount} bricks! (0/${slotsCount})`,
      spoken: `Time to build! Walk to the green builder pad and tap each glowing LEGO brick slot to build the ${slotsCount}-brick tower!`
    });
  }

  _snapNextBlueprint(slotObj) {
    if (slotObj.built) return;
    slotObj.built = true;
    slotObj.ghost.visible = false;

    const realBrick = MeshFactory.createLegoBrick({
      cols: 2,
      rows: 2,
      heightUnits: 1,
      color: slotObj.color,
      label: String(slotObj.index + 1),
      scale: 1.08
    });
    realBrick.position.set(slotObj.x, slotObj.y, slotObj.z);
    this.roundGroup.add(realBrick);
    this.ctx.audio.playBrickSnap();
    this.ctx.fx.burstConfetti(new THREE.Vector3(slotObj.x, slotObj.y + 0.5, slotObj.z), [slotObj.color, 0xfacc15], 12);

    const builtCount = this.blueprintSlots.filter((s) => s.built).length;
    const total = this.blueprintSlots.length;
    if (builtCount >= total) {
      this.winRound({
        spokenPraise: `Awesome building! All ${total} LEGO bricks snapped in place!`,
        bannerText: `🏗️ Built all ${total} LEGO bricks!`,
        burstPos: new THREE.Vector3(slotObj.x, slotObj.y + 1, slotObj.z)
      });
    } else {
      this.ctx.hud.setPrompt({
        display: `🏗️ Blueprint Quest! Snap bricks into the tower! (${builtCount}/${total})`,
        spoken: null
      });
    }
  }

  _setupWordHuntQuest(level) {
    this.questType = 'word';
    const pool = LEGO_WORDS[level] || LEGO_WORDS[2];
    const target = pool[Math.floor(Math.random() * pool.length)];
    this.wordTarget = target.word;
    this.wordCollected = '';

    const spots = shuffle([
      [4, 4], [15, 4], [10, 6], [4, 16], [16, 16], [10, 2], [17, 11], [3, 10]
    ]);
    const letters = target.word.split('');
    const decoyChars = 'XYZQ'.split('').slice(0, 2);
    const allItems = [...letters, ...decoyChars];

    allItems.forEach((ch, idx) => {
      const [gx, gz] = spots[idx % spots.length];
      const isNeeded = idx < letters.length;
      const color = [0xef4444, 0xfacc15, 0x22c55e, 0x2563eb, 0xa855f7][idx % 5];
      this._spawnWorldBrick(gx, gz, {
        color,
        label: ch,
        onCollect: (item) => {
          const expected = this.wordTarget[this.wordCollected.length];
          if (ch === expected) {
            item.collected = true;
            item.mesh.visible = false;
            this.wordCollected += ch;
            this.ctx.audio.playBrickSnap();
            this.ctx.fx.burstStars(new THREE.Vector3(item.x, item.baseY + 0.5, item.z), 12);

            if (this.wordCollected === this.wordTarget) {
              this.winRound({
                spokenPraise: `You spelled ${this.wordTarget}!`,
                bannerText: `${target.emoji} ${this.wordTarget}!`,
                burstPos: new THREE.Vector3(item.x, item.baseY + 0.8, item.z)
              });
            } else {
              const nextCh = this.wordTarget[this.wordCollected.length];
              this.ctx.hud.setPrompt({
                display: `${target.emoji} Spell ${this.wordTarget}: [${this.wordCollected}] → Find "${nextCh}"!`,
                spoken: `Great! Next find the letter ${nextCh}!`
              });
            }
          } else {
            this.nudgeWrong({
              hint: `Find the letter ${expected} next to spell ${this.wordTarget}!`,
              mesh: item.mesh
            });
          }
        }
      });
    });

    this.ctx.hud.setPrompt({
      display: `${target.emoji} Word Hunt! Roam the LEGO world & collect letters to spell ${target.word}! (Start: "${letters[0]}")`,
      spoken: `Word hunt! Roam the LEGO world and collect the letters in order to spell ${target.word}! First find ${letters[0]}!`
    });
  }

  _setupArrayFinaleQuest(level) {
    this.questType = 'collect';
    const rows = level <= 2 ? 2 : 3;
    const cols = level === 1 ? 2 : level <= 3 ? 3 : 4;
    this.targetNeed = rows * cols;
    this.goalTotal = this.targetNeed;

    const spots = shuffle([
      [2, 2], [4, 5], [7, 4], [10, 5], [14, 3], [17, 5],
      [18, 2], [16, 7], [3, 15], [6, 17], [15, 16], [18, 14], [13, 15], [1, 14]
    ]);
    for (let i = 0; i < Math.min(spots.length, this.targetNeed + 2); i++) {
      const [gx, gz] = spots[i];
      this._spawnWorldBrick(gx, gz, {
        color: 0xfacc15,
        label: '★',
        onCollect: (item) => {
          item.collected = true;
          item.mesh.visible = false;
          this.bagCount += 1;
          this.ctx.audio.playBrickSnap();
          this.ctx.fx.burstStars(new THREE.Vector3(item.x, item.baseY + 0.5, item.z), 14);
          this._updateQuestBanner();
        }
      });
    }

    this.ctx.hud.setPrompt({
      display: `👑 Master Builder Finale! Mine ${rows} × ${cols} (${this.targetNeed}) Gold Star Bricks (0/${this.targetNeed}) → Green Pad!`,
      spoken: `Master Builder finale! Mine ${rows} rows of ${cols} gold star bricks—that is ${this.targetNeed} bricks—then bring them to the green builder pad!`
    });
  }

  _updateQuestBanner(goalTotal = null) {
    if (goalTotal) {
      this.ctx.hud.setPrompt({
        display: `🧱 Bag: +${this.bagCount} Blue Bricks (Need ${this.targetNeed} more for ${goalTotal}) → Step on Green Pad!`,
        spoken: null
      });
    } else {
      this.ctx.hud.setPrompt({
        display: `🧱 Bag: ${this.bagCount} / ${this.targetNeed} Bricks → Step on Green Builder Pad!`,
        spoken: null
      });
    }
  }

  _dropOneBrick() {
    if (this.questType !== 'collect' || this.bagCount <= 0) {
      this.ctx.audio.playWrong();
      return;
    }
    this.bagCount -= 1;
    this.ctx.audio.playBrickSnap();
    this._updateQuestBanner(this.goalTotal || null);
  }

  _trySubmitBuilderPad() {
    if (this.locked) return;
    if (this.questType === 'blueprint') {
      const next = this.blueprintSlots.find((s) => !s.built);
      if (next) this._snapNextBlueprint(next);
      return;
    }
    if (this.questType !== 'collect') return;

    if (this.bagCount === this.targetNeed) {
      this.winRound({
        spokenPraise: `Awesome! Exact count of ${this.targetNeed} LEGO bricks delivered!`,
        bannerText: `🧱 Delivered ${this.targetNeed} Bricks!`,
        burstPos: this.builderPad.position.clone().add(new THREE.Vector3(0, 1.5, 0))
      });
    } else if (this.bagCount < this.targetNeed) {
      const missing = this.targetNeed - this.bagCount;
      this.nudgeWrong({
        hint: `You need ${missing} more brick${missing === 1 ? '' : 's'}!`,
        mesh: this.builderPad
      });
    } else {
      const extra = this.bagCount - this.targetNeed;
      this.nudgeWrong({
        hint: `You have ${extra} too many! Step on the Red Pad to drop ${extra}!`,
        mesh: this.builderPad
      });
    }
  }

  onKeyDown(code, ev) {
    if (code === 'Space' && this.onGround) {
      if (ev) ev.preventDefault();
      this.playerVelY = 9.4;
      this.onGround = false;
      this.ctx.audio.playHop();
    } else if (code === 'KeyB') {
      this.buildModeColorIdx = this.buildModeColorIdx >= BUILD_COLORS.length - 1 ? -1 : this.buildModeColorIdx + 1;
      this.ctx.audio.playClick();
      this._syncModeChoices();
    } else if (code === 'KeyE' || code === 'Enter') {
      // Interact with nearest blueprint slot or collectible brick
      if (this.questType === 'blueprint') {
        const next = this.blueprintSlots.find((s) => !s.built);
        if (next && Math.hypot(next.x - this.playerPos.x, next.z - this.playerPos.z) < 4.8) {
          this._snapNextBlueprint(next);
          return;
        }
      }
      for (const item of this.questCollectibles) {
        if (!item.collected && Math.hypot(item.x - this.playerPos.x, item.z - this.playerPos.z) < 3.4) {
          item.onCollect(item);
          return;
        }
      }
      const padPos = this._gridToWorld(10, 14);
      if (Math.hypot(padPos.x - this.playerPos.x, padPos.z - this.playerPos.z) < 2.6) {
        this._trySubmitBuilderPad();
      }
    }
  }

  onUpdate(dt, elapsed) {
    if (this.padCooldown > 0) this.padCooldown = Math.max(0, this.padCooldown - dt);

    const up = this.isKeyDown('KeyW') || this.isKeyDown('ArrowUp');
    const down = this.isKeyDown('KeyS') || this.isKeyDown('ArrowDown');
    const left = this.isKeyDown('KeyA') || this.isKeyDown('ArrowLeft');
    const right = this.isKeyDown('KeyD') || this.isKeyDown('ArrowRight');

    let mx = (right ? 1 : 0) - (left ? 1 : 0);
    let mz = (down ? 1 : 0) - (up ? 1 : 0);
    if (mx === 0 && mz === 0 && this.ctx?.engine?.virtualStick) {
      const vs = this.ctx.engine.virtualStick;
      if (Math.hypot(vs.x, vs.z) > 0.12) {
        mx = vs.x;
        mz = vs.z;
      }
    }
    let moving = false;
    let speed = 8.4;

    if (mx !== 0 || mz !== 0) {
      this.walkTarget = null;
      this.pendingAction = null;
      const len = Math.hypot(mx, mz);
      mx /= len;
      mz /= len;
      moving = true;
    } else if (this.walkTarget) {
      const dx = this.walkTarget.x - this.playerPos.x;
      const dz = this.walkTarget.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      const stopR = this.pendingAction ? this.pendingAction.reach * 0.75 : 0.35;
      if (dist <= stopR) {
        this.walkTarget = null;
        if (this.pendingAction) {
          const fn = this.pendingAction.fn;
          this.pendingAction = null;
          fn();
        }
      } else {
        mx = dx / dist;
        mz = dz / dist;
        moving = true;
        speed = 9.8;
      }
    }

    const bound = HALF_N * CELL_SIZE + 0.35;
    if (moving && !this.locked) {
      const tryMove = (nx, nz) => {
        if (Math.abs(nx) > bound || Math.abs(nz) > bound) return false;
        const { gx, gz } = this._worldToGrid(nx, nz);
        const cell = this.grid[gx]?.[gz];
        if (!cell || cell.isWater) return false;
        const surfY = this._getSurfaceY(gx, gz);
        // Step up smoothly by 0.45 or if jumping high enough; otherwise hop automatically for click-to-walk!
        if (surfY > this.playerPos.y + 0.7) {
          if (this.walkTarget && this.onGround && surfY <= this.playerPos.y + BLOCK_H + 0.15) {
            this.playerVelY = 8.8;
            this.onGround = false;
          }
          return false;
        }
        return true;
      };

      const nx = this.playerPos.x + mx * speed * dt;
      const nz = this.playerPos.z + mz * speed * dt;
      if (tryMove(nx, nz)) {
        this.playerPos.x = nx;
        this.playerPos.z = nz;
      } else if (tryMove(nx, this.playerPos.z)) {
        this.playerPos.x = nx;
      } else if (tryMove(this.playerPos.x, nz)) {
        this.playerPos.z = nz;
      }

      this.playerFacing = Math.atan2(mx, mz);
      this.walkTime += dt * 13;
    }

    // Vertical gravity & landing on LEGO blocks
    const floorY = this._getSurfaceYAtWorld(this.playerPos.x, this.playerPos.z);
    this.playerPos.y += this.playerVelY * dt;
    this.playerVelY -= 24 * dt;
    if (this.playerPos.y <= floorY) {
      this.playerPos.y = floorY;
      this.playerVelY = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }

    // Animate Minifigure
    this.player.position.copy(this.playerPos);
    const { rig, leftLeg, rightLeg, leftArm, rightArm } = this.player.userData;
    rig.rotation.y = this.playerFacing;
    const swing = moving && this.onGround ? Math.sin(this.walkTime) * 0.65 : 0;
    leftLeg.rotation.x = swing;
    rightLeg.rotation.x = -swing;
    leftArm.rotation.x = -swing * 0.8;
    rightArm.rotation.x = swing * 0.8;

    // Smoothly follow Minifigure across open world
    const camPos = new THREE.Vector3(this.playerPos.x, this.playerPos.y + 9.6, this.playerPos.z + 12.6);
    const camLook = new THREE.Vector3(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z - 1.4);
    this.ctx.engine.setCameraView(camPos, camLook);

    // Bob collectibles & auto-pickup when walking right over them!
    for (const item of this.questCollectibles) {
      if (item.collected) continue;
      item.mesh.position.y = item.baseY + Math.sin(elapsed * 3 + item.x) * 0.12;
      item.mesh.rotation.y = elapsed * 1.4;
      if (!this.locked && Math.hypot(this.playerPos.x - item.x, this.playerPos.z - item.z) < 1.35) {
        item.onCollect(item);
      }
    }

    // Check Builder Pad & Recycle Pad proximity
    if (!this.locked && this.padCooldown <= 0) {
      const padPos = this._gridToWorld(10, 14);
      if (Math.hypot(this.playerPos.x - padPos.x, this.playerPos.z - padPos.z) < 1.55) {
        if (this.questType === 'collect' && this.bagCount > 0) {
          this.padCooldown = 1.1;
          this._trySubmitBuilderPad();
        }
      }
      const dropPos = this._gridToWorld(7, 14);
      if (Math.hypot(this.playerPos.x - dropPos.x, this.playerPos.z - dropPos.z) < 1.25) {
        if (this.questType === 'collect' && this.bagCount > this.targetNeed) {
          this.padCooldown = 0.7;
          this._dropOneBrick();
        }
      }
    }
  }
}
