import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { PhysicsWorld, projectPointerToZ0 } from '../core/Physics2D.js';

const STROKE_COLORS = [0x38bdf8, 0xfacc15, 0xfb7185, 0x4ade80, 0xc084fc, 0xfb923c];

/**
 * Kid-Friendly Q-Style Freehand Physics Drawing Puzzle!
 * Draw any 3D shape (ramps, bridges, wedges, heavy boulders) right on screen.
 * Calm, grid-free chalkboard backdrop; timing puzzles wait calmly until you draw!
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
      skyHorizon: 0x1d4060,
      skyBottom: 0x0b162a,
      fogColor: 0x162f52,
      moonColor: 0xfef08a,
      auroraStrength: 0,
      starOpacity: 0.15,
      weather: 'none',
      weatherIntensity: 0
    };
  }

  onSetup(ctx) {
    this.world = new PhysicsWorld({ gravityY: -15.0, substeps: 4, iterations: 10 });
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
    this.waitingForDraw = false;

    // Calm, uncluttered matte slate chalkboard (no distracting grid lines!)
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(18.6, 9.6, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x16283e, roughness: 0.9, metalness: 0.04 })
    );
    board.position.set(0, 4.4, -0.85);
    board.receiveShadow = true;
    this.group.add(board);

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

    this._dom = ctx.engine.renderer.domElement;
    this._onPointerDown = (ev) => this._handlePointerDown(ev);
    this._onPointerMove = (ev) => this._handlePointerMove(ev);
    this._onPointerUp = () => this._handlePointerUp();

    this._dom.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);

    this.world.onCollision = (a, b, speed, contact) => {
      if (speed > 2.6) {
        this.ctx.audio.playWoodHit(Math.min(0.8, speed / 14));
      }
      if (this.puzzleState && this.puzzleState.seesawPlank && !this.puzzleState.launched) {
        const plank = this.puzzleState.seesawPlank;
        const other = a === plank ? b : b === plank ? a : null;
        const ball = this.puzzleState.ball;
        if (other && other !== ball && !other.isStatic && (contact?.px > 0.5 || other.x > 0.5) && speed > 1.2) {
          if (ball && ball.x < -0.5 && ball.y < 3.6) {
            this.puzzleState.launched = true;
            const power = Math.min(1.25, Math.max(0.92, (speed * Math.sqrt(other.mass || 1)) / 9.0));
            plank.omega = Math.min(plank.omega, -5.2);
            ball.vx = -5.4 * power;
            ball.vy = 9.8 * power;
            this.ctx.audio.playBoing();
            this.ctx.fx.burstStars(new THREE.Vector3(ball.x, ball.y, 0.4), 12);
          }
        }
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
    // Carefully ordered from super approachable kid-friendly puzzles to fun creative ones!
    const easyFirst = ['roll-star', 'bridge-gap', 'seesaw-launch', 'touch-left-wall', 'two-balls-meet'];
    if (level >= 3) {
      return ['bridge-gap', 'seesaw-launch', 'out-of-cup', 'two-balls-meet', 'save-from-pit'];
    }
    if (level === 2) {
      return ['roll-star', 'bridge-gap', 'seesaw-launch', 'out-of-cup', 'two-balls-meet'];
    }
    return easyFirst;
  }

  onRoundStart(roundIndex, level) {
    const pool = this._getPuzzlePool(level);
    this.currentPuzzleId = pool[roundIndex % pool.length];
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
        sublabel: 'Show guide',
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

  _addStaticBox(x, y, w, h, color = 0x64748b, { angle = 0, friction = 0.45, restitution = 0.2, glow = false } = {}) {
    const body = this.world.addBox(x, y, w, h, { isStatic: true, angle, friction, restitution });
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.5,
      metalness: 0.12,
      emissive: glow ? color : 0x000000,
      emissiveIntensity: glow ? 0.42 : 0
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

  _addDynamicBall(x, y, r = 0.54, color = 0xf97316, opts = {}) {
    const body = this.world.addCircle(x, y, r, {
      density: opts.density ?? 1.1,
      restitution: opts.restitution ?? 0.3,
      friction: opts.friction ?? 0.32,
      ...opts
    });
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.25,
      metalness: 0.1,
      emissive: color,
      emissiveIntensity: 0.16
    });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 18), mat);
    sphere.castShadow = true;
    group.add(sphere);

    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.96, 0.05, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    group.add(stripe);

    group.position.set(x, y, 0);
    this.roundGroup.add(group);
    body.mesh = group;
    return body;
  }

  _addGoalZone(x, y, w, h) {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.72),
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x16a34a,
        emissiveIntensity: 0.5,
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
      new THREE.OctahedronGeometry(0.4, 0),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.65 })
    );
    star.position.z = 0.25;
    g.add(star);
    g.userData.star = star;
    this.roundGroup.add(g);
    return { x, y, w, h, mesh: g };
  }

  _buildHintGhost(points) {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.45
    });
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 0.05) continue;
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, len, 8), mat);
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
      this.ctx.hud.flashBanner('💡 Draw along the glowing yellow guide!', 'hint');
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
    this.waitingForDraw = false;

    const addSideWalls = () => {
      this._addStaticBox(-9.1, 4.5, 0.5, 9.4, 0x475569);
      this._addStaticBox(9.1, 4.5, 0.5, 9.4, 0x475569);
    };

    if (id === 'roll-star') {
      // Super friendly opener: ball sits on a raised ledge; tap or draw behind it to roll right into the big star!
      this._addStaticBox(0, 0.25, 18.4, 0.6, 0x475569);
      addSideWalls();
      this._addStaticBox(-4.6, 2.5, 5.2, 0.45, 0x6366f1);
      // Friendly connecting ramp down toward the star!
      this._addStaticBox(0.3, 1.45, 4.8, 0.38, 0x4f46e5, { angle: -0.36 });
      const ball = this._addDynamicBall(-4.2, 3.35, 0.55, 0xf97316);
      const goal = this._addGoalZone(5.6, 1.5, 3.6, 1.9);
      this._buildHintGhost([
        { x: -6.2, y: 5.2 },
        { x: -4.9, y: 4.1 }
      ]);
      this.puzzleState = { type: 'zone', ball, goal };
      this.ctx.hud.setPrompt({
        display: '✏️ Tap or draw behind the orange ball to push it into the star!',
        spoken: 'Tap or draw a shape behind the orange ball to roll it down into the green star!'
      });
    } else if (id === 'bridge-gap') {
      // Ball WAITS calmly on the left ramp until you finish drawing your bridge!
      this._addStaticBox(-5.3, 3.4, 6.2, 0.5, 0x4f46e5, { angle: -0.2 });
      this._addStaticBox(5.3, 2.2, 6.2, 0.5, 0x4f46e5);
      this._addStaticBox(8.6, 3.6, 0.48, 3.2, 0x475569);
      const ball = this._addDynamicBall(-7.0, 4.8, 0.55, 0x38bdf8);
      const goal = this._addGoalZone(5.8, 3.4, 3.4, 1.9);
      this.waitingForDraw = true;
      this._buildHintGhost([
        { x: -2.6, y: 2.9 },
        { x: 0, y: 2.65 },
        { x: 2.6, y: 2.45 }
      ]);
      this.puzzleState = { type: 'zone', ball, goal, fallY: -1.6 };
      this.ctx.hud.setPrompt({
        display: '🌉 Draw a bridge across the gap — the ball waits for you!',
        spoken: 'Take your time! Draw a bridge across the gap, then the blue ball will roll right into the star!'
      });
    } else if (id === 'seesaw-launch') {
      // Cradled seesaw catapult — WAITS calmly for your first drawing so the ball NEVER rolls off before you draw!
      this._addStaticBox(0, 0.25, 18.4, 0.6, 0x475569);
      addSideWalls();
      const fulcrum = new THREE.Mesh(
        new THREE.ConeGeometry(0.8, 1.45, 3),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
      );
      fulcrum.position.set(0, 1.25, -0.15);
      this.roundGroup.add(fulcrum);

      // Low rubber rest block under the left end so seesaw rests gently at launch angle without over-tipping
      this._addStaticBox(-3.45, 0.92, 0.85, 0.78, 0x64748b, { friction: 0.5, restitution: 0.05 });

      // Compound seesaw plank with tiny left cradle stop lip so the red ball stays seated until launched!
      const startAng = 0.14;
      const cosA = Math.cos(startAng);
      const sinA = Math.sin(startAng);
      const rotPt = (lx, ly) => ({ x: lx * cosA - ly * sinA, y: 2.05 + lx * sinA + ly * cosA });
      const plankVerts = [
        rotPt(-4.0, -0.2), rotPt(4.0, -0.2), rotPt(4.0, 0.2), rotPt(-4.0, 0.2)
      ];
      const lipVerts = [
        rotPt(-4.0, 0.2), rotPt(-3.68, 0.2), rotPt(-3.68, 0.42), rotPt(-4.0, 0.42)
      ];
      const plank = this.world.addCompoundFromWorldShapes(
        [
          { type: 'poly', verts: plankVerts },
          { type: 'poly', verts: lipVerts }
        ],
        {
          density: 0.95,
          friction: 0.72,
          restitution: 0.25
        }
      );
      const plankGroup = new THREE.Group();
      const plankMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.48 });
      const lipMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
      for (let si = 0; si < plank.shapes.length; si++) {
        const sh = plank.shapes[si];
        const shape = new THREE.Shape();
        sh.verts.forEach((v, idx) => {
          if (idx === 0) shape.moveTo(v.x, v.y);
          else shape.lineTo(v.x, v.y);
        });
        shape.closePath();
        const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.88, bevelEnabled: false });
        geo.translate(0, 0, -0.44);
        const m = new THREE.Mesh(geo, si === 0 ? plankMat : lipMat);
        m.castShadow = true;
        plankGroup.add(m);
      }
      plankGroup.position.set(plank.x, plank.y, 0);
      this.roundGroup.add(plankGroup);
      plank.mesh = plankGroup;
      this.world.addPinJoint(plank, 0, 2.05);

      // Generous star shelf extending flush to the left wall so launched ball lands right in!
      this._addStaticBox(-6.6, 3.8, 4.6, 0.44, 0x10b981);
      // Red ball seated directly on the tilted plank cradle (no initial drop!)
      const ballPos = rotPt(-2.95, 0.76);
      const ball = this._addDynamicBall(ballPos.x, ballPos.y, 0.54, 0xf43f5e, { density: 0.85, restitution: 0.35 });
      const goal = this._addGoalZone(-6.5, 5.1, 3.8, 2.2);
      this.waitingForDraw = true;

      // Glowing yellow drop target ring on the right side
      const targetRing = new THREE.Mesh(
        new THREE.RingGeometry(0.6, 0.85, 24),
        new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
      );
      targetRing.position.set(2.9, 5.8, -0.1);
      this.roundGroup.add(targetRing);

      this._buildHintGhost([
        { x: 2.2, y: 6.4 },
        { x: 3.6, y: 6.4 },
        { x: 3.6, y: 5.2 },
        { x: 2.2, y: 5.2 },
        { x: 2.2, y: 6.4 }
      ]);
      this.puzzleState = { type: 'zone', ball, goal, seesawPlank: plank, launched: false };
      this.ctx.hud.setPrompt({
        display: '⚖️ Tap or draw a heavy shape inside the yellow circle to launch the ball!',
        spoken: 'Take your time! Tap or draw a heavy shape inside the yellow circle on the right to launch the red ball into the star!'
      });
    } else if (id === 'touch-left-wall') {
      // Smooth floor toward glowing golden wall on the left
      this._addStaticBox(0, 0.25, 18.4, 0.6, 0x475569);
      this._addStaticBox(9.1, 4.5, 0.5, 9.4, 0x475569);
      const targetWall = this._addStaticBox(-8.9, 4.5, 0.7, 9.2, 0xfacc15, { glow: true });
      const ball = this._addDynamicBall(2.2, 1.2, 0.58, 0x38bdf8);
      this._buildHintGhost([
        { x: 3.5, y: 4.5 },
        { x: 5.4, y: 3.4 }
      ]);
      this.puzzleState = { type: 'touch-wall', ball, targetWall, wallTouched: false };
      this.ctx.hud.setPrompt({
        display: '⬅️ Push the blue ball to touch the glowing yellow left wall!',
        spoken: 'Draw a ramp or tap to drop shapes on the right side of the blue ball to roll it into the glowing yellow wall!'
      });
    } else if (id === 'out-of-cup') {
      // Friendly tippable cup perched on a small rounded stand so ANY tap/weight on the right rim tips it over!
      this._addStaticBox(0, 0.25, 18.4, 0.6, 0x475569);
      addSideWalls();
      this._addStaticBox(-1.2, 0.9, 1.2, 0.7, 0xf59e0b); // Centered stand so cup never tips before you draw!
      this.waitingForDraw = true;

      const cupX = -1.2;
      const cupY = 1.3;
      const cupShapes = [
        { type: 'poly', verts: [{ x: cupX - 1.35, y: cupY }, { x: cupX + 1.35, y: cupY }, { x: cupX + 1.35, y: cupY + 0.34 }, { x: cupX - 1.35, y: cupY + 0.34 }] },
        { type: 'poly', verts: [{ x: cupX - 1.35, y: cupY + 0.34 }, { x: cupX - 1.0, y: cupY + 0.34 }, { x: cupX - 1.0, y: cupY + 2.3 }, { x: cupX - 1.35, y: cupY + 2.3 }] },
        { type: 'poly', verts: [{ x: cupX + 1.0, y: cupY + 0.34 }, { x: cupX + 1.35, y: cupY + 0.34 }, { x: cupX + 1.35, y: cupY + 2.3 }, { x: cupX + 1.0, y: cupY + 2.3 }] }
      ];
      const cup = this.world.addCompoundFromWorldShapes(cupShapes, {
        density: 0.72,
        friction: 0.45,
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

      const ball = this._addDynamicBall(cupX, cupY + 1.0, 0.52, 0xf97316);
      const goal = this._addGoalZone(4.8, 1.45, 3.8, 1.8);
      this._buildHintGhost([
        { x: 0.0, y: 5.2 },
        { x: 1.2, y: 5.2 },
        { x: 1.2, y: 4.1 },
        { x: 0.0, y: 4.1 },
        { x: 0.0, y: 5.2 }
      ]);
      this.puzzleState = { type: 'out-of-cup', ball, cup, goal };
      this.ctx.hud.setPrompt({
        display: '🥤 Drop a shape on the right rim of the blue cup to tip the ball out!',
        spoken: 'Drop a heavy shape on the right edge of the blue cup to tip the orange ball out!'
      });
    } else if (id === 'two-balls-meet') {
      this._addStaticBox(0, 0.25, 18.4, 0.6, 0x475569);
      addSideWalls();
      this._addStaticBox(-5.2, 3.2, 4.8, 0.45, 0x6366f1, { angle: -0.06 });
      this._addStaticBox(5.2, 3.2, 4.8, 0.45, 0x6366f1, { angle: 0.06 });
      const ball = this._addDynamicBall(-5.6, 4.1, 0.55, 0x38bdf8);
      const ball2 = this._addDynamicBall(5.6, 4.1, 0.55, 0xfb7185);
      this.waitingForDraw = true;
      this._buildHintGhost([
        { x: -3.0, y: 3.0 },
        { x: 0, y: 2.7 },
        { x: 3.0, y: 3.0 }
      ]);
      this.puzzleState = { type: 'two-balls', ball, ball2, met: false };
      this.ctx.hud.setPrompt({
        display: '💙💗 Make the blue ball and pink ball bump together!',
        spoken: 'Draw a bridge or drop shapes to roll the blue ball and pink ball together!'
      });
    } else {
      // save-from-pit (waits calmly until you draw your catcher ramp!)
      this._addStaticBox(-4.6, 5.4, 7.2, 0.45, 0x6366f1, { angle: -0.22 });
      this._addStaticBox(-5.8, 1.5, 6.2, 0.5, 0x10b981);
      this._addStaticBox(-8.8, 3.0, 0.48, 3.4, 0x475569);
      const hazard = new THREE.Mesh(
        new THREE.BoxGeometry(6.5, 0.35, 0.85),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.5 })
      );
      hazard.position.set(5.2, 0.2, 0);
      this.roundGroup.add(hazard);

      const ball = this._addDynamicBall(-6.8, 6.9, 0.55, 0xf97316);
      const goal = this._addGoalZone(-5.8, 2.7, 3.6, 1.9);
      this.waitingForDraw = true;
      this._buildHintGhost([
        { x: 2.0, y: 4.5 },
        { x: -1.4, y: 2.5 },
        { x: -3.2, y: 2.2 }
      ]);
      this.puzzleState = { type: 'zone', ball, goal, fallY: 0.2 };
      this.ctx.hud.setPrompt({
        display: '🛡️ Draw a slanted ramp to catch the ball and bounce it left to the star!',
        spoken: 'Draw a slanted ramp on the right so when the ball rolls down, it bounces left into the green star!'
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

    // Release waiting ball as soon as the player places their first drawing!
    if (this.waitingForDraw) {
      this.waitingForDraw = false;
    }

    // Single tap / short stroke -> drop a hefty, kid-friendly 3D boulder!
    if (pts.length === 1 || this._strokeLength(pts) < 0.42) {
      const p = pts[0];
      if (this._overlapsBall(p.x, p.y, 0.56)) return;
      const body = this.world.addCircle(p.x, p.y, 0.56, {
        density: 2.8,
        friction: 0.55,
        restitution: 0.25
      });
      const mesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.56, 1),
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

    const radius = 0.18;
    const capsules = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (Math.hypot(b.x - a.x, b.y - a.y) < 0.08) continue;
      capsules.push({ type: 'capsule', x1: a.x, y1: a.y, x2: b.x, y2: b.y, r: radius });
    }
    if (!capsules.length) return;

    const body = this.world.addCompoundFromWorldShapes(capsules, {
      density: 2.1,
      friction: 0.58,
      restitution: 0.18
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
      if (Math.hypot(b.x - x, b.y - y) < rad + 0.54) return true;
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
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 12), mat);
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
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, len, 8), mat);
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

    // Only step physics when not calmly waiting for the child's first bridge/ramp drawing!
    if (!this.waitingForDraw) {
      this.world.step(dt);
    }

    if (this.puzzleState.goal?.mesh?.userData?.star) {
      this.puzzleState.goal.mesh.userData.star.rotation.y = elapsed * 2.0;
      this.puzzleState.goal.mesh.userData.star.position.y = Math.sin(elapsed * 2.8) * 0.1;
    }
    if (this.hintGroup && this.hintVisible) {
      this.hintGroup.children.forEach((m) => {
        if (m.material) m.material.opacity = 0.3 + Math.sin(elapsed * 4) * 0.16;
      });
    }

    if (this.locked) return;

    const st = this.puzzleState;
    const ball = st.ball;

    const minFallY = st.fallY ?? -3.2;
    if (ball.y < minFallY || (st.ball2 && st.ball2.y < minFallY)) {
      this.ctx.audio.playWrong();
      this.ctx.hud.flashBanner('🔄 Oops! Ball rolled away — try again!', 'hint');
      this._resetCurrentPuzzle();
      return;
    }

    if (st.type === 'zone') {
      const g = st.goal;
      const dx = g.x - ball.x;
      const dy = g.y - ball.y;
      const inside =
        Math.abs(dx) <= g.w * 0.56 &&
        Math.abs(dy) <= g.h * 0.58;
      if (inside) {
        // Gentle friendly capture damping so ball settles happily into the star
        ball.vx *= 0.92;
        this.goalHoldTime += dt;
        if (this.goalHoldTime >= 0.25) {
          this.winRound({
            spokenPraise: 'Brilliant physics drawing! You solved the puzzle!',
            bannerText: '✏️⭐ Physics Puzzle Solved!',
            burstPos: new THREE.Vector3(ball.x, ball.y, 0.4),
            burstType: 'stars'
          });
        }
      } else {
        this.goalHoldTime = Math.max(0, this.goalHoldTime - dt);
      }
    } else if (st.type === 'touch-wall') {
      if (st.wallTouched || ball.x <= -7.85) {
        this.winRound({
          spokenPraise: 'Awesome! You rolled the ball all the way to the yellow wall!',
          bannerText: '⬅️⭐ Wall Touched!',
          burstPos: new THREE.Vector3(ball.x, ball.y, 0.4),
          burstType: 'confetti'
        });
      }
    } else if (st.type === 'out-of-cup') {
      const cup = st.cup;
      const dist = Math.hypot(ball.x - cup.x, ball.y - cup.y);
      const inGoal =
        Math.abs(ball.x - st.goal.x) <= st.goal.w * 0.58 &&
        Math.abs(ball.y - st.goal.y) <= st.goal.h * 0.58;
      if (inGoal || (dist > 2.15 && ball.y < 1.65)) {
        this.goalHoldTime += dt;
        if (this.goalHoldTime >= 0.25) {
          this.winRound({
            spokenPraise: 'Genius! You tipped the ball right out of the cup!',
            bannerText: '🥤⭐ Escaped the Cup!',
            burstPos: new THREE.Vector3(ball.x, ball.y, 0.4),
            burstType: 'confetti'
          });
        }
      }
    } else if (st.type === 'two-balls') {
      const dist = Math.hypot(ball.x - st.ball2.x, ball.y - st.ball2.y);
      if (st.met || dist <= 1.25) {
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
