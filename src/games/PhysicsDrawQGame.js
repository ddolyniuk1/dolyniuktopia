import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { PhysicsWorld, projectPointerToZ0 } from '../core/Physics2D.js';

const STROKE_COLORS = [0x38bdf8, 0xfacc15, 0xfb7185, 0x4ade80, 0xc084fc, 0xfb923c];

/**
 * Q-Style Freehand Physics Drawing Puzzle!
 * Draw any 3D shape (ramps, hooks, bridges, levers, heavy boulders) right on screen.
 * When you let go, gravity and real rigid-body physics bring your drawing to life!
 */
export class PhysicsDrawQGame extends MiniGame {
  static meta = {
    id: 'physics-draw-q',
    title: 'Draw & Drop Physics',
    subtitle: 'Draw shapes with your mouse or finger — gravity brings them to life like Q!',
    category: 'physics',
    skills: ['physics', 'problem-solving', 'shapes', 'creativity'],
    themes: ['physics', 'puzzles'],
    icon: '✏️',
    color: '#06b6d4',
    rounds: 5,
    sticker: {
      id: 'sticker-draw-physics',
      name: 'Master Physics Sketcher',
      emoji: '✏️'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 4.4, 15.0),
      lookAt: new THREE.Vector3(0, 4.1, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x10213d,
      skyHorizon: 0x1e4068,
      skyBottom: 0x0b162a,
      fogColor: 0x162f52,
      moonColor: 0xfef08a,
      weather: 'stardust',
      weatherIntensity: 0.35
    };
  }

  onSetup(ctx) {
    this.world = new PhysicsWorld({ gravityY: -16.5, substeps: 4, iterations: 10 });
    this.drawnBodies = [];
    this.drawing = false;
    this.strokePoints = [];
    this.previewGroup = new THREE.Group();
    this.group.add(this.previewGroup);
    this.colorIdx = 0;
    this.hintGroup = null;
    this.hintVisible = false;
    this.goalHoldTime = 0;
    this.puzzleState = null;

    // Tactile 3D chalkboard / workshop frame behind the XY physics plane
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(18.6, 9.6, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x172540, roughness: 0.85, metalness: 0.08 })
    );
    board.position.set(0, 4.4, -0.85);
    board.receiveShadow = true;
    this.group.add(board);

    // Subtle glowing grid lines on chalkboard
    const gridMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.14 });
    const gridPts = [];
    for (let x = -8; x <= 8; x += 2) {
      gridPts.push(new THREE.Vector3(x, 0, -0.62), new THREE.Vector3(x, 8.8, -0.62));
    }
    for (let y = 1; y <= 8; y += 2) {
      gridPts.push(new THREE.Vector3(-8.8, y, -0.62), new THREE.Vector3(8.8, y, -0.62));
    }
    const gridGeo = new THREE.BufferGeometry().setFromPoints(gridPts);
    this.group.add(new THREE.LineSegments(gridGeo, gridMat));

    // Warm wooden workshop border frame
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
    const frameSpecs = [
      [19.2, 0.45, 0.9, 0, -0.35, -0.45],
      [19.2, 0.45, 0.9, 0, 9.25, -0.45],
      [0.45, 10.0, 0.9, -9.4, 4.45, -0.45],
      [0.45, 10.0, 0.9, 9.4, 4.45, -0.45]
    ];
    for (const [w, h, d, x, y, z] of frameSpecs) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      this.group.add(m);
    }

    // Bind pointer drawing on canvas
    this._dom = ctx.engine.renderer.domElement;
    this._onPointerDown = (ev) => this._handlePointerDown(ev);
    this._onPointerMove = (ev) => this._handlePointerMove(ev);
    this._onPointerUp = () => this._handlePointerUp();

    this._dom.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);

    this.world.onCollision = (a, b, speed) => {
      if (speed > 2.4) {
        this.ctx.audio.playWoodHit(Math.min(1, speed / 12));
      }
      if (this.puzzleState && this.puzzleState.type === 'two-balls') {
        const isPair =
          (a === this.puzzleState.ball && b === this.puzzleState.ball2) ||
          (b === this.puzzleState.ball && a === this.puzzleState.ball2);
        if (isPair) this.puzzleState.met = true;
      }
      if (this.puzzleState && this.puzzleState.type === 'touch-wall') {
        const isHit =
          (a === this.puzzleState.ball && b === this.puzzleState.targetWall) ||
          (b === this.puzzleState.ball && a === this.puzzleState.targetWall);
        if (isHit) this.puzzleState.wallTouched = true;
      }
    };
  }

  onExit() {
    if (this._dom && this._onPointerDown) {
      this._dom.removeEventListener('pointerdown', this._onPointerDown);
    }
    if (this._onPointerMove) window.removeEventListener('pointermove', this._onPointerMove);
    if (this._onPointerUp) {
      window.removeEventListener('pointerup', this._onPointerUp);
      window.removeEventListener('pointercancel', this._onPointerUp);
    }
    this._clearPreview();
  }

  _getPuzzlePool(level) {
    const all = [
      { id: 'roll-star', minLevel: 1 },
      { id: 'bridge-gap', minLevel: 1 },
      { id: 'seesaw-launch', minLevel: 1 },
      { id: 'touch-left-wall', minLevel: 1 },
      { id: 'out-of-cup', minLevel: 2 },
      { id: 'two-balls-meet', minLevel: 2 },
      { id: 'lift-shelf', minLevel: 3 },
      { id: 'save-from-pit', minLevel: 2 }
    ];
    const eligible = all.filter((p) => p.minLevel <= Math.max(2, level));
    // Put signature Q puzzles first so every play session is exciting and varied
    return eligible;
  }

  onRoundStart(roundIndex, level) {
    const pool = this._getPuzzlePool(level);
    this.currentPuzzleId = pool[roundIndex % pool.length].id;
    this._buildPuzzle(this.currentPuzzleId);

    this.ctx.hud.setChoices([
      {
        label: '🗑️ Undo',
        sublabel: 'Remove last',
        color: '#475569',
        onClick: () => this._undoLastShape()
      },
      {
        label: '🔄 Reset',
        sublabel: 'Try fresh',
        color: '#2563eb',
        onClick: () => {
          this.ctx.audio.playClick();
          this._resetCurrentPuzzle();
        }
      },
      {
        label: '💡 Hint',
        sublabel: 'Show idea',
        color: '#d97706',
        onClick: () => this._toggleHint()
      }
    ]);
  }

  onKeyDown(code) {
    if (this.locked) return;
    if (code === 'KeyR') this._resetCurrentPuzzle();
    if (code === 'KeyZ' || code === 'Backspace') this._undoLastShape();
    if (code === 'KeyH') this._toggleHint();
  }

  _resetCurrentPuzzle() {
    if (this.locked) return;
    this.clearRound();
    this._clearPreview();
    this._buildPuzzle(this.currentPuzzleId);
  }

  _addStaticBox(x, y, w, h, color = 0x64748b, { angle = 0, friction = 0.55, restitution = 0.2, glow = false } = {}) {
    const body = this.world.addBox(x, y, w, h, { isStatic: true, angle, friction, restitution });
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.45,
      metalness: 0.15,
      emissive: glow ? color : 0x000000,
      emissiveIntensity: glow ? 0.45 : 0
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.85), mat);
    mesh.position.set(x, y, 0);
    mesh.rotation.z = angle;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.roundGroup.add(mesh);
    body.mesh = mesh;
    return body;
  }

  _addDynamicBall(x, y, r = 0.52, color = 0xf97316, opts = {}) {
    const body = this.world.addCircle(x, y, r, {
      density: opts.density ?? 1.2,
      restitution: opts.restitution ?? 0.35,
      friction: opts.friction ?? 0.45,
      ...opts
    });
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.25,
      metalness: 0.12,
      emissive: color,
      emissiveIntensity: 0.18
    });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 20), mat);
    sphere.castShadow = true;
    group.add(sphere);

    // Cute rotating stripe so rolling spin is clearly visible!
    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.96, 0.05, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    group.add(stripe);

    group.position.set(x, y, 0);
    this.roundGroup.add(group);
    body.mesh = group;
    return body;
  }

  _addGoalZone(x, y, w, h, label = '⭐') {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.72),
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x16a34a,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.32
      })
    );
    g.add(box);

    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, 0.74)),
      new THREE.LineBasicMaterial({ color: 0x86efac })
    );
    g.add(edges);

    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 0),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.7 })
    );
    star.position.z = 0.25;
    g.add(star);
    g.userData.star = star;
    g.userData.label = label;
    this.roundGroup.add(g);
    return { x, y, w, h, mesh: g };
  }

  _buildHintGhost(points) {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.42
    });
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 0.05) continue;
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, len, 8), mat);
      cyl.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 0.3);
      cyl.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
      group.add(cyl);
    }
    group.visible = false;
    this.roundGroup.add(group);
    this.hintGroup = group;
    this.hintVisible = false;
  }

  _toggleHint() {
    if (!this.hintGroup) return;
    this.ctx.audio.playClick();
    this.hintVisible = !this.hintVisible;
    this.hintGroup.visible = this.hintVisible;
    if (this.hintVisible) {
      this.ctx.hud.flashBanner('💡 Try drawing a shape along the yellow guide!', 'hint');
    }
  }

  _buildPuzzle(id) {
    this.world.clear();
    this.drawnBodies = [];
    this.drawing = false;
    this.strokePoints = [];
    this.goalHoldTime = 0;
    this.hintGroup = null;
    this.hintVisible = false;

    // Outer boundary floor/walls for most puzzles
    const addSideWalls = () => {
      this._addStaticBox(-9.1, 4.5, 0.5, 9.4, 0x475569);
      this._addStaticBox(9.1, 4.5, 0.5, 9.4, 0x475569);
    };

    if (id === 'roll-star') {
      this._addStaticBox(0, 0.25, 18.4, 0.6, 0x475569);
      addSideWalls();
      this._addStaticBox(-5.0, 2.2, 5.4, 0.45, 0x6366f1);
      const ball = this._addDynamicBall(-6.2, 3.1, 0.52, 0xf97316);
      const goal = this._addGoalZone(5.6, 1.35, 2.6, 1.6);
      this._buildHintGhost([
        { x: -7.5, y: 4.9 },
        { x: -6.7, y: 4.0 },
        { x: -6.9, y: 5.1 }
      ]);
      this.puzzleState = { type: 'zone', ball, goal };
      this.ctx.hud.setPrompt({
        display: '✏️ Draw a shape to push the orange ball into the green star!',
        spoken: 'Draw a ramp or drop a shape behind the orange ball to roll it into the green star!'
      });
    } else if (id === 'bridge-gap') {
      // Two ledges with a chasm in the middle!
      this._addStaticBox(-5.6, 3.2, 6.2, 0.5, 0x4f46e5, { angle: -0.18 });
      this._addStaticBox(5.5, 2.0, 6.0, 0.5, 0x4f46e5);
      this._addStaticBox(8.6, 3.2, 0.45, 2.8, 0x475569);
      const ball = this._addDynamicBall(-7.2, 4.5, 0.52, 0x38bdf8);
      const goal = this._addGoalZone(6.2, 3.1, 2.6, 1.6);
      this._buildHintGhost([
        { x: -2.8, y: 3.0 },
        { x: 0, y: 2.6 },
        { x: 2.8, y: 2.4 }
      ]);
      this.puzzleState = { type: 'zone', ball, goal, fallY: -1.6 };
      this.ctx.hud.setPrompt({
        display: '🌉 Draw a bridge across the gap so the ball reaches the star!',
        spoken: 'Quick! Draw a bridge across the gap so the blue ball rolls into the star!'
      });
    } else if (id === 'seesaw-launch') {
      this._addStaticBox(0, 0.25, 18.4, 0.6, 0x475569);
      addSideWalls();
      // Fulcrum triangle visually + pin joint seesaw plank!
      const fulcrum = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 1.45, 3),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
      );
      fulcrum.position.set(0, 1.25, -0.15);
      this.roundGroup.add(fulcrum);

      const plank = this.world.addBox(0, 2.05, 7.6, 0.36, {
        density: 1.1,
        friction: 0.65,
        restitution: 0.2,
        angle: 0.16
      });
      const plankMesh = new THREE.Mesh(
        new THREE.BoxGeometry(7.6, 0.36, 0.85),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 })
      );
      plankMesh.castShadow = true;
      this.roundGroup.add(plankMesh);
      plank.mesh = plankMesh;
      this.world.addPinJoint(plank, 0, 2.05);

      // Raised goal platform on the left
      this._addStaticBox(-6.6, 4.5, 3.6, 0.42, 0x10b981);
      const ball = this._addDynamicBall(-2.9, 2.2, 0.5, 0xf43f5e);
      const goal = this._addGoalZone(-6.6, 5.55, 2.8, 1.65);
      this._buildHintGhost([
        { x: 2.0, y: 6.8 },
        { x: 3.4, y: 6.8 },
        { x: 3.4, y: 5.5 },
        { x: 2.0, y: 5.5 },
        { x: 2.0, y: 6.8 }
      ]);
      this.puzzleState = { type: 'zone', ball, goal };
      this.ctx.hud.setPrompt({
        display: '⚖️ Drop a heavy drawn shape on the right end to launch the ball!',
        spoken: 'Drop a big heavy shape onto the right side of the seesaw to launch the red ball up to the star!'
      });
    } else if (id === 'touch-left-wall') {
      this._addStaticBox(0, 0.25, 18.4, 0.6, 0x475569);
      this._addStaticBox(9.1, 4.5, 0.5, 9.4, 0x475569);
      const targetWall = this._addStaticBox(-8.9, 4.5, 0.65, 9.2, 0xfacc15, { glow: true });
      // Small speed bump in center
      this._addStaticBox(-1.0, 0.82, 1.4, 0.55, 0x6366f1);
      const ball = this._addDynamicBall(4.2, 1.2, 0.55, 0x38bdf8);
      this._buildHintGhost([
        { x: 5.4, y: 4.5 },
        { x: 7.2, y: 3.6 },
        { x: 6.4, y: 5.2 }
      ]);
      this.puzzleState = { type: 'touch-wall', ball, targetWall, wallTouched: false };
      this.ctx.hud.setPrompt({
        display: '⬅️ Make the blue ball touch the glowing yellow left wall!',
        spoken: 'Classic Q puzzle! Draw a shape to push the blue ball all the way to the glowing yellow left wall!'
      });
    } else if (id === 'out-of-cup') {
      this._addStaticBox(0, 0.25, 18.4, 0.6, 0x475569);
      addSideWalls();

      // Movable U-shaped compound cup!
      const cupX = -1.2;
      const cupY = 0.65;
      const cupShapes = [
        { type: 'poly', verts: [{ x: cupX - 1.4, y: cupY }, { x: cupX + 1.4, y: cupY }, { x: cupX + 1.4, y: cupY + 0.35 }, { x: cupX - 1.4, y: cupY + 0.35 }] },
        { type: 'poly', verts: [{ x: cupX - 1.4, y: cupY + 0.35 }, { x: cupX - 1.05, y: cupY + 0.35 }, { x: cupX - 1.05, y: cupY + 2.55 }, { x: cupX - 1.4, y: cupY + 2.55 }] },
        { type: 'poly', verts: [{ x: cupX + 1.05, y: cupY + 0.35 }, { x: cupX + 1.4, y: cupY + 0.35 }, { x: cupX + 1.4, y: cupY + 2.55 }, { x: cupX + 1.05, y: cupY + 2.55 }] }
      ];
      const cup = this.world.addCompoundFromWorldShapes(cupShapes, {
        density: 0.9,
        friction: 0.5,
        restitution: 0.15
      });
      const cupMesh = new THREE.Group();
      const cupMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35, metalness: 0.15 });
      for (const sh of cup.shapes) {
        const xs = sh.verts.map((v) => v.x);
        const ys = sh.verts.map((v) => v.y);
        const w = Math.max(...xs) - Math.min(...xs);
        const h = Math.max(...ys) - Math.min(...ys);
        const mx = (Math.max(...xs) + Math.min(...xs)) * 0.5;
        const my = (Math.max(...ys) + Math.min(...ys)) * 0.5;
        const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.9), cupMat);
        part.position.set(mx, my, 0);
        part.castShadow = true;
        cupMesh.add(part);
      }
      cupMesh.position.set(cup.x, cup.y, 0);
      this.roundGroup.add(cupMesh);
      cup.mesh = cupMesh;

      const ball = this._addDynamicBall(cupX, cupY + 1.0, 0.5, 0xf97316);
      const goal = this._addGoalZone(5.2, 1.35, 3.2, 1.6);
      this._buildHintGhost([
        { x: -1.4, y: 3.4 },
        { x: 0.2, y: 3.4 },
        { x: 0.2, y: 2.0 },
        { x: 2.2, y: 3.4 },
        { x: 2.2, y: 1.5 }
      ]);
      this.puzzleState = { type: 'out-of-cup', ball, cup, goal };
      this.ctx.hud.setPrompt({
        display: '🥤 Get the orange ball OUT of the cup (tip or scoop it out)!',
        spoken: 'Get the orange ball out of the blue cup! Draw a hook or heavy weight to tip the cup over!'
      });
    } else if (id === 'two-balls-meet') {
      this._addStaticBox(0, 0.25, 18.4, 0.6, 0x475569);
      addSideWalls();
      this._addStaticBox(-5.6, 3.2, 4.4, 0.45, 0x6366f1);
      this._addStaticBox(5.6, 3.2, 4.4, 0.45, 0x6366f1);
      this._addStaticBox(0, 1.15, 0.7, 1.3, 0x94a3b8);
      const ball = this._addDynamicBall(-5.8, 4.1, 0.52, 0x38bdf8);
      const ball2 = this._addDynamicBall(5.8, 4.1, 0.52, 0xfb7185);
      this._buildHintGhost([
        { x: -3.6, y: 3.3 },
        { x: 0, y: 2.4 },
        { x: 3.6, y: 3.3 }
      ]);
      this.puzzleState = { type: 'two-balls', ball, ball2, met: false };
      this.ctx.hud.setPrompt({
        display: '💙💗 Make the blue ball and pink ball bump into each other!',
        spoken: 'Make the blue ball and the pink ball touch each other! Draw ramps or drop shapes to roll them together!'
      });
    } else if (id === 'lift-shelf') {
      this._addStaticBox(0, 0.25, 18.4, 0.6, 0x475569);
      addSideWalls();
      this._addStaticBox(5.8, 3.2, 5.0, 0.45, 0x10b981);
      const ball = this._addDynamicBall(-1.6, 1.15, 0.5, 0xfacc15);
      const goal = this._addGoalZone(6.2, 4.25, 2.8, 1.65);
      this._buildHintGhost([
        { x: -4.2, y: 1.4 },
        { x: 0.4, y: 0.9 },
        { x: -4.2, y: 5.5 },
        { x: -3.2, y: 5.5 }
      ]);
      this.puzzleState = { type: 'zone', ball, goal };
      this.ctx.hud.setPrompt({
        display: '⬆️ Lift or catapult the yellow ball up onto the green shelf!',
        spoken: 'Can you lift the yellow ball onto the high green shelf? Try drawing a lever or ramp!'
      });
    } else {
      // save-from-pit
      this._addStaticBox(-4.6, 5.2, 7.6, 0.45, 0x6366f1, { angle: -0.22 });
      this._addStaticBox(-6.0, 1.5, 5.4, 0.5, 0x10b981);
      this._addStaticBox(-8.8, 2.8, 0.45, 3.0, 0x475569);
      // Red danger pit indicator on right
      const hazard = new THREE.Mesh(
        new THREE.BoxGeometry(6.5, 0.35, 0.85),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.6 })
      );
      hazard.position.set(5.2, 0.2, 0);
      this.roundGroup.add(hazard);

      const ball = this._addDynamicBall(-7.2, 6.8, 0.52, 0xf97316);
      const goal = this._addGoalZone(-6.2, 2.6, 2.8, 1.6);
      this._buildHintGhost([
        { x: 2.2, y: 4.4 },
        { x: -1.4, y: 2.4 },
        { x: -3.4, y: 2.1 }
      ]);
      this.puzzleState = { type: 'zone', ball, goal, fallY: 0.2 };
      this.ctx.hud.setPrompt({
        display: '🛡️ Draw a ramp to save the ball from the red pit and send it to the star!',
        spoken: 'Quick! Draw a slanted wall to catch the ball and bounce it left into the green star!'
      });
    }
  }

  _handlePointerDown(ev) {
    if (this.locked || this._disposed) return;
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;
    const pt = projectPointerToZ0(ev.clientX, ev.clientY, this._dom, this.ctx.camera);
    if (!pt) return;
    if (pt.x < -8.8 || pt.x > 8.8 || pt.y < 0.4 || pt.y > 8.9) return;
    ev.preventDefault();
    this.drawing = true;
    this._drawPointerId = ev.pointerId;
    this.strokePoints = [pt];
    this._rebuildPreview();
  }

  _handlePointerMove(ev) {
    if (!this.drawing || this.locked || this._disposed) return;
    if (this._drawPointerId !== undefined && ev.pointerId !== this._drawPointerId) return;
    ev.preventDefault();
    const pt = projectPointerToZ0(ev.clientX, ev.clientY, this._dom, this.ctx.camera);
    if (!pt) return;
    const cx = Math.max(-8.7, Math.min(8.7, pt.x));
    const cy = Math.max(0.55, Math.min(8.8, pt.y));
    const last = this.strokePoints[this.strokePoints.length - 1];
    if (Math.hypot(cx - last.x, cy - last.y) >= 0.34 && this.strokePoints.length < 44) {
      this.strokePoints.push({ x: cx, y: cy });
      this._rebuildPreview();
    }
  }

  _handlePointerUp() {
    if (!this.drawing) return;
    this.drawing = false;
    const pts = this.strokePoints;
    this.strokePoints = [];
    this._clearPreview();

    if (!pts.length || this.locked || this._disposed) return;

    const color = STROKE_COLORS[this.colorIdx % STROKE_COLORS.length];
    this.colorIdx += 1;

    // Single tap / short stroke -> drop a solid heavy 3D shape boulder!
    if (pts.length === 1 || this._strokeLength(pts) < 0.4) {
      const p = pts[0];
      if (this._overlapsBall(p.x, p.y, 0.55)) return;
      const body = this.world.addCircle(p.x, p.y, 0.46, {
        density: 2.2,
        friction: 0.6,
        restitution: 0.25
      });
      const mesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.46, 1),
        new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.1 })
      );
      mesh.position.set(p.x, p.y, 0);
      mesh.castShadow = true;
      this.roundGroup.add(mesh);
      body.mesh = mesh;
      this.drawnBodies.push(body);
      this.ctx.audio.playDrawDrop();
      return;
    }

    // Multi-segment drawn stroke -> single compound rigid body with true center of mass!
    const radius = 0.16;
    const capsules = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (Math.hypot(b.x - a.x, b.y - a.y) < 0.08) continue;
      capsules.push({ type: 'capsule', x1: a.x, y1: a.y, x2: b.x, y2: b.y, r: radius });
    }
    if (!capsules.length) return;

    const body = this.world.addCompoundFromWorldShapes(capsules, {
      density: 1.75,
      friction: 0.64,
      restitution: 0.2
    });

    const meshGroup = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.35,
      metalness: 0.12,
      emissive: color,
      emissiveIntensity: 0.14
    });
    const jointGeo = new THREE.SphereGeometry(radius, 10, 10);

    for (let i = 0; i < body.shapes.length; i++) {
      const s = body.shapes[i];
      const dx = s.x2 - s.x1;
      const dy = s.y2 - s.y1;
      const len = Math.hypot(dx, dy);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 10), mat);
      cyl.position.set((s.x1 + s.x2) * 0.5, (s.y1 + s.y2) * 0.5, 0);
      cyl.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
      cyl.castShadow = true;
      meshGroup.add(cyl);

      const j1 = new THREE.Mesh(jointGeo, mat);
      j1.position.set(s.x1, s.y1, 0);
      meshGroup.add(j1);
      if (i === body.shapes.length - 1) {
        const j2 = new THREE.Mesh(jointGeo, mat);
        j2.position.set(s.x2, s.y2, 0);
        meshGroup.add(j2);
      }
    }

    meshGroup.position.set(body.x, body.y, 0);
    this.roundGroup.add(meshGroup);
    body.mesh = meshGroup;
    this.drawnBodies.push(body);
    this.ctx.audio.playDrawDrop();
  }

  _overlapsBall(x, y, rad) {
    if (!this.puzzleState) return false;
    const balls = [this.puzzleState.ball, this.puzzleState.ball2].filter(Boolean);
    for (const b of balls) {
      if (Math.hypot(b.x - x, b.y - y) < rad + 0.52) return true;
    }
    return false;
  }

  _strokeLength(pts) {
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      total += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    }
    return total;
  }

  _clearPreview() {
    while (this.previewGroup.children.length > 0) {
      const c = this.previewGroup.children[0];
      this.previewGroup.remove(c);
      if (c.geometry) c.geometry.dispose();
      if (c.material) c.material.dispose();
    }
  }

  _rebuildPreview() {
    this._clearPreview();
    if (!this.strokePoints.length) return;
    const color = STROKE_COLORS[this.colorIdx % STROKE_COLORS.length];
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 });
    if (this.strokePoints.length === 1) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), mat);
      dot.position.set(this.strokePoints[0].x, this.strokePoints[0].y, 0.2);
      this.previewGroup.add(dot);
      return;
    }
    for (let i = 0; i < this.strokePoints.length - 1; i++) {
      const a = this.strokePoints[i];
      const b = this.strokePoints[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 0.02) continue;
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, len, 8), mat);
      cyl.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 0.2);
      cyl.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
      this.previewGroup.add(cyl);
    }
  }

  _undoLastShape() {
    if (this.locked || !this.drawnBodies.length) return;
    this.ctx.audio.playClick();
    const last = this.drawnBodies.pop();
    if (last.mesh) {
      this.roundGroup.remove(last.mesh);
    }
    this.world.removeBody(last);
  }

  onUpdate(dt, elapsed) {
    if (!this.puzzleState) return;
    this.world.step(dt);

    // Animate goal star & hint pulse
    if (this.puzzleState.goal?.mesh?.userData?.star) {
      this.puzzleState.goal.mesh.userData.star.rotation.y = elapsed * 2.2;
      this.puzzleState.goal.mesh.userData.star.position.y = Math.sin(elapsed * 3.5) * 0.12;
    }
    if (this.hintGroup && this.hintVisible) {
      this.hintGroup.children.forEach((m) => {
        if (m.material) m.material.opacity = 0.28 + Math.sin(elapsed * 5) * 0.18;
      });
    }

    if (this.locked) return;

    const st = this.puzzleState;
    const ball = st.ball;

    // Auto-recover if ball falls off into a pit
    const minFallY = st.fallY ?? -3.2;
    if (ball.y < minFallY || (st.ball2 && st.ball2.y < minFallY)) {
      this.ctx.audio.playWrong();
      this.ctx.hud.flashBanner('🔄 Oops! Ball fell — resetting puzzle!', 'hint');
      this._resetCurrentPuzzle();
      return;
    }

    if (st.type === 'zone') {
      const g = st.goal;
      const inside =
        Math.abs(ball.x - g.x) <= g.w * 0.52 &&
        Math.abs(ball.y - g.y) <= g.h * 0.52;
      if (inside) {
        this.goalHoldTime += dt;
        if (this.goalHoldTime >= 0.4) {
          this.winRound({
            spokenPraise: 'Brilliant physics drawing! You solved the puzzle!',
            bannerText: '✏️⭐ Physics Puzzle Solved!',
            burstPos: new THREE.Vector3(ball.x, ball.y, 0.4),
            burstType: 'stars'
          });
        }
      } else {
        this.goalHoldTime = Math.max(0, this.goalHoldTime - dt * 1.5);
      }
    } else if (st.type === 'touch-wall') {
      if (st.wallTouched || ball.x <= -7.95) {
        this.winRound({
          spokenPraise: 'Awesome! You rolled the ball all the way to the yellow wall!',
          bannerText: '⬅️⭐ Wall Touched!',
          burstPos: new THREE.Vector3(ball.x, ball.y, 0.4),
          burstType: 'confetti'
        });
      }
    } else if (st.type === 'out-of-cup') {
      const cup = st.cup;
      const dx = ball.x - cup.x;
      const dy = ball.y - cup.y;
      const dist = Math.hypot(dx, dy);
      const inGoal =
        Math.abs(ball.x - st.goal.x) <= st.goal.w * 0.55 &&
        Math.abs(ball.y - st.goal.y) <= st.goal.h * 0.55;
      // Win if ball escapes the cup cleanly onto the floor or into the goal!
      if (inGoal || (dist > 2.35 && ball.y < 1.35)) {
        this.goalHoldTime += dt;
        if (this.goalHoldTime >= 0.35) {
          this.winRound({
            spokenPraise: 'Genius! You got the ball right out of the cup!',
            bannerText: '🥤⭐ Escaped the Cup!',
            burstPos: new THREE.Vector3(ball.x, ball.y, 0.4),
            burstType: 'confetti'
          });
        }
      }
    } else if (st.type === 'two-balls') {
      const dist = Math.hypot(ball.x - st.ball2.x, ball.y - st.ball2.y);
      if (st.met || dist <= 1.15) {
        this.winRound({
          spokenPraise: 'Hooray! Both balls met in the middle!',
          bannerText: '💙💗 Reunited!',
          burstPos: new THREE.Vector3((ball.x + st.ball2.x) * 0.5, (ball.y + st.ball2.y) * 0.5, 0.4),
          burstType: 'stars'
        });
      }
    }
  }
}
