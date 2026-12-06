import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { PhysicsWorld, projectPointerToZ0 } from '../core/Physics2D.js';

const PIECE_DEFS = {
  cube: {
    label: 'Square Cube',
    emoji: '🟧',
    color: 0xf97316,
    buildShapes: () => [{ type: 'poly', verts: boxV(1.3, 1.3) }],
    buildMesh: (mat) => new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 0.9), mat)
  },
  plank: {
    label: 'Long Rectangle',
    emoji: '🟦',
    color: 0x3b82f6,
    buildShapes: () => [{ type: 'poly', verts: boxV(3.2, 0.56) }],
    buildMesh: (mat) => new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.56, 0.9), mat)
  },
  triangle: {
    label: 'Triangle',
    emoji: '🔺',
    color: 0xef4444,
    buildShapes: () => [{ type: 'poly', verts: [{ x: -0.9, y: -0.5 }, { x: 0.9, y: -0.5 }, { x: 0, y: 0.95 }] }],
    buildMesh: (mat) => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.9, -0.5);
      shape.lineTo(0.9, -0.5);
      shape.lineTo(0, 0.95);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.85, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04 });
      geo.translate(0, 0, -0.425);
      return new THREE.Mesh(geo, mat);
    }
  },
  circle: {
    label: 'Rolling Circle',
    emoji: '🟡',
    color: 0xfacc15,
    buildShapes: () => [{ type: 'circle', x: 0, y: 0, r: 0.62 }],
    buildMesh: (mat) => {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.88, 22), mat);
      cyl.rotation.x = Math.PI / 2;
      return cyl;
    }
  },
  lshape: {
    label: 'L-Shape',
    emoji: '🟩',
    color: 0x22c55e,
    buildShapes: () => [
      { type: 'poly', verts: boxV(1.8, 0.58, 0, -0.45) },
      { type: 'poly', verts: boxV(0.58, 1.35, -0.61, 0.22) }
    ],
    buildMesh: (mat) => {
      const g = new THREE.Group();
      const a = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.58, 0.88), mat);
      a.position.set(0, -0.45, 0);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.35, 0.88), mat);
      b.position.set(-0.61, 0.22, 0);
      g.add(a, b);
      return g;
    }
  },
  tshape: {
    label: 'T-Shape',
    emoji: '🟪',
    color: 0xa855f7,
    buildShapes: () => [
      { type: 'poly', verts: boxV(2.1, 0.56, 0, 0.42) },
      { type: 'poly', verts: boxV(0.62, 1.2, 0, -0.3) }
    ],
    buildMesh: (mat) => {
      const g = new THREE.Group();
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.56, 0.88), mat);
      top.position.set(0, 0.42, 0);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.2, 0.88), mat);
      stem.position.set(0, -0.3, 0);
      g.add(top, stem);
      return g;
    }
  }
};

function boxV(w, h, ox = 0, oy = 0) {
  return [
    { x: ox - w / 2, y: oy - h / 2 },
    { x: ox + w / 2, y: oy - h / 2 },
    { x: ox + w / 2, y: oy + h / 2 },
    { x: ox - w / 2, y: oy + h / 2 }
  ];
}

/**
 * Tactile 3D Geometric Shape Stacking & Physics Balance Puzzle!
 * Move, rotate, and drop cubes, planks, triangles, circles, L-blocks, and T-blocks
 * onto floating platforms and seesaws, then hold steady for 3 seconds!
 */
export class PhysicsShapeBalanceGame extends MiniGame {
  static meta = {
    id: 'physics-shape-balance',
    title: 'Shape Stack & Balance',
    subtitle: 'Drop and rotate 3D geometric shapes so your tower stays balanced!',
    category: 'physics',
    skills: ['shapes', 'balance', 'physics', 'spatial-reasoning'],
    themes: ['physics', 'puzzles', 'blocks'],
    icon: '🔺',
    color: '#8b5cf6',
    rounds: 5,
    sticker: {
      id: 'sticker-shape-balancer',
      name: 'Gravity Architect',
      emoji: '🔺'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 4.6, 14.5),
      lookAt: new THREE.Vector3(0, 3.8, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x1e1b4b,
      skyHorizon: 0x3b256b,
      skyBottom: 0x17143b,
      fogColor: 0x2e1f5e,
      moonColor: 0xfde047,
      auroraStrength: 0,
      starOpacity: 0.2,
      weather: 'none',
      weatherIntensity: 0
    };
  }

  onSetup(ctx) {
    this.world = new PhysicsWorld({ gravityY: -10.2, substeps: 4, iterations: 12 });
    this.placedBodies = [];
    this.pieceQueue = [];
    this.currentPieceType = null;
    this.ghostMesh = null;
    this.aimX = 0;
    this.aimAngle = 0;
    this.dropY = 3.9;
    this.dropCooldown = 0;
    this.holdTimer = 0;
    this.targetHoldSec = 2.0;
    this.needHeightY = null;
    this.failedResetting = false;

    // Clean vertical alignment guide under hovering piece
    this.dropLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 5.2, 0.05),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.25 })
    );
    this.dropLine.position.set(0, 2.8, -0.15);
    this.group.add(this.dropLine);

    this._dom = ctx.engine.renderer.domElement;
    this._touchAiming = false;
    this._onPointerMove = (ev) => {
      if (this.locked || !this.currentPieceType) return;
      if (ev.pointerType === 'touch' && !this._touchAiming) return;
      if (ev.pointerType === 'touch') ev.preventDefault();
      const pt = projectPointerToZ0(ev.clientX, ev.clientY, this._dom, this.ctx.camera);
      if (pt) {
        this.aimX = Math.max(-5.2, Math.min(5.2, pt.x));
      }
    };
    this._onPointerDown = (ev) => {
      if (this.locked || !this.currentPieceType || this.dropCooldown > 0) return;
      if (ev.button === 2) {
        this._rotatePiece();
        return;
      }
      const pt = projectPointerToZ0(ev.clientX, ev.clientY, this._dom, this.ctx.camera);
      if (pt && Math.abs(pt.x) <= 6.2 && pt.y >= 0.4 && pt.y <= 8.6) {
        this.aimX = Math.max(-5.2, Math.min(5.2, pt.x));
        if (ev.pointerType === 'touch') {
          // On phones: drag finger horizontally to aim, release to drop!
          ev.preventDefault();
          this._touchAiming = true;
        } else {
          this._dropCurrentPiece();
        }
      }
    };
    this._onPointerUp = (ev) => {
      if (!this._touchAiming) return;
      this._touchAiming = false;
      if (!this.locked && this.currentPieceType && this.dropCooldown <= 0) {
        const pt = projectPointerToZ0(ev.clientX, ev.clientY, this._dom, this.ctx.camera);
        if (pt) this.aimX = Math.max(-5.2, Math.min(5.2, pt.x));
        this._dropCurrentPiece();
      }
    };
    this._onContextMenu = (ev) => {
      ev.preventDefault();
    };

    this._dom.addEventListener('pointermove', this._onPointerMove);
    this._dom.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', () => { this._touchAiming = false; });
    this._dom.addEventListener('contextmenu', this._onContextMenu);

    this.world.onCollision = (_a, _b, speed) => {
      if (speed > 2.2) {
        this.ctx.audio.playWoodHit(Math.min(1, speed / 10));
      }
    };
  }

  onExit() {
    if (this._dom) {
      if (this._onPointerMove) this._dom.removeEventListener('pointermove', this._onPointerMove);
      if (this._onPointerDown) this._dom.removeEventListener('pointerdown', this._onPointerDown);
      if (this._onContextMenu) this._dom.removeEventListener('contextmenu', this._onContextMenu);
    }
    if (this._onPointerUp) window.removeEventListener('pointerup', this._onPointerUp);
  }

  onKeyDown(code) {
    if (this.locked) return;
    if (code === 'KeyR' || code === 'ArrowUp' || code === 'KeyW') {
      this._rotatePiece();
    } else if (code === 'Space' || code === 'Enter' || code === 'ArrowDown' || code === 'KeyS') {
      this._dropCurrentPiece();
    }
  }

  onRoundStart(roundIndex, level) {
    this.currentRoundIdx = roundIndex;
    this.currentLevel = level;
    this._buildStackRound(roundIndex, level);
  }

  _resetStack() {
    if (this.locked) return;
    this.ctx.audio.playClick();
    this.clearRound();
    this._buildStackRound(this.currentRoundIdx, this.currentLevel);
  }

  _addPlatform(x, y, w, h, color = 0x334155) {
    const body = this.world.addBox(x, y, w, h, { isStatic: true, friction: 0.78, restitution: 0.1 });
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 1.4),
      new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2 })
    );
    mesh.position.set(x, y, 0);
    mesh.receiveShadow = true;
    this.roundGroup.add(mesh);
    body.mesh = mesh;
    return body;
  }

  _buildStackRound(roundIndex, level) {
    this.world.clear();
    this.placedBodies = [];
    this.currentPieceType = null;
    this.ghostMesh = null;
    this.aimX = 0;
    this.aimAngle = 0;
    this.holdTimer = 0;
    this.needHeightY = null;
    this.failedResetting = false;

    const rounds = [
      // 0: Wide, super friendly starter stack
      {
        title: 'Stack all 4 shapes gently on the platform!',
        setup: () => {
          this._addPlatform(0, 0.7, 7.6, 0.65, 0x475569);
        },
        pieces: ['plank', 'cube', 'cube', 'triangle']
      },
      // 1: Wide Twin Pillars Bridge!
      {
        title: 'Bridge the two pillars and stack the shapes!',
        setup: () => {
          this._addPlatform(-2.0, 0.9, 2.1, 1.0, 0x0ea5e9);
          this._addPlatform(2.0, 0.9, 2.1, 1.0, 0x0ea5e9);
        },
        pieces: ['plank', 'cube', 'cube', 'triangle']
      },
      // 2: Gentle Stabilized Seesaw!
      {
        title: 'Balance shapes on both sides of the seesaw!',
        setup: () => {
          const tri = new THREE.Mesh(
            new THREE.ConeGeometry(0.85, 1.35, 3),
            new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
          );
          tri.position.set(0, 0.9, -0.2);
          this.roundGroup.add(tri);

          const beam = this.world.addBox(0, 1.65, 8.2, 0.46, {
            density: 2.2,
            friction: 0.88,
            restitution: 0.04,
            angularDamping: 0.24
          });
          const beamMesh = new THREE.Mesh(
            new THREE.BoxGeometry(8.2, 0.46, 1.25),
            new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 })
          );
          beamMesh.receiveShadow = true;
          this.roundGroup.add(beamMesh);
          beam.mesh = beamMesh;
          this.world.addPinJoint(beam, 0, 1.65);
          // Friendly close safety bumpers so seesaw only tilts gently!
          this._addPlatform(-3.5, 0.9, 0.9, 0.6, 0x475569);
          this._addPlatform(3.5, 0.9, 0.9, 0.6, 0x475569);
        },
        pieces: ['cube', 'cube', 'plank', 'triangle']
      },
      // 3: Keep the Yellow Circle Cozy!
      {
        title: 'Place blocks and keep the yellow circle safe!',
        setup: () => {
          this._addPlatform(0, 0.7, 6.8, 0.65, 0x475569);
          this._addPlatform(-3.2, 1.35, 0.45, 0.9, 0x64748b);
          this._addPlatform(3.2, 1.35, 0.45, 0.9, 0x64748b);
        },
        pieces: ['plank', 'lshape', 'circle', 'cube', 'triangle']
      },
      // 4: Friendly Star Tower!
      {
        title: 'Stack shapes up to reach the golden star line!',
        setup: () => {
          this._addPlatform(0, 0.7, 6.6, 0.65, 0x6366f1);
          this.needHeightY = 3.9;
          const line = new THREE.Mesh(
            new THREE.BoxGeometry(9.6, 0.09, 0.1),
            new THREE.MeshBasicMaterial({ color: 0xfacc15 })
          );
          line.position.set(0, this.needHeightY, 0.45);
          this.roundGroup.add(line);
        },
        pieces: level >= 3 ? ['plank', 'cube', 'cube', 'lshape', 'cube', 'triangle'] : ['plank', 'cube', 'cube', 'plank', 'triangle']
      }
    ];

    const spec = rounds[roundIndex % rounds.length];
    spec.setup();
    this.roundTitle = spec.title;
    this.pieceQueue = [...spec.pieces];
    this._spawnNextGhost();
    this._syncHUD();
  }

  _spawnNextGhost() {
    if (this.ghostMesh) {
      this.roundGroup.remove(this.ghostMesh);
      this.ghostMesh = null;
    }
    this.aimAngle = 0;

    if (!this.pieceQueue.length) {
      this.currentPieceType = null;
      this.dropLine.visible = false;
      this._syncHUD();
      return;
    }

    this.currentPieceType = this.pieceQueue[0];
    const def = PIECE_DEFS[this.currentPieceType];
    const mat = new THREE.MeshStandardMaterial({
      color: def.color,
      transparent: true,
      opacity: 0.78,
      emissive: def.color,
      emissiveIntensity: 0.22
    });
    this.ghostMesh = def.buildMesh(mat);
    this.ghostMesh.position.set(this.aimX, this.dropY, 0);
    this.roundGroup.add(this.ghostMesh);
    this.dropLine.visible = true;
    this._syncHUD();
  }

  _computeGentleDropY() {
    let highest = 1.6;
    for (const b of this.placedBodies) {
      if (b.aabb.maxY > highest) highest = b.aabb.maxY;
    }
    return Math.min(7.1, Math.max(3.6, highest + 1.8));
  }

  _rotatePiece() {
    if (!this.ghostMesh) return;
    this.ctx.audio.playClick();
    this.aimAngle += Math.PI / 2;
    this.ghostMesh.rotation.z = this.aimAngle;
  }

  _dropCurrentPiece() {
    if (!this.currentPieceType || this.dropCooldown > 0 || this.locked) return;
    const type = this.pieceQueue.shift();
    const def = PIECE_DEFS[type];
    const rawShapes = def.buildShapes();
    const spawnY = this.dropY;

    // Rotate shapes around local origin before placing at (aimX, spawnY)
    const cos = Math.cos(this.aimAngle);
    const sin = Math.sin(this.aimAngle);
    const worldShapes = rawShapes.map((s) => {
      if (s.type === 'circle') {
        return {
          type: 'circle',
          x: this.aimX + s.x * cos - s.y * sin,
          y: spawnY + s.x * sin + s.y * cos,
          r: s.r
        };
      }
      return {
        type: 'poly',
        verts: s.verts.map((v) => ({
          x: this.aimX + v.x * cos - v.y * sin,
          y: spawnY + v.x * sin + v.y * cos
        }))
      };
    });

    const body = this.world.addCompoundFromWorldShapes(worldShapes, {
      density: 1.4,
      friction: 0.86,
      restitution: 0.04,
      angularDamping: 0.14,
      linearDamping: 0.03
    });

    // Build visual mesh in body-local coordinates so rotation matches true center of mass!
    const mat = new THREE.MeshStandardMaterial({
      color: def.color,
      roughness: 0.38,
      metalness: 0.1
    });
    const wrapper = new THREE.Group();
    const inner = def.buildMesh(mat);
    inner.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    inner.position.set(this.aimX - body.x, spawnY - body.y, 0);
    inner.rotation.z = this.aimAngle;
    wrapper.add(inner);
    wrapper.position.set(body.x, body.y, 0);
    this.roundGroup.add(wrapper);
    body.mesh = wrapper;

    this.placedBodies.push(body);
    this.dropCooldown = 0.42;
    this.ctx.audio.playDrawDrop();
    this._spawnNextGhost();
  }

  _syncHUD() {
    if (this.currentPieceType) {
      const def = PIECE_DEFS[this.currentPieceType];
      this.ctx.hud.setPrompt({
        display: `${def.emoji} Drop ${def.label} (${this.pieceQueue.length} left) — ${this.roundTitle}`,
        spoken: this.placedBodies.length === 0 ? this.roundTitle : null
      });
    } else {
      const rem = Math.max(0, Math.ceil(this.targetHoldSec - this.holdTimer));
      this.ctx.hud.setPrompt({
        display: `⏱️ Hold steady! Balancing... ${rem}`,
        spoken: null
      });
    }

    this.ctx.hud.setChoices([
      {
        label: '🔄 Rotate 90°',
        sublabel: 'Or press R',
        color: '#7c3aed',
        onClick: () => this._rotatePiece()
      },
      {
        label: '⬇️ Drop Shape',
        sublabel: 'Or Click / Space',
        color: '#16a34a',
        onClick: () => this._dropCurrentPiece()
      },
      {
        label: '🗑️ Reset Stack',
        sublabel: 'Try fresh',
        color: '#dc2626',
        onClick: () => this._resetStack()
      }
    ]);
  }

  onUpdate(dt) {
    if (this.dropCooldown > 0) this.dropCooldown = Math.max(0, this.dropCooldown - dt);

    // Keyboard steering for the hovering ghost piece
    if (this.currentPieceType && !this.locked) {
      const left = this.isKeyDown('ArrowLeft') || this.isKeyDown('KeyA');
      const right = this.isKeyDown('ArrowRight') || this.isKeyDown('KeyD');
      if (left) this.aimX = Math.max(-5.2, this.aimX - dt * 5.8);
      if (right) this.aimX = Math.min(5.2, this.aimX + dt * 5.8);
      const targetDropY = this._computeGentleDropY();
      this.dropY += (targetDropY - this.dropY) * Math.min(1, dt * 6);
      if (this.ghostMesh) {
        this.ghostMesh.position.set(this.aimX, this.dropY, 0);
        this.dropLine.position.set(this.aimX, this.dropY * 0.5, -0.15);
      }
    }

    this.world.step(dt);
    if (this.locked || this.failedResetting) return;

    // Check if any placed shape fell off the platform!
    for (const b of this.placedBodies) {
      if (b.y < -1.8) {
        this.failedResetting = true;
        this.ctx.audio.playWrong();
        this.ctx.hud.flashBanner('😅 Whoa, toppled over! Try balancing the weight!', 'hint');
        this.wait(950, () => {
          this.failedResetting = false;
          this._resetStack();
        });
        return;
      }
    }

    // Once all shapes are dropped, check stability countdown!
    if (!this.currentPieceType && this.placedBodies.length > 0) {
      let maxTopY = 0;
      for (const b of this.placedBodies) {
        if (b.aabb.maxY > maxTopY) maxTopY = b.aabb.maxY;
      }
      if (this.needHeightY && maxTopY < this.needHeightY - 0.15) {
        this.ctx.hud.setPrompt({
          display: '📏 Tower needs to reach the yellow line! Tap Reset Stack to try taller!',
          spoken: null
        });
        return;
      }

      const prevSec = Math.ceil(this.targetHoldSec - this.holdTimer);
      this.holdTimer += dt;
      const nextSec = Math.ceil(this.targetHoldSec - this.holdTimer);
      if (nextSec !== prevSec && nextSec > 0) {
        this.ctx.audio.playXylophone(3 - nextSec);
        this._syncHUD();
      }
      if (this.holdTimer >= this.targetHoldSec) {
        this.winRound({
          spokenPraise: 'Awesome balance! Your shape tower stood rock solid!',
          bannerText: '🔺⭐ Perfect Balance!',
          burstPos: new THREE.Vector3(0, Math.min(6, maxTopY), 0.5),
          burstType: 'stars'
        });
      }
    }
  }
}
