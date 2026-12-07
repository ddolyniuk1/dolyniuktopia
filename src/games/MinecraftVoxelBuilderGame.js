import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

const BLOCK_INFO = {
  wood: { label: '🪵 Wood', color: '#92400e', tint: 0xb45309 },
  plank: { label: '🟧 Planks', color: '#d97706', tint: 0xf59e0b },
  leaves: { label: '🌿 Leaves', color: '#16a34a', tint: 0x4ade80 },
  stone: { label: '🪨 Stone', color: '#64748b', tint: 0x94a3b8 },
  brick: { label: '🧱 Brick', color: '#dc2626', tint: 0xf87171 },
  glass: { label: '🔷 Glass', color: '#0284c7', tint: 0x7dd3fc },
  gold: { label: '🟨 Gold', color: '#eab308', tint: 0xfde047 },
  emerald: { label: '💚 Emerald', color: '#10b981', tint: 0x34d399 }
};

/**
 * Minecraft Town Building Puzzle 1: 3D Voxel Blueprint Builder!
 * Match Minecraft block materials from your hotbar and snap 3D voxel blocks into glowing
 * blueprint slots to construct trees, bridges, cottages, watchtowers, and castle gates!
 */
export class MinecraftVoxelBuilderGame extends MiniGame {
  static meta = {
    id: 'minecraft-voxel-builder',
    title: 'Voxel Blueprint Builder',
    subtitle: 'Pick matching Minecraft blocks and build 3D houses, bridges, and towers!',
    category: 'physics',
    skills: ['building', 'shapes', 'spatial-reasoning', 'matching'],
    themes: ['minecraft', 'voxel', 'building'],
    icon: '⛏️',
    color: '#16a34a',
    rounds: 5,
    sticker: {
      id: 'sticker-minecraft-builder',
      name: 'Master Voxel Architect',
      emoji: '⛏️'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.2, 13.6),
      lookAt: new THREE.Vector3(0, 2.3, 0)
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
    // Grassy voxel meadow base
    const base = MeshFactory.createStagePlatform({
      radius: 9.2,
      topColor: 0x22c55e,
      rimColor: 0x78350f
    });
    this.group.add(base);

    // Decorative background voxel trees & crafting table
    for (const [tx, tz] of [[-5.8, -3.5], [5.8, -3.5]]) {
      const tree = MeshFactory.createVoxelTree({ scale: 0.9 });
      tree.position.set(tx, 0.1, tz);
      this.group.add(tree);
    }
    const table = MeshFactory.createVoxelBlock('craft', { size: 1.05 });
    table.position.set(-4.6, 0.62, 1.8);
    this.group.add(table);
  }

  onRoundStart(roundIndex, level) {
    this.level = level;
    this.slots = [];
    this.placedCount = 0;

    const blueprints = [
      // 0: Minecraft Oak Tree
      {
        name: 'Oak Tree',
        blocks: [
          [0, 0, 'wood'], [0, 1, 'wood'], [0, 2, 'wood'],
          [-1, 3, 'leaves'], [0, 3, 'leaves'], [1, 3, 'leaves'],
          [0, 4, 'leaves']
        ]
      },
      // 1: Stone Arch Bridge
      {
        name: 'Stone Arch Bridge',
        blocks: [
          [-2, 0, 'stone'], [2, 0, 'stone'],
          [-2, 1, 'stone'], [-1, 1, 'plank'], [0, 1, 'plank'], [1, 1, 'plank'], [2, 1, 'stone'],
          [0, 2, 'gold']
        ]
      },
      // 2: Cozy Village Cottage
      {
        name: 'Village Cottage',
        blocks: [
          [-2, 0, 'stone'], [-1, 0, 'plank'], [1, 0, 'plank'], [2, 0, 'stone'],
          [-2, 1, 'plank'], [-1, 1, 'glass'], [0, 1, 'plank'], [1, 1, 'glass'], [2, 1, 'plank'],
          [-1, 2, 'brick'], [0, 2, 'brick'], [1, 2, 'brick'],
          [0, 3, 'brick']
        ]
      },
      // 3: Lookout Watchtower
      {
        name: 'Watchtower',
        blocks: [
          [-1, 0, 'stone'], [0, 0, 'stone'], [1, 0, 'stone'],
          [-1, 1, 'plank'], [1, 1, 'plank'],
          [-1, 2, 'stone'], [0, 2, 'glass'], [1, 2, 'stone'],
          [-1, 3, 'brick'], [0, 3, 'gold'], [1, 3, 'brick']
        ]
      },
      // 4: Emerald Castle Gate
      {
        name: 'Emerald Castle Gate',
        blocks: [
          [-2, 0, 'stone'], [-1, 0, 'stone'], [1, 0, 'stone'], [2, 0, 'stone'],
          [-2, 1, 'stone'], [2, 1, 'stone'],
          [-2, 2, 'stone'], [-1, 2, 'emerald'], [0, 2, 'gold'], [1, 2, 'emerald'], [2, 2, 'stone'],
          [-2, 3, 'brick'], [0, 3, 'brick'], [2, 3, 'brick']
        ]
      }
    ];

    const bp = blueprints[roundIndex % blueprints.length];
    this.blueprintName = bp.name;
    this.materialSet = Array.from(new Set(bp.blocks.map((b) => b[2])));
    this.selectedMaterial = this.materialSet[0];

    const s = 1.12;
    const baseY = 0.65;

    bp.blocks.forEach(([gx, gy, kind], idx) => {
      const info = BLOCK_INFO[kind] || BLOCK_INFO.stone;
      const slotGroup = new THREE.Group();
      slotGroup.position.set(gx * s, baseY + gy * s, 0);

      const ghostMat = new THREE.MeshStandardMaterial({
        color: info.tint,
        emissive: info.tint,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.34,
        roughness: 0.3
      });
      const ghost = new THREE.Mesh(new THREE.BoxGeometry(s * 0.96, s * 0.96, s * 0.96), ghostMat);
      slotGroup.add(ghost);

      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(s * 0.98, s * 0.98, s * 0.98)),
        new THREE.LineBasicMaterial({ color: info.tint })
      );
      slotGroup.add(wire);

      this.roundGroup.add(slotGroup);

      const slotObj = {
        idx,
        gx,
        gy,
        kind,
        placed: false,
        slotGroup,
        ghost,
        wire,
        worldPos: slotGroup.position.clone()
      };
      this.slots.push(slotObj);

      this.makeClickable(slotGroup, () => this._tryPlaceSlot(slotObj));
    });

    this._syncUI();
  }

  _tryPlaceSlot(slotObj) {
    if (this.locked || slotObj.placed) return;

    // On Lv 1 (Easy), tapping ANY blueprint slot snaps the matching block automatically!
    const needMatch = this.level >= 2;
    if (needMatch && this.selectedMaterial !== slotObj.kind) {
      const needed = BLOCK_INFO[slotObj.kind]?.label || slotObj.kind;
      this.nudgeWrong({
        hint: `This glowing spot needs ${needed}! Tap ${needed} in the hotbar below!`,
        mesh: slotObj.slotGroup
      });
      return;
    }

    slotObj.placed = true;
    this.placedCount += 1;
    slotObj.ghost.visible = false;
    slotObj.wire.visible = false;

    const realBlock = MeshFactory.createVoxelBlock(slotObj.kind, { size: 1.1 });
    slotObj.slotGroup.add(realBlock);

    // Pop-in bounce tween!
    realBlock.scale.setScalar(0.2);
    this.ctx.engine.tween({
      duration: 0.22,
      onUpdate: (t) => {
        const ease = 1 + Math.sin(t * Math.PI) * 0.14;
        realBlock.scale.setScalar(Math.min(1, t * 1.15) * ease);
      },
      onComplete: () => realBlock.scale.setScalar(1)
    });

    if (slotObj.kind === 'stone' || slotObj.kind === 'brick') {
      this.ctx.audio.playStoneThud(0.55);
    } else if (slotObj.kind === 'glass' || slotObj.kind === 'gold' || slotObj.kind === 'emerald') {
      this.ctx.audio.playXylophone(this.placedCount % 8);
    } else {
      this.ctx.audio.playWoodHit(0.65);
    }
    this.ctx.fx.burstStars(slotObj.worldPos.clone().add(new THREE.Vector3(0, 0.2, 0.6)), 6);

    // Auto-switch selected hotbar material if none of the current material remain!
    const stillHasCurrent = this.slots.some((s) => !s.placed && s.kind === this.selectedMaterial);
    if (!stillHasCurrent) {
      const nextUnplaced = this.slots.find((s) => !s.placed);
      if (nextUnplaced) this.selectedMaterial = nextUnplaced.kind;
    }

    if (this.placedCount >= this.slots.length) {
      this.winRound({
        spokenPraise: `Awesome Minecraft building! You finished the ${this.blueprintName}!`,
        bannerText: `⛏️⭐ ${this.blueprintName} Built!`,
        burstPos: new THREE.Vector3(0, 2.8, 0.5),
        burstType: 'confetti'
      });
    } else {
      this._syncUI();
    }
  }

  _syncUI() {
    const remaining = this.slots.length - this.placedCount;
    const selInfo = BLOCK_INFO[this.selectedMaterial] || BLOCK_INFO.plank;
    const needMatch = this.level >= 2;
    this.ctx.hud.setPrompt({
      display: needMatch
        ? `⛏️ Build the ${this.blueprintName}! Selected: ${selInfo.label} (${remaining} left)`
        : `⛏️ Tap the glowing blocks to build the ${this.blueprintName}! (${remaining} left)`,
      spoken:
        this.placedCount === 0
          ? needMatch
            ? `Let's build the ${this.blueprintName}! Pick a block from the hotbar and tap the matching glowing spot!`
            : `Let's build the ${this.blueprintName}! Tap the glowing blocks to snap them into place!`
          : null
    });

    const choices = this.materialSet.map((kind) => {
      const info = BLOCK_INFO[kind];
      const leftOfKind = this.slots.filter((s) => !s.placed && s.kind === kind).length;
      const isSelected = kind === this.selectedMaterial;
      return {
        label: info.label,
        sublabel: leftOfKind > 0 ? (isSelected ? `✓ ${leftOfKind} left` : `${leftOfKind} left`) : '✅ Done',
        color: isSelected ? '#16a34a' : info.color,
        onClick: () => {
          this.ctx.audio.playClick();
          this.selectedMaterial = kind;
          this._syncUI();
        }
      };
    });

    // Helper button for voice / quick-build accessibility
    choices.push({
      label: '✨ Place 1',
      sublabel: 'Auto-snap',
      color: '#2563eb',
      onClick: () => {
        const next = this.slots.find((s) => !s.placed && s.kind === this.selectedMaterial) || this.slots.find((s) => !s.placed);
        if (next) {
          this.selectedMaterial = next.kind;
          this._tryPlaceSlot(next);
        }
      }
    });

    this.ctx.hud.setChoices(choices);
  }

  onUpdate(_dt, elapsed) {
    for (const s of this.slots || []) {
      if (!s.placed && s.ghost) {
        const active = this.level < 2 || s.kind === this.selectedMaterial;
        s.ghost.material.opacity = active ? 0.34 + Math.sin(elapsed * 4.5 + s.idx) * 0.14 : 0.14;
      }
    }
  }
}
