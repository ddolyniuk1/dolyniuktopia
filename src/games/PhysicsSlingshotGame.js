import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { PhysicsWorld, projectPointerToZ0 } from '../core/Physics2D.js';

const SLING_X = -7.0;
const SLING_Y = 2.65;
const MAX_PULL = 2.45;
const LAUNCH_POWER = 7.4;

const BIRD_SPECS = {
  red: { name: 'Red Basher', emoji: '🔴', color: 0xef4444, radius: 0.5, density: 2.9, ability: null },
  yellow: { name: 'Triangle Dash', emoji: '🔺', color: 0xfacc15, radius: 0.48, density: 2.6, ability: 'dash' },
  blue: { name: 'Diamond Split', emoji: '🔷', color: 0x38bdf8, radius: 0.42, density: 2.3, ability: 'split' },
  bomb: { name: 'Octagon Bomb', emoji: '💣', color: 0x1e293b, radius: 0.54, density: 3.2, ability: 'bomb' }
};

/**
 * Angry Birds-Style 3D Slingshot Physics Puzzle!
 * Pull back the 3D slingshot, aim with the glowing trajectory arc, trigger mid-air shape powers,
 * and topple destructible ice, wood, stone, and TNT towers to pop every cheeky green piggy!
 */
export class PhysicsSlingshotGame extends MiniGame {
  static meta = {
    id: 'physics-slingshot-birds',
    title: 'Slingshot Shape Smash',
    subtitle: 'Pull back the 3D slingshot and knock down physics forts like Angry Birds!',
    category: 'physics',
    skills: ['physics', 'angles', 'trajectory', 'problem-solving'],
    themes: ['physics', 'puzzles'],
    icon: '🐦',
    color: '#ef4444',
    rounds: 5,
    sticker: {
      id: 'sticker-slingshot-ace',
      name: 'Slingshot Champion',
      emoji: '🐦'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0.4, 4.6, 16.4),
      lookAt: new THREE.Vector3(0.4, 3.2, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x1d4ed8,
      skyHorizon: 0x7dd3fc,
      skyBottom: 0x38bdf8,
      fogColor: 0x60a5fa,
      fogDensity: 0.008,
      moonColor: 0xfef08a,
      sunColor: 0xfde047,
      sunStrength: 0.82,
      auroraStrength: 0,
      starOpacity: 0.0,
      weather: 'none',
      weatherIntensity: 0
    };
  }

  onSetup(ctx) {
    this.world = new PhysicsWorld({ gravityY: -15.5, substeps: 4, iterations: 12 });
    this.blocks = [];
    this.pigs = [];
    this.birdQueue = [];
    this.activeBird = null;
    this.extraBirds = [];
    this.dragging = false;
    this.pullPos = { x: SLING_X, y: SLING_Y };
    this.flightTimer = 0;
    this.abilityUsed = false;
    this.roundRetryNeeded = false;
    this.graceTime = 0; // Ignore initial settling contacts right after fort spawn

    // Sunny grassy stage ground & decorative rolling hills
    const grass = new THREE.Mesh(
      new THREE.BoxGeometry(26, 1.2, 5.5),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 })
    );
    grass.position.set(0.5, -0.6, 0);
    grass.receiveShadow = true;
    this.group.add(grass);

    const dirt = new THREE.Mesh(
      new THREE.BoxGeometry(26, 2.2, 5.6),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
    );
    dirt.position.set(0.5, -2.2, 0);
    this.group.add(dirt);

    // Decorative background hills & clouds
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 });
    for (const [hx, hr, hz] of [[-7, 4.5, -5.5], [1, 5.8, -6.5], [8.5, 4.8, -5.2]]) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 20, 14), hillMat);
      hill.scale.set(1.6, 0.72, 0.5);
      hill.position.set(hx, -0.5, hz);
      this.group.add(hill);
    }
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    this.clouds = [];
    for (const [cx, cy, cz] of [[-6, 8.2, -5], [2.5, 9.0, -6], [9, 7.8, -4.8]]) {
      const c = new THREE.Group();
      for (const [ox, oy, r] of [[0, 0, 0.9], [-0.8, -0.15, 0.65], [0.85, -0.1, 0.7]]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 12), cloudMat);
        puff.position.set(ox, oy, 0);
        c.add(puff);
      }
      c.position.set(cx, cy, cz);
      this.group.add(c);
      this.clouds.push(c);
    }

    // Wooden Y-Slingshot on the left!
    this._buildSlingshot();

    // Clear, forgiving 18-dot parabolic trajectory preview reaching toward the fort
    this.trajDots = [];
    const dotGeo = new THREE.SphereGeometry(0.11, 10, 10);
    for (let i = 0; i < 18; i++) {
      const dot = new THREE.Mesh(
        dotGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.92 - i * 0.042
        })
      );
      dot.visible = false;
      this.group.add(dot);
      this.trajDots.push(dot);
    }

    // Pointer listeners for slingshot pull-back & mid-air ability tap
    this._dom = ctx.engine.renderer.domElement;
    this._onPointerDown = (ev) => this._handlePointerDown(ev);
    this._onPointerMove = (ev) => this._handlePointerMove(ev);
    this._onPointerUp = () => this._handlePointerUp();

    this._dom.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);

    this.world.onCollision = (a, b, speed, contact) => this._handleCollision(a, b, speed, contact);
  }

  _buildSlingshot() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
    const sling = new THREE.Group();
    sling.position.set(SLING_X, 0, 0);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.85, 10), woodMat);
    stem.position.set(0, 0.92, 0);
    stem.castShadow = true;
    sling.add(stem);

    for (const side of [-1, 1]) {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.35, 10), woodMat);
      fork.position.set(0, 2.25, side * 0.42);
      fork.rotation.x = side * 0.34;
      fork.castShadow = true;
      sling.add(fork);
    }
    this.group.add(sling);

    // Elastic rubber bands (updated dynamically as you pull!)
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.5 });
    this.bandBack = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 8), bandMat);
    this.bandFront = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 8), bandMat);
    this.group.add(this.bandBack);
    this.group.add(this.bandFront);
  }

  _updateBands(bx, by, visible = true) {
    this.bandBack.visible = visible;
    this.bandFront.visible = visible;
    if (!visible) return;
    const anchors = [
      { mesh: this.bandBack, ax: SLING_X, ay: SLING_Y + 0.12, az: -0.58 },
      { mesh: this.bandFront, ax: SLING_X, ay: SLING_Y + 0.12, az: 0.58 }
    ];
    for (const item of anchors) {
      const a = new THREE.Vector3(item.ax, item.ay, item.az);
      const b = new THREE.Vector3(bx, by, 0);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const dir = b.clone().sub(a);
      const len = Math.max(0.05, dir.length());
      item.mesh.position.copy(mid);
      item.mesh.scale.set(1, len, 1);
      item.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    }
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
    if (code === 'Space') {
      this._triggerBirdAbility();
    } else if (code === 'KeyR') {
      this._resetRound();
    } else if (code === 'KeyN') {
      this._advanceToNextBird();
    }
  }

  onRoundStart(roundIndex, level) {
    this.currentFortIdx = (roundIndex + (level > 2 ? 2 : 0)) % 7;
    this._buildFortRound(this.currentFortIdx);
  }

  _resetRound() {
    if (this.locked) return;
    this.ctx.audio.playClick();
    this.clearRound();
    this._buildFortRound(this.currentFortIdx);
  }

  _createBirdMesh(type) {
    const spec = BIRD_SPECS[type] || BIRD_SPECS.red;
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: spec.color,
      roughness: 0.3,
      metalness: type === 'bomb' ? 0.35 : 0.08
    });

    let bodyGeo;
    if (type === 'yellow') {
      bodyGeo = new THREE.ConeGeometry(spec.radius * 1.15, spec.radius * 2.1, 3);
    } else if (type === 'blue') {
      bodyGeo = new THREE.OctahedronGeometry(spec.radius * 1.12, 0);
    } else if (type === 'bomb') {
      bodyGeo = new THREE.DodecahedronGeometry(spec.radius, 0);
    } else {
      bodyGeo = new THREE.SphereGeometry(spec.radius, 20, 18);
    }
    const mesh = new THREE.Mesh(bodyGeo, bodyMat);
    mesh.castShadow = true;
    g.add(mesh);

    // Cute expressive cartoon eyes & beak facing right!
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    for (const ez of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), whiteMat);
      eye.position.set(spec.radius * 0.65, 0.08, ez);
      g.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), pupilMat);
      pupil.position.set(spec.radius * 0.74, 0.08, ez);
      g.add(pupil);
    }
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 4), beakMat);
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(spec.radius * 0.96, -0.05, 0);
    g.add(beak);

    if (type === 'bomb') {
      const fuse = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.28, 6),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      fuse.position.set(0, spec.radius + 0.12, 0);
      g.add(fuse);
    }
    return g;
  }

  _createPigMesh(r = 0.44) {
    const g = new THREE.Group();
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.35 });
    const snoutMat = new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.35 });
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const head = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 16), greenMat);
    head.castShadow = true;
    g.add(head);

    const snout = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.42, r * 0.42, 0.18, 14), snoutMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.04, r * 0.85);
    g.add(snout);

    for (const sx of [-0.18, 0.18]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), greenMat);
      ear.position.set(sx * 1.6, r * 0.82, 0);
      g.add(ear);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), whiteMat);
      eye.position.set(sx, 0.12, r * 0.82);
      g.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), darkMat);
      pupil.position.set(sx, 0.12, r * 0.91);
      g.add(pupil);
    }
    return g;
  }

  _addBlock(x, y, w, h, materialType = 'wood') {
    const specs = {
      ice: { color: 0x7dd3fc, hp: 1.35, density: 0.78, friction: 0.36, opacity: 0.82 },
      wood: { color: 0xd97706, hp: 2.4, density: 1.0, friction: 0.62, opacity: 1.0 },
      stone: { color: 0x64748b, hp: 4.9, density: 1.7, friction: 0.68, opacity: 1.0 },
      tnt: { color: 0xdc2626, hp: 0.9, density: 1.0, friction: 0.62, opacity: 1.0 }
    };
    const s = specs[materialType] || specs.wood;
    const body = this.world.addBox(x, y, w, h, {
      density: s.density,
      friction: s.friction,
      restitution: 0.12,
      userData: { kind: 'block', matType: materialType, hp: s.hp, maxHp: s.hp }
    });

    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: s.color,
      roughness: materialType === 'ice' ? 0.15 : 0.6,
      metalness: materialType === 'stone' ? 0.25 : 0.05,
      transparent: s.opacity < 1,
      opacity: s.opacity
    });
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.92), mat);
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);

    if (materialType === 'tnt') {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(w * 1.03, h * 0.34, 0.95),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      group.add(band);
    } else {
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, 0.93)),
        new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.28 })
      );
      group.add(edges);
    }

    group.position.set(x, y, 0);
    this.roundGroup.add(group);
    body.mesh = group;
    this.blocks.push(body);
    return body;
  }

  _addPig(x, y, r = 0.48) {
    const body = this.world.addCircle(x, y, r, {
      density: 0.9,
      friction: 0.5,
      restitution: 0.22,
      userData: { kind: 'pig', hp: 1.15 }
    });
    const mesh = this._createPigMesh(r);
    mesh.position.set(x, y, 0);
    this.roundGroup.add(mesh);
    body.mesh = mesh;
    this.pigs.push(body);
    return body;
  }

  _buildFortRound(fortIdx) {
    this.world.clear();
    this.blocks = [];
    this.pigs = [];
    this.extraBirds = [];
    this.activeBird = null;
    this.dragging = false;
    this.abilityUsed = false;
    this.roundRetryNeeded = false;
    this.graceTime = 0.55;
    this._hideTrajDots();

    // Solid ground floor
    this.world.addBox(0.5, -0.5, 28, 1.0, {
      isStatic: true,
      friction: 0.8,
      restitution: 0.15,
      userData: { kind: 'ground' }
    });
    // Far right gentle stopper wall so blocks don't vanish immediately
    this.world.addBox(12.2, 5, 0.8, 12, { isStatic: true, userData: { kind: 'wall' } });

    const forts = [
      // 0: Starter Wood & TNT Arch (instant joyful smash!)
      () => {
        this.birdQueue = ['red', 'bomb', 'yellow', 'red', 'bomb'];
        this._addBlock(3.2, 1.1, 0.45, 2.2, 'wood');
        this._addBlock(5.8, 1.1, 0.45, 2.2, 'wood');
        this._addBlock(4.5, 2.4, 3.2, 0.4, 'wood');
        this._addBlock(4.5, 0.55, 1.0, 1.0, 'tnt');
        this._addPig(4.5, 3.12);
      },
      // 1: Ice & TNT Twin Towers
      () => {
        this.birdQueue = ['blue', 'yellow', 'bomb', 'red', 'bomb'];
        // Left ice tower
        this._addBlock(2.2, 1.0, 0.42, 2.0, 'ice');
        this._addBlock(4.2, 1.0, 0.42, 2.0, 'ice');
        this._addBlock(3.2, 2.2, 2.6, 0.38, 'ice');
        this._addPig(3.2, 0.46);
        // TNT in the center
        this._addBlock(5.2, 0.55, 1.0, 1.0, 'tnt');
        // Right wood tower
        this._addBlock(6.2, 1.0, 0.42, 2.0, 'wood');
        this._addBlock(8.2, 1.0, 0.42, 2.0, 'wood');
        this._addBlock(7.2, 2.2, 2.6, 0.38, 'wood');
        this._addPig(7.2, 0.46);
        this._addPig(7.2, 2.86);
      },
      // 2: Glass Pyramid
      () => {
        this.birdQueue = ['blue', 'yellow', 'red', 'bomb'];
        this._addBlock(2.4, 1.0, 0.42, 2.0, 'wood');
        this._addBlock(4.8, 1.0, 0.42, 2.0, 'wood');
        this._addBlock(7.2, 1.0, 0.42, 2.0, 'wood');
        this._addBlock(3.6, 2.2, 2.9, 0.38, 'ice');
        this._addBlock(6.0, 2.2, 2.9, 0.38, 'ice');
        this._addBlock(3.6, 3.3, 0.4, 1.8, 'ice');
        this._addBlock(6.0, 3.3, 0.4, 1.8, 'ice');
        this._addBlock(4.8, 4.4, 3.0, 0.38, 'wood');
        this._addPig(3.6, 0.46);
        this._addPig(6.0, 0.46);
        this._addPig(4.8, 2.86);
      },
      // 3: Stone & TNT Bunker
      () => {
        this.birdQueue = ['bomb', 'yellow', 'red', 'bomb'];
        this._addBlock(2.6, 1.2, 0.6, 2.4, 'stone');
        this._addBlock(6.4, 1.2, 0.6, 2.4, 'stone');
        this._addBlock(4.5, 2.62, 4.6, 0.46, 'stone');
        this._addBlock(4.5, 0.55, 1.0, 1.0, 'tnt');
        this._addPig(3.5, 0.46);
        this._addPig(5.5, 0.46);
        this._addBlock(3.4, 3.6, 0.42, 1.5, 'wood');
        this._addBlock(5.6, 3.6, 0.42, 1.5, 'wood');
        this._addBlock(4.5, 4.55, 2.8, 0.38, 'wood');
        this._addPig(4.5, 3.32);
      },
      // 4: Castle Bridge
      () => {
        this.birdQueue = ['yellow', 'blue', 'bomb', 'red'];
        this._addBlock(1.8, 1.2, 0.55, 2.4, 'stone');
        this._addBlock(4.8, 1.2, 0.45, 2.4, 'wood');
        this._addBlock(7.8, 1.2, 0.55, 2.4, 'stone');
        this._addBlock(3.3, 2.62, 3.5, 0.4, 'wood');
        this._addBlock(6.3, 2.62, 3.5, 0.4, 'wood');
        this._addBlock(4.8, 3.35, 1.0, 1.0, 'tnt');
        this._addPig(3.3, 0.46);
        this._addPig(6.3, 0.46);
        this._addPig(3.3, 3.28);
        this._addPig(6.3, 3.28);
      },
      // 5: Domino Skyscraper
      () => {
        this.birdQueue = ['yellow', 'red', 'bomb', 'blue'];
        for (let i = 0; i < 4; i++) {
          const x = 2.0 + i * 1.9;
          this._addBlock(x, 1.6, 0.48, 3.2, i === 0 ? 'wood' : i === 3 ? 'stone' : 'wood');
        }
        this._addBlock(5.8, 0.55, 1.0, 1.0, 'tnt');
        this._addPig(2.95, 0.46);
        this._addPig(4.85, 0.46);
        this._addPig(6.75, 0.46);
      },
      // 6: Grand Citadel
      () => {
        this.birdQueue = ['blue', 'bomb', 'yellow', 'bomb', 'red'];
        this._addBlock(2.2, 1.1, 0.5, 2.2, 'stone');
        this._addBlock(4.8, 1.1, 0.45, 2.2, 'wood');
        this._addBlock(7.4, 1.1, 0.5, 2.2, 'stone');
        this._addBlock(3.5, 2.4, 3.1, 0.4, 'wood');
        this._addBlock(6.1, 2.4, 3.1, 0.4, 'wood');
        this._addBlock(3.5, 3.4, 0.42, 1.6, 'ice');
        this._addBlock(6.1, 3.4, 0.42, 1.6, 'ice');
        this._addBlock(4.8, 4.4, 3.2, 0.38, 'wood');
        this._addBlock(4.8, 3.12, 1.0, 1.0, 'tnt');
        this._addPig(3.5, 0.46);
        this._addPig(6.1, 0.46);
        this._addPig(4.8, 5.05);
      }
    ];

    forts[fortIdx % forts.length]();
    this._rebuildQueueMeshes();
    this._loadNextBird();
    this._syncHUD();
  }

  _rebuildQueueMeshes() {
    if (this.queueGroup) {
      this.roundGroup.remove(this.queueGroup);
    }
    this.queueGroup = new THREE.Group();
    this.birdQueue.forEach((type, idx) => {
      const m = this._createBirdMesh(type);
      m.position.set(SLING_X - 1.5 - idx * 1.15, 0.48, 0.2);
      m.scale.setScalar(0.82);
      this.queueGroup.add(m);
    });
    this.roundGroup.add(this.queueGroup);
  }

  _loadNextBird() {
    if (this.activeBird && this.activeBird.launched) {
      // Leave launched bird in world as spent debris
    }
    this.activeBird = null;
    this.abilityUsed = false;
    this.flightTimer = 0;

    if (!this.birdQueue.length) {
      this._updateBands(SLING_X, SLING_Y, false);
      this._syncHUD();
      return;
    }

    const type = this.birdQueue.shift();
    this._rebuildQueueMeshes();
    const spec = BIRD_SPECS[type];
    const mesh = this._createBirdMesh(type);
    mesh.position.set(SLING_X, SLING_Y, 0);
    this.roundGroup.add(mesh);

    this.activeBird = {
      type,
      spec,
      mesh,
      body: null,
      launched: false,
      exploded: false,
      impactTimer: -1
    };
    this.pullPos = { x: SLING_X, y: SLING_Y };
    this._updateBands(SLING_X, SLING_Y, true);
    this._syncHUD();
  }

  _syncHUD() {
    const bird = this.activeBird;
    let promptText = '🐦 Drag back on the slingshot and let go to smash the fort!';
    let spoken = 'Pull back the slingshot to aim, then let go to knock down the blocks and pop the green piggies!';
    if (bird && bird.spec.ability) {
      const abilityHint =
        bird.spec.ability === 'dash'
          ? 'Tap mid-air for TURBO DASH!'
          : bird.spec.ability === 'split'
          ? 'Tap mid-air to SPLIT INTO 3!'
          : 'Tap mid-air to BOOM!';
      promptText = `${bird.spec.emoji} ${bird.spec.name} ready! Drag slingshot • ${abilityHint}`;
      spoken = `${bird.spec.name} is ready! Pull back the slingshot! ${abilityHint}`;
    } else if (!bird && this.pigs.length > 0 && this.roundRetryNeeded) {
      promptText = '😅 Out of birds! Tap Retry Fort to try again!';
      spoken = 'Almost got them! Tap retry fort to try again!';
    }
    this.ctx.hud.setPrompt({ display: promptText, spoken: this.flightTimer === 0 ? spoken : null });

    const choices = [];
    if (bird && bird.launched && bird.spec.ability && !this.abilityUsed) {
      choices.push({
        label: `⚡ Use ${bird.spec.name}!`,
        sublabel: 'Or press Space',
        color: '#f59e0b',
        onClick: () => this._triggerBirdAbility()
      });
    }
    if (bird && bird.launched && this.birdQueue.length > 0) {
      choices.push({
        label: '⏭️ Next Bird',
        sublabel: `${this.birdQueue.length} left`,
        color: '#0284c7',
        onClick: () => this._advanceToNextBird()
      });
    }
    choices.push({
      label: '🔄 Retry Fort',
      sublabel: 'Fresh shots',
      color: '#dc2626',
      onClick: () => this._resetRound()
    });
    this.ctx.hud.setChoices(choices);
  }

  _advanceToNextBird() {
    if (this.locked) return;
    if (this.birdQueue.length > 0) {
      this._loadNextBird();
    }
  }

  _handlePointerDown(ev) {
    if (this.locked || this._disposed) return;
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;
    const pt = projectPointerToZ0(ev.clientX, ev.clientY, this._dom, this.ctx.camera);
    if (!pt) return;

    // If a bird is mid-flight, tapping triggers its special shape power!
    if (this.activeBird && this.activeBird.launched && !this.abilityUsed && this.activeBird.spec.ability) {
      this._triggerBirdAbility();
      return;
    }

    if (!this.activeBird || this.activeBird.launched) return;

    // Extra-generous grab zone around the slingshot for comfortable phone touch aiming
    const grabRadius = ev.pointerType === 'touch' ? 4.0 : 3.1;
    if (Math.hypot(pt.x - SLING_X, pt.y - SLING_Y) <= grabRadius) {
      ev.preventDefault();
      this.dragging = true;
      this._dragPointerId = ev.pointerId;
      this._updatePullFromPoint(pt);
    }
  }

  _handlePointerMove(ev) {
    if (!this.dragging || !this.activeBird || this.activeBird.launched) return;
    if (this._dragPointerId !== undefined && ev.pointerId !== this._dragPointerId) return;
    ev.preventDefault();
    const pt = projectPointerToZ0(ev.clientX, ev.clientY, this._dom, this.ctx.camera);
    if (!pt) return;
    this._updatePullFromPoint(pt);
  }

  _updatePullFromPoint(pt) {
    let dx = pt.x - SLING_X;
    let dy = pt.y - SLING_Y;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_PULL) {
      dx = (dx / dist) * MAX_PULL;
      dy = (dy / dist) * MAX_PULL;
    }
    this.pullPos.x = SLING_X + dx;
    this.pullPos.y = Math.max(0.75, SLING_Y + dy);
    this.activeBird.mesh.position.set(this.pullPos.x, this.pullPos.y, 0);
    this._updateBands(this.pullPos.x, this.pullPos.y, true);

    // Compute parabolic preview dots
    const vx = (SLING_X - this.pullPos.x) * LAUNCH_POWER;
    const vy = (SLING_Y - this.pullPos.y) * LAUNCH_POWER;
    if (Math.hypot(vx, vy) > 2.2) {
      for (let i = 0; i < this.trajDots.length; i++) {
        const t = (i + 1) * 0.085;
        const px = this.pullPos.x + vx * t;
        const py = this.pullPos.y + vy * t + 0.5 * this.world.gravityY * t * t;
        this.trajDots[i].position.set(px, py, 0.25);
        this.trajDots[i].visible = py > 0.1;
      }
    } else {
      this._hideTrajDots();
    }
  }

  _hideTrajDots() {
    for (const d of this.trajDots || []) d.visible = false;
  }

  _handlePointerUp() {
    if (!this.dragging || !this.activeBird || this.activeBird.launched) return;
    this.dragging = false;
    this._hideTrajDots();

    const dx = SLING_X - this.pullPos.x;
    const dy = SLING_Y - this.pullPos.y;
    if (Math.hypot(dx, dy) < 0.35) {
      // Snap gently back to rest if barely pulled
      this.pullPos = { x: SLING_X, y: SLING_Y };
      this.activeBird.mesh.position.set(SLING_X, SLING_Y, 0);
      this._updateBands(SLING_X, SLING_Y, true);
      return;
    }

    const vx = dx * LAUNCH_POWER;
    const vy = dy * LAUNCH_POWER;
    const bird = this.activeBird;
    const body = this.world.addCircle(this.pullPos.x, this.pullPos.y, bird.spec.radius, {
      density: bird.spec.density,
      restitution: 0.34,
      friction: 0.45,
      userData: { kind: 'bird', birdRef: bird }
    });
    body.vx = vx;
    body.vy = vy;
    body.mesh = bird.mesh;
    bird.body = body;
    bird.launched = true;
    this.flightTimer = 0.001;

    this._updateBands(SLING_X, SLING_Y, false);
    this.ctx.audio.playLaunchWhoosh();
    this._syncHUD();
  }

  _triggerBirdAbility() {
    const bird = this.activeBird;
    if (!bird || !bird.launched || !bird.body || !bird.body.alive || this.abilityUsed) return;
    const ability = bird.spec.ability;
    if (!ability) return;
    this.abilityUsed = true;

    const b = bird.body;
    if (ability === 'dash') {
      b.vx *= 1.85;
      b.vy = b.vy * 1.15 - 0.5;
      this.ctx.audio.playLaunchWhoosh();
      this.ctx.fx.burstStars(new THREE.Vector3(b.x, b.y, 0.4), 12);
    } else if (ability === 'split') {
      this.ctx.audio.playSlimePop();
      this.ctx.fx.burstConfetti(new THREE.Vector3(b.x, b.y, 0.4), [0x38bdf8, 0xbae6fd], 14);
      for (const angleOffset of [-0.26, 0.26]) {
        const cos = Math.cos(angleOffset);
        const sin = Math.sin(angleOffset);
        const nvx = b.vx * cos - b.vy * sin;
        const nvy = b.vx * sin + b.vy * cos;
        const miniMesh = this._createBirdMesh('blue');
        miniMesh.scale.setScalar(0.75);
        miniMesh.position.set(b.x, b.y, 0);
        this.roundGroup.add(miniMesh);
        const miniBody = this.world.addCircle(b.x, b.y + Math.sign(angleOffset) * 0.45, 0.32, {
          density: 1.75,
          restitution: 0.35,
          userData: { kind: 'bird' }
        });
        miniBody.vx = nvx;
        miniBody.vy = nvy;
        miniBody.mesh = miniMesh;
        this.extraBirds.push(miniBody);
      }
    } else if (ability === 'bomb') {
      this._detonateAt(b.x, b.y, 5.4, 38);
      bird.exploded = true;
      this._destroyBody(b, [0x1e293b, 0xf97316, 0xfacc15]);
    }
    this._syncHUD();
  }

  _detonateAt(cx, cy, radius, strength) {
    this.ctx.audio.playExplosion();
    if (this.ctx.engine.shake) this.ctx.engine.shake(0.45, 0.34);
    this.ctx.fx.burstConfetti(new THREE.Vector3(cx, cy, 0.5), [0xef4444, 0xf97316, 0xfacc15, 0xffffff], 32);
    this.ctx.fx.burstSeismicRing(new THREE.Vector3(cx, Math.max(0.2, cy), 0.3), 0xf97316, 5.5);

    this.world.applyExplosion(cx, cy, radius, strength);

    // Damage all nearby blocks and pigs
    for (const blk of [...this.blocks]) {
      if (!blk.alive) continue;
      const d = Math.hypot(blk.x - cx, blk.y - cy);
      if (d < radius) {
        const dmg = (1 - d / radius) * 12;
        this._damageBlock(blk, dmg);
      }
    }
    for (const pig of [...this.pigs]) {
      if (!pig.alive) continue;
      const d = Math.hypot(pig.x - cx, pig.y - cy);
      if (d < radius) {
        this._popPig(pig);
      }
    }
  }

  _handleCollision(a, b, speed) {
    if (this.graceTime > 0 || this.locked) return;
    if (speed < 2.2) return;

    const pairs = [[a, b], [b, a]];
    for (const [target, other] of pairs) {
      if (!target.alive) continue;
      const kind = target.userData?.kind;
      const isBirdHit = other.userData?.kind === 'bird';
      const mult = isBirdHit ? 1.45 : 0.72;
      const dmg = (speed - 1.8) * mult;

      if (kind === 'block' && dmg > 0.6) {
        this._damageBlock(target, dmg);
      } else if (kind === 'pig' && dmg > 0.7) {
        target.userData.hp -= dmg;
        if (target.userData.hp <= 0) {
          this._popPig(target);
        }
      }

      // Bomb bird arms a short fuse on impact
      if (kind === 'bird' && target.userData?.birdRef?.type === 'bomb' && target.userData.birdRef.impactTimer < 0) {
        target.userData.birdRef.impactTimer = 0.65;
      }
    }
  }

  _damageBlock(blk, dmg) {
    if (!blk.alive) return;
    blk.userData.hp -= dmg;
    const matType = blk.userData.matType;

    if (blk.userData.hp <= 0) {
      const bx = blk.x;
      const by = blk.y;
      if (matType === 'tnt') {
        this._destroyBody(blk, [0xef4444, 0xfacc15]);
        this._detonateAt(bx, by, 5.2, 34);
        return;
      }
      if (matType === 'ice') {
        this.ctx.audio.playGlassBreak();
        this._destroyBody(blk, [0x7dd3fc, 0xe0f2fe, 0x38bdf8]);
      } else if (matType === 'stone') {
        this.ctx.audio.playStoneThud(1);
        this._destroyBody(blk, [0x64748b, 0x94a3b8]);
      } else {
        this.ctx.audio.playWoodHit(1);
        this._destroyBody(blk, [0xd97706, 0xf59e0b, 0x92400e]);
      }
    } else if (dmg > 1.2) {
      if (matType === 'stone') this.ctx.audio.playStoneThud(0.5);
      else this.ctx.audio.playWoodHit(0.5);
      // Visual cracked/damaged state when below 60% HP
      if (blk.mesh && blk.userData.hp < blk.userData.maxHp * 0.6) {
        const mainMesh = blk.mesh.children[0];
        if (mainMesh && mainMesh.material && mainMesh.material.color) {
          mainMesh.material.color.multiplyScalar(0.84);
        }
      }
    }
  }

  _popPig(pig) {
    if (!pig.alive) return;
    const px = pig.x;
    const py = pig.y;
    this.ctx.audio.playPopTarget();
    this.ctx.fx.burstSlime(new THREE.Vector3(px, py, 0.35), 18);
    this._destroyBody(pig, null);
    this.pigs = this.pigs.filter((p) => p.alive);
  }

  _destroyBody(body, confettiColors = null) {
    if (!body.alive) return;
    const pos = new THREE.Vector3(body.x, body.y, 0.35);
    if (body.mesh) {
      this.roundGroup.remove(body.mesh);
    }
    this.world.removeBody(body);
    this.blocks = this.blocks.filter((b) => b.alive);
    if (confettiColors) {
      this.ctx.fx.burstConfetti(pos, confettiColors, 12);
    }
  }

  onUpdate(dt, elapsed) {
    if (this.graceTime > 0) this.graceTime = Math.max(0, this.graceTime - dt);

    // Gentle cloud drift & waiting bird hops
    for (const c of this.clouds || []) {
      c.position.x += dt * 0.22;
      if (c.position.x > 14) c.position.x = -14;
    }
    if (this.queueGroup) {
      this.queueGroup.children.forEach((m, idx) => {
        m.position.y = 0.48 + Math.abs(Math.sin(elapsed * 3.2 + idx * 1.1)) * 0.16;
      });
    }

    this.world.step(dt);

    if (this.locked) return;

    // Pop any piggies that fell off the stage
    for (const pig of [...this.pigs]) {
      if (pig.y < -1.5 || pig.x > 13 || pig.x < -12) {
        this._popPig(pig);
      }
    }

    // Check victory!
    if (this.pigs.length === 0) {
      this.winRound({
        spokenPraise: 'Boom! You knocked down the fort and popped every piggy!',
        bannerText: '🐦⭐ Fortress Smashed!',
        burstPos: new THREE.Vector3(4.5, 3.0, 0.5),
        burstType: 'confetti'
      });
      return;
    }

    // Handle active launched bird settling & bomb timer
    const bird = this.activeBird;
    if (bird && bird.launched) {
      this.flightTimer += dt;
      if (bird.impactTimer > 0 && !bird.exploded) {
        bird.impactTimer -= dt;
        if (bird.impactTimer <= 0 && bird.body && bird.body.alive) {
          bird.exploded = true;
          this._detonateAt(bird.body.x, bird.body.y, 4.4, 34);
          this._destroyBody(bird.body, [0x1e293b, 0xf97316, 0xfacc15]);
        }
      }

      const b = bird.body;
      const speed = b && b.alive ? Math.hypot(b.vx, b.vy) : 0;
      const offScreen = !b || !b.alive || b.x > 12.8 || b.x < -12 || b.y < -2;
      const settled = this.flightTimer > 1.3 && (offScreen || (speed < 0.42 && this.flightTimer > 2.3) || this.flightTimer > 5.5);

      if (settled) {
        if (this.birdQueue.length > 0) {
          this._loadNextBird();
        } else if (!this.roundRetryNeeded && this.flightTimer > 3.2) {
          this.roundRetryNeeded = true;
          this._syncHUD();
          this.ctx.hud.flashBanner('🔄 Tap Retry Fort to launch again!', 'hint');
        }
      }
    }
  }
}
