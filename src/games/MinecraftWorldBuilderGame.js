import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import {
  WORLD_CURVE_UNIFORMS,
  WORLD_CURVE_GLSL_DECL,
  applyWorldCurveToObject,
  computeWorldCurveDrop
} from '../core/WorldCurve.js';

const WORLD_MIN = -31;
const WORLD_MAX = 32;
const WORLD_MAX_Y = 15;
const COOKIE_PREFIX = 'dolyniuktopia_wb';
const STORAGE_BACKUP_KEY = 'dolyniuktopia_world_builder_v1';

const BLOCK_PALETTE = [
  // Building Blocks
  { id: 'grass', code: 'g', label: 'Grass', icon: '🌱', color: '#16a34a', group: 'blocks' },
  { id: 'dirt', code: 'd', label: 'Dirt', icon: '🟫', color: '#78350f', group: 'blocks' },
  { id: 'wood', code: 'w', label: 'Oak Log', icon: '🪵', color: '#92400e', group: 'blocks' },
  { id: 'plank', code: 'p', label: 'Planks', icon: '🟧', color: '#d97706', group: 'blocks' },
  { id: 'stone', code: 's', label: 'Stone', icon: '🪨', color: '#64748b', group: 'blocks' },
  { id: 'brick', code: 'b', label: 'Brick', icon: '🧱', color: '#b91c1c', group: 'blocks' },
  { id: 'glass', code: 'l', label: 'Glass', icon: '🪟', color: '#38bdf8', group: 'blocks' },
  { id: 'leaves', code: 'f', label: 'Leaves', icon: '🍃', color: '#15803d', group: 'blocks' },
  { id: 'gold', code: 'o', label: 'Gold', icon: '🟨', color: '#eab308', group: 'blocks' },
  { id: 'diamond', code: 'i', label: 'Diamond', icon: '💎', color: '#06b6d4', group: 'blocks' },
  { id: 'emerald', code: 'e', label: 'Emerald', icon: '💚', color: '#10b981', group: 'blocks' },
  { id: 'craft', code: 'c', label: 'Craft Table', icon: '🛠️', color: '#b45309', group: 'blocks' },
  // Live Redstone Components
  { id: 'redstone_dust', code: 'r', label: 'Redstone Dust', icon: '🔴', color: '#dc2626', group: 'redstone' },
  { id: 'redstone_lever', code: 'v', label: 'Lever', icon: '🎚️', color: '#ef4444', group: 'redstone' },
  { id: 'redstone_torch', code: 't', label: 'RS Torch', icon: '🔥', color: '#f97316', group: 'redstone' },
  { id: 'redstone_repeater', code: 'a', label: 'Repeater', icon: '⏩', color: '#f59e0b', group: 'redstone' },
  { id: 'redstone_lamp', code: 'm', label: 'RS Lamp', icon: '💡', color: '#facc15', group: 'redstone' },
  { id: 'redstone_block', code: 'R', label: 'RS Block', icon: '🟥', color: '#991b1b', group: 'redstone' }
];

const BY_ID = new Map(BLOCK_PALETTE.map((b) => [b.id, b]));
const BY_CODE = new Map(BLOCK_PALETTE.map((b) => [b.code, b]));

const CARDINAL_4 = [
  [0, -1], // 0: N (-Z)
  [1, 0],  // 1: E (+X)
  [0, 1],  // 2: S (+Z)
  [-1, 0]  // 3: W (-X)
];
const ORTHO_6 = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1]
];

function keyOf(x, y, z) {
  return `${x},${y},${z}`;
}

/**
 * Minecraft World Builder Sandbox!
 * - Massive 64x64x16 creative voxel world using Dolyniuktopia's spherical rolling-horizon shader
 * - Full palette of 12 Minecraft building blocks + 6 live working Redstone components
 *   (Redstone Dust with 3D signal propagation, clickable Levers, Torches, Repeaters, Lamps, & Redstone Blocks)
 * - Automatic chunked Cookie persistence (plus localStorage mirror) + Export/Import JSON & Share Code!
 */
export class MinecraftWorldBuilderGame extends MiniGame {
  static meta = {
    id: 'minecraft-world-builder',
    title: 'Minecraft World Builder',
    subtitle: 'Build anything with blocks & working Redstone on a massive curved world — save, export & import!',
    category: 'physics',
    skills: ['building', 'creativity', 'circuits', 'spatial-reasoning'],
    themes: ['minecraft', 'voxel', 'building', 'redstone'],
    icon: '🌍',
    color: '#16a34a',
    rounds: 1,
    sticker: {
      id: 'sticker-world-architect',
      name: 'World Builder Architect',
      emoji: '🌍'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 10.5, 13.5),
      lookAt: new THREE.Vector3(0, 1.0, 0)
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
    this.voxels = new Map(); // key -> { x, y, z, kind, on, rot, power, mesh, clickEntry }
    this.selectedKind = 'plank';
    this.toolMode = 'place'; // 'place' | 'break' | 'interact'
    this.focusPos = new THREE.Vector3(0, 0, 0);
    this.camYaw = 0; // 0, PI/2, PI, -PI/2 smooth orbit around focus
    this.camYawTarget = 0;
    this.camZoom = 1.0;
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
    this._panVel = { x: 0, z: 0 };
    this._dirtySave = false;
    this._saveTimer = null;
    this._clearArmed = false;

    // Enable the signature spherical rolling-horizon world shader!
    WORLD_CURVE_UNIFORMS.uCurveFocus.value.set(0, 0, 0);
    WORLD_CURVE_UNIFORMS.uCurveStrength.value = 1.0;

    // 1. Shimmering curved ocean surround beyond the 64x64 meadow
    this.seaUniforms = {
      uTime: { value: 0 },
      uCurveFocus: WORLD_CURVE_UNIFORMS.uCurveFocus,
      uCurveStrength: WORLD_CURVE_UNIFORMS.uCurveStrength
    };
    const seaMat = new THREE.ShaderMaterial({
      uniforms: this.seaUniforms,
      vertexShader: `
        ${WORLD_CURVE_GLSL_DECL}
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          wp.y -= calcWorldCurveDrop(wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        void main() {
          vec2 p = vWorldPos.xz;
          float w = sin(p.x * 0.2 + uTime * 0.8) * cos(p.y * 0.18 - uTime * 0.65) * 0.5 + 0.5;
          vec3 col = mix(vec3(0.02, 0.42, 0.72), vec3(0.12, 0.64, 0.88), w * 0.65);
          float dist = length(vWorldPos.xz - cameraPosition.xz);
          float fog = 1.0 - exp(-pow(dist * 0.011, 2.0));
          col = mix(col, vec3(0.49, 0.83, 0.99), clamp(fog, 0.0, 0.94));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(240, 240, 56, 56), seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.65;
    sea.frustumCulled = false;
    sea.raycast = () => {};
    this.sea = sea;
    this.group.add(sea);

    // 2. Massive 64x64 curved Minecraft meadow ground with subtle crisp voxel grid shader!
    const groundUniforms = {
      uCurveFocus: WORLD_CURVE_UNIFORMS.uCurveFocus,
      uCurveStrength: WORLD_CURVE_UNIFORMS.uCurveStrength
    };
    const groundMat = new THREE.ShaderMaterial({
      uniforms: groundUniforms,
      vertexShader: `
        ${WORLD_CURVE_GLSL_DECL}
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          wp.y -= calcWorldCurveDrop(wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPos;
        void main() {
          vec2 cell = floor(vWorldPos.xz + 0.5);
          vec2 f = fract(vWorldPos.xz + 0.5);
          float checker = mod(cell.x + cell.y, 2.0);
          vec3 c1 = vec3(0.15, 0.74, 0.35);
          vec3 c2 = vec3(0.12, 0.67, 0.30);
          vec3 col = mix(c1, c2, checker);
          // Crisp subtle voxel grid lines so kids can aim every block effortlessly
          float line = step(0.955, max(f.x, f.y)) + step(min(f.x, f.y), 0.045);
          col = mix(col, vec3(0.08, 0.45, 0.21), clamp(line, 0.0, 1.0) * 0.22);
          float dist = length(vWorldPos.xz - cameraPosition.xz);
          float fog = 1.0 - exp(-pow(dist * 0.0105, 2.0));
          col = mix(col, vec3(0.49, 0.83, 0.99), clamp(fog, 0.0, 0.88));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    const groundGeo = new THREE.PlaneGeometry(64, 64, 64, 64);
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0.5, 0, 0.5);
    ground.frustumCulled = false;
    this.ground = ground;
    this.group.add(ground);

    // Outer dirt skirt framing the 64x64 world slab
    const skirtMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(64.4, 1.2, 64.4, 24, 1, 24), skirtMat);
    skirt.position.set(0.5, -0.64, 0.5);
    skirt.raycast = () => {};
    applyWorldCurveToObject(skirt);
    this.group.add(skirt);

    // Perimeter voxel oak trees around the vast world horizon for cozy Minecraft atmosphere!
    const treeRing = [
      [-26, -26], [-12, -28], [14, -27], [27, -24],
      [-28, 0], [28, -2], [-26, 25], [0, 28], [26, 26]
    ];
    for (const [tx, tz] of treeRing) {
      const tree = MeshFactory.createVoxelTree({ scale: 1.05 });
      tree.position.set(tx, 0, tz);
      tree.traverse((o) => {
        o.raycast = () => {};
      });
      applyWorldCurveToObject(tree);
      this.group.add(tree);
    }

    // Group holding all player-built voxel blocks
    this.blocksGroup = new THREE.Group();
    this.group.add(this.blocksGroup);

    // Live translucent 3D curved hover cursor showing where next block places!
    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.42,
      wireframe: false
    });
    this.cursorGhost = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 1.02), ghostMat);
    this.cursorGhost.visible = false;
    this.cursorGhost.raycast = () => {};
    applyWorldCurveToObject(this.cursorGhost);
    this.group.add(this.cursorGhost);

    // Subtle focus marker on the ground showing where the explorer/camera centers
    const focusRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.56, 20),
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    focusRing.rotation.x = -Math.PI / 2;
    focusRing.position.y = 0.03;
    focusRing.raycast = () => {};
    applyWorldCurveToObject(focusRing);
    this.focusRing = focusRing;
    this.group.add(focusRing);

    // Register ground interactive for placing blocks at y=0 and hovering cursor
    this.makeClickable(
      ground,
      (hit) => this._handleGroundClick(hit),
      { persistent: true, hoverScale: 1.0, cursor: 'crosshair' }
    );
    // Attach custom hover update on the ground entry
    const gEntry = this._persistentClickables[this._persistentClickables.length - 1];
    if (gEntry) {
      gEntry.onHover = (hit) => this._updateGhostFromGroundHit(hit);
    }

    // Build custom World Builder UI Dock + Export/Import Modal
    this._buildSandboxUI();

    // Load saved world from cookies (or localStorage backup), or create a friendly starter demo!
    const loaded = this._loadFromCookies();
    if (!loaded || this.voxels.size === 0) {
      this._spawnStarterDemo();
      this._saveToCookies(true);
    }
    this._simulateRedstone();

    // Save immediately on tab hide / refresh
    this._onBeforeUnload = () => this._saveToCookies(true);
    window.addEventListener('beforeunload', this._onBeforeUnload);

    // Mouse wheel zoom support
    this._onWheel = (ev) => {
      if (this._disposed) return;
      if (this._modalEl && !this._modalEl.classList.contains('hidden')) return;
      this.camZoom = THREE.MathUtils.clamp(this.camZoom + Math.sign(ev.deltaY) * 0.1, 0.6, 1.85);
    };
    this.ctx.engine.renderer.domElement.addEventListener('wheel', this._onWheel, { passive: true });
  }

  onRoundStart() {
    this.ctx.hud.setChoices([]);
    this._refreshPrompt(
      'Welcome to Minecraft World Builder! Pick any block or Redstone below, tap the curved world to build, and move around with W A S D or Arrows!'
    );
  }

  _refreshPrompt(spoken = null) {
    const sel = BY_ID.get(this.selectedKind) || BLOCK_PALETTE[0];
    const modeLabel =
      this.toolMode === 'break'
        ? '⛏️ BREAK MODE (tap any block to break)'
        : this.toolMode === 'interact'
        ? '🎚️ FLIP/ROTATE MODE (tap Levers or Repeaters)'
        : `🧱 PLACE: ${sel.icon} ${sel.label}`;
    this.ctx.hud.setPrompt({
      display: `🌍 World Builder • ${modeLabel} • ${this.voxels.size} blocks • WASD/Arrows to move`,
      spoken
    });
  }

  _buildDustVisual() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x5c1111,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.55
    });
    // Invisible hit box so breaking/hovering thin dust is effortless for kids
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.38, 0.95),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 0.19;
    g.add(hit);

    const center = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.32), mat);
    center.position.y = 0.05;
    g.add(center);

    const arms = [];
    for (let d = 0; d < 4; d++) {
      const [dx, dz] = CARDINAL_4[d];
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(dx !== 0 ? 0.5 : 0.2, 0.075, dz !== 0 ? 0.5 : 0.2),
        mat
      );
      arm.position.set(dx * 0.28, 0.048, dz * 0.28);
      arm.visible = false;
      g.add(arm);
      arms.push(arm);
    }
    g.userData = { mat, arms };
    return g;
  }

  _createVoxelMesh(kind, { on = false, rot = 0 } = {}) {
    if (kind === 'redstone_dust') {
      return this._buildDustVisual();
    }
    if (kind === 'redstone_lever') {
      const g = MeshFactory.createRedstoneLever({ scale: 0.96, on });
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.95, 0.95),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.y = 0.48;
      g.add(hit);
      return g;
    }
    if (kind === 'redstone_torch') {
      const g = MeshFactory.createRedstoneTorch({ scale: 0.95, lit: true });
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.95, 0.85),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.y = 0.48;
      g.add(hit);
      return g;
    }
    if (kind === 'redstone_repeater') {
      const g = MeshFactory.createRedstoneRepeater({ scale: 0.98, powered: false });
      g.rotation.y = -rot * (Math.PI / 2);
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.55, 0.95),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.y = 0.28;
      g.add(hit);
      return g;
    }
    if (kind === 'redstone_lamp') {
      return MeshFactory.createRedstoneLamp({ scale: 1.08, lit: false });
    }
    // Standard full Minecraft voxel cube (1.0 x 1.0 x 1.0)
    const box = MeshFactory.createVoxelBlock(kind, { size: 1.0 });
    box.position.y = 0.5;
    const wrap = new THREE.Group();
    wrap.add(box);
    return wrap;
  }

  _placeBlock(x, y, z, kind, { on = false, rot = 0, silent = false } = {}) {
    if (x < WORLD_MIN || x > WORLD_MAX || z < WORLD_MIN || z > WORLD_MAX || y < 0 || y > WORLD_MAX_Y) {
      return null;
    }
    if (!BY_ID.has(kind)) return null;
    const k = keyOf(x, y, z);
    if (this.voxels.has(k)) return null;

    const mesh = this._createVoxelMesh(kind, { on, rot });
    mesh.position.set(x, y, z);
    applyWorldCurveToObject(mesh);
    this.blocksGroup.add(mesh);

    const rec = { x, y, z, kind, on: Boolean(on), rot: ((rot % 4) + 4) % 4, power: 0, mesh, clickEntry: null };
    const entry = this.makeClickable(
      mesh,
      (hit) => this._handleVoxelClick(rec, hit),
      { persistent: true, hoverScale: 1.0, cursor: 'pointer' }
    );
    entry.onHover = (hit) => this._updateGhostFromVoxelHit(rec, hit);
    rec.clickEntry = entry;
    this.voxels.set(k, rec);

    if (!silent) {
      this.ctx.audio.playWoodHit(0.65);
      this.ctx.fx.burstStars(new THREE.Vector3(x, y + 0.65 - computeWorldCurveDrop(x, z), z), 5);
      this._simulateRedstone();
      this._scheduleSave();
      this._refreshPrompt();
    }
    return rec;
  }

  _removeBlock(rec, { silent = false } = {}) {
    if (!rec) return;
    const k = keyOf(rec.x, rec.y, rec.z);
    if (!this.voxels.has(k)) return;
    this.voxels.delete(k);

    if (rec.clickEntry) {
      this.ctx.engine.unregisterInteractive(rec.clickEntry);
      const idx = this._persistentClickables.indexOf(rec.clickEntry);
      if (idx !== -1) this._persistentClickables.splice(idx, 1);
      rec.clickEntry = null;
    }
    this.blocksGroup.remove(rec.mesh);

    if (!silent) {
      this.ctx.audio.playClick();
      this.ctx.fx.burstStars(new THREE.Vector3(rec.x, rec.y + 0.5 - computeWorldCurveDrop(rec.x, rec.z), rec.z), 6);
      this._simulateRedstone();
      this._scheduleSave();
      this._refreshPrompt();
    }
  }

  _handleGroundClick(hit) {
    if (!hit || !hit.point) return;
    if (this.toolMode !== 'place') return;
    const gx = Math.round(hit.point.x);
    const gz = Math.round(hit.point.z);
    const rot = ((Math.round(-this.camYawTarget / (Math.PI / 2)) % 4) + 4) % 4;
    this._placeBlock(gx, 0, gz, this.selectedKind, { rot });
  }

  _getAdjacentCellFromHit(rec, hit) {
    let nx = 0;
    let ny = 1;
    let nz = 0;
    if (hit && hit.face && hit.face.normal) {
      const n = hit.face.normal.clone();
      if (hit.object) {
        n.transformDirection(hit.object.matrixWorld);
      }
      const ax = Math.abs(n.x);
      const ay = Math.abs(n.y);
      const az = Math.abs(n.z);
      if (ay >= ax && ay >= az) {
        nx = 0;
        ny = n.y >= 0 ? 1 : -1;
        nz = 0;
      } else if (ax >= az) {
        nx = n.x >= 0 ? 1 : -1;
        ny = 0;
        nz = 0;
      } else {
        nx = 0;
        ny = 0;
        nz = n.z >= 0 ? 1 : -1;
      }
    }
    return { x: rec.x + nx, y: rec.y + ny, z: rec.z + nz };
  }

  _handleVoxelClick(rec, hit) {
    if (this.toolMode === 'break') {
      this._removeBlock(rec);
      return;
    }

    // Clicking a Lever in Place OR Interact mode flips it ON/OFF!
    if (rec.kind === 'redstone_lever') {
      rec.on = !rec.on;
      this.ctx.audio.playClick();
      const { pivot, knobMat } = rec.mesh.userData;
      if (pivot) pivot.rotation.x = rec.on ? 0.55 : -0.55;
      if (knobMat) {
        knobMat.color.setHex(rec.on ? 0xef4444 : 0x94a3b8);
        knobMat.emissive.setHex(rec.on ? 0xdc2626 : 0x000000);
        knobMat.emissiveIntensity = rec.on ? 0.95 : 0;
      }
      this.ctx.fx.burstStars(new THREE.Vector3(rec.x, rec.y + 0.6 - computeWorldCurveDrop(rec.x, rec.z), rec.z), 8);
      this._simulateRedstone();
      this._scheduleSave();
      return;
    }

    // Clicking a Repeater in Interact mode rotates its boost direction 90°!
    if (rec.kind === 'redstone_repeater' && this.toolMode === 'interact') {
      rec.rot = (rec.rot + 1) % 4;
      rec.mesh.rotation.y = -rec.rot * (Math.PI / 2);
      this.ctx.audio.playClick();
      this._simulateRedstone();
      this._scheduleSave();
      return;
    }

    if (this.toolMode === 'place') {
      const target = this._getAdjacentCellFromHit(rec, hit);
      const rot = ((Math.round(-this.camYawTarget / (Math.PI / 2)) % 4) + 4) % 4;
      this._placeBlock(target.x, target.y, target.z, this.selectedKind, { rot });
    }
  }

  _updateGhostFromGroundHit(hit) {
    if (!hit || !hit.point || this.toolMode !== 'place') {
      this.cursorGhost.visible = false;
      return;
    }
    const gx = Math.round(hit.point.x);
    const gz = Math.round(hit.point.z);
    if (gx < WORLD_MIN || gx > WORLD_MAX || gz < WORLD_MIN || gz > WORLD_MAX || this.voxels.has(keyOf(gx, 0, gz))) {
      this.cursorGhost.visible = false;
      return;
    }
    this.cursorGhost.material.color.setHex(0x4ade80);
    this.cursorGhost.position.set(gx, 0.5, gz);
    this.cursorGhost.visible = true;
  }

  _updateGhostFromVoxelHit(rec, hit) {
    if (this.toolMode === 'break') {
      this.cursorGhost.material.color.setHex(0xf87171);
      this.cursorGhost.position.set(rec.x, rec.y + 0.5, rec.z);
      this.cursorGhost.visible = true;
      return;
    }
    if (this.toolMode === 'interact' || rec.kind === 'redstone_lever') {
      this.cursorGhost.material.color.setHex(0xfde047);
      this.cursorGhost.position.set(rec.x, rec.y + 0.5, rec.z);
      this.cursorGhost.visible = true;
      return;
    }
    const t = this._getAdjacentCellFromHit(rec, hit);
    if (t.x < WORLD_MIN || t.x > WORLD_MAX || t.z < WORLD_MIN || t.z > WORLD_MAX || t.y < 0 || t.y > WORLD_MAX_Y || this.voxels.has(keyOf(t.x, t.y, t.z))) {
      this.cursorGhost.visible = false;
      return;
    }
    this.cursorGhost.material.color.setHex(0x4ade80);
    this.cursorGhost.position.set(t.x, t.y + 0.5, t.z);
    this.cursorGhost.visible = true;
  }

  /**
   * Authentic 3D Minecraft Redstone signal propagation (strength 0..15):
   * - Sources: Redstone Torch, Redstone Block, and ON Redstone Lever emit power 15
   * - Redstone Dust propagates horizontally & up/down 1-block stairs, decaying by 1 per block
   * - Redstone Repeater reads behind its arrow & boosts signal back to full 15 ahead!
   * - Redstone Lamp lights up whenever any 6-orthogonal neighbor has power > 0!
   */
  _simulateRedstone() {
    for (const v of this.voxels.values()) {
      v.power = 0;
    }

    // Iterative relaxation (handles repeaters + 15-block chains cleanly)
    for (let iter = 0; iter < 18; iter++) {
      let changed = false;

      for (const v of this.voxels.values()) {
        const isSource =
          v.kind === 'redstone_torch' ||
          v.kind === 'redstone_block' ||
          (v.kind === 'redstone_lever' && v.on);

        if (isSource && v.power < 15) {
          v.power = 15;
          changed = true;
        }

        if (v.kind === 'redstone_repeater') {
          // Repeater arrow points along local +Z rotated by -rot*(PI/2)
          // rot=0 -> +Z (South), rot=1 -> -X (West), rot=2 -> -Z (North), rot=3 -> +X (East)
          const dirMap = [[0, 1], [-1, 0], [0, -1], [1, 0]];
          const [fx, fz] = dirMap[v.rot % 4];
          const back = this.voxels.get(keyOf(v.x - fx, v.y, v.z - fz));
          const inPowered = Boolean(back && back.power > 0);
          const wantP = inPowered ? 15 : 0;
          if (wantP !== v.power) {
            v.power = wantP;
            changed = true;
          }
          if (inPowered) {
            const front = this.voxels.get(keyOf(v.x + fx, v.y, v.z + fz));
            if (front && (front.kind === 'redstone_dust' || front.kind === 'redstone_lamp')) {
              if (15 > front.power) {
                front.power = 15;
                changed = true;
              }
            }
          }
        }

        if ((isSource || v.kind === 'redstone_dust') && v.power > 0) {
          const nextP = isSource ? 15 : v.power - 1;
          if (nextP > 0) {
            // Propagate to 6 orthogonal neighbors
            for (const [dx, dy, dz] of ORTHO_6) {
              const nb = this.voxels.get(keyOf(v.x + dx, v.y + dy, v.z + dz));
              if (!nb) continue;
              if (nb.kind === 'redstone_dust' && nextP > nb.power) {
                nb.power = nextP;
                changed = true;
              }
            }
            // Dust also steps 1 block up or down diagonally like real Minecraft Redstone stairs!
            if (v.kind === 'redstone_dust') {
              for (const [dx, dz] of CARDINAL_4) {
                for (const dy of [-1, 1]) {
                  const nb = this.voxels.get(keyOf(v.x + dx, v.y + dy, v.z + dz));
                  if (nb && nb.kind === 'redstone_dust' && nextP > nb.power) {
                    nb.power = nextP;
                    changed = true;
                  }
                }
              }
            }
          }
        }
      }
      if (!changed) break;
    }

    // Update visuals for Dust, Repeaters, & Lamps
    for (const v of this.voxels.values()) {
      if (v.kind === 'redstone_dust' && v.mesh?.userData?.mat) {
        const { mat, arms } = v.mesh.userData;
        if (v.power > 0) {
          const frac = v.power / 15;
          mat.color.setRGB(0.58 + frac * 0.42, 0.08 + frac * 0.14, 0.08 + frac * 0.08);
          mat.emissive.setHex(0xdc2626);
          mat.emissiveIntensity = 0.25 + frac * 1.05;
        } else {
          mat.color.setHex(0x4a1212);
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
        for (let d = 0; d < 4; d++) {
          const [dx, dz] = CARDINAL_4[d];
          let connected = false;
          for (const dy of [0, 1, -1]) {
            const nb = this.voxels.get(keyOf(v.x + dx, v.y + dy, v.z + dz));
            if (nb && nb.kind.startsWith('redstone_')) {
              connected = true;
              break;
            }
          }
          arms[d].visible = connected;
        }
      } else if (v.kind === 'redstone_repeater' && v.mesh?.userData?.setPowered) {
        v.mesh.userData.setPowered(v.power > 0);
      } else if (v.kind === 'redstone_lamp' && v.mesh?.userData?.setLit) {
        let lit = v.power > 0;
        if (!lit) {
          for (const [dx, dy, dz] of ORTHO_6) {
            const nb = this.voxels.get(keyOf(v.x + dx, v.y + dy, v.z + dz));
            if (nb && nb.power > 0) {
              lit = true;
              break;
            }
          }
        }
        v.mesh.userData.setLit(lit);
      }
    }
  }

  _spawnStarterDemo() {
    // Cozy starter mini cottage + working Redstone Lever -> Dust -> Redstone Lamp demo!
    for (let x = -2; x <= 0; x++) {
      for (let z = -2; z <= 0; z++) {
        this._placeBlock(x, 0, z, 'plank', { silent: true });
      }
    }
    this._placeBlock(-2, 1, -2, 'wood', { silent: true });
    this._placeBlock(0, 1, -2, 'wood', { silent: true });
    this._placeBlock(-1, 1, -2, 'glass', { silent: true });
    this._placeBlock(-2, 2, -2, 'brick', { silent: true });
    this._placeBlock(-1, 2, -2, 'brick', { silent: true });
    this._placeBlock(0, 2, -2, 'brick', { silent: true });
    // Working Redstone line right beside it!
    this._placeBlock(2, 0, 0, 'redstone_lever', { on: true, silent: true });
    this._placeBlock(3, 0, 0, 'redstone_dust', { silent: true });
    this._placeBlock(4, 0, 0, 'redstone_dust', { silent: true });
    this._placeBlock(5, 0, 0, 'redstone_lamp', { silent: true });
  }

  // ===================== COOKIE SERIALIZATION + EXPORT / IMPORT =====================

  _serializeCompact() {
    const parts = [];
    for (const v of this.voxels.values()) {
      const def = BY_ID.get(v.kind);
      if (!def) continue;
      let flags = '';
      if (v.kind === 'redstone_lever' && v.on) flags = '1';
      else if (v.kind === 'redstone_repeater' && v.rot) flags = String(v.rot);
      parts.push(`${v.x},${v.y},${v.z},${def.code}${flags}`);
    }
    return parts.join(';');
  }

  _deserializeCompact(str) {
    if (!str || typeof str !== 'string') return [];
    const list = [];
    for (const item of str.split(';')) {
      if (!item) continue;
      const segs = item.split(',');
      if (segs.length < 4) continue;
      const x = parseInt(segs[0], 10);
      const y = parseInt(segs[1], 10);
      const z = parseInt(segs[2], 10);
      const rawCode = segs[3];
      const code = rawCode[0];
      const flag = rawCode.slice(1);
      const def = BY_CODE.get(code);
      if (!def || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue;
      list.push({
        x,
        y,
        z,
        kind: def.id,
        on: def.id === 'redstone_lever' && flag === '1',
        rot: def.id === 'redstone_repeater' ? parseInt(flag || '0', 10) || 0 : 0
      });
    }
    return list;
  }

  _exportJSON() {
    const blocks = [];
    for (const v of this.voxels.values()) {
      const entry = { x: v.x, y: v.y, z: v.z, k: v.kind };
      if (v.kind === 'redstone_lever' && v.on) entry.on = true;
      if (v.kind === 'redstone_repeater' && v.rot) entry.rot = v.rot;
      blocks.push(entry);
    }
    return JSON.stringify({
      app: 'DolyniuktopiaWorldBuilder',
      version: 1,
      savedAt: new Date().toISOString(),
      blocks
    });
  }

  _clearAllVoxels() {
    for (const rec of Array.from(this.voxels.values())) {
      this._removeBlock(rec, { silent: true });
    }
  }

  importWorldData(rawText) {
    const trimmed = String(rawText || '').trim();
    if (!trimmed) return { ok: false, error: 'Nothing to import!' };

    let blocks = [];
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        const arr = Array.isArray(parsed) ? parsed : parsed.blocks;
        if (!Array.isArray(arr)) return { ok: false, error: 'Invalid world JSON format.' };
        blocks = arr
          .map((b) => ({
            x: Number(b.x),
            y: Number(b.y),
            z: Number(b.z),
            kind: b.k || b.kind,
            on: Boolean(b.on),
            rot: Number(b.rot) || 0
          }))
          .filter((b) => BY_ID.has(b.kind) && Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.z));
      } catch {
        return { ok: false, error: 'Could not parse JSON world file.' };
      }
    } else {
      blocks = this._deserializeCompact(trimmed);
    }

    if (!blocks.length) return { ok: false, error: 'No valid blocks found in import data!' };

    this._clearAllVoxels();
    for (const b of blocks) {
      this._placeBlock(Math.round(b.x), Math.round(b.y), Math.round(b.z), b.kind, {
        on: b.on,
        rot: b.rot,
        silent: true
      });
    }
    this._simulateRedstone();
    this._saveToCookies(true);
    this._refreshPrompt();
    this.ctx.audio.playSuccess();
    this.ctx.fx.burstConfetti(new THREE.Vector3(this.focusPos.x, 3, this.focusPos.z), null, 24);
    return { ok: true, count: this.voxels.size };
  }

  _scheduleSave() {
    this._dirtySave = true;
    if (this._saveTimer) window.clearTimeout(this._saveTimer);
    this._saveTimer = window.setTimeout(() => {
      this._saveTimer = null;
      this._saveToCookies(false);
    }, 350);
  }

  _saveToCookies(force = false) {
    if (!force && !this._dirtySave) return;
    this._dirtySave = false;
    const compact = this._serializeCompact();
    const encoded = encodeURIComponent(compact);

    // Split into safe <= 3400-byte cookie chunks (stores thousands of blocks purely in cookies!)
    const chunkSize = 3400;
    const maxChunks = 8;
    const chunks = [];
    for (let i = 0; i < encoded.length && chunks.length < maxChunks; i += chunkSize) {
      chunks.push(encoded.slice(i, i + chunkSize));
    }
    try {
      const attrs = 'path=/; max-age=31536000; SameSite=Lax';
      document.cookie = `${COOKIE_PREFIX}_n=${chunks.length}; ${attrs}`;
      for (let i = 0; i < chunks.length; i++) {
        document.cookie = `${COOKIE_PREFIX}_${i}=${chunks[i]}; ${attrs}`;
      }
      // Clean any old leftover chunks beyond current count
      for (let i = chunks.length; i < maxChunks; i++) {
        document.cookie = `${COOKIE_PREFIX}_${i}=; path=/; max-age=0; SameSite=Lax`;
      }
    } catch {
      // Ignore restricted cookie contexts
    }
    try {
      window.localStorage.setItem(STORAGE_BACKUP_KEY, compact);
    } catch {
      // Ignore private browsing quota errors
    }
  }

  _loadFromCookies() {
    let compact = '';
    try {
      const map = new Map();
      const rawCookies = document.cookie ? document.cookie.split(';') : [];
      for (const part of rawCookies) {
        const idx = part.indexOf('=');
        if (idx === -1) continue;
        map.set(part.slice(0, idx).trim(), part.slice(idx + 1).trim());
      }
      const n = parseInt(map.get(`${COOKIE_PREFIX}_n`) || '0', 10);
      if (n > 0) {
        let joined = '';
        for (let i = 0; i < n; i++) {
          joined += map.get(`${COOKIE_PREFIX}_${i}`) || '';
        }
        compact = decodeURIComponent(joined);
      }
    } catch {
      compact = '';
    }

    if (!compact) {
      try {
        compact = window.localStorage.getItem(STORAGE_BACKUP_KEY) || '';
      } catch {
        compact = '';
      }
    }

    if (!compact) return false;
    const blocks = this._deserializeCompact(compact);
    if (!blocks.length) return false;

    for (const b of blocks) {
      this._placeBlock(b.x, b.y, b.z, b.kind, { on: b.on, rot: b.rot, silent: true });
    }
    return true;
  }

  // ===================== SANDBOX PALETTE DOCK & EXPORT/IMPORT MODAL =====================

  _buildSandboxUI() {
    this._dockEl = document.createElement('div');
    this._dockEl.className = 'wb-dock';
    this._dockEl.innerHTML = `
      <div class="wb-top-bar">
        <div class="wb-mode-group">
          <button class="wb-btn wb-mode active" data-mode="place" type="button">🧱 Place</button>
          <button class="wb-btn wb-mode" data-mode="break" type="button">⛏️ Break</button>
          <button class="wb-btn wb-mode" data-mode="interact" type="button">🎚️ Flip / Rotate</button>
        </div>
        <div class="wb-cam-group">
          <button class="wb-btn wb-pan" data-dx="0" data-dz="-1" type="button" title="Move Up (W)">▲</button>
          <button class="wb-btn wb-pan" data-dx="-1" data-dz="0" type="button" title="Move Left (A)">◀</button>
          <button class="wb-btn wb-pan" data-dx="0" data-dz="1" type="button" title="Move Down (S)">▼</button>
          <button class="wb-btn wb-pan" data-dx="1" data-dz="0" type="button" title="Move Right (D)">▶</button>
          <button class="wb-btn wb-turn-left" type="button" title="Rotate Camera Left (Q)">↺</button>
          <button class="wb-btn wb-turn-right" type="button" title="Rotate Camera Right (E)">↻</button>
          <button class="wb-btn wb-zoom-in" type="button" title="Zoom In">➕</button>
          <button class="wb-btn wb-zoom-out" type="button" title="Zoom Out">➖</button>
          <button class="wb-btn wb-center" type="button" title="Back to Center">🎯</button>
        </div>
        <div class="wb-io-group">
          <button class="wb-btn wb-save" type="button">💾 Save</button>
          <button class="wb-btn wb-io-open" type="button">📤 Export / 📥 Import</button>
          <button class="wb-btn wb-clear" type="button">🗑️ Clear</button>
        </div>
      </div>
      <div class="wb-palette-row">
        ${BLOCK_PALETTE.map(
          (b) => `
            <button
              class="wb-swatch ${b.id === this.selectedKind ? 'active' : ''} ${b.group === 'redstone' ? 'is-redstone' : ''}"
              data-kind="${b.id}"
              style="--swatch-color:${b.color}"
              type="button"
              title="${b.label}"
            >
              <span class="wb-swatch-icon">${b.icon}</span>
              <span class="wb-swatch-name">${b.label}</span>
            </button>
          `
        ).join('')}
      </div>
    `;
    document.body.appendChild(this._dockEl);

    // Export / Import Modal
    this._modalEl = document.createElement('div');
    this._modalEl.className = 'modal-backdrop hidden wb-io-modal-backdrop';
    this._modalEl.innerHTML = `
      <div class="modal-card wb-io-modal">
        <div class="modal-header">
          <h2>🌍 Save, Export & Import World</h2>
          <button class="big-pill-btn wb-io-close" type="button">✖ Close</button>
        </div>
        <p class="wb-io-desc">Your world auto-saves in browser cookies! Download a file or copy your World Code to share or back it up.</p>
        <div class="wb-io-actions">
          <button class="big-pill-btn wb-download-btn" type="button">⬇️ Download .json File</button>
          <button class="big-pill-btn wb-copy-btn" type="button">📋 Copy World Code</button>
          <label class="big-pill-btn wb-upload-label">
            📂 Load .json File
            <input class="wb-file-input" type="file" accept=".json,.txt" hidden />
          </label>
        </div>
        <textarea class="wb-io-textarea" rows="5" placeholder="Paste a World Code or JSON here to import..."></textarea>
        <div class="wb-io-footer">
          <button class="big-pill-btn wb-import-text-btn" type="button">📥 Import from Text</button>
          <button class="big-pill-btn wb-demo-btn" type="button">🏡 Load Starter Demo</button>
        </div>
      </div>
    `;
    document.body.appendChild(this._modalEl);

    // Bind dock buttons
    this._dockEl.querySelectorAll('.wb-mode').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.blur();
        this.ctx.audio.playClick();
        this.toolMode = btn.dataset.mode;
        this._syncDockUI();
        this._refreshPrompt();
      });
    });

    this._dockEl.querySelectorAll('.wb-swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.blur();
        this.ctx.audio.playClick();
        this.selectedKind = btn.dataset.kind;
        this.toolMode = 'place';
        this._syncDockUI();
        this._refreshPrompt();
      });
    });

    this._dockEl.querySelectorAll('.wb-pan').forEach((btn) => {
      const dx = Number(btn.dataset.dx) || 0;
      const dz = Number(btn.dataset.dz) || 0;
      const start = (ev) => {
        ev.preventDefault();
        this._panVel.x = dx;
        this._panVel.z = dz;
      };
      const stop = () => {
        this._panVel.x = 0;
        this._panVel.z = 0;
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointerleave', stop);
      btn.addEventListener('pointercancel', stop);
    });

    this._dockEl.querySelector('.wb-turn-left').addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.ctx.audio.playClick();
      this.camYawTarget -= Math.PI / 2;
    });
    this._dockEl.querySelector('.wb-turn-right').addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.ctx.audio.playClick();
      this.camYawTarget += Math.PI / 2;
    });
    this._dockEl.querySelector('.wb-zoom-in').addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.camZoom = Math.max(0.6, this.camZoom - 0.18);
    });
    this._dockEl.querySelector('.wb-zoom-out').addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.camZoom = Math.min(1.85, this.camZoom + 0.18);
    });
    this._dockEl.querySelector('.wb-center').addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.ctx.audio.playClick();
      this.focusPos.set(0, 0, 0);
      this.camYawTarget = 0;
      this.camZoom = 1.0;
    });

    this._dockEl.querySelector('.wb-save').addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.ctx.audio.playSuccess();
      this._saveToCookies(true);
      this.ctx.hud.flashBanner(`💾 Saved ${this.voxels.size} blocks to cookies!`, 'success');
    });

    const clearBtn = this._dockEl.querySelector('.wb-clear');
    clearBtn.addEventListener('click', () => {
      clearBtn.blur();
      if (!this._clearArmed) {
        this._clearArmed = true;
        clearBtn.textContent = '⚠️ Tap Again to Clear!';
        this.wait(3200, () => {
          this._clearArmed = false;
          if (clearBtn) clearBtn.textContent = '🗑️ Clear';
        });
        return;
      }
      this._clearArmed = false;
      clearBtn.textContent = '🗑️ Clear';
      this._clearAllVoxels();
      this._simulateRedstone();
      this._saveToCookies(true);
      this._refreshPrompt();
      this.ctx.audio.playClick();
      this.ctx.hud.flashBanner('🧹 World cleared! Ready to build fresh!', 'hint');
    });

    const textarea = this._modalEl.querySelector('.wb-io-textarea');
    this._dockEl.querySelector('.wb-io-open').addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.ctx.audio.playClick();
      textarea.value = this._exportJSON();
      this._modalEl.classList.remove('hidden');
    });
    this._modalEl.querySelector('.wb-io-close').addEventListener('click', () => {
      this.ctx.audio.playClick();
      this._modalEl.classList.add('hidden');
    });
    this._modalEl.addEventListener('click', (ev) => {
      if (ev.target === this._modalEl) this._modalEl.classList.add('hidden');
    });

    this._modalEl.querySelector('.wb-download-btn').addEventListener('click', () => {
      this.ctx.audio.playSuccess();
      const json = this._exportJSON();
      textarea.value = json;
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dolyniuktopia-world.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      this.ctx.hud.flashBanner('⬇️ Downloaded dolyniuktopia-world.json!', 'success');
    });

    this._modalEl.querySelector('.wb-copy-btn').addEventListener('click', async () => {
      this.ctx.audio.playClick();
      const json = this._exportJSON();
      textarea.value = json;
      textarea.select();
      try {
        await navigator.clipboard.writeText(json);
        this.ctx.hud.flashBanner('📋 World Code copied to clipboard!', 'success');
      } catch {
        this.ctx.hud.flashBanner('📋 Selected World Code — press Ctrl+C / Copy!', 'hint');
      }
    });

    this._modalEl.querySelector('.wb-file-input').addEventListener('change', (ev) => {
      const file = ev.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = this.importWorldData(reader.result);
        if (res.ok) {
          this._modalEl.classList.add('hidden');
          this.ctx.hud.flashBanner(`📥 Loaded ${res.count} blocks from file!`, 'success');
        } else {
          this.ctx.hud.flashBanner(`⚠️ ${res.error}`, 'hint');
        }
      };
      reader.readAsText(file);
      ev.target.value = '';
    });

    this._modalEl.querySelector('.wb-import-text-btn').addEventListener('click', () => {
      const res = this.importWorldData(textarea.value);
      if (res.ok) {
        this._modalEl.classList.add('hidden');
        this.ctx.hud.flashBanner(`📥 Imported ${res.count} blocks!`, 'success');
      } else {
        this.ctx.hud.flashBanner(`⚠️ ${res.error}`, 'hint');
      }
    });

    this._modalEl.querySelector('.wb-demo-btn').addEventListener('click', () => {
      this._clearAllVoxels();
      this._spawnStarterDemo();
      this._simulateRedstone();
      this._saveToCookies(true);
      this._refreshPrompt();
      this._modalEl.classList.add('hidden');
      this.ctx.audio.playSuccess();
      this.ctx.hud.flashBanner('🏡 Starter cottage & Redstone demo loaded!', 'success');
    });
  }

  _syncDockUI() {
    if (!this._dockEl) return;
    this._dockEl.querySelectorAll('.wb-mode').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === this.toolMode);
    });
    this._dockEl.querySelectorAll('.wb-swatch').forEach((b) => {
      b.classList.toggle('active', b.dataset.kind === this.selectedKind);
    });
  }

  onKeyDown(code) {
    if (this._modalEl && !this._modalEl.classList.contains('hidden')) return;
    if (code === 'KeyQ') this.camYawTarget -= Math.PI / 2;
    else if (code === 'KeyE') this.camYawTarget += Math.PI / 2;
    else if (code === 'Digit1') { this.toolMode = 'place'; this._syncDockUI(); this._refreshPrompt(); }
    else if (code === 'Digit2') { this.toolMode = 'break'; this._syncDockUI(); this._refreshPrompt(); }
    else if (code === 'Digit3') { this.toolMode = 'interact'; this._syncDockUI(); this._refreshPrompt(); }
  }

  onUpdate(dt, elapsed) {
    if (this.seaUniforms) this.seaUniforms.uTime.value = elapsed;

    // Smooth WASD / Arrow panning relative to current camera yaw!
    const modalOpen = this._modalEl && !this._modalEl.classList.contains('hidden');
    if (!modalOpen) {
      const up = this.isKeyDown('KeyW') || this.isKeyDown('ArrowUp');
      const down = this.isKeyDown('KeyS') || this.isKeyDown('ArrowDown');
      const left = this.isKeyDown('KeyA') || this.isKeyDown('ArrowLeft');
      const right = this.isKeyDown('KeyD') || this.isKeyDown('ArrowRight');

      let inX = (right ? 1 : 0) - (left ? 1 : 0);
      let inZ = (down ? 1 : 0) - (up ? 1 : 0);
      if (inX === 0 && inZ === 0) {
        inX = this._panVel.x;
        inZ = this._panVel.z;
      }
      if (inX !== 0 || inZ !== 0) {
        const len = Math.hypot(inX, inZ);
        const nx = inX / len;
        const nz = inZ / len;
        const cos = Math.cos(this.camYaw);
        const sin = Math.sin(this.camYaw);
        const speed = 13.5 * this.camZoom;
        const wx = (nx * cos + nz * sin) * speed * dt;
        const wz = (-nx * sin + nz * cos) * speed * dt;
        this.focusPos.x = THREE.MathUtils.clamp(this.focusPos.x + wx, WORLD_MIN + 2, WORLD_MAX - 2);
        this.focusPos.z = THREE.MathUtils.clamp(this.focusPos.z + wz, WORLD_MIN + 2, WORLD_MAX - 2);
      }
    }

    // Smooth camera yaw & rolling spherical world focus!
    this.camYaw += (this.camYawTarget - this.camYaw) * (1 - Math.exp(-10 * dt));
    WORLD_CURVE_UNIFORMS.uCurveFocus.value.set(this.focusPos.x, 0, this.focusPos.z);
    WORLD_CURVE_UNIFORMS.uCurveStrength.value = 1.0;

    if (this.focusRing) {
      this.focusRing.position.set(this.focusPos.x, 0.03, this.focusPos.z);
    }

    const radius = 13.8 * this.camZoom;
    const height = 10.2 * this.camZoom;
    this._camPos.set(
      this.focusPos.x + Math.sin(this.camYaw) * radius,
      height,
      this.focusPos.z + Math.cos(this.camYaw) * radius
    );
    this._camLook.set(this.focusPos.x, 1.0, this.focusPos.z);
    this.ctx.engine.setCameraView(this._camPos, this._camLook, true);
  }

  onExit() {
    this._saveToCookies(true);
    WORLD_CURVE_UNIFORMS.uCurveStrength.value = 0.0;
    if (this._saveTimer) {
      window.clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }
    if (this._onBeforeUnload) {
      window.removeEventListener('beforeunload', this._onBeforeUnload);
      this._onBeforeUnload = null;
    }
    if (this._onWheel && this.ctx?.engine?.renderer?.domElement) {
      this.ctx.engine.renderer.domElement.removeEventListener('wheel', this._onWheel);
      this._onWheel = null;
    }
    if (this._dockEl) {
      this._dockEl.remove();
      this._dockEl = null;
    }
    if (this._modalEl) {
      this._modalEl.remove();
      this._modalEl = null;
    }
  }
}
