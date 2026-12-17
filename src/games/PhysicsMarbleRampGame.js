import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { PhysicsWorld, projectPointerToZ0 } from '../core/Physics2D.js';
import { getWorkshopBoardTexture } from '../core/SurfaceTextures.js';

/**
 * Interactive 3D Marble-Run Shape Contraption Puzzle!
 * Drag and rotate ramps, bouncy trampoline pads, and triangular wedges into place,
 * then drop the glowing marble and watch real physics guide it into the star bucket!
 */
export class PhysicsMarbleRampGame extends MiniGame {
  static meta = {
    id: 'physics-marble-ramps',
    title: 'Marble Ramp Machine',
    subtitle: 'Place & rotate ramps and trampolines to guide the marble to the star!',
    category: 'physics',
    skills: ['physics', 'angles', 'engineering', 'shapes'],
    themes: ['physics', 'puzzles'],
    icon: '🎢',
    color: '#10b981',
    rounds: 5,
    sticker: {
      id: 'sticker-marble-engineer',
      name: 'Marble Run Engineer',
      emoji: '🎢'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 4.4, 15.2),
      lookAt: new THREE.Vector3(0, 4.2, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0b2538,
      skyHorizon: 0x155066,
      skyBottom: 0x082f49,
      fogColor: 0x0f4156,
      moonColor: 0x99f6e4,
      auroraStrength: 0,
      starOpacity: 0.15,
      weather: 'none',
      weatherIntensity: 0
    };
  }

  onSetup(ctx) {
    this.world = new PhysicsWorld({ gravityY: -16.0, substeps: 4, iterations: 10 });
    this.pieces = []; // Draggable user pieces
    this.selectedPiece = null;
    this.draggingPiece = null;
    this.dragOffset = { x: 0, y: 0 };
    this.marble = null;
    this.running = false;
    this.goalZone = null;
    this.spawnPos = { x: -6, y: 7.4 };
    this.chimeIndex = 0;
    this.runElapsed = 0;

    // Tactile architectural blueprint pegboard backdrop
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(18.6, 9.6, 0.35),
      new THREE.MeshStandardMaterial({
        map: getWorkshopBoardTexture(),
        roughness: 0.72,
        metalness: 0.08
      })
    );
    board.position.set(0, 4.4, -0.85);
    board.receiveShadow = true;
    this.group.add(board);

    const borderMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.36, metalness: 0.32 });
    for (const [w, h, x, y] of [
      [19.0, 0.38, 0, -0.3],
      [19.0, 0.38, 0, 9.15],
      [0.38, 9.8, -9.3, 4.42],
      [0.38, 9.8, 9.3, 4.42]
    ]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.8), borderMat);
      m.position.set(x, y, -0.45);
      this.group.add(m);
    }

    this._dom = ctx.engine.renderer.domElement;
    this._onPointerDown = (ev) => this._handlePointerDown(ev);
    this._onPointerMove = (ev) => this._handlePointerMove(ev);
    this._onPointerUp = () => {
      this.draggingPiece = null;
    };

    this._dom.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);

    this.world.onCollision = (a, b, speed) => {
      if (!this.running) return;
      const other = a === this.marble ? b : b === this.marble ? a : null;
      if (!other) return;
      const kind = other.userData?.kind;
      if (kind === 'bounce') {
        this._tryTrampolineBounce(other);
      } else if (kind === 'chime' && speed >= 1.0) {
        this.ctx.audio.playXylophone(this.chimeIndex++);
        this.ctx.fx.burstStars(new THREE.Vector3(other.x, other.y, 0.4), 6);
      } else if (speed > 2.2) {
        this.ctx.audio.playWoodHit(Math.min(1, speed / 12));
      }
    };
  }

  _tryTrampolineBounce(padBody) {
    if (!this.running || !this.marble || !padBody) return false;
    const lastTime = padBody.userData?.lastBounceTime ?? -10;
    if (this.runElapsed - lastTime < 0.14) return false;

    const m = this.marble;
    const tx = Math.cos(padBody.angle);
    const ty = Math.sin(padBody.angle);
    const nx = -ty;
    const ny = tx;

    const dx = m.x - padBody.x;
    const dy = m.y - padBody.y;
    const localX = dx * tx + dy * ty;
    const localY = dx * nx + dy * ny;

    // Only fire the spring bounce when touching the yellow top pad face (not the pink underside)
    if (localY < 0.12 || localY > 0.78 || Math.abs(localX) > 1.48) return false;

    const vAlongN = m.vx * nx + m.vy * ny;
    // Skip if already launching briskly away from the pad
    if (vAlongN > 2.5) return false;

    const vIn = Math.max(0, -vAlongN);
    const vTan = m.vx * tx + m.vy * ty;

    // Preserve incoming bounce energy AND guarantee a lively spring jump over walls!
    const vOut = Math.min(13.6, Math.max(10.0, vIn * 0.72 + 5.8));
    const vTanOut = vTan * 0.9;

    m.vx = vTanOut * tx + vOut * nx;
    m.vy = vTanOut * ty + vOut * ny;
    padBody.userData.lastBounceTime = this.runElapsed;

    this.ctx.audio.playBoing();
    this.ctx.fx.burstStars(new THREE.Vector3(m.x, m.y, 0.4), 8);
    return true;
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
  }

  onKeyDown(code) {
    if (this.locked) return;
    if (code === 'Space' || code === 'Enter') {
      if (this.running) this._stopMarble();
      else this._launchMarble();
    } else if (code === 'KeyQ' || code === 'ArrowLeft') {
      this._rotateSelected(0.24);
    } else if (code === 'KeyE' || code === 'ArrowRight' || code === 'KeyR') {
      this._rotateSelected(-0.24);
    }
  }

  onRoundStart(roundIndex) {
    this.currentRoundIdx = roundIndex;
    this._buildContraptionRound(roundIndex);
  }

  _addFixedWall(x, y, w, h, color = 0x475569, angle = 0) {
    const body = this.world.addBox(x, y, w, h, { isStatic: true, angle, friction: 0.35, restitution: 0.35 });
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.85),
      new THREE.MeshStandardMaterial({ color, roughness: 0.55 })
    );
    mesh.position.set(x, y, 0);
    mesh.rotation.z = angle;
    mesh.castShadow = true;
    this.roundGroup.add(mesh);
    body.mesh = mesh;
    return body;
  }

  _addChimePeg(x, y) {
    const body = this.world.addCircle(x, y, 0.38, {
      isStatic: true,
      restitution: 0.85,
      userData: { kind: 'chime' }
    });
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.85, 18),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, metalness: 0.4, roughness: 0.25 })
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, 0);
    this.roundGroup.add(mesh);
    body.mesh = mesh;
    return body;
  }

  _addMovablePiece(kind, x, y, angle = 0) {
    const group = new THREE.Group();
    let body;
    let pickRadius = 1.6;

    if (kind === 'ramp') {
      body = this.world.addBox(x, y, 4.2, 0.38, {
        isStatic: true,
        angle,
        friction: 0.12,
        restitution: 0.25,
        userData: { kind: 'ramp' }
      });
      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.38, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.24, metalness: 0.25 })
      );
      plank.castShadow = true;
      group.add(plank);
      const railTrim = new THREE.Mesh(
        new THREE.BoxGeometry(4.1, 0.07, 0.96),
        new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.3, roughness: 0.2, metalness: 0.35 })
      );
      railTrim.position.y = 0.17;
      group.add(railTrim);
      pickRadius = 2.2;
    } else if (kind === 'bounce') {
      body = this.world.addBox(x, y, 2.5, 0.42, {
        isStatic: true,
        angle,
        friction: 0.2,
        restitution: 1.05,
        userData: { kind: 'bounce' }
      });
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 0.42, 0.92),
        new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xdb2777, emissiveIntensity: 0.4, roughness: 0.22, metalness: 0.2 })
      );
      base.castShadow = true;
      group.add(base);
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(2.36, 0.14, 0.98),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.55, roughness: 0.2 })
      );
      top.position.y = 0.23;
      group.add(top);
      pickRadius = 1.5;
    } else {
      // triangle wedge
      const verts = [{ x: -1.1, y: -0.55 }, { x: 1.1, y: -0.55 }, { x: 0, y: 0.95 }];
      body = this.world.addPolygon(x, y, verts, {
        isStatic: true,
        angle,
        friction: 0.18,
        restitution: 0.65,
        userData: { kind: 'wedge' }
      });
      const shape = new THREE.Shape();
      shape.moveTo(-1.1, -0.55);
      shape.lineTo(1.1, -0.55);
      shape.lineTo(0, 0.95);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.85, bevelEnabled: false });
      geo.translate(0, 0, -0.425);
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 })
      );
      mesh.castShadow = true;
      group.add(mesh);
      pickRadius = 1.3;
    }

    // Selection glow ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.54, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
    );
    ring.position.z = 0.52;
    ring.visible = false;
    group.add(ring);

    group.position.set(x, y, 0);
    group.rotation.z = angle;
    this.roundGroup.add(group);
    body.mesh = group;

    const pieceObj = { kind, body, group, ring, pickRadius };
    this.pieces.push(pieceObj);
    return pieceObj;
  }

  _selectPiece(piece) {
    for (const p of this.pieces) {
      p.ring.visible = p === piece;
    }
    this.selectedPiece = piece;
  }

  _rotateSelected(deltaRad) {
    if (!this.selectedPiece || this.running || this.locked) return;
    this.ctx.audio.playClick();
    this.selectedPiece.body.angle += deltaRad;
    this.selectedPiece.body.updateWorldShapes();
    this.selectedPiece.body.syncMesh();
  }

  _buildContraptionRound(roundIndex) {
    this.world.clear();
    this.pieces = [];
    this.selectedPiece = null;
    this.draggingPiece = null;
    this.marble = null;
    this.running = false;
    this.chimeIndex = 0;

    // Side boundaries
    this._addFixedWall(-9.05, 4.4, 0.4, 9.2, 0x334155);
    this._addFixedWall(9.05, 4.4, 0.4, 9.2, 0x334155);

    const levels = [
      // 0: Starter ramp — gray ramp sits squarely under the dispenser funnel so marble ALWAYS catches & rolls right!
      {
        spawn: { x: -5.6, y: 7.4 },
        goal: { x: 4.6, y: 1.5 },
        prompt: '🎢 Bridge the gray ramp to the green star bucket, then Drop Marble!',
        build: () => {
          this._addFixedWall(-4.2, 4.7, 5.4, 0.38, 0x64748b, -0.32);
          this._addMovablePiece('ramp', 2.4, 5.4, -0.32);
        }
      },
      // 1: Friendly Zig-Zag with gray catch ramp extending cleanly past the dispenser funnel!
      {
        spawn: { x: -5.8, y: 7.5 },
        goal: { x: -4.8, y: 1.2 },
        prompt: '🎢 Place both blue ramps to zig-zag the marble into the star bucket!',
        build: () => {
          this._addFixedWall(-3.4, 5.8, 6.8, 0.4, 0x64748b, -0.25);
          this._addChimePeg(4.6, 4.9);
          this._addMovablePiece('ramp', 4.0, 6.4, 0.32);
          this._addMovablePiece('ramp', 0.4, 2.7, 0.26);
        }
      },
      // 2: Bouncy Trampoline Jump — forgiving bounce right over the wall into the star bucket!
      {
        spawn: { x: -6.0, y: 7.5 },
        goal: { x: 4.8, y: 1.8 },
        prompt: '🤸 Place the pink trampoline to bounce the marble over the wall!',
        build: () => {
          this._addFixedWall(0.6, 1.8, 0.52, 2.8, 0x64748b);
          this._addFixedWall(-5.3, 5.3, 4.4, 0.38, 0x64748b, -0.32);
          this._addMovablePiece('bounce', -5.6, 2.0, -0.22);
          this._addMovablePiece('ramp', 7.0, 5.4, 0.92);
        }
      },
      // 3: Musical Pinball Chimes!
      {
        spawn: { x: 0, y: 7.6 },
        goal: { x: 5.4, y: 1.6 },
        prompt: '🎵 Place the ramp and bouncy pad to roll past the musical chimes!',
        build: () => {
          this._addChimePeg(-2.1, 5.3);
          this._addChimePeg(2.1, 5.3);
          this._addChimePeg(-0.35, 3.7);
          this._addMovablePiece('ramp', -5.2, 6.4, -0.32);
          this._addMovablePiece('bounce', -1.6, 1.9, -0.22);
          this._addMovablePiece('ramp', 5.4, 5.3, -0.26);
        }
      },
      // 4: Fun Grand Contraption — starter ramp centered cleanly under dispenser!
      {
        spawn: { x: -6.2, y: 7.6 },
        goal: { x: 5.8, y: 2.9 },
        prompt: '🏆 Build a fun marble run with ramps and bouncy pads!',
        build: () => {
          this._addFixedWall(-1.5, 1.8, 0.5, 2.8, 0x64748b);
          this._addChimePeg(1.0, 5.8);
          this._addMovablePiece('ramp', -5.2, 5.0, -0.34);
          this._addMovablePiece('bounce', -4.0, 2.0, -0.14);
          this._addMovablePiece('bounce', 1.6, 1.9, -0.14);
          this._addMovablePiece('ramp', 7.2, 6.0, 0.85);
        }
      }
    ];

    const lv = levels[roundIndex % levels.length];
    this.spawnPos = lv.spawn;
    this.roundPrompt = lv.prompt;

    // Spawn dispenser tube + calm dotted vertical drop preview line!
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.55, 1.1, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.35, roughness: 0.3 })
    );
    pipe.position.set(lv.spawn.x, lv.spawn.y + 0.75, 0);
    this.roundGroup.add(pipe);

    this.dropPreviewGroup = new THREE.Group();
    const dotGeo = new THREE.SphereGeometry(0.09, 8, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.45 });
    for (let dy = 0.9; dy <= 5.2; dy += 0.65) {
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.set(lv.spawn.x, lv.spawn.y - dy, -0.15);
      this.dropPreviewGroup.add(dot);
    }
    this.roundGroup.add(this.dropPreviewGroup);

    // Waiting marble preview inside pipe mouth
    this.previewMarble = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 20, 18),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.45, roughness: 0.2 })
    );
    this.previewMarble.position.set(lv.spawn.x, lv.spawn.y, 0);
    this.roundGroup.add(this.previewMarble);

    // Extra-wide Funneled Star Catcher Bucket so near hits roll happily in!
    const gx = lv.goal.x;
    const gy = lv.goal.y;
    this._addFixedWall(gx, gy - 0.58, 3.2, 0.34, 0x16a34a);
    this._addFixedWall(gx - 1.65, gy + 0.24, 0.3, 1.65, 0x22c55e, 0.28);
    this._addFixedWall(gx + 1.65, gy + 0.24, 0.3, 1.65, 0x22c55e, -0.28);

    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.38, 0),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.7 })
    );
    star.position.set(gx, gy + 0.15, 0.25);
    this.roundGroup.add(star);
    this.goalZone = { x: gx, y: gy + 0.18, r: 1.35, star };

    lv.build();
    if (this.pieces.length > 0) this._selectPiece(this.pieces[0]);
    this._syncHUD();
  }

  _launchMarble() {
    if (this.running || this.locked) return;
    this.ctx.audio.playLaunchWhoosh();
    this.running = true;
    this.runElapsed = 0;
    for (const p of this.pieces) {
      if (p.body?.userData) p.body.userData.lastBounceTime = -10;
    }
    this.previewMarble.visible = false;
    if (this.dropPreviewGroup) this.dropPreviewGroup.visible = false;
    this.draggingPiece = null;

    const body = this.world.addCircle(this.spawnPos.x, this.spawnPos.y, 0.45, {
      density: 1.4,
      restitution: 0.45,
      friction: 0.12,
      linearDamping: 0.0045,
      angularDamping: 0.012,
      userData: { kind: 'marble' }
    });
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 22, 18),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.45, roughness: 0.18, metalness: 0.2 })
    );
    mesh.castShadow = true;
    mesh.position.set(this.spawnPos.x, this.spawnPos.y, 0);
    this.roundGroup.add(mesh);
    body.mesh = mesh;
    this.marble = body;
    this._syncHUD();
  }

  _stopMarble() {
    if (!this.running) return;
    this.ctx.audio.playClick();
    this.running = false;
    if (this.marble) {
      if (this.marble.mesh) this.roundGroup.remove(this.marble.mesh);
      this.world.removeBody(this.marble);
      this.marble = null;
    }
    this.previewMarble.visible = true;
    if (this.dropPreviewGroup) this.dropPreviewGroup.visible = true;
    this._syncHUD();
  }

  _handlePointerDown(ev) {
    if (this.running || this.locked || this._disposed) return;
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;
    const pt = projectPointerToZ0(ev.clientX, ev.clientY, this._dom, this.ctx.camera);
    if (!pt) return;

    const touchBoost = ev.pointerType === 'touch' ? 1.35 : 1.0;
    let best = null;
    let bestD = Infinity;
    for (const p of this.pieces) {
      const d = Math.hypot(pt.x - p.body.x, pt.y - p.body.y);
      if (d <= p.pickRadius * touchBoost && d < bestD) {
        best = p;
        bestD = d;
      }
    }
    if (best) {
      ev.preventDefault();
      this._selectPiece(best);
      this.draggingPiece = best;
      this._dragPointerId = ev.pointerId;
      this.dragOffset.x = best.body.x - pt.x;
      this.dragOffset.y = best.body.y - pt.y;
      this.ctx.audio.playClick();
    }
  }

  _handlePointerMove(ev) {
    if (!this.draggingPiece || this.running || this.locked) return;
    if (this._dragPointerId !== undefined && ev.pointerId !== this._dragPointerId) return;
    ev.preventDefault();
    const pt = projectPointerToZ0(ev.clientX, ev.clientY, this._dom, this.ctx.camera);
    if (!pt) return;
    const nx = Math.max(-8.0, Math.min(8.0, pt.x + this.dragOffset.x));
    const ny = Math.max(0.6, Math.min(8.2, pt.y + this.dragOffset.y));
    this.draggingPiece.body.x = nx;
    this.draggingPiece.body.y = ny;
    this.draggingPiece.body.updateWorldShapes();
    this.draggingPiece.body.syncMesh();
  }

  _syncHUD() {
    this.ctx.hud.setPrompt({
      display: this.running ? '✨ Rolling! Watch your contraption go!' : this.roundPrompt,
      spoken: !this.running ? this.roundPrompt : null
    });

    if (this.running) {
      this.ctx.hud.setChoices([
        {
          label: '✏️ Edit Shapes',
          sublabel: 'Reset marble',
          color: '#2563eb',
          onClick: () => this._stopMarble()
        }
      ]);
    } else {
      this.ctx.hud.setChoices([
        {
          label: '↺ Tilt Left',
          sublabel: 'Or press Q',
          color: '#0284c7',
          onClick: () => this._rotateSelected(0.22)
        },
        {
          label: '↻ Tilt Right',
          sublabel: 'Or press E',
          color: '#0284c7',
          onClick: () => this._rotateSelected(-0.22)
        },
        {
          label: '▶️ Drop Marble!',
          sublabel: 'Or Space',
          color: '#16a34a',
          onClick: () => this._launchMarble()
        }
      ]);
    }
  }

  onUpdate(dt, elapsed) {
    if (this.goalZone?.star) {
      this.goalZone.star.rotation.y = elapsed * 2.5;
      this.goalZone.star.position.y = this.goalZone.y + Math.sin(elapsed * 3.5) * 0.1;
    }

    if (!this.running || !this.marble) return;

    this.runElapsed += Math.min(dt, 0.04);
    this.world.step(dt);
    if (this.locked) return;

    // Also catch shallow rolling contact onto a trampoline's yellow bounce strip
    for (const p of this.pieces) {
      if (p.kind === 'bounce') {
        this._tryTrampolineBounce(p.body);
      }
    }

    const m = this.marble;
    // Check star bucket capture!
    if (Math.hypot(m.x - this.goalZone.x, m.y - this.goalZone.y) <= this.goalZone.r) {
      this.winRound({
        spokenPraise: 'Amazing engineering! The marble zoomed right into the star bucket!',
        bannerText: '🎢⭐ Marble Goal!',
        burstPos: new THREE.Vector3(m.x, m.y, 0.5),
        burstType: 'confetti'
      });
      return;
    }

    // If marble falls out the bottom, gently reset to edit mode
    if (m.y < -1.8) {
      this.ctx.audio.playWrong();
      this.ctx.hud.flashBanner('🔧 Almost! Adjust your shapes and drop again!', 'hint');
      this._stopMarble();
    }
  }
}
