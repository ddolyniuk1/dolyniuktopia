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
      skyHorizon: 0x4c1d95,
      skyBottom: 0x17143b,
      fogColor: 0x2e1f5e,
      moonColor: 0xfde047,
      auroraColor: 0xc084fc,
      auroraStrength: 0.45,
      weather: 'stardust',
      weatherIntensity: 0.4
    };
  }

  onSetup(ctx) {
    this.world = new PhysicsWorld({ gravityY: -15.5, substeps: 4, iterations: 12 });
    this.placedBodies = [];
    this.pieceQueue = [];
    this.currentPieceType = null;
    this.ghostMesh = null;
    this.aimX = 0;
    this.aimAngle = 0;
    this.dropCooldown = 0;
    this.holdTimer = 0;
    this.targetHoldSec = 2.6;
    this.needHeightY = null;
    this.failedResetting = false;

    // Subtle drop guide rail at top
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 11.5, 8),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.35 })
    );
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 7.2, 0);
    this.group.add(rail);

    this.dropLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 6.2, 0.05),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.24 })
    );
    this.dropLine.position.set(0, 4.1, -0.15);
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
      // 0: Classic platform stack
      {
        title: 'Stack all 5 shapes so they stay balanced!',
        setup: () => {
          this._addPlatform(0, 0.7, 6.2, 0.6, 0x475569);
        },
        pieces: ['plank', 'cube', 'cube', 'plank', 'triangle']
      },
      // 1: Twin Pillars Bridge!
      {
        title: 'Bridge the two pillars and stack the shapes!',
        setup: () => {
          this._addPlatform(-2.2, 0.9, 1.6, 1.0, 0x0ea5e9);
          this._addPlatform(2.2, 0.9, 1.6, 1.0, 0x0ea5e9);
        },
        pieces: ['plank', 'plank', 'cube', 'lshape', 'triangle']
      },
      // 2: Balancing Seesaw!
      {
        title: 'Balance the tilting seesaw by placing shapes on both sides!',
        setup: () => {
          const tri = new THREE.Mesh(
            new THREE.ConeGeometry(0.85, 1.4, 3),
            new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
          );
          tri.position.set(0, 0.9, -0.2);
          this.roundGroup.add(tri);

          const beam = this.world.addBox(0, 1.7, 7.6, 0.42, { density: 1.4, friction: 0.78, restitution: 0.1 });
          const beamMesh = new THREE.Mesh(
            new THREE.BoxGeometry(7.6, 0.42, 1.25),
            new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 })
          );
          beamMesh.receiveShadow = true;
          this.roundGroup.add(beamMesh);
          beam.mesh = beamMesh;
          this.world.addPinJoint(beam, 0, 1.7);
          // Safety stop blocks below seesaw ends so it tilts without flipping 360
          this._addPlatform(-3.6, 0.3, 0.8, 0.5, 0x475569);
          this._addPlatform(3.6, 0.3, 0.8, 0.5, 0x475569);
        },
        pieces: ['cube', 'cube', 'tshape', 'lshape', 'triangle']
      },
      // 3: Keep the Circle Safe!
      {
        title: 'Trap the yellow circle so it does not roll off!',
        setup: () => {
          this._addPlatform(0, 0.7, 5.4, 0.6, 0x475569);
        },
        pieces: ['lshape', 'lshape', 'circle', 'plank', 'triangle']
      },
      // 4: Tall Skyscraper!
      {
        title: 'Build a tower past the golden star line!',
        setup: () => {
          this._addPlatform(0, 0.7, 5.2, 0.6, 0x6366f1);
          this.needHeightY = 4.6;
          const line = new THREE.Mesh(
            new THREE.BoxGeometry(9.6, 0.09, 0.1),
            new THREE.MeshBasicMaterial({ color: 0xfacc15 })
          );
          line.position.set(0, this.needHeightY, 0.45);
          this.roundGroup.add(line);
        },
        pieces: level >= 3 ? ['plank', 'cube', 'tshape', 'lshape', 'cube', 'triangle'] : ['plank', 'cube', 'cube', 'plank', 'triangle']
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
    this.ghostMesh.position.set(this.aimX, 7.2, 0);
    this.roundGroup.add(this.ghostMesh);
    this.dropLine.visible = true;
    this._syncHUD();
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

    // Rotate shapes around local origin before placing at (aimX, 7.2)
    const cos = Math.cos(this.aimAngle);
    const sin = Math.sin(this.aimAngle);
    const worldShapes = rawShapes.map((s) => {
      if (s.type === 'circle') {
        return {
          type: 'circle',
          x: this.aimX + s.x * cos - s.y * sin,
          y: 7.2 + s.x * sin + s.y * cos,
          r: s.r
        };
      }
      return {
        type: 'poly',
        verts: s.verts.map((v) => ({
          x: this.aimX + v.x * cos - v.y * sin,
          y: 7.2 + v.x * sin + v.y * cos
        }))
      };
    });

    const body = this.world.addCompoundFromWorldShapes(worldShapes, {
      density: 1.35,
      friction: 0.72,
      restitution: 0.14
    });

    // Build visual mesh in body-local coordinates so rotation matches true center of mass!
    const mat = new THREE.MeshStandardMaterial({
      color: def.color,
      roughness: 0.35,
      metalness: 0.12
    });
    const wrapper = new THREE.Group();
    const inner = def.buildMesh(mat);
    inner.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    // Offset inner by difference between original drop point (aimX, 7.2) and computed COM (body.x, body.y)
    inner.position.set(this.aimX - body.x, 7.2 - body.y, 0);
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
      if (this.ghostMesh) {
        this.ghostMesh.position.x = this.aimX;
        this.dropLine.position.x = this.aimX;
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
