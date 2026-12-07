import * as THREE from 'three';
import { MeshFactory } from './MeshFactory.js';
import { ISLAND_ATMOSPHERES, WeatherEmitter, blendAtmospheres } from './Atmospheres.js';
import {
  WORLD_CURVE_UNIFORMS,
  WORLD_CURVE_GLSL_DECL,
  applyWorldCurveToObject
} from './WorldCurve.js';
import { OcclusionCuller } from './OcclusionCuller.js';

const ISLAND_DEFS = [
  {
    id: 'center',
    name: 'Dolyniuktopia Plaza',
    baseX: 0,
    baseZ: 0,
    topColor: 0x282157,
    rimColor: 0x4c1d95,
    accent: 0xfbbf24,
    signTitle: 'DOLYNIUKTOPIA'
  },
  {
    id: 'spooky',
    name: 'Spooky Goosebumps Isle',
    baseX: -32,
    baseZ: -22,
    topColor: 0x271742,
    rimColor: 0x6b21a8,
    accent: 0x4ade80,
    signTitle: 'SPOOKY ISLE'
  },
  {
    id: 'police',
    name: 'Police Station Isle',
    baseX: 32,
    baseZ: -22,
    topColor: 0x1e293b,
    rimColor: 0x1d4ed8,
    accent: 0x60a5fa,
    signTitle: 'POLICE STATION'
  },
  {
    id: 'avatar',
    name: 'Republic City',
    baseX: -32,
    baseZ: 22,
    topColor: 0x1c3d52,
    rimColor: 0x0f766e,
    accent: 0xfbbf24,
    signTitle: 'REPUBLIC CITY'
  },
  {
    id: 'christmas',
    name: 'Christmas Snow Globe Isle',
    baseX: 32,
    baseZ: 22,
    topColor: 0xe2e8f0,
    rimColor: 0xdc2626,
    accent: 0xf87171,
    signTitle: 'CHRISTMAS ISLE',
    snowGlobe: true
  },
  {
    id: 'blocks',
    name: 'Numberblocks & Alphablocks Isle',
    baseX: 0,
    baseZ: 43,
    topColor: 0x1e3a8a,
    rimColor: 0xeab308,
    accent: 0xfacc15,
    signTitle: 'NUMBER & ALPHABLOCKS'
  },
  {
    id: 'george',
    name: 'Curious George Banana Isle',
    baseX: 0,
    baseZ: -43,
    topColor: 0x166534,
    rimColor: 0xeab308,
    accent: 0xfde047,
    signTitle: 'CURIOUS GEORGE ISLE'
  },
  {
    id: 'physics',
    name: 'Physics & Shapes Workshop Isle',
    baseX: 60,
    baseZ: 0,
    topColor: 0x0f2a44,
    rimColor: 0x06b6d4,
    accent: 0x38bdf8,
    signTitle: 'PHYSICS & SHAPES'
  },
  {
    id: 'hanukkah',
    name: 'Hanukkah Snow Globe Isle',
    baseX: -60,
    baseZ: 0,
    topColor: 0xe0f2fe,
    rimColor: 0x1d4ed8,
    accent: 0xfacc15,
    signTitle: 'HANUKKAH ISLE',
    snowGlobe: true
  },
  {
    id: 'minecraft',
    name: 'Minecraft Town',
    baseX: 35,
    baseZ: 56,
    topColor: 0x22c55e,
    rimColor: 0x78350f,
    accent: 0x34d399,
    signTitle: 'MINECRAFT TOWN'
  },
  {
    id: 'circuit',
    name: 'Circuit & Code Isle',
    baseX: -35,
    baseZ: 56,
    topColor: 0x065f46,
    rimColor: 0xd97706,
    accent: 0x34d399,
    signTitle: 'CIRCUIT & CODE ISLE'
  }
];

const BRIDGE_DEFS = [
  { a: 'center', b: 'spooky', theme: 'spooky' },
  { a: 'center', b: 'police', theme: 'police' },
  { a: 'center', b: 'avatar', theme: 'avatar' },
  { a: 'center', b: 'christmas', theme: 'christmas' },
  { a: 'spooky', b: 'avatar', theme: 'twilight' },
  { a: 'police', b: 'christmas', theme: 'winter' },
  { a: 'center', b: 'blocks', theme: 'rainbow' },
  { a: 'avatar', b: 'blocks', theme: 'rainbow' },
  { a: 'christmas', b: 'blocks', theme: 'rainbow' },
  { a: 'center', b: 'george', theme: 'jungle' },
  { a: 'spooky', b: 'george', theme: 'jungle' },
  { a: 'police', b: 'george', theme: 'jungle' },
  { a: 'police', b: 'physics', theme: 'physics' },
  { a: 'christmas', b: 'physics', theme: 'physics' },
  { a: 'spooky', b: 'hanukkah', theme: 'hanukkah' },
  { a: 'avatar', b: 'hanukkah', theme: 'hanukkah' },
  { a: 'blocks', b: 'minecraft', theme: 'minecraft' },
  { a: 'christmas', b: 'minecraft', theme: 'minecraft' },
  { a: 'blocks', b: 'circuit', theme: 'circuit' },
  { a: 'avatar', b: 'circuit', theme: 'circuit' }
];

const ISLAND_GAME_ASSIGNMENTS = {
  // Center Plaza (3)
  'split-math-race': 'center',
  'split-count-collect': 'center',
  'sentence-builder-train': 'center',
  // Spooky Isle (4)
  'skeleton-count': 'spooky',
  'goosebumps-slime-words': 'spooky',
  'haunted-balance': 'spooky',
  'monster-equation-lab': 'spooky',
  // Police Station Isle (1 — compact island demonstrating count-based sizing!)
  'police-phonics-patrol': 'police',
  // Republic City (Avatar / Korra — 6 games)
  'metalbender-vault': 'avatar',
  'meteor-letter-hunt': 'avatar',
  'compound-blends-forge': 'avatar',
  'element-rhyme-dojo': 'avatar',
  'cabbage-subtraction': 'avatar',
  'skip-count-bridge': 'avatar',
  // Christmas & Gingerbread Isle (6)
  'hot-cocoa-count-20': 'christmas',
  'snowman-hangman': 'christmas',
  'magic-e-phonics': 'christmas',
  'gingerbread-geometry': 'christmas',
  'christmas-color-lights': 'christmas',
  'gingerbread-patterns': 'christmas',
  // Numberblocks & Alphablocks Isle (5)
  'numberblocks-counting': 'blocks',
  'numberblocks-addition': 'blocks',
  'numberblocks-patterns': 'blocks',
  'alphablocks-spell': 'blocks',
  'alphablocks-reading': 'blocks',
  // Curious George Banana Isle (4)
  'george-banana-share': 'george',
  'george-banana-shop': 'george',
  'george-clock-time': 'george',
  'george-jungle-puzzles': 'george',
  // Physics & Shapes Workshop Isle (4)
  'physics-draw-q': 'physics',
  'physics-slingshot-birds': 'physics',
  'physics-shape-balance': 'physics',
  'physics-marble-ramps': 'physics',
  // Hanukkah Snow Globe Isle (2)
  'hanukkah-menorah-math': 'hanukkah',
  'hanukkah-dreidel-spin': 'hanukkah',
  // Minecraft Town (4)
  'minecraft-voxel-builder': 'minecraft',
  'minecraft-block-puzzle': 'minecraft',
  'minecraft-redstone-lab': 'minecraft',
  'minecraft-world-builder': 'minecraft',
  // Circuit & Code Isle (3)
  'circuit-wire-builder': 'circuit',
  'circuit-code-bot': 'circuit',
  'circuit-tron-cycles': 'circuit'
};

/** Converts a CanvasTexture into a darkened desaturated CanvasTexture (cached for fast 3D filter toggling). */
function getGrayscaleTexture(origMap) {
  if (!origMap || !origMap.image) return null;
  if (origMap.userData.__grayTex) return origMap.userData.__grayTex;
  try {
    const img = origMap.image;
    const canvas = document.createElement('canvas');
    canvas.width = img.width || 256;
    canvas.height = img.height || 256;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const idata = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = idata.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) * 0.38;
      d[i] = lum;
      d[i + 1] = lum;
      d[i + 2] = lum;
    }
    ctx.putImageData(idata, 0, 0);
    const grayTex = new THREE.CanvasTexture(canvas);
    grayTex.colorSpace = THREE.SRGBColorSpace;
    grayTex.anisotropy = origMap.anisotropy || 8;
    grayTex.minFilter = THREE.LinearMipmapLinearFilter;
    grayTex.magFilter = THREE.LinearFilter;
    grayTex.needsUpdate = true;
    origMap.userData.__grayTex = grayTex;
    return grayTex;
  } catch {
    return null;
  }
}

/**
 * Interactive 3D Archipelago Hub:
 * - 5 themed islands dynamically sized to the number of games on each island
 * - 6 themed bridges auto-spanning between dynamic island edges
 * - Walk with WASD or Arrow Keys, jump with Spacebar, select nearby game with E or Enter
 * - Click any 3D station to auto-walk across bridges and launch it automatically
 * - Desaturates and darkens 3D game stations that are filtered out
 */
export class HubWorld {
  constructor({ engine, registry, audio, progress = null, onLaunchGame, onNearbyChange = null, onNpcGreet = null }) {
    this.engine = engine;
    this.registry = registry;
    this.audio = audio;
    this.progress = progress;
    this.onLaunchGame = onLaunchGame;
    this.onNearbyChange = onNearbyChange;
    this.onNpcGreet = onNpcGreet;
    this.characterId = progress ? progress.get('character', 'explorer') : 'explorer';

    this.group = new THREE.Group();
    this.group.name = 'HubWorld';
    this.active = false;

    this._clickables = [];
    this._animatedProps = [];
    this._cruisers = [];
    this._skeletons = [];
    this._centerOrbs = [];
    this._bison = null;
    this._islandsById = new Map();
    this._bridges = [];
    this._stations = [];
    this._islandWeather = [];
    this._snowGlobes = [];
    this._hanukkahFlames = [];
    this._npcs = [];
    this._matchedIds = null;
    this.culler = new OcclusionCuller({ width: 64, height: 32 });
    this._sharedGeos = {
      bridgeDeck: new THREE.BoxGeometry(3.3, 0.24, 1.0, 1, 1, 14),
      bridgeRail: new THREE.BoxGeometry(0.14, 0.14, 1.0, 1, 1, 14),
      bridgePost: new THREE.CylinderGeometry(0.1, 0.12, 0.85, 8),
      bridgeCap: new THREE.SphereGeometry(0.16, 8, 8),
      stationPad: new THREE.CylinderGeometry(1.3, 1.48, 0.26, 20),
      stationHit: new THREE.CylinderGeometry(1.5, 1.5, 3.0, 10),
      npcHit: new THREE.CylinderGeometry(0.95, 0.95, 2.2, 10),
      stripeSmall: new THREE.BoxGeometry(3.1, 0.04, 0.35),
      stripeRainbow: new THREE.BoxGeometry(3.0, 0.045, 0.55)
    };
    // Material with visible=false skips WebGL draw calls completely while preserving Mesh.raycast()!
    this._invisibleHitMat = new THREE.MeshBasicMaterial({ visible: false });
    this._cullStats = {
      visibleIslands: 0,
      totalIslands: 0,
      visibleBridges: 0,
      totalBridges: 0,
      visibleStations: 0,
      totalStations: 0,
      visibleNPCs: 0,
      totalNPCs: 0
    };
    this.currentIslandId = 'center';
    this._lastAtmoWeights = [{ id: 'center', weight: 1 }];

    // Player Explorer physics state
    this.playerPos = new THREE.Vector3(0, 0, 1.6);
    this.playerVelY = 0;
    this.playerFacing = Math.PI;
    this.walkTime = 0;
    this.nearbyStation = null;
    this.autoWalkQueue = [];
    this.autoLaunchGameId = null;
    this._unsubKeyDown = null;
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
    this._projExplorer = new THREE.Vector3();
    this._holdPointerActive = false;
    this._holdPointerId = null;
    this._holdElapsed = 0;
    this._holdNdcX = 0;
    this._holdNdcY = 0;
    this._lastSavedX = 0;
    this._lastSavedZ = 1.6;
    this._lastSaveTime = 0;
    this._hydrationQueue = [];
    this._hydrationTimer = null;

    // Animated shimmering ocean shader under the archipelago with Animal Crossing rolling-horizon curve
    this.seaUniforms = {
      uSeaColor: { value: new THREE.Color(0x0f172a) },
      uSeaEmissive: { value: new THREE.Color(0x1e1b4b) },
      uFogColor: { value: new THREE.Color(0x251d59) },
      uSunColor: { value: new THREE.Color(0xfef08a) },
      uTime: { value: 0 },
      uCurveFocus: WORLD_CURVE_UNIFORMS.uCurveFocus,
      uCurveStrength: WORLD_CURVE_UNIFORMS.uCurveStrength
    };
    this.seaMat = new THREE.ShaderMaterial({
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
        uniform vec3 uSeaColor;
        uniform vec3 uSeaEmissive;
        uniform vec3 uFogColor;
        uniform vec3 uSunColor;
        uniform float uTime;
        varying vec3 vWorldPos;

        void main() {
          vec2 p = vWorldPos.xz;
          float w1 = sin(p.x * 0.18 + uTime * 0.65) * cos(p.y * 0.16 - uTime * 0.5);
          float w2 = sin((p.x - p.y) * 0.28 - uTime * 0.85) * 0.45;
          float wave = (w1 + w2) * 0.5 + 0.5;

          vec3 base = mix(uSeaColor, uSeaEmissive * 1.2 + uSeaColor * 0.55, wave * 0.52);

          // Gentle serene shimmer highlights (calm & non-distracting)
          float glint = pow(clamp(sin(p.x * 0.5 + uTime * 1.0) * cos(p.y * 0.48 - uTime * 0.85), 0.0, 1.0), 12.0);
          float crest = smoothstep(0.8, 0.98, wave) * 0.14;
          base += uSunColor * (glint * 0.16 + crest * 0.18);

          // Soft distance fade into sky horizon fog
          float dist = length(vWorldPos.xz - cameraPosition.xz);
          float fogFactor = 1.0 - exp(-pow(dist * 0.0115, 2.0));
          vec3 finalCol = mix(base, uFogColor, clamp(fogFactor, 0.0, 0.96));

          gl_FragColor = vec4(finalCol, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    // Tessellated ocean plane so the water bends smoothly over the Animal Crossing curved horizon!
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(260, 260, 64, 64), this.seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.62;
    sea.frustumCulled = false;
    this.sea = sea;
    this.group.add(sea);

    this.worldContentGroup = new THREE.Group();
    this.group.add(this.worldContentGroup);

    this._buildExplorer();
    this.rebuildPortals();

    // Save last position immediately if the user refreshes or closes the tab
    this._onBeforeUnload = () => this.saveLastPosition(true);
    this._onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') this.saveLastPosition(true);
    };
    window.addEventListener('beforeunload', this._onBeforeUnload);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
  }

  _readPositionCookie() {
    try {
      const cookies = document.cookie ? document.cookie.split(';') : [];
      for (const part of cookies) {
        const idx = part.indexOf('=');
        if (idx === -1) continue;
        const name = part.slice(0, idx).trim();
        if (name === 'dolyniuktopia_last_pos') {
          const raw = decodeURIComponent(part.slice(idx + 1).trim());
          const parsed = JSON.parse(raw);
          if (parsed && Number.isFinite(parsed.x) && Number.isFinite(parsed.z)) {
            return parsed;
          }
        }
      }
    } catch {
      // Ignore malformed cookie
    }
    return null;
  }

  saveLastPosition(force = false) {
    const x = this.playerPos.x;
    const z = this.playerPos.z;
    const now = performance.now();
    const moved = Math.hypot(x - this._lastSavedX, z - this._lastSavedZ);
    if (!force && (moved < 0.35 || now - this._lastSaveTime < 600)) return;

    this._lastSavedX = x;
    this._lastSavedZ = z;
    this._lastSaveTime = now;
    try {
      const payload = JSON.stringify({
        x: Number(x.toFixed(2)),
        z: Number(z.toFixed(2)),
        facing: Number(this.playerFacing.toFixed(2)),
        islandId: this.currentIslandId || 'center'
      });
      // Persist for 1 year with SameSite=Lax across the site
      document.cookie = `dolyniuktopia_last_pos=${encodeURIComponent(payload)}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // Ignore restricted cookie contexts
    }
  }

  _restoreLastPositionFromCookie() {
    const saved = this._readPositionCookie();
    if (!saved) return;

    let rx = saved.x;
    let rz = saved.z;
    if (!this._isWalkable(rx, rz)) {
      const fallbackIsl = saved.islandId ? this._islandsById.get(saved.islandId) : null;
      if (fallbackIsl) {
        rx = fallbackIsl.x;
        rz = fallbackIsl.z + 1.6;
      } else {
        return;
      }
    }

    this.playerPos.set(rx, 0, rz);
    if (Number.isFinite(saved.facing)) {
      this.playerFacing = saved.facing;
    }
    this._lastSavedX = rx;
    this._lastSavedZ = rz;
    if (this.explorer) {
      this.explorer.position.set(rx, 0.08, rz);
      if (this.explorer.userData?.rig) {
        this.explorer.userData.rig.rotation.y = this.playerFacing;
      }
    }
  }

  _assignIslandId(meta) {
    if (ISLAND_GAME_ASSIGNMENTS[meta.id]) return ISLAND_GAME_ASSIGNMENTS[meta.id];
    const themes = meta.themes || [];
    if (themes.includes('minecraft') || themes.includes('voxel') || themes.includes('building') || themes.includes('redstone')) {
      return 'minecraft';
    }
    if (themes.includes('circuit') || themes.includes('coding') || themes.includes('programming')) return 'circuit';
    if (themes.includes('hanukkah') || themes.includes('menorah') || themes.includes('dreidel')) return 'hanukkah';
    if (themes.includes('physics') || themes.includes('puzzles')) return 'physics';
    if (themes.includes('george') || themes.includes('bananas')) return 'george';
    if (themes.includes('blocks') || themes.includes('numberblocks') || themes.includes('alphablocks')) {
      return 'blocks';
    }
    if (themes.includes('christmas') || themes.includes('gingerbread') || themes.includes('hot-chocolate')) {
      return 'christmas';
    }
    if (themes.includes('avatar') || themes.includes('metalbenders')) return 'avatar';
    if (themes.includes('police')) return 'police';
    if (themes.includes('halloween') || themes.includes('skeletons') || themes.includes('goosebumps')) {
      return 'spooky';
    }
    return 'center';
  }

  _computeIslandRadius(gameCount) {
    return Number(Math.max(7.6, 6.4 + gameCount * 1.15).toFixed(2));
  }

  _buildArchipelagoLayout(byIsland) {
    for (const iw of this._islandWeather) {
      iw.emitter.dispose();
    }
    this._islandWeather = [];
    this._snowGlobes = [];
    this._hanukkahFlames = [];
    this._npcs = [];
    this._islandsById.clear();
    this._bridges = [];
    this._animatedProps = [];
    this._centerOrbs = [];
    this._bison = null;

    while (this.worldContentGroup.children.length > 0) {
      this.worldContentGroup.remove(this.worldContentGroup.children[0]);
    }

    this.walkableGroup = new THREE.Group();
    this.worldContentGroup.add(this.walkableGroup);
    this.weatherGroup = new THREE.Group();
    this.worldContentGroup.add(this.weatherGroup);

    // 1. Compute spacious dynamic radius per island from its game count
    const radii = {};
    for (const def of ISLAND_DEFS) {
      const count = (byIsland.get(def.id) || []).length;
      radii[def.id] = this._computeIslandRadius(count);
    }

    // 2. Push outer island positions outward to maintain generous ocean gaps between all islands
    const centerR = radii.center;
    const minVerticalGap = Math.max(
      radii.spooky + radii.avatar + 10.0,
      radii.police + radii.christmas + 10.0
    );
    const verticalScale = Math.max(1, minVerticalGap / 44);

    for (const def of ISLAND_DEFS) {
      let x = def.baseX;
      let z = def.baseZ * verticalScale;
      if (def.id === 'blocks') {
        const minSouth = Math.max(
          centerR + radii.blocks + 10.5,
          22 * verticalScale + Math.max(radii.avatar, radii.christmas) + radii.blocks - 5.5
        );
        z = Math.max(z, minSouth);
      } else if (def.id === 'george') {
        const minNorth = Math.max(
          centerR + radii.george + 10.5,
          22 * verticalScale + Math.max(radii.spooky, radii.police) + radii.george - 5.5
        );
        z = Math.min(z, -minNorth);
      } else if (def.id === 'physics') {
        const minEast = Math.max(
          centerR + radii.physics + 24.0,
          32 + Math.max(radii.police, radii.christmas) + radii.physics + 1.5
        );
        x = Math.max(x, minEast);
        z = 0;
      } else if (def.id === 'hanukkah') {
        const minWest = Math.max(
          centerR + radii.hanukkah + 24.0,
          32 + Math.max(radii.spooky, radii.avatar) + radii.hanukkah + 1.5
        );
        x = Math.min(x, -minWest);
        z = 0;
      } else if (def.id === 'minecraft') {
        const minZ = Math.max(54, 22 * verticalScale + radii.christmas + radii.minecraft + 10.5);
        x = Math.max(34, radii.blocks + radii.minecraft + 12.0);
        z = Math.max(z, minZ);
      } else if (def.id === 'circuit') {
        const minZ = Math.max(54, 22 * verticalScale + radii.avatar + radii.circuit + 10.5);
        x = -Math.max(34, radii.blocks + radii.circuit + 12.0);
        z = Math.max(z, minZ);
      } else if (def.id !== 'center') {
        const minRadialDist = centerR + radii[def.id] + 10.5;
        const currDist = Math.hypot(x, z);
        if (currDist < minRadialDist) {
          const factor = minRadialDist / currDist;
          x *= factor;
          z *= factor;
        }
      }
      const island = {
        ...def,
        x,
        z,
        radius: radii[def.id],
        gameCount: (byIsland.get(def.id) || []).length,
        group: new THREE.Group()
      };
      island.group.position.set(x, 0, z);

      const platform = MeshFactory.createStagePlatform({
        radius: island.radius,
        topColor: def.topColor,
        rimColor: def.rimColor
      });
      island.group.add(platform);

      // Tapered floating-island underside so islands feel rich & sculptural over the shimmering sea
      const underside = new THREE.Mesh(
        new THREE.ConeGeometry(island.radius * 0.95, 2.6, 12),
        new THREE.MeshStandardMaterial({
          color: def.rimColor,
          roughness: 0.82,
          metalness: 0.08,
          flatShading: true
        })
      );
      underside.rotation.x = Math.PI;
      underside.position.y = -1.95;
      island.group.add(underside);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(island.radius * 0.88, island.radius * 0.94, 44),
        new THREE.MeshBasicMaterial({
          color: def.accent,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.48
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.11;
      island.group.add(ring);

      this.walkableGroup.add(island.group);
      island.pendingMetas = byIsland.get(def.id) || [];
      island.hydrated = false;
      this._islandsById.set(def.id, island);
    }

    // 3. Build all themed bridges spanning dynamically between resized islands
    for (const bdef of BRIDGE_DEFS) {
      this._buildBridge(bdef);
    }
  }

  _cancelHydrationQueue() {
    this._hydrationQueue = [];
    if (this._hydrationTimer !== null) {
      if (typeof window.cancelIdleCallback === 'function' && this._hydrationTimerIsIdle) {
        window.cancelIdleCallback(this._hydrationTimer);
      } else {
        window.clearTimeout(this._hydrationTimer);
      }
      this._hydrationTimer = null;
      this._hydrationTimerIsIdle = false;
    }
  }

  _scheduleNextHydration() {
    if (this._hydrationTimer !== null || this._hydrationQueue.length === 0) return;
    const runOne = () => {
      this._hydrationTimer = null;
      this._hydrationTimerIsIdle = false;
      while (this._hydrationQueue.length > 0) {
        const nextId = this._hydrationQueue.shift();
        const isl = this._islandsById.get(nextId);
        if (isl && !isl.hydrated) {
          this._hydrateIsland(isl);
          break;
        }
      }
      if (this._hydrationQueue.length > 0) {
        this._scheduleNextHydration();
      }
    };
    if (typeof window.requestIdleCallback === 'function') {
      this._hydrationTimerIsIdle = true;
      this._hydrationTimer = window.requestIdleCallback(runOne, { timeout: 220 });
    } else {
      this._hydrationTimerIsIdle = false;
      this._hydrationTimer = window.setTimeout(runOne, 65);
    }
  }

  _hydrateIsland(island) {
    if (!island || island.hydrated) return;
    island.hydrated = true;

    const npcStartIdx = this._npcs.length;
    this._addIslandDecor(island);
    this._spawnIslandNPCs(island);
    if (island.snowGlobe) {
      this._addSnowGlobe(island);
    }

    const atmo = ISLAND_ATMOSPHERES[island.id] || ISLAND_ATMOSPHERES.center;
    if (atmo.weather && atmo.weather !== 'none') {
      const baseCount = island.id === 'christmas' || island.id === 'hanukkah' ? 145 : island.id === 'police' ? 115 : 48;
      const scaledCount = Math.max(24, Math.round(baseCount * this.engine.getParticleScale()));
      const emitter = new WeatherEmitter({
        type: atmo.weather,
        count: scaledCount,
        radius: island.snowGlobe ? island.radius * 0.88 : island.radius + 1.5,
        opacityScale: island.id === 'spooky' ? 0.55 : 0.82
      });
      emitter.setCenter(island.x, island.z);
      applyWorldCurveToObject(emitter.points);
      this.weatherGroup.add(emitter.points);
      this._islandWeather.push({ id: island.id, x: island.x, z: island.z, emitter });
    }

    // Build all game stations belonging to this island
    const newStations = [];
    const list = island.pendingMetas || [];
    list.forEach((meta, idx) => {
      const { wx, wz } = this._getStationCoords(island, idx, list.length);

      const station = new THREE.Group();
      station.position.set(wx, 0, wz);
      station.lookAt(island.x, 0, island.z);

      const padColor = new THREE.Color(meta.color || '#6366f1').getHex();
      const pad = new THREE.Mesh(
        this._sharedGeos.stationPad,
        new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          emissive: padColor,
          emissiveIntensity: 0.28,
          roughness: 0.45
        })
      );
      pad.position.y = 0.13;
      pad.receiveShadow = true;
      station.add(pad);

      const prop = this._buildPropForGame(meta);
      prop.position.y += 0.28;
      station.add(prop);

      const sign = MeshFactory.createBlockTile(meta.title.toUpperCase(), {
        width: 2.8,
        height: 1.12,
        depth: 0.2,
        color: padColor,
        bg: '#0f172a',
        fg: '#ffffff',
        border: meta.color || '#fbbf24',
        subtext: `${meta.icon || '⭐'} ${meta.splitScreen ? '2P SPLIT-SCREEN' : meta.category.toUpperCase()}`,
        themeStyle: island.id,
        castShadow: false
      });
      sign.position.set(0, 2.65, 0);
      station.add(sign);

      const hitMesh = new THREE.Mesh(this._sharedGeos.stationHit, this._invisibleHitMat);
      hitMesh.position.y = 1.5;
      station.add(hitMesh);

      applyWorldCurveToObject(station);
      this._portalsGroup.add(station);
      const stObj = {
        meta,
        islandId: island.id,
        wx,
        wz,
        station,
        pad,
        prop,
        sign,
        isFilteredOut: false
      };
      station.userData.stationObj = stObj;
      this._stations.push(stObj);
      newStations.push(stObj);
    });

    applyWorldCurveToObject(island.group);
    const newNpcs = this._npcs.slice(npcStartIdx);
    for (const npc of newNpcs) {
      applyWorldCurveToObject(npc.mesh);
    }
    if (island.id === 'avatar' && this._bison) {
      applyWorldCurveToObject(this._bison);
    }

    this._freezeIslandStaticHierarchy(island);

    if (this._matchedIds) {
      this._applyFilterToStations(newStations);
    }
    if (this.active) {
      for (const st of newStations) {
        const entry = this.engine.registerInteractive(st.station, {
          hoverScale: 1.09,
          onClick: () => {
            this.audio.playClick();
            this.walkToStationAndSelect(st);
          }
        });
        this._clickables.push(entry);
      }
      for (const npc of newNpcs) {
        const entry = this.engine.registerInteractive(npc.mesh, {
          hoverScale: 1.08,
          onClick: () => this._interactWithNPC(npc)
        });
        this._clickables.push(entry);
      }
    }
  }

  getHydrationStats() {
    let hydrated = 0;
    const total = this._islandsById.size;
    for (const isl of this._islandsById.values()) {
      if (isl.hydrated) hydrated += 1;
    }
    return { hydrated, total, pending: total - hydrated };
  }

  _addIslandDecor(island) {
    const decorGroup = new THREE.Group();
    island.group.add(decorGroup);
    island.decorGroup = decorGroup;
    const g = decorGroup;
    const r = island.radius;

    if (island.id === 'center') {
      const plazaRing = new THREE.Mesh(
        new THREE.RingGeometry(2.3, 2.6, 36),
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.5
        })
      );
      plazaRing.rotation.x = -Math.PI / 2;
      plazaRing.position.set(0, 0.11, -0.5);
      g.add(plazaRing);

      const monument = new THREE.Group();
      monument.position.set(0, 0, -0.5);
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 1.15, 0.85, 8),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.35 })
      );
      ped.position.y = 0.42;
      monument.add(ped);

      const badge = MeshFactory.createPoliceBadge({ scale: 1.1 });
      badge.position.y = 1.6;
      monument.add(badge);
      this._animatedProps.push({ mesh: badge, baseY: 1.6, bobAmp: 0.14, spinSpeed: 0.9 });

      ['water', 'earth', 'fire', 'air'].forEach((el, idx) => {
        const orb = MeshFactory.createElementOrb(el);
        orb.scale.setScalar(0.3);
        monument.add(orb);
        this._centerOrbs.push({ orb, angleOffset: (idx / 4) * Math.PI * 2 });
      });
      g.add(monument);
    } else if (island.id === 'spooky') {
      for (const px of [-r * 0.58, 0, r * 0.58]) {
        const p = MeshFactory.createPumpkin({ scale: 0.7 });
        p.position.set(px, 0.08, -r * 0.76);
        g.add(p);
      }
      const tomb = MeshFactory.createTombstone('BOO', { scale: 0.82 });
      tomb.position.set(-r * 0.68, 0.08, 0);
      tomb.rotation.y = Math.PI / 2;
      g.add(tomb);
    } else if (island.id === 'police') {
      const badge = MeshFactory.createPoliceBadge({ scale: 1.15 });
      badge.position.set(0, 2.1, -r * 0.78);
      g.add(badge);
      this._animatedProps.push({ mesh: badge, baseY: 2.1, bobAmp: 0.12, spinSpeed: 0.8 });
    } else if (island.id === 'avatar') {
      // Republic City (Avatar / Korra) general Avatar landmarks!
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        metalness: 0.72,
        roughness: 0.25,
        emissive: 0xd97706,
        emissiveIntensity: 0.14
      });
      const tealStoneMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.55, metalness: 0.18 });
      const slateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.25 });

      // Central Pro-Bending / Air Temple gold-domed pavilion spire
      const pavilion = new THREE.Group();
      const baseTier = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 0.55, 8), slateMat);
      baseTier.position.y = 0.28;
      pavilion.add(baseTier);
      const midTier = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 1.1, 8), tealStoneMat);
      midTier.position.y = 1.05;
      midTier.castShadow = true;
      pavilion.add(midTier);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.58, 8), goldMat);
      roof.position.y = 1.86;
      roof.castShadow = true;
      pavilion.add(roof);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), goldMat);
      dome.position.y = 2.02;
      pavilion.add(dome);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.11, 0.75, 8), goldMat);
      spire.position.y = 2.82;
      pavilion.add(spire);
      g.add(pavilion);

      // Four Elements floating orbs (Water, Earth, Fire, Air) around the center plaza!
      ['water', 'earth', 'fire', 'air'].forEach((el, idx) => {
        const a = (idx / 4) * Math.PI * 2 + Math.PI / 4;
        const orb = MeshFactory.createElementOrb(el);
        orb.scale.setScalar(0.38);
        orb.position.set(Math.cos(a) * 2.55, 1.9, Math.sin(a) * 2.55);
        g.add(orb);
        this._animatedProps.push({ mesh: orb, baseY: 1.9, bobAmp: 0.16, spinSpeed: 1.1 });
      });

      // Stylized Art Deco Republic City towers on the inner-back skyline
      for (const [tx, tz, th] of [[-r * 0.45, -r * 0.46, 3.3], [r * 0.45, -r * 0.46, 2.8]]) {
        const tower = new THREE.Group();
        tower.position.set(tx, 0.08, tz);
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, th, 1.2), slateMat);
        body.position.y = th * 0.5;
        body.castShadow = true;
        tower.add(body);
        const crown = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.85, 4), goldMat);
        crown.rotation.y = Math.PI / 4;
        crown.position.y = th + 0.42;
        tower.add(crown);
        // Warm glowing Art Deco windows
        const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.32, th * 0.65, 1.24), winMat);
        win.position.y = th * 0.52;
        tower.add(win);
        g.add(tower);
      }

      // Korra's glowing Spirit Portal ring + beam at the plaza edge
      const portalRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.5, 0.15, 10, 28),
        new THREE.MeshStandardMaterial({ color: 0x2dd4bf, emissive: 0x14b8a6, emissiveIntensity: 0.7 })
      );
      portalRing.position.set(0, 1.85, r * 0.68);
      g.add(portalRing);

      const portalBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.95, 4.6, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      portalBeam.position.set(0, 2.4, r * 0.68);
      g.add(portalBeam);

      // Flying Sky Bison Buddy (Appa / Oogi) orbiting over Republic City!
      this._bison = MeshFactory.createSkyBisonBuddy({ scale: 0.78 });
      this._bison.position.set(island.x, 5.4, island.z);
      this.worldContentGroup.add(this._bison);
    } else if (island.id === 'christmas') {
      for (const cx of [-r * 0.62, r * 0.62]) {
        const tree = MeshFactory.createChristmasTree({ scale: 0.92 });
        tree.position.set(cx, 0.08, r * 0.62);
        g.add(tree);
      }
    } else if (island.id === 'blocks') {
      // Numberblocks Step Squad 1, 2, 3 and Alphablocks A, B, C statues
      [1, 2, 3].forEach((n, idx) => {
        const nb = MeshFactory.createNumberblock(n, { scale: 0.68, showNumberling: true });
        nb.position.set(-r * 0.68 + idx * 1.15, 0.08, -r * 0.2);
        g.add(nb);
      });
      ['A', 'B', 'C'].forEach((ch, idx) => {
        const ab = MeshFactory.createAlphablock(ch, { scale: 0.66 });
        ab.position.set(r * 0.32 + idx * 1.1, 0.08, -r * 0.2);
        g.add(ab);
      });
    } else if (island.id === 'george') {
      const monkey = MeshFactory.createCuriousMonkey({ scale: 0.9, wearingHat: true });
      monkey.position.set(0, 0.08, -0.5);
      g.add(monkey);
      for (const bx of [-r * 0.56, r * 0.56]) {
        const bunch = MeshFactory.createBananaBunch({ scale: 1.1 });
        bunch.position.set(bx, 0.2, r * 0.2);
        g.add(bunch);
      }
    } else if (island.id === 'physics') {
      // Floating geometric kinetic sculpture centerpiece!
      const shapeSpecs = [
        { geo: new THREE.DodecahedronGeometry(0.68, 0), color: 0x38bdf8, x: -0.9, y: 1.6, z: -0.3 },
        { geo: new THREE.ConeGeometry(0.62, 1.1, 3), color: 0xfacc15, x: 0.95, y: 1.8, z: 0.2 },
        { geo: new THREE.TorusGeometry(0.65, 0.18, 10, 24), color: 0xfb7185, x: 0, y: 2.45, z: -0.6 }
      ];
      for (const sp of shapeSpecs) {
        const m = new THREE.Mesh(
          sp.geo,
          new THREE.MeshStandardMaterial({
            color: sp.color,
            emissive: sp.color,
            emissiveIntensity: 0.28,
            roughness: 0.28,
            metalness: 0.2
          })
        );
        m.position.set(sp.x, sp.y, sp.z);
        m.castShadow = true;
        g.add(m);
        this._animatedProps.push({ mesh: m, baseY: sp.y, bobAmp: 0.18, spinSpeed: 0.85 });
      }
    } else if (island.id === 'hanukkah') {
      // Grand glowing golden Menorah centerpiece + spinning dreidels + Star of David!
      const menorah = MeshFactory.createMenorah({ scale: 1.28, litCount: 8, includeShamash: true });
      menorah.position.set(0, 0.08, 0);
      g.add(menorah);
      if (menorah.userData.candles) {
        for (const c of menorah.userData.candles) {
          this._hanukkahFlames.push(c.flame);
        }
      }
      for (const [dx, dz] of [[-r * 0.48, -r * 0.36], [r * 0.48, r * 0.36]]) {
        const dr = MeshFactory.createDreidel({ scale: 1.0, color: 0x2563eb });
        dr.position.set(dx, 0.14, dz);
        g.add(dr);
        this._animatedProps.push({ mesh: dr, baseY: 0.14, bobAmp: 0.06, spinSpeed: 1.1 });
      }
      const star = MeshFactory.createStarOfDavid({ scale: 0.9, color: 0xfde047 });
      star.position.set(0, 3.55, 0);
      g.add(star);
      this._animatedProps.push({ mesh: star, baseY: 3.55, bobAmp: 0.12, spinSpeed: 0.65 });
    } else if (island.id === 'minecraft') {
      // Cozy Minecraft Town Square: Voxel cottage, oak trees, crafting table, & glowing ore blocks!
      const house = MeshFactory.createVoxelHouse({ scale: 0.88 });
      house.position.set(0, 0.08, -1.2);
      g.add(house);

      for (const [tx, tz] of [[-r * 0.56, -r * 0.28], [r * 0.54, -r * 0.42]]) {
        const tree = MeshFactory.createVoxelTree({ scale: 0.78 });
        tree.position.set(tx, 0.08, tz);
        g.add(tree);
      }

      const craft = MeshFactory.createVoxelBlock('craft', { size: 0.95 });
      craft.position.set(-2.3, 0.56, 1.4);
      g.add(craft);
      const diamond = MeshFactory.createVoxelBlock('diamond', { size: 0.85 });
      diamond.position.set(2.4, 0.52, 1.5);
      g.add(diamond);
      const emerald = MeshFactory.createVoxelBlock('emerald', { size: 0.85 });
      emerald.position.set(2.4, 1.37, 1.5);
      g.add(emerald);
      const redstoneOre = MeshFactory.createVoxelBlock('redstone_ore', { size: 0.85 });
      redstoneOre.position.set(-2.3, 1.44, 1.4);
      g.add(redstoneOre);
    } else if (island.id === 'circuit') {
      // Giant 3D PCB Circuit Board & Programming Landmarks!
      const cpu = MeshFactory.createMicrochip({ scale: 1.55, glowColor: 0x34d399 });
      cpu.position.set(0, 0.08, -0.3);
      g.add(cpu);

      // Radiating golden copper PCB traces batched into 1 InstancedMesh!
      const traceMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.35,
        metalness: 0.78,
        roughness: 0.25
      });
      const traceGeo = new THREE.BoxGeometry(0.28, 0.05, r * 0.56);
      const tracesInst = new THREE.InstancedMesh(traceGeo, traceMat, 4);
      const td = new THREE.Object3D();
      const ledColors = [0x38bdf8, 0x4ade80, 0xfacc15, 0xf472b6];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        td.position.set(Math.cos(a) * (r * 0.36), 0.11, -0.3 + Math.sin(a) * (r * 0.36));
        td.rotation.set(0, -a + Math.PI / 2, 0);
        td.updateMatrix();
        tracesInst.setMatrixAt(i, td.matrix);

        // Glowing 3D LED mounted at the tip of each copper trace
        const led = MeshFactory.createCircuitLED({ color: ledColors[i], lit: true, scale: 1.05 });
        led.position.set(Math.cos(a) * (r * 0.64), 0.08, -0.3 + Math.sin(a) * (r * 0.64));
        g.add(led);
      }
      tracesInst.instanceMatrix.needsUpdate = true;
      g.add(tracesInst);

      // Floating spinning binary code cube above the CPU!
      const codeCube = MeshFactory.createBlockTile('01\n{ }', {
        width: 1.35,
        height: 1.35,
        depth: 1.35,
        color: 0x065f46,
        bg: '#022c22',
        fg: '#a7f3d0',
        border: '#fbbf24',
        themeStyle: 'circuit',
        castShadow: false
      });
      codeCube.position.set(0, 2.55, -0.3);
      g.add(codeCube);
      this._animatedProps.push({ mesh: codeCube, baseY: 2.55, bobAmp: 0.16, spinSpeed: 0.9 });
    }

    // Creative themed island welcome signboard centered right above the heart of every island!
    const islandEmojis = {
      center: '✨',
      spooky: '🎃',
      police: '🚓',
      avatar: '🌀',
      christmas: '🎄',
      blocks: '🧱',
      george: '🍌',
      physics: '🧩',
      hanukkah: '🕎',
      minecraft: '⛏️',
      circuit: '🔌'
    };
    const sign = MeshFactory.createBlockTile(island.signTitle, {
      width: 4.5,
      height: 1.32,
      depth: 0.24,
      color: island.rimColor,
      bg: '#0f172a',
      fg: '#ffffff',
      border: `#${island.accent.toString(16).padStart(6, '0')}`,
      emoji: islandEmojis[island.id] || '',
      themeStyle: island.id,
      castShadow: false
    });
    const signY = island.id === 'hanukkah' ? 5.35 : island.id === 'christmas' || island.id === 'minecraft' ? 5.15 : 4.55;
    sign.position.set(0, signY, 0);
    sign.traverse((o) => {
      o.raycast = () => {};
    });
    island.group.add(sign);
    island.sign = sign;
  }

  /** Spawns friendly wandering & clickable themed NPCs on every island! */
  _spawnIslandNPCs(island) {
    const specsByIsland = {
      center: [
        {
          name: 'Mayor Star',
          emoji: '🎩',
          greeting: 'Welcome to Dolyniuktopia! Walk across any bridge to explore!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0x6d28d9, accentColor: 0xfbbf24, hatType: 'tophat', scale: 0.92 })
        }
      ],
      spooky: [
        {
          name: 'Bony',
          emoji: '💀',
          greeting: 'Rattle rattle! Want to count pumpkins with me?',
          build: () => MeshFactory.createSkeleton({ scale: 0.85, hatColor: 0x7c3aed })
        },
        {
          name: 'Boo-Buddy',
          emoji: '👻',
          greeting: 'Boo! Just kidding, I am a friendly ghost!',
          floating: true,
          build: () => MeshFactory.createGhost({ scale: 0.85, color: 0xe0f2fe })
        }
      ],
      police: [
        {
          name: 'Officer Badge',
          emoji: '🚓',
          greeting: 'All clear in Police Station Isle! Ready for phonics patrol?',
          build: () => MeshFactory.createTownNPC({ robeColor: 0x1e3a8a, accentColor: 0xfacc15, hatType: 'cap', scale: 0.92 })
        }
      ],
      avatar: [
        {
          name: 'Airbender Monk',
          emoji: '🌀',
          greeting: 'Yip yip! Welcome to Republic City! Look up at Appa flying!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0xea580c, accentColor: 0xfacc15, hatType: 'none', scale: 0.9 })
        },
        {
          name: 'Waterbender Pal',
          emoji: '💧',
          greeting: 'Balance the Four Elements in Republic City!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0x0284c7, accentColor: 0xbae6fd, hatType: 'cap', scale: 0.88 })
        }
      ],
      christmas: [
        {
          name: 'Frosty',
          emoji: '⛄',
          greeting: 'Brrr! Isn\'t our snow globe cozy inside?',
          build: () => MeshFactory.createSnowman({ scale: 0.78 })
        }
      ],
      hanukkah: [
        {
          name: 'Menorah Guide',
          emoji: '🕎',
          greeting: 'Happy Hanukkah! Come spin the dreidel and light the Menorah!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0x1d4ed8, accentColor: 0xfacc15, hatType: 'cap', scale: 0.9 })
        }
      ],
      blocks: [
        {
          name: 'Three',
          emoji: '🧱',
          greeting: 'Look at me! One, two, three! Let\'s play with blocks!',
          build: () => MeshFactory.createNumberblock(3, { scale: 0.78, showNumberling: true })
        }
      ],
      george: [
        {
          name: 'Yellow Hat Friend',
          emoji: '👒',
          greeting: 'George loves counting bananas and telling time!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0xeab308, accentColor: 0x92400e, hatType: 'cone', scale: 0.9 })
        }
      ],
      physics: [
        {
          name: 'Tinker Bot',
          emoji: '🤖',
          greeting: 'Beep boop! Let\'s draw shapes and launch the slingshot!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0x0ea5e9, accentColor: 0xfacc15, hatType: 'cone', isRobot: true, scale: 0.92 })
        }
      ],
      minecraft: [
        {
          name: 'Blocky Villager',
          emoji: '⛏️',
          greeting: 'Hmm! Welcome to Minecraft Town! Try our Redstone Lab and voxel puzzles!',
          build: () => MeshFactory.createVoxelVillager({ scale: 0.92, robeColor: 0x15803d })
        },
        {
          name: 'Fluffy Sheep',
          emoji: '🐑',
          greeting: 'Baa! Come craft blocky shapes and light Redstone lamps!',
          build: () => MeshFactory.createVoxelSheep({ scale: 0.88, woolColor: 0xf8fafc })
        }
      ],
      circuit: [
        {
          name: 'Chippy Bot',
          emoji: '🤖',
          greeting: 'Beep boop! Welcome to Circuit & Code Isle! Let\'s wire LEDs and code robots!',
          build: () => MeshFactory.createCodeBot({ scale: 0.9, accentColor: 0x34d399 })
        },
        {
          name: 'Ada the Coder',
          emoji: '💻',
          greeting: 'Every big program starts with one tiny command! Try Code-Bot Programmer!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0x0f766e, accentColor: 0xfbbf24, hatType: 'cap', scale: 0.9 })
        }
      ]
    };

    const list = specsByIsland[island.id] || [];
    const roamR = Math.max(2.2, island.radius - 4.6);

    list.forEach((spec, idx) => {
      const angle = (idx / Math.max(1, list.length)) * Math.PI * 2 + 0.85;
      const startR = Math.min(roamR, 2.8 + idx * 1.1);
      const wx = island.x + Math.cos(angle) * startR;
      const wz = island.z + Math.sin(angle) * startR;

      const mesh = spec.build();
      mesh.position.set(wx, spec.floating ? 0.45 : 0.08, wz);

      // Zero-draw-call generous click cylinder so kids can tap NPCs effortlessly
      const hit = new THREE.Mesh(this._sharedGeos.npcHit, this._invisibleHitMat);
      hit.position.y = 1.1;
      mesh.add(hit);

      this.worldContentGroup.add(mesh);

      const npc = {
        ...spec,
        islandId: island.id,
        homeX: island.x,
        homeZ: island.z,
        roamR,
        x: wx,
        z: wz,
        targetX: wx,
        targetZ: wz,
        facing: angle + Math.PI,
        waitTimer: 0.6 + Math.random() * 1.8,
        walkTime: Math.random() * 6,
        hopY: 0,
        hopVel: 0,
        mesh
      };
      this._npcs.push(npc);
    });
  }

  /**
   * Wraps Christmas Isle & Hanukkah Isle in a gleaming Fresnel glass snow-globe dome
   * with an ornate wooden/metallic collar. The glass smoothly fades to 0% opacity when
   * the explorer approaches and enters so gameplay inside is 100% crystal clear!
   */
  _addSnowGlobe(island) {
    const r = island.radius;
    const isHanukkah = island.id === 'hanukkah';

    // Ornate carved snow-globe base collar hugging the island outer rim
    const collarMat = new THREE.MeshStandardMaterial({
      color: isHanukkah ? 0x1e40af : 0x991b1b,
      roughness: 0.35,
      metalness: 0.45
    });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(r * 0.99, 0.32, 12, 48), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -0.18;
    collar.raycast = () => {};
    island.group.add(collar);

    const goldRingMat = new THREE.MeshStandardMaterial({
      color: isHanukkah ? 0xfacc15 : 0xfbbf24,
      roughness: 0.22,
      metalness: 0.78
    });
    const goldRim = new THREE.Mesh(new THREE.TorusGeometry(r * 1.01, 0.14, 10, 48), goldRingMat);
    goldRim.rotation.x = Math.PI / 2;
    goldRim.position.y = 0.04;
    goldRim.raycast = () => {};
    island.group.add(goldRim);

    // Sculpted lower snow-globe wooden/sapphire pedestal foot beneath the island
    const baseFoot = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 1.02, r * 1.12, 1.5, 36),
      collarMat
    );
    baseFoot.position.y = -1.05;
    baseFoot.raycast = () => {};
    island.group.add(baseFoot);

    // Gleaming blown-glass Fresnel dome shader (curves with the Animal Crossing horizon & fades smoothly via uFade!)
    const uniforms = {
      uFade: { value: 1.0 },
      uTint: { value: new THREE.Color(isHanukkah ? 0x93c5fd : 0xe0f2fe) },
      uRimColor: { value: new THREE.Color(isHanukkah ? 0xfef08a : 0xffffff) },
      uTime: { value: 0 },
      uCurveFocus: WORLD_CURVE_UNIFORMS.uCurveFocus,
      uCurveStrength: WORLD_CURVE_UNIFORMS.uCurveStrength
    };
    const glassMat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      vertexShader: `
        ${WORLD_CURVE_GLSL_DECL}
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          wp.y -= calcWorldCurveDrop(wp.xyz);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uFade;
        uniform vec3 uTint;
        uniform vec3 uRimColor;
        uniform float uTime;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        varying vec3 vLocalPos;

        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float ndotv = max(dot(N, V), 0.0);

          // Crisp glass Fresnel edge glow
          float fresnel = pow(1.0 - ndotv, 2.25);

          // Curved glossy specular window glint on upper-left of snow globe
          vec3 L1 = normalize(vec3(-0.45, 0.78, 0.52));
          vec3 H1 = normalize(L1 + V);
          float spec1 = pow(max(dot(N, H1), 0.0), 34.0);

          vec3 L2 = normalize(vec3(0.6, 0.55, 0.45));
          vec3 H2 = normalize(L2 + V);
          float spec2 = pow(max(dot(N, H2), 0.0), 18.0) * 0.45;

          // Subtle snowy frost ring near the base lip of the dome
          float hNorm = clamp(vLocalPos.y / max(1.0, length(vLocalPos)), 0.0, 1.0);
          float baseFrost = smoothstep(0.18, 0.0, hNorm) * 0.32;

          vec3 col = mix(uTint, uRimColor, clamp(fresnel * 0.8 + spec1, 0.0, 1.0));
          col += vec3(1.0) * (spec1 * 0.95 + spec2 * 0.4 + baseFrost * 0.5);

          float alpha = clamp(0.08 + fresnel * 0.64 + spec1 * 0.75 + spec2 * 0.25 + baseFrost, 0.0, 0.88) * uFade;
          gl_FragColor = vec4(col, alpha);
        }
      `
    });

    const domeRadius = r * 1.03;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(domeRadius, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.52),
      glassMat
    );
    dome.position.y = -0.1;
    dome.renderOrder = 6;
    dome.frustumCulled = false;
    dome.raycast = () => {};
    island.group.add(dome);

    this._snowGlobes.push({
      id: island.id,
      x: island.x,
      z: island.z,
      radius: r,
      dome,
      uniforms,
      currentFade: 1.0
    });
  }

  _buildBridge({ a, b, theme }) {
    const ia = this._islandsById.get(a);
    const ib = this._islandsById.get(b);
    const dx = ib.x - ia.x;
    const dz = ib.z - ia.z;
    const dist = Math.hypot(dx, dz);
    const ux = dx / dist;
    const uz = dz / dist;

    // Span cleanly between dynamic island edges with 1.25 unit overlap onto both platforms
    const startDist = ia.radius - 1.25;
    const endDist = dist - ib.radius + 1.25;
    const spanLen = endDist - startDist;
    const midDist = (startDist + endDist) / 2;
    const midX = ia.x + ux * midDist;
    const midZ = ia.z + uz * midDist;
    const yaw = Math.atan2(dx, dz);

    const paletteMap = {
      spooky: { deck: 0x4c1d95, rail: 0xf8fafc, post: 0xf97316 },
      police: { deck: 0x475569, rail: 0x34d399, post: 0x2563eb },
      avatar: { deck: 0x0369a1, rail: 0x7dd3fc, post: 0xfbbf24 },
      christmas: { deck: 0xb45309, rail: 0xf8fafc, post: 0xef4444 },
      twilight: { deck: 0x312e81, rail: 0xa78bfa, post: 0xfde047 },
      winter: { deck: 0x64748b, rail: 0xbae6fd, post: 0x22c55e },
      rainbow: { deck: 0x1e40af, rail: 0xfacc15, post: 0xef4444 },
      jungle: { deck: 0x92400e, rail: 0x22c55e, post: 0xfacc15 },
      physics: { deck: 0x0f2a44, rail: 0x38bdf8, post: 0xfacc15 },
      hanukkah: { deck: 0x1e3a8a, rail: 0xe0f2fe, post: 0xfacc15 },
      minecraft: { deck: 0xb45309, rail: 0x78350f, post: 0x22c55e },
      circuit: { deck: 0x065f46, rail: 0xfbbf24, post: 0x38bdf8 }
    };
    const pal = paletteMap[theme] || paletteMap.spooky;

    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(midX, 0, midZ);
    bridgeGroup.rotation.y = yaw;

    const deck = new THREE.Mesh(
      this._sharedGeos.bridgeDeck,
      new THREE.MeshStandardMaterial({ color: pal.deck, roughness: 0.65 })
    );
    deck.scale.set(1, 1, spanLen);
    deck.position.y = -0.02;
    deck.receiveShadow = true;
    bridgeGroup.add(deck);

    const railMat = new THREE.MeshStandardMaterial({ color: pal.rail, roughness: 0.45 });
    const postMat = new THREE.MeshStandardMaterial({
      color: pal.post,
      emissive: pal.post,
      emissiveIntensity: 0.4
    });

    // Batch both rails into 1 InstancedMesh & all 6 posts + 6 caps into 2 InstancedMeshes!
    const dummy = new THREE.Object3D();
    const railsInst = new THREE.InstancedMesh(this._sharedGeos.bridgeRail, railMat, 2);
    [-1.55, 1.55].forEach((sx, idx) => {
      dummy.position.set(sx, 0.72, 0);
      dummy.scale.set(1, 1, spanLen);
      dummy.updateMatrix();
      railsInst.setMatrixAt(idx, dummy.matrix);
    });
    railsInst.instanceMatrix.needsUpdate = true;
    bridgeGroup.add(railsInst);

    const detailGroup = new THREE.Group();
    const postsInst = new THREE.InstancedMesh(this._sharedGeos.bridgePost, railMat, 6);
    const capsInst = new THREE.InstancedMesh(this._sharedGeos.bridgeCap, postMat, 6);
    dummy.scale.set(1, 1, 1);
    let pIdx = 0;
    for (const sx of [-1.55, 1.55]) {
      for (const pz of [-spanLen * 0.35, 0, spanLen * 0.35]) {
        dummy.position.set(sx, 0.42, pz);
        dummy.updateMatrix();
        postsInst.setMatrixAt(pIdx, dummy.matrix);
        dummy.position.set(sx, 0.92, pz);
        dummy.updateMatrix();
        capsInst.setMatrixAt(pIdx, dummy.matrix);
        pIdx += 1;
      }
    }
    postsInst.instanceMatrix.needsUpdate = true;
    capsInst.instanceMatrix.needsUpdate = true;
    detailGroup.add(postsInst, capsInst);
    bridgeGroup.add(detailGroup);

    if (theme === 'christmas') {
      const zs = [];
      for (let z = -spanLen * 0.4; z <= spanLen * 0.4; z += 1.2) zs.push(z);
      if (zs.length) {
        const stripesInst = new THREE.InstancedMesh(
          this._sharedGeos.stripeSmall,
          new THREE.MeshStandardMaterial({ color: 0xfef2f2 }),
          zs.length
        );
        zs.forEach((z, idx) => {
          dummy.position.set(0, 0.11, z);
          dummy.updateMatrix();
          stripesInst.setMatrixAt(idx, dummy.matrix);
        });
        stripesInst.instanceMatrix.needsUpdate = true;
        bridgeGroup.add(stripesInst);
      }
    } else if (theme === 'police') {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.04, spanLen * 0.85),
        new THREE.MeshBasicMaterial({ color: 0x34d399 })
      );
      stripe.position.y = 0.11;
      bridgeGroup.add(stripe);
    } else if (theme === 'rainbow') {
      const rainbowColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7];
      const zs = [];
      for (let z = -spanLen * 0.42; z <= spanLen * 0.42; z += 1.05) zs.push(z);
      if (zs.length) {
        const stripesInst = new THREE.InstancedMesh(
          this._sharedGeos.stripeRainbow,
          new THREE.MeshBasicMaterial({ color: 0xffffff }),
          zs.length
        );
        const tmpCol = new THREE.Color();
        zs.forEach((z, idx) => {
          dummy.position.set(0, 0.11, z);
          dummy.updateMatrix();
          stripesInst.setMatrixAt(idx, dummy.matrix);
          tmpCol.setHex(rainbowColors[idx % rainbowColors.length]);
          stripesInst.setColorAt(idx, tmpCol);
        });
        stripesInst.instanceMatrix.needsUpdate = true;
        if (stripesInst.instanceColor) stripesInst.instanceColor.needsUpdate = true;
        bridgeGroup.add(stripesInst);
      }
    }

    // Freeze static bridge matrices for zero per-frame matrix CPU overhead
    bridgeGroup.updateMatrixWorld(true);
    bridgeGroup.traverse((o) => {
      o.matrixAutoUpdate = false;
    });
    this.walkableGroup.add(bridgeGroup);

    this._bridges.push({
      a,
      b,
      midX,
      midZ,
      ux,
      uz,
      halfLen: spanLen / 2,
      halfWidth: 1.55,
      group: bridgeGroup,
      detailGroup
    });
  }

  _buildExplorer() {
    if (this.explorer) {
      this.group.remove(this.explorer);
    }
    this.explorer =
      this.characterId === 'minnie'
        ? MeshFactory.createMinnieCharacter({ scale: 0.96 })
        : MeshFactory.createExplorerCharacter({ scale: 0.95 });
    this.explorer.position.set(this.playerPos.x, 0.08, this.playerPos.z);
    applyWorldCurveToObject(this.explorer);
    this.group.add(this.explorer);

    if (!this.targetRing) {
      this.targetRing = new THREE.Mesh(
        new THREE.RingGeometry(1.55, 1.9, 32),
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.88
        })
      );
      this.targetRing.rotation.x = -Math.PI / 2;
      this.targetRing.visible = false;
      this.group.add(this.targetRing);
    }
  }

  setCharacter(charId) {
    const next = charId === 'minnie' ? 'minnie' : 'explorer';
    if (this.characterId === next && this.explorer) return next;
    this.characterId = next;
    if (this.progress) {
      this.progress.set('character', next);
    }
    this._buildExplorer();
    return next;
  }

  _bindHoldMoveEvents() {
    const dom = this.engine.renderer.domElement;
    const updateNdc = (ev) => {
      const rect = dom.getBoundingClientRect();
      this._holdNdcX = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      this._holdNdcY = -((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    this._onHoldDown = (ev) => {
      if (!this.active) return;
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      this._holdPointerActive = true;
      this._holdPointerId = ev.pointerId;
      this._holdElapsed = 0;
      updateNdc(ev);
    };
    this._onHoldMove = (ev) => {
      if (!this._holdPointerActive || ev.pointerId !== this._holdPointerId) return;
      updateNdc(ev);
    };
    this._onHoldUp = (ev) => {
      if (!this._holdPointerActive) return;
      if (ev && ev.pointerId !== undefined && ev.pointerId !== this._holdPointerId) return;
      this._holdPointerActive = false;
      this._holdPointerId = null;
      this._holdElapsed = 0;
    };

    dom.addEventListener('pointerdown', this._onHoldDown);
    window.addEventListener('pointermove', this._onHoldMove);
    window.addEventListener('pointerup', this._onHoldUp);
    window.addEventListener('pointercancel', this._onHoldUp);
    window.addEventListener('blur', this._onHoldUp);
  }

  _unbindHoldMoveEvents() {
    const dom = this.engine.renderer.domElement;
    if (this._onHoldDown) dom.removeEventListener('pointerdown', this._onHoldDown);
    if (this._onHoldMove) window.removeEventListener('pointermove', this._onHoldMove);
    if (this._onHoldUp) {
      window.removeEventListener('pointerup', this._onHoldUp);
      window.removeEventListener('pointercancel', this._onHoldUp);
      window.removeEventListener('blur', this._onHoldUp);
    }
    this._holdPointerActive = false;
    this._holdPointerId = null;
    this._holdElapsed = 0;
  }

  _buildPropForGame(meta) {
    switch (meta.id) {
      case 'skeleton-count': {
        const g = new THREE.Group();
        const sk = MeshFactory.createSkeleton({ scale: 0.78 });
        sk.position.set(-0.32, 0, 0);
        g.add(sk);
        this._skeletons.push(sk);
        const pump = MeshFactory.createPumpkin({ scale: 0.7 });
        pump.position.set(0.52, 0, 0.25);
        g.add(pump);
        return g;
      }
      case 'metalbender-vault': {
        const p = MeshFactory.createMetalPlate('2+3', { width: 1.45, height: 1.15, dotCount: 5 });
        p.position.y = 0.95;
        return p;
      }
      case 'police-phonics-patrol': {
        const cruiser = MeshFactory.createPoliceCruiser({ scale: 0.72 });
        cruiser.rotation.y = Math.PI / 5;
        this._cruisers.push(cruiser);
        return cruiser;
      }
      case 'goosebumps-slime-words': {
        const book = MeshFactory.createGoosebumpsBook({ scale: 0.7 });
        book.position.y = 0.82;
        book.rotation.x = 0.28;
        return book;
      }
      case 'cabbage-subtraction': {
        const g = new THREE.Group();
        const cart = MeshFactory.createCabbageCart({ scale: 0.54 });
        g.add(cart);
        for (let i = 0; i < 3; i++) {
          const c = MeshFactory.createCabbage({ scale: 0.55 });
          c.position.set((i - 1) * 0.4, 0.72, 0);
          g.add(c);
        }
        return g;
      }
      case 'element-rhyme-dojo': {
        const orb = MeshFactory.createElementOrb('fire', { label: 'CAT', emoji: '🔥' });
        orb.scale.setScalar(0.72);
        orb.position.y = 1.1;
        return orb;
      }
      case 'haunted-balance': {
        const g = new THREE.Group();
        const ghost = MeshFactory.createGhost({ scale: 0.8 });
        ghost.position.set(-0.35, 0.2, 0);
        g.add(ghost);
        const pump = MeshFactory.createPumpkin({ scale: 0.62 });
        pump.position.set(0.48, 0, 0.2);
        g.add(pump);
        return g;
      }
      case 'meteor-letter-hunt': {
        const met = MeshFactory.createMeteorite('Aa', { scale: 0.78 });
        met.position.y = 1.1;
        return met;
      }
      case 'hot-cocoa-count-20': {
        const g = new THREE.Group();
        g.add(MeshFactory.createHotChocolateMug({ scale: 0.58 }));
        for (let i = -1; i <= 1; i++) {
          const m = MeshFactory.createMarshmallow({ scale: 0.6 });
          m.position.set(i * 0.24, 1.12, 0.08);
          g.add(m);
        }
        return g;
      }
      case 'snowman-hangman':
        return MeshFactory.createSnowman({ scale: 0.68 });
      case 'magic-e-phonics': {
        const t = MeshFactory.createBlockTile('CAPE', {
          width: 1.45,
          height: 1.15,
          color: 0xe11d48,
          bg: '#4c0519',
          fg: '#fef08a',
          border: '#fda4af',
          emoji: '✨'
        });
        t.position.y = 0.95;
        return t;
      }
      case 'gingerbread-geometry':
        return MeshFactory.createGingerbreadHouse({ scale: 0.54 });
      case 'christmas-color-lights': {
        const g = new THREE.Group();
        g.add(MeshFactory.createChristmasTree({ scale: 0.58 }));
        const orn = MeshFactory.createOrnament(0xef4444, { scale: 0.36 });
        orn.position.set(0.55, 0.85, 0.35);
        g.add(orn);
        return g;
      }
      case 'gingerbread-patterns': {
        const g = new THREE.Group();
        const cane = MeshFactory.createCandyCane({ scale: 0.85 });
        cane.position.set(-0.32, 0, 0);
        g.add(cane);
        const orn = MeshFactory.createOrnament(0x22c55e, { scale: 0.5 });
        orn.position.set(0.42, 0.62, 0);
        g.add(orn);
        return g;
      }
      case 'split-math-race': {
        const g = new THREE.Group();
        const c1 = MeshFactory.createPoliceCruiser({ scale: 0.58, bodyColor: 0x1e3a8a });
        c1.position.set(-0.42, 0, 0.22);
        c1.rotation.y = 0.4;
        g.add(c1);
        const c2 = MeshFactory.createPoliceCruiser({ scale: 0.58, bodyColor: 0x991b1b });
        c2.position.set(0.5, 0, -0.22);
        c2.rotation.y = 0.4;
        g.add(c2);
        return g;
      }
      case 'split-count-collect':
        return MeshFactory.createSkyBisonBuddy({ scale: 0.68 });
      case 'skip-count-bridge': {
        const t = MeshFactory.createBlockTile('2·4·6', {
          width: 1.45,
          height: 1.15,
          color: 0x7c3aed,
          bg: '#2e1065',
          fg: '#ffffff',
          border: '#c4b5fd',
          emoji: '🌉'
        });
        t.position.y = 0.95;
        return t;
      }
      case 'monster-equation-lab': {
        const t = MeshFactory.createBlockTile('3×4=?', {
          width: 1.45,
          height: 1.15,
          color: 0xe11d48,
          bg: '#4c0519',
          fg: '#fef08a',
          border: '#fda4af',
          emoji: '🧮'
        });
        t.position.y = 0.95;
        return t;
      }
      case 'sentence-builder-train': {
        const t = MeshFactory.createBlockTile('READ', {
          width: 1.45,
          height: 1.15,
          color: 0x0284c7,
          bg: '#0c4a6e',
          fg: '#ffffff',
          border: '#7dd3fc',
          emoji: '🚂'
        });
        t.position.y = 0.95;
        return t;
      }
      case 'compound-blends-forge': {
        const t = MeshFactory.createBlockTile('ST·TR', {
          width: 1.45,
          height: 1.15,
          color: 0xd97706,
          bg: '#451a03',
          fg: '#fef08a',
          border: '#fbbf24',
          emoji: '⚒️'
        });
        t.position.y = 0.95;
        return t;
      }
      case 'numberblocks-counting':
        return MeshFactory.createNumberblock(4, { scale: 0.82 });
      case 'numberblocks-addition': {
        const g = new THREE.Group();
        const n1 = MeshFactory.createNumberblock(2, { scale: 0.65 });
        n1.position.set(-0.48, 0, 0);
        g.add(n1);
        const n2 = MeshFactory.createNumberblock(3, { scale: 0.65 });
        n2.position.set(0.48, 0, 0);
        g.add(n2);
        return g;
      }
      case 'numberblocks-patterns':
        return MeshFactory.createNumberblock(7, { scale: 0.56 });
      case 'alphablocks-spell': {
        const g = new THREE.Group();
        const a = MeshFactory.createAlphablock('C', { scale: 0.58 });
        a.position.set(-0.55, 0, 0);
        g.add(a);
        const b = MeshFactory.createAlphablock('A', { scale: 0.58 });
        b.position.set(0.05, 0, 0);
        g.add(b);
        const c = MeshFactory.createAlphablock('T', { scale: 0.58 });
        c.position.set(0.65, 0, 0);
        g.add(c);
        return g;
      }
      case 'alphablocks-reading':
        return MeshFactory.createAlphablock('A', { scale: 0.85 });
      case 'george-banana-share': {
        const g = new THREE.Group();
        const m = MeshFactory.createCuriousMonkey({ scale: 0.65 });
        m.position.set(-0.35, 0, 0);
        g.add(m);
        const b = MeshFactory.createBananaBunch({ scale: 0.85 });
        b.position.set(0.5, 0.1, 0.2);
        g.add(b);
        return g;
      }
      case 'george-banana-shop': {
        const g = new THREE.Group();
        const c = MeshFactory.createCoin(5, { scale: 0.82 });
        c.position.set(-0.35, 0.8, 0);
        g.add(c);
        const b = MeshFactory.createBananaBunch({ scale: 0.85 });
        b.position.set(0.55, 0.15, 0.2);
        g.add(b);
        return g;
      }
      case 'george-clock-time': {
        const clk = MeshFactory.createAnalogClock(3, 0, { scale: 0.72 });
        clk.position.y = 0.95;
        return clk;
      }
      case 'george-jungle-puzzles':
        return MeshFactory.createYellowHat({ scale: 1.05 });
      case 'physics-draw-q': {
        const g = new THREE.Group();
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 16, 16),
          new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 })
        );
        ball.position.set(-0.32, 0.68, 0);
        g.add(ball);
        const ramp = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 0.22, 0.55),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35 })
        );
        ramp.position.set(0.1, 0.45, 0);
        ramp.rotation.z = -0.35;
        g.add(ramp);
        return g;
      }
      case 'physics-slingshot-birds': {
        const g = new THREE.Group();
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.9, 8), woodMat);
        stem.position.y = 0.45;
        g.add(stem);
        for (const sx of [-0.25, 0.25]) {
          const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.65, 8), woodMat);
          fork.position.set(sx, 1.05, 0);
          fork.rotation.z = -sx * 1.1;
          g.add(fork);
        }
        const bird = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 14, 14),
          new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
        );
        bird.position.set(0, 1.18, 0.18);
        g.add(bird);
        return g;
      }
      case 'physics-shape-balance': {
        const g = new THREE.Group();
        const plank = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 0.26, 0.55),
          new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 })
        );
        plank.position.y = 0.2;
        g.add(plank);
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.55, 0.55),
          new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
        );
        cube.position.y = 0.62;
        g.add(cube);
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(0.38, 0.62, 3),
          new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
        );
        cone.position.y = 1.22;
        g.add(cone);
        return g;
      }
      case 'physics-marble-ramps': {
        const g = new THREE.Group();
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 0.24, 0.55),
          new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xdb2777, emissiveIntensity: 0.35 })
        );
        pad.position.set(0, 0.35, 0);
        pad.rotation.z = 0.25;
        g.add(pad);
        const marble = new THREE.Mesh(
          new THREE.SphereGeometry(0.34, 16, 16),
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.5 })
        );
        marble.position.set(0.15, 0.98, 0);
        g.add(marble);
        return g;
      }
      case 'hanukkah-menorah-math':
        return MeshFactory.createMenorah({ scale: 0.62, litCount: 8 });
      case 'hanukkah-dreidel-spin': {
        const g = new THREE.Group();
        const dr = MeshFactory.createDreidel({ scale: 0.68, color: 0x2563eb });
        dr.position.set(-0.24, 0, 0);
        g.add(dr);
        const c1 = MeshFactory.createGeltCoin({ scale: 0.6 });
        c1.position.set(0.45, 0.4, 0.25);
        g.add(c1);
        return g;
      }
      case 'minecraft-voxel-builder':
        return MeshFactory.createVoxelHouse({ scale: 0.48 });
      case 'minecraft-block-puzzle': {
        const g = new THREE.Group();
        const b1 = MeshFactory.createVoxelBlock('craft', { size: 0.68 });
        b1.position.set(-0.32, 0.34, 0);
        const b2 = MeshFactory.createVoxelBlock('emerald', { size: 0.62 });
        b2.position.set(0.36, 0.31, 0.12);
        const b3 = MeshFactory.createVoxelBlock('gold', { size: 0.56 });
        b3.position.set(0, 0.94, 0);
        g.add(b1, b2, b3);
        return g;
      }
      case 'minecraft-redstone-lab': {
        const g = new THREE.Group();
        const lamp = MeshFactory.createRedstoneLamp({ scale: 0.72, lit: true });
        lamp.position.set(0.32, 0, 0);
        const lever = MeshFactory.createRedstoneLever({ scale: 0.75, on: true });
        lever.position.set(-0.46, 0, 0.12);
        const torch = MeshFactory.createRedstoneTorch({ scale: 0.72, lit: true });
        torch.position.set(-0.08, 0, -0.35);
        g.add(lamp, lever, torch);
        return g;
      }
      case 'minecraft-world-builder': {
        const g = new THREE.Group();
        const b1 = MeshFactory.createVoxelBlock('grass', { size: 0.56 });
        b1.position.set(-0.34, 0.28, 0.12);
        const b2 = MeshFactory.createVoxelBlock('grass', { size: 0.56 });
        b2.position.set(0.24, 0.28, 0.12);
        const b3 = MeshFactory.createVoxelBlock('brick', { size: 0.54 });
        b3.position.set(-0.34, 0.82, 0.12);
        const b4 = MeshFactory.createVoxelBlock('diamond', { size: 0.48 });
        b4.position.set(0.24, 0.8, 0.12);
        const lamp = MeshFactory.createRedstoneLamp({ scale: 0.54, lit: true });
        lamp.position.set(-0.34, 1.08, 0.12);
        g.add(b1, b2, b3, b4, lamp);
        return g;
      }
      case 'circuit-wire-builder': {
        const g = new THREE.Group();
        const chip = MeshFactory.createMicrochip({ scale: 0.66, glowColor: 0xfbbf24 });
        chip.position.set(-0.22, 0, 0);
        const led = MeshFactory.createCircuitLED({ color: 0x22d3ee, lit: true, scale: 0.95 });
        led.position.set(0.55, 0, 0.2);
        g.add(chip, led);
        return g;
      }
      case 'circuit-code-bot':
        return MeshFactory.createCodeBot({ scale: 0.88, accentColor: 0x38bdf8 });
      case 'circuit-tron-cycles': {
        const g = new THREE.Group();
        const hull = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.34, 1.15),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.65 })
        );
        hull.position.y = 0.34;
        const neonMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 1.0
        });
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.56), neonMat);
        canopy.position.set(0, 0.58, 0);
        const trail = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.42, 0.85),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9, transparent: true, opacity: 0.78 })
        );
        trail.position.set(0, 0.28, -0.82);
        g.add(hull, canopy, trail);
        g.rotation.y = Math.PI / 4;
        return g;
      }
      default: {
        const t = MeshFactory.createBlockTile(meta.icon || '⭐', {
          width: 1.4,
          height: 1.4,
          color: new THREE.Color(meta.color || '#6366f1').getHex(),
          bg: '#1e1b4b',
          fg: '#ffffff',
          border: meta.color || '#fbbf24'
        });
        t.position.y = 0.95;
        return t;
      }
    }
  }

  /** Computes clean station angles along each island's safe outer arc away from bridges. */
  _getStationCoords(island, idx, count) {
    const ringR = island.id === 'center' ? island.radius - 3.1 : island.radius - 3.25;
    if (island.id === 'center') {
      const fixed = [0, Math.PI, -Math.PI * 0.65, Math.PI * 0.35];
      const angle = idx < fixed.length ? fixed[idx] : (idx / Math.max(1, count)) * Math.PI * 2;
      return {
        wx: island.x + Math.cos(angle) * ringR,
        wz: island.z + Math.sin(angle) * ringR
      };
    }

    const arcMap = {
      spooky: [-Math.PI * 1.25, -Math.PI * 0.42],
      police: [-Math.PI * 0.58, Math.PI * 0.25],
      avatar: [Math.PI * 0.36, Math.PI * 1.28],
      christmas: [-Math.PI * 0.28, Math.PI * 0.64],
      blocks: [Math.PI * 0.06, Math.PI * 0.94],
      george: [-Math.PI * 0.92, -Math.PI * 0.08],
      physics: [-Math.PI * 0.44, Math.PI * 0.44],
      hanukkah: [Math.PI * 0.62, Math.PI * 1.38],
      minecraft: [-Math.PI * 0.12, Math.PI * 0.68],
      circuit: [Math.PI * 0.32, Math.PI * 1.12]
    };
    const [a0, a1] = arcMap[island.id] || [0, Math.PI * 1.5];
    if (count === 1) {
      const mid = (a0 + a1) / 2;
      return {
        wx: island.x + Math.cos(mid) * (ringR * 0.65),
        wz: island.z + Math.sin(mid) * (ringR * 0.65)
      };
    }
    const t = idx / (count - 1);
    const angle = a0 + t * (a1 - a0);
    return {
      wx: island.x + Math.cos(angle) * ringR,
      wz: island.z + Math.sin(angle) * ringR
    };
  }

  rebuildPortals() {
    this._cancelHydrationQueue();
    this._unregisterClickables();
    this._skeletons = [];
    this._cruisers = [];
    this._stations = [];

    const byIsland = new Map();
    for (const def of ISLAND_DEFS) byIsland.set(def.id, []);
    for (const meta of this.registry.getAllMetas()) {
      const iid = this._assignIslandId(meta);
      byIsland.get(iid).push(meta);
    }

    this._buildArchipelagoLayout(byIsland);
    this._portalsGroup = new THREE.Group();
    this.worldContentGroup.add(this._portalsGroup);
    applyWorldCurveToObject(this.group);

    // Restore last saved cookie position BEFORE deciding which islands to hydrate immediately!
    if (!this._didInitialRestore) {
      this._didInitialRestore = true;
      this._restoreLastPositionFromCookie();
    }

    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    const startIsland = this._findClosestIsland(px, pz);

    // Hydrate the starting island + forward/nearby islands synchronously for instant zero-pop first paint;
    // defer off-screen/distant islands across idle slices to slash boot time!
    const deferred = [];
    for (const isl of this._islandsById.values()) {
      const dist = Math.hypot(isl.x - px, isl.z - pz);
      const isInitialVisible =
        isl === startIsland ||
        (dist < isl.radius + 36 && isl.z <= pz + 10);
      if (isInitialVisible) {
        this._hydrateIsland(isl);
      } else {
        deferred.push({ id: isl.id, dist });
      }
    }
    deferred.sort((a, b) => a.dist - b.dist);
    this._hydrationQueue = deferred.map((d) => d.id);
    this._scheduleNextHydration();

    if (this.active) {
      this._registerClickables();
    }
  }

  /**
   * Desaturates and darkens 3D game stations that are filtered out, while keeping matched stations vibrant!
   */
  applyFilter(matchedIdsSet) {
    this._matchedIds = matchedIdsSet ? new Set(matchedIdsSet) : null;
    this._applyFilterToStations(this._stations);
  }

  _applyFilterToStations(stations) {
    for (const st of stations) {
      const matched = !this._matchedIds || this._matchedIds.has(st.meta.id);
      st.isFilteredOut = !matched;

      st.station.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (!mat.visible || mat.opacity === 0) continue;
          if (!mat.userData.__origSaved) {
            mat.userData.__origSaved = true;
            mat.userData.__origColor = mat.color ? mat.color.clone() : null;
            mat.userData.__origEmissive = mat.emissive ? mat.emissive.clone() : null;
            mat.userData.__origEmissiveInt = mat.emissiveIntensity ?? 0;
            mat.userData.__origMap = mat.map || null;
            mat.userData.__origEmissiveMap = mat.emissiveMap || null;
          }

          if (matched) {
            if (mat.userData.__origColor && mat.color) mat.color.copy(mat.userData.__origColor);
            if (mat.userData.__origEmissive && mat.emissive) mat.emissive.copy(mat.userData.__origEmissive);
            if ('emissiveIntensity' in mat) mat.emissiveIntensity = mat.userData.__origEmissiveInt;
            if (mat.userData.__origMap && mat.map !== mat.userData.__origMap) {
              mat.map = mat.userData.__origMap;
              mat.needsUpdate = true;
            }
            if ('emissiveMap' in mat && mat.emissiveMap !== mat.userData.__origEmissiveMap) {
              mat.emissiveMap = mat.userData.__origEmissiveMap;
              mat.needsUpdate = true;
            }
          } else {
            if (mat.userData.__origMap) {
              const gTex = getGrayscaleTexture(mat.userData.__origMap);
              if (gTex && mat.map !== gTex) {
                mat.map = gTex;
                mat.needsUpdate = true;
              }
              if (mat.color) mat.color.setRGB(0.42, 0.42, 0.42);
            } else if (mat.userData.__origColor && mat.color) {
              const oc = mat.userData.__origColor;
              const lum = (oc.r * 0.299 + oc.g * 0.587 + oc.b * 0.114) * 0.26;
              mat.color.setRGB(lum, lum, lum);
            }
            if ('emissiveMap' in mat && mat.emissiveMap) {
              mat.emissiveMap = null;
              mat.needsUpdate = true;
            }
            if (mat.emissive) mat.emissive.setHex(0x000000);
            if ('emissiveIntensity' in mat) mat.emissiveIntensity = 0;
          }
        }
      });
    }
  }

  _unregisterClickables() {
    for (const entry of this._clickables) {
      this.engine.unregisterInteractive(entry);
    }
    this._clickables = [];
  }

  _registerClickables() {
    this._unregisterClickables();

    for (const st of this._stations) {
      const entry = this.engine.registerInteractive(st.station, {
        hoverScale: 1.09,
        onClick: () => {
          this.audio.playClick();
          this.walkToStationAndSelect(st);
        }
      });
      this._clickables.push(entry);
    }

    for (const npc of this._npcs) {
      const entry = this.engine.registerInteractive(npc.mesh, {
        hoverScale: 1.08,
        onClick: () => this._interactWithNPC(npc)
      });
      this._clickables.push(entry);
    }

    const groundEntry = this.engine.registerInteractive(this.walkableGroup, {
      hoverScale: 1.0,
      cursor: 'default',
      onClick: (hit) => this._handleGroundClick(hit)
    });
    this._clickables.push(groundEntry);

    if (this.sea) {
      const seaEntry = this.engine.registerInteractive(this.sea, {
        hoverScale: 1.0,
        cursor: 'default',
        onClick: (hit) => this._handleGroundClick(hit)
      });
      this._clickables.push(seaEntry);
    }
  }

  /**
   * Freezes matrixAutoUpdate on static island platforms, rims, trees, houses, & pads
   * so Three.js skips redundant per-frame matrix multiplications for static meshes.
   */
  _freezeIslandStaticHierarchy(island) {
    if (!island || !island.group) return;
    const dynamicRoots = new Set();
    for (const item of this._animatedProps) dynamicRoots.add(item.mesh);
    for (const item of this._centerOrbs) dynamicRoots.add(item.orb);
    if (island.sign) dynamicRoots.add(island.sign);
    for (const fl of this._hanukkahFlames) dynamicRoots.add(fl);
    for (const sk of this._skeletons) dynamicRoots.add(sk);

    const isInsideDynamic = (obj) => {
      let cur = obj;
      while (cur) {
        if (dynamicRoots.has(cur)) return true;
        cur = cur.parent;
      }
      return false;
    };

    island.group.updateMatrixWorld(true);
    island.group.traverse((obj) => {
      if (obj === island.group) return;
      if (!isInsideDynamic(obj)) {
        obj.matrixAutoUpdate = false;
      }
    });
  }

  /**
   * Multi-stage Frustum + Curved-Ocean Horizon + Software Depth Occlusion Culling
   * plus distance-based shadow LOD for all islands, bridges, stations, and NPCs!
   */
  _applyOcclusionCulling() {
    const culler = this.culler;
    culler.beginFrame(this.engine.camera);

    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    const camX = this.engine.camera.position.x;
    const camZ = this.engine.camera.position.z;

    // 1. Sort islands front-to-back from camera so near islands occlude objects behind them
    const islands = Array.from(this._islandsById.values());
    islands.sort((a, b) => {
      const da = (a.x - camX) ** 2 + (a.z - camZ) ** 2;
      const db = (b.x - camX) ** 2 + (b.z - camZ) ** 2;
      return da - db;
    });

    const visibleIslandIds = new Set();
    let visIslands = 0;
    for (const isl of islands) {
      const distPlayer = Math.hypot(isl.x - px, isl.z - pz);
      const isCurrent = distPlayer < isl.radius + 14;
      const vis =
        isCurrent ||
        culler.isBoxVisible(isl.x, isl.snowGlobe ? isl.radius * 0.45 : 2.5, isl.z, isl.radius + 1.2, isl.snowGlobe ? isl.radius * 0.65 : 4.2, isl.radius + 1.2);
      isl.group.visible = vis;
      if (vis) {
        // On-demand hydration: immediately hydrate any visible island not yet hydrated by idle worker!
        if (!isl.hydrated) {
          this._hydrateIsland(isl);
        }
        visIslands += 1;
        visibleIslandIds.add(isl.id);
        // Island fine-decor LOD: keep distant islands' platform, snow-globe, & sign while culling tiny sub-props past ~50u
        if (isl.decorGroup) {
          isl.decorGroup.visible = distPlayer < isl.radius + 46;
        }
        // Shadow LOD on islands outside the directional shadow frustum (~20 units around player)
        const wantIslandShadow = distPlayer < isl.radius + 14;
        if (isl._shadowOn !== wantIslandShadow) {
          isl._shadowOn = wantIslandShadow;
          isl.group.traverse((o) => {
            if (o.isMesh && o.userData.__origCastShadow === undefined) {
              o.userData.__origCastShadow = o.castShadow;
            }
            if (o.isMesh && o.userData.__origCastShadow) {
              o.castShadow = wantIslandShadow;
            }
          });
        }
        // Rasterize the solid opaque rock/platform core of visible islands into the occlusion buffer
        if (distPlayer > isl.radius + 3.0) {
          culler.rasterizeOccluder(isl.x, -0.5, isl.z, isl.radius * 0.88, 1.55, isl.radius * 0.88);
        }
      }
    }

    // 2. Cull bridges against frustum, horizon, and occlusion buffer (2 tight half-segments for diagonal bridges) + far post/cap LOD
    let visBridges = 0;
    for (const br of this._bridges) {
      if (!br.group) continue;
      const qLen = br.halfLen * 0.5;
      const rx = Math.abs(br.ux * qLen) + br.halfWidth + 0.65;
      const rz = Math.abs(br.uz * qLen) + br.halfWidth + 0.65;
      const vis =
        culler.isBoxVisible(br.midX - br.ux * qLen, 0.4, br.midZ - br.uz * qLen, rx, 1.35, rz) ||
        culler.isBoxVisible(br.midX + br.ux * qLen, 0.4, br.midZ + br.uz * qLen, rx, 1.35, rz);
      br.group.visible = vis;
      if (vis) {
        visBridges += 1;
        if (br.detailGroup) {
          const distB = Math.hypot(br.midX - px, br.midZ - pz);
          br.detailGroup.visible = distB < 48;
        }
      }
    }

    // 3. Cull game stations + detail LOD (hide tiny multi-mesh props on far islands > 34u away, & skip far shadows!)
    let visStations = 0;
    for (const st of this._stations) {
      if (!visibleIslandIds.has(st.islandId)) {
        st.station.visible = false;
        continue;
      }
      const distP = Math.hypot(st.wx - px, st.wz - pz);
      const vis = distP < 16 || culler.isBoxVisible(st.wx, 1.6, st.wz, 1.6, 1.8, 1.6);
      st.station.visible = vis;
      if (vis) {
        visStations += 1;
        if (st.prop) st.prop.visible = distP < 34;
        // Shadow LOD: only cast shadows within the active directional shadow frustum (~20 units)
        const wantShadow = distP < 20;
        if (st._shadowOn !== wantShadow) {
          st._shadowOn = wantShadow;
          st.station.traverse((o) => {
            if (o.isMesh && o.userData.__origCastShadow === undefined) {
              o.userData.__origCastShadow = o.castShadow;
            }
            if (o.isMesh && o.userData.__origCastShadow) {
              o.castShadow = wantShadow;
            }
          });
        }
      }
    }

    // 4. Cull NPCs + shadow LOD
    let visNPCs = 0;
    for (const npc of this._npcs) {
      if (!visibleIslandIds.has(npc.islandId)) {
        npc.mesh.visible = false;
        continue;
      }
      const distP = Math.hypot(npc.x - px, npc.z - pz);
      const vis = distP < 18 || culler.isBoxVisible(npc.x, 1.1, npc.z, 0.9, 1.2, 0.9);
      npc.mesh.visible = vis;
      if (vis) {
        visNPCs += 1;
        const wantShadow = distP < 20;
        if (npc._shadowOn !== wantShadow) {
          npc._shadowOn = wantShadow;
          npc.mesh.traverse((o) => {
            if (o.isMesh && o.userData.__origCastShadow === undefined) {
              o.userData.__origCastShadow = o.castShadow;
            }
            if (o.isMesh && o.userData.__origCastShadow) {
              o.castShadow = wantShadow;
            }
          });
        }
      }
    }

    // 5. Cull Appa when Republic City is culled + shadow LOD
    if (this._bison) {
      const bisonVis = visibleIslandIds.has('avatar');
      this._bison.visible = bisonVis;
      if (bisonVis) {
        const dBison = Math.hypot(this._bison.position.x - px, this._bison.position.z - pz);
        const wantShadow = dBison < 26;
        if (this._bison._shadowOn !== wantShadow) {
          this._bison._shadowOn = wantShadow;
          this._bison.traverse((o) => {
            if (o.isMesh && o.userData.__origCastShadow === undefined) {
              o.userData.__origCastShadow = o.castShadow;
            }
            if (o.isMesh && o.userData.__origCastShadow) {
              o.castShadow = wantShadow;
            }
          });
        }
      }
    }

    this._cullStats.visibleIslands = visIslands;
    this._cullStats.totalIslands = islands.length;
    this._cullStats.visibleBridges = visBridges;
    this._cullStats.totalBridges = this._bridges.length;
    this._cullStats.visibleStations = visStations;
    this._cullStats.totalStations = this._stations.length;
    this._cullStats.visibleNPCs = visNPCs;
    this._cullStats.totalNPCs = this._npcs.length;
  }

  getCullingStats() {
    return {
      ...this._cullStats,
      ...this.culler.stats
    };
  }

  _interactWithNPC(npc) {
    if (!npc) return;
    npc.hopVel = 6.2;
    npc.waitTimer = 2.6;
    npc.facing = Math.atan2(this.playerPos.x - npc.x, this.playerPos.z - npc.z);
    this.audio.playHolidayChime();
    this.audio.speak(npc.greeting, { interrupt: true });
    if (this.onNpcGreet) {
      this.onNpcGreet({ name: npc.name, emoji: npc.emoji, greeting: npc.greeting });
    }
  }

  _updateNPCs(dt, elapsed) {
    for (const npc of this._npcs) {
      const distPlayer = Math.hypot(this.playerPos.x - npc.x, this.playerPos.z - npc.z);
      // Skip far-away NPCs (> 65 units) for buttery performance
      if (distPlayer > 68) continue;

      let walking = false;
      if (distPlayer < 4.2) {
        // Pause & face the player warmly when nearby!
        const wantFace = Math.atan2(this.playerPos.x - npc.x, this.playerPos.z - npc.z);
        const diff = Math.atan2(Math.sin(wantFace - npc.facing), Math.cos(wantFace - npc.facing));
        npc.facing += diff * Math.min(1, dt * 6);
      } else if (npc.waitTimer > 0) {
        npc.waitTimer -= dt;
        if (npc.waitTimer <= 0) {
          const a = Math.random() * Math.PI * 2;
          const rad = 1.6 + Math.random() * Math.max(1.2, npc.roamR - 1.6);
          npc.targetX = npc.homeX + Math.cos(a) * rad;
          npc.targetZ = npc.homeZ + Math.sin(a) * rad;
        }
      } else {
        const dx = npc.targetX - npc.x;
        const dz = npc.targetZ - npc.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
          npc.waitTimer = 1.4 + Math.random() * 2.5;
        } else {
          const spd = 2.35;
          npc.x += (dx / dist) * spd * dt;
          npc.z += (dz / dist) * spd * dt;
          const wantFace = Math.atan2(dx, dz);
          const diff = Math.atan2(Math.sin(wantFace - npc.facing), Math.cos(wantFace - npc.facing));
          npc.facing += diff * Math.min(1, dt * 6);
          npc.walkTime += dt * 8.5;
          walking = true;
        }
      }

      if (npc.hopY > 0 || npc.hopVel > 0) {
        npc.hopY += npc.hopVel * dt;
        npc.hopVel -= 20 * dt;
        if (npc.hopY <= 0) {
          npc.hopY = 0;
          npc.hopVel = 0;
        }
      }

      const baseY = npc.floating ? 0.55 + Math.sin(elapsed * 2.4 + npc.homeX) * 0.16 : 0.08;
      npc.mesh.position.set(npc.x, baseY + npc.hopY, npc.z);
      npc.mesh.rotation.y = npc.facing;

      const ud = npc.mesh.userData;
      if (ud && ud.leftLeg && ud.rightLeg) {
        const sw = walking ? Math.sin(npc.walkTime) * 0.5 : 0;
        ud.leftLeg.rotation.x = sw;
        ud.rightLeg.rotation.x = -sw;
        if (ud.leftArm && ud.rightArm) {
          ud.leftArm.rotation.x = -sw * 0.7;
          ud.rightArm.rotation.x = sw * 0.7;
        }
      }
    }
  }

  _findBridgeAt(x, z) {
    for (const br of this._bridges) {
      const rx = x - br.midX;
      const rz = z - br.midZ;
      const along = rx * br.ux + rz * br.uz;
      const perp = Math.abs(rx * -br.uz + rz * br.ux);
      if (Math.abs(along) <= br.halfLen && perp <= br.halfWidth) {
        return br;
      }
    }
    return null;
  }

  _handleGroundClick(hit) {
    if (!hit || !hit.point) return;
    let tx = hit.point.x;
    let tz = hit.point.z;

    this.autoLaunchGameId = null;

    const targetIsland = this._findIslandAt(tx, tz);
    if (targetIsland) {
      const dx = tx - targetIsland.x;
      const dz = tz - targetIsland.z;
      const d = Math.hypot(dx, dz);
      const maxR = Math.max(0.5, targetIsland.radius - 0.85);
      if (d > maxR) {
        tx = targetIsland.x + (dx / d) * maxR;
        tz = targetIsland.z + (dz / d) * maxR;
      }
      this.autoWalkQueue = this._buildPathTo(targetIsland.id, tx, tz);
      return;
    }

    const targetBridge = this._findBridgeAt(tx, tz);
    if (targetBridge) {
      const startIsland = this._findClosestIsland(this.playerPos.x, this.playerPos.z);
      if (startIsland && (startIsland.id === targetBridge.a || startIsland.id === targetBridge.b)) {
        this.autoWalkQueue = [{ x: tx, z: tz }];
      } else {
        const ia = this._islandsById.get(targetBridge.a);
        const ib = this._islandsById.get(targetBridge.b);
        const da = ia ? Math.hypot(tx - ia.x, tz - ia.z) : Infinity;
        const db = ib ? Math.hypot(tx - ib.x, tz - ib.z) : Infinity;
        const entryId = da <= db ? targetBridge.a : targetBridge.b;
        this.autoWalkQueue = this._buildPathTo(entryId, tx, tz);
      }
      return;
    }

    // Clicked over water outside islands/bridges: walk to the nearest island edge toward the click
    const closest = this._findClosestIsland(tx, tz);
    if (closest) {
      const dx = tx - closest.x;
      const dz = tz - closest.z;
      const d = Math.max(0.01, Math.hypot(dx, dz));
      const maxR = Math.max(0.5, closest.radius - 0.85);
      const cx = closest.x + (dx / d) * maxR;
      const cz = closest.z + (dz / d) * maxR;
      this.autoWalkQueue = this._buildPathTo(closest.id, cx, cz);
    }
  }

  _findIslandAt(x, z) {
    let best = null;
    let bestDist = Infinity;
    for (const island of this._islandsById.values()) {
      const d = Math.hypot(x - island.x, z - island.z);
      if (d <= island.radius && d < bestDist) {
        best = island;
        bestDist = d;
      }
    }
    return best;
  }

  _findClosestIsland(x, z) {
    let best = null;
    let bestDist = Infinity;
    for (const island of this._islandsById.values()) {
      const d = Math.hypot(x - island.x, z - island.z);
      if (d < bestDist) {
        best = island;
        bestDist = d;
      }
    }
    return best;
  }

  _buildPathTo(targetIslandId, targetX, targetZ) {
    const startIsland = this._findClosestIsland(this.playerPos.x, this.playerPos.z);
    if (!startIsland || !targetIslandId || startIsland.id === targetIslandId) {
      return [{ x: targetX, z: targetZ }];
    }

    const queue = [[startIsland.id]];
    const visited = new Set([startIsland.id]);
    let foundPath = null;

    while (queue.length > 0) {
      const path = queue.shift();
      const curr = path[path.length - 1];
      if (curr === targetIslandId) {
        foundPath = path;
        break;
      }
      for (const br of this._bridges) {
        const next = br.a === curr ? br.b : br.b === curr ? br.a : null;
        if (next && !visited.has(next)) {
          visited.add(next);
          queue.push([...path, next]);
        }
      }
    }

    if (!foundPath || foundPath.length < 2) {
      return [{ x: targetX, z: targetZ }];
    }

    const waypoints = [];
    for (let i = 0; i < foundPath.length - 1; i++) {
      const u = foundPath[i];
      const v = foundPath[i + 1];
      const br = this._bridges.find((b) => (b.a === u && b.b === v) || (b.a === v && b.b === u));
      const iv = this._islandsById.get(v);
      if (br) {
        waypoints.push({ x: br.midX, z: br.midZ });
      }
      if (i < foundPath.length - 2 && iv) {
        waypoints.push({ x: iv.x, z: iv.z });
      }
    }
    waypoints.push({ x: targetX, z: targetZ });
    return waypoints;
  }

  walkToStationAndSelect(st) {
    if (this.registry && this.registry.prefetch) {
      this.registry.prefetch(st.meta.id);
    }
    const island = this._islandsById.get(st.islandId);
    if (island && !island.hydrated) this._hydrateIsland(island);
    const dx = island.x - st.wx;
    const dz = island.z - st.wz;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    const ax = st.wx + (dx / len) * 1.45;
    const az = st.wz + (dz / len) * 1.45;

    this.autoLaunchGameId = st.meta.id;
    this.autoWalkQueue = this._buildPathTo(st.islandId, ax, az);
  }

  walkToIsland(islandId) {
    const island = this._islandsById.get(islandId);
    if (!island) return;
    if (!island.hydrated) this._hydrateIsland(island);
    this.autoLaunchGameId = null;
    this.autoWalkQueue = this._buildPathTo(islandId, island.x, island.z + 1.4);
  }

  nudgeToward(dx, dz) {
    this.autoLaunchGameId = null;
    for (const frac of [1, 0.7, 0.45, 0.2]) {
      const nx = this.playerPos.x + dx * frac;
      const nz = this.playerPos.z + dz * frac;
      if (this._isWalkable(nx, nz)) {
        this.autoWalkQueue = [{ x: nx, z: nz }];
        return;
      }
    }
  }

  jump() {
    if (this.playerPos.y <= 0.03) {
      this.playerVelY = 9.0;
      this.audio.playClick();
    }
  }

  _isWalkable(x, z) {
    for (const island of this._islandsById.values()) {
      if (Math.hypot(x - island.x, z - island.z) <= island.radius - 0.5) {
        return true;
      }
    }
    for (const br of this._bridges) {
      const dx = x - br.midX;
      const dz = z - br.midZ;
      const along = dx * br.ux + dz * br.uz;
      const perp = Math.abs(-dx * br.uz + dz * br.ux);
      if (Math.abs(along) <= br.halfLen && perp <= br.halfWidth) {
        return true;
      }
    }
    return false;
  }

  _computeBlendedAtmosphere(px, pz) {
    let bestIsland = null;
    let bestDist = Infinity;
    const weights = [];

    for (const isl of this._islandsById.values()) {
      const dist = Math.hypot(px - isl.x, pz - isl.z);
      const edgeDist = Math.max(0, dist - isl.radius);
      if (dist < bestDist) {
        bestDist = dist;
        bestIsland = isl;
      }
      if (edgeDist === 0) {
        return {
          primaryId: isl.id,
          weights: [{ id: isl.id, weight: 1 }]
        };
      }
      const w = 1 / Math.pow(edgeDist + 0.65, 2.2);
      weights.push({ id: isl.id, weight: w });
    }

    const total = weights.reduce((s, item) => s + item.weight, 0) || 1;
    const norm = weights.map((item) => ({ id: item.id, weight: item.weight / total }));
    return {
      primaryId: bestIsland ? bestIsland.id : 'center',
      weights: norm
    };
  }

  _updateAtmosphere(immediate = false) {
    const { primaryId, weights } = this._computeBlendedAtmosphere(this.playerPos.x, this.playerPos.z);
    const atmoKey = `${primaryId}:${weights.map((w) => `${w.id}=${w.weight.toFixed(2)}`).join(',')}`;
    if (!immediate && atmoKey === this._lastAtmoKey) {
      if (this.seaUniforms && this.engine._envCurrent && this.engine._envDirty) {
        this.seaUniforms.uSeaColor.value.copy(this.engine._envCurrent.seaColor);
        this.seaUniforms.uSeaEmissive.value.copy(this.engine._envCurrent.seaEmissive);
        this.seaUniforms.uFogColor.value.copy(this.engine._envCurrent.fogColor);
        this.seaUniforms.uSunColor.value.copy(this.engine._envCurrent.sunColor);
      }
      return;
    }
    this._lastAtmoKey = atmoKey;
    this.currentIslandId = primaryId;
    this._lastAtmoWeights = weights;
    const blended = blendAtmospheres(weights);
    this.engine.setEnvironmentTheme(blended, { immediate });

    const domAtmo = ISLAND_ATMOSPHERES[primaryId] || ISLAND_ATMOSPHERES.center;
    const domWeight = weights.find((w) => w.id === primaryId)?.weight ?? 1;
    if (domAtmo.weather && domAtmo.weather !== 'none') {
      const baseOpacity = primaryId === 'christmas' ? 0.65 : primaryId === 'police' ? 0.55 : 0.35;
      this.engine.setWeather(domAtmo.weather, baseOpacity * Math.max(0.35, domWeight), { immediate });
    } else {
      this.engine.setWeather('none', 0, { immediate });
    }
    if (this.audio && this.audio.setAmbientTheme) {
      this.audio.setAmbientTheme(primaryId);
    }

    if (this.seaUniforms && this.engine._envCurrent) {
      this.seaUniforms.uSeaColor.value.copy(this.engine._envCurrent.seaColor);
      this.seaUniforms.uSeaEmissive.value.copy(this.engine._envCurrent.seaEmissive);
      this.seaUniforms.uFogColor.value.copy(this.engine._envCurrent.fogColor);
      this.seaUniforms.uSunColor.value.copy(this.engine._envCurrent.sunColor);
    }
  }

  getCurrentAtmosphere() {
    return {
      islandId: this.currentIslandId,
      weights: this._lastAtmoWeights || [],
      ...this.engine.getEnvironmentSnapshot()
    };
  }

  enter() {
    this.active = true;
    this.autoWalkQueue = [];
    this.autoLaunchGameId = null;
    this.engine.scene.add(this.group);
    WORLD_CURVE_UNIFORMS.uCurveFocus.value.set(this.playerPos.x, 0, this.playerPos.z);
    WORLD_CURVE_UNIFORMS.uCurveStrength.value = this.engine.worldCurveEnabled ? 1.0 : 0.0;
    this._updateAtmosphere(true);

    const camPos = new THREE.Vector3(this.playerPos.x, 10.6, this.playerPos.z + 15.2);
    const camLook = new THREE.Vector3(this.playerPos.x, 0.85, this.playerPos.z - 3.2);
    this.engine.setCameraView(camPos, camLook, true);

    this._registerClickables();
    this._bindHoldMoveEvents();

    if (this._unsubKeyDown) this._unsubKeyDown();
    this._unsubKeyDown = this.engine.onKeyDown((code, ev) => {
      if (!this.active) return;
      if (code === 'Space' && this.playerPos.y <= 0.03) {
        if (ev) ev.preventDefault();
        this.playerVelY = 9.0;
        this.audio.playClick();
      } else if (code === 'KeyE' || code === 'Enter' || code === 'NumpadEnter') {
        if (this.nearbyStation) {
          if (ev) ev.preventDefault();
          this.audio.playClick();
          this.onLaunchGame(this.nearbyStation.meta.id);
        }
      }
    });
  }

  exit() {
    this.saveLastPosition(true);
    this.active = false;
    this.autoWalkQueue = [];
    this.autoLaunchGameId = null;
    WORLD_CURVE_UNIFORMS.uCurveStrength.value = 0.0;
    if (this._unsubKeyDown) {
      this._unsubKeyDown();
      this._unsubKeyDown = null;
    }
    this._unregisterClickables();
    this._unbindHoldMoveEvents();
    this.engine.setWeather('none', 0, { immediate: true });
    this.engine.scene.remove(this.group);
    if (this.onNearbyChange) this.onNearbyChange(null);
  }

  update(dt, elapsed) {
    if (!this.active) return;

    const up = this.engine.isKeyDown('KeyW') || this.engine.isKeyDown('ArrowUp');
    const down = this.engine.isKeyDown('KeyS') || this.engine.isKeyDown('ArrowDown');
    const left = this.engine.isKeyDown('KeyA') || this.engine.isKeyDown('ArrowLeft');
    const right = this.engine.isKeyDown('KeyD') || this.engine.isKeyDown('ArrowRight');

    let mx = (right ? 1 : 0) - (left ? 1 : 0);
    let mz = (down ? 1 : 0) - (up ? 1 : 0);
    if (mx === 0 && mz === 0 && this.engine.virtualStick) {
      const sx = this.engine.virtualStick.x;
      const sz = this.engine.virtualStick.z;
      if (Math.hypot(sx, sz) > 0.12) {
        mx = sx;
        mz = sz;
      }
    }

    // Hold Mouse 1 (or hold finger on canvas) to continuously move in the pointer's direction!
    if (mx === 0 && mz === 0 && this._holdPointerActive) {
      this._holdElapsed += dt;
      if (this._holdElapsed >= 0.14) {
        this._projExplorer.set(this.playerPos.x, 0.85, this.playerPos.z).project(this.engine.camera);
        const dx = this._holdNdcX - this._projExplorer.x;
        const dy = this._holdNdcY - this._projExplorer.y;
        const ndcDist = Math.hypot(dx, dy);
        if (ndcDist > 0.045) {
          mx = dx / ndcDist;
          mz = -dy / ndcDist;
        }
      }
    }
    let moving = false;
    let speed = 13.4;

    if (mx !== 0 || mz !== 0) {
      this.autoWalkQueue = [];
      this.autoLaunchGameId = null;
      const len = Math.hypot(mx, mz);
      if (len > 1) {
        mx /= len;
        mz /= len;
      }
      moving = true;
    } else if (this.autoWalkQueue.length > 0) {
      const target = this.autoWalkQueue[0];
      const dx = target.x - this.playerPos.x;
      const dz = target.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      const stopDist = this.autoWalkQueue.length === 1 && !this.autoLaunchGameId ? 0.3 : 0.65;
      if (dist < stopDist) {
        this.autoWalkQueue.shift();
        if (this.autoWalkQueue.length === 0 && this.autoLaunchGameId) {
          const gid = this.autoLaunchGameId;
          this.autoLaunchGameId = null;
          this.onLaunchGame(gid);
          return;
        }
      } else {
        mx = dx / dist;
        mz = dz / dist;
        moving = true;
        speed = 16.8;
      }
    }

    if (moving) {
      const nx = this.playerPos.x + mx * speed * dt;
      const nz = this.playerPos.z + mz * speed * dt;
      if (this._isWalkable(nx, nz)) {
        this.playerPos.x = nx;
        this.playerPos.z = nz;
      } else if (this._isWalkable(nx, this.playerPos.z)) {
        this.playerPos.x = nx;
      } else if (this._isWalkable(this.playerPos.x, nz)) {
        this.playerPos.z = nz;
      }
      this.playerFacing = Math.atan2(mx, mz);
      this.walkTime += dt * 13;
      this.saveLastPosition(false);
    } else if (Math.hypot(this.playerPos.x - this._lastSavedX, this.playerPos.z - this._lastSavedZ) >= 0.35) {
      this.saveLastPosition(true);
    }

    if (this.playerPos.y > 0 || this.playerVelY > 0) {
      this.playerPos.y += this.playerVelY * dt;
      this.playerVelY -= 24 * dt;
      if (this.playerPos.y <= 0) {
        this.playerPos.y = 0;
        this.playerVelY = 0;
      }
    }

    this.explorer.position.set(this.playerPos.x, 0.08, this.playerPos.z);
    const { rig, leftLeg, rightLeg, leftArm, rightArm, shadow } = this.explorer.userData;
    rig.position.y = this.playerPos.y;
    rig.rotation.y = this.playerFacing;

    const swing = moving && this.playerPos.y < 0.1 ? Math.sin(this.walkTime) * 0.65 : 0;
    leftLeg.rotation.x = swing;
    rightLeg.rotation.x = -swing;
    leftArm.rotation.x = -swing * 0.8;
    rightArm.rotation.x = swing * 0.8;

    const shadowScale = Math.max(0.45, 1 - this.playerPos.y * 0.18);
    shadow.scale.setScalar(shadowScale);

    this._camPos.set(this.playerPos.x, 10.6, this.playerPos.z + 15.2);
    this._camLook.set(this.playerPos.x, 0.85, this.playerPos.z - 3.2);
    this.engine.setCameraView(this._camPos, this._camLook);

    // Keep Animal Crossing rolling-horizon focus & tessellated ocean centered smoothly on the explorer
    WORLD_CURVE_UNIFORMS.uCurveFocus.value.set(this.playerPos.x, 0, this.playerPos.z);
    WORLD_CURVE_UNIFORMS.uCurveStrength.value = this.engine.worldCurveEnabled ? 1.0 : 0.0;
    if (this.sea) {
      const snap = 260 / 64;
      this.sea.position.x = Math.round(this.playerPos.x / snap) * snap;
      this.sea.position.z = Math.round(this.playerPos.z / snap) * snap;
    }

    if (this.seaUniforms) {
      this.seaUniforms.uTime.value = elapsed;
    }

    this._updateAtmosphere(false);
    // Distance-cull island weather emitters (keep wide enough to see snow swirling inside nearby snow globes!)
    for (const iw of this._islandWeather) {
      const d = Math.hypot(this.playerPos.x - iw.x, this.playerPos.z - iw.z);
      const near = d < 54;
      iw.emitter.points.visible = near;
      if (near) {
        iw.emitter.update(dt, elapsed);
      }
    }

    // Smoothly fade snow-globe glass domes away as you approach & enter Christmas or Hanukkah Island!
    for (const globe of this._snowGlobes) {
      const dPlayer = Math.hypot(this.playerPos.x - globe.x, this.playerPos.z - globe.z);
      const enterDist = globe.radius + 2.4;
      const fullOutDist = globe.radius + 10.5;
      const rawT = THREE.MathUtils.clamp((dPlayer - enterDist) / (fullOutDist - enterDist), 0, 1);
      const targetFade = rawT * rawT * (3 - 2 * rawT); // smoothstep
      globe.currentFade += (targetFade - globe.currentFade) * (1 - Math.exp(-8.5 * dt));
      globe.uniforms.uFade.value = globe.currentFade;
      globe.uniforms.uTime.value = elapsed;
      globe.dome.visible = globe.currentFade > 0.015;
    }

    // Gentle candle flicker on Hanukkah Island's centerpiece Menorah
    for (let i = 0; i < this._hanukkahFlames.length; i++) {
      const fl = this._hanukkahFlames[i];
      if (fl && fl.visible) {
        fl.scale.set(1, 1 + Math.sin(elapsed * 8 + i * 1.4) * 0.12, 1);
      }
    }

    let closest = null;
    let closestDist = 2.75;
    for (const st of this._stations) {
      const d = Math.hypot(this.playerPos.x - st.wx, this.playerPos.z - st.wz);
      if (d < closestDist) {
        closest = st;
        closestDist = d;
      }
    }

    if (closest !== this.nearbyStation) {
      this.nearbyStation = closest;
      if (this.onNearbyChange) {
        this.onNearbyChange(closest ? closest.meta : null);
      }
    }

    if (closest) {
      this.targetRing.visible = true;
      this.targetRing.position.set(closest.wx, 0.14, closest.wz);
      this.targetRing.scale.setScalar(1 + Math.sin(elapsed * 6) * 0.08);
    } else {
      this.targetRing.visible = false;
    }

    for (const item of this._animatedProps) {
      if (!item.mesh.parent?.visible || !item.mesh.parent?.parent?.visible) continue;
      item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.2) * item.bobAmp;
      item.mesh.rotation.y = elapsed * item.spinSpeed;
    }

    const centerIsl = this._islandsById.get('center');
    if (centerIsl?.group.visible && centerIsl?.decorGroup?.visible) {
      for (const item of this._centerOrbs) {
        const a = elapsed * 0.9 + item.angleOffset;
        item.orb.position.set(Math.cos(a) * 1.6, 1.55 + Math.sin(elapsed * 2 + a) * 0.2, Math.sin(a) * 1.6);
        item.orb.rotation.y = elapsed * 1.5;
      }
    }

    if (this._bison && this._bison.visible) {
      const avatarIsland = this._islandsById.get('avatar');
      const ax = avatarIsland ? avatarIsland.x : -32;
      const az = avatarIsland ? avatarIsland.z : 22;
      const orbitR = avatarIsland ? avatarIsland.radius * 0.58 : 6.4;
      const a = elapsed * 0.35;
      this._bison.position.set(ax + Math.cos(a) * orbitR, 5.4 + Math.sin(elapsed * 1.8) * 0.35, az + Math.sin(a) * orbitR);
      // Appa's head faces local +X; tangent of (cos a, sin a) is (-sin a, +cos a) -> rotation.y = -a - PI/2!
      this._bison.rotation.y = -a - Math.PI / 2;
      this._bison.rotation.x = Math.sin(elapsed * 1.8) * 0.06;
    }

    this._updateNPCs(dt, elapsed);

    for (const sk of this._skeletons) {
      if (!sk.parent?.visible) continue;
      if (sk.userData.leftArm && sk.userData.rightArm) {
        sk.userData.leftArm.rotation.z = 0.55 + Math.sin(elapsed * 2.8) * 0.32;
        sk.userData.rightArm.rotation.z = -0.55 - Math.sin(elapsed * 2.8) * 0.32;
      }
    }

    for (const c of this._cruisers) {
      if (!c.parent?.visible) continue;
      const redOn = Math.sin(elapsed * 4.5) > 0;
      if (c.userData.redLight && c.userData.blueLight) {
        c.userData.redLight.emissiveIntensity = redOn ? 1.5 : 0.2;
        c.userData.blueLight.emissiveIntensity = redOn ? 0.2 : 1.5;
      }
    }

    // Run multi-stage Frustum + Curved-Horizon + Software Occlusion Culling every frame!
    this._applyOcclusionCulling();

    for (const island of this._islandsById.values()) {
      if (island.group.visible && island.sign) {
        island.sign.lookAt(this.engine.camera.position);
      }
    }

    this._stations.forEach((st, idx) => {
      if (!st.station.visible) return;
      if (!st.isFilteredOut) {
        st.sign.position.y = 2.65 + Math.sin(elapsed * 2 + idx) * 0.08;
      }
      st.sign.lookAt(this.engine.camera.position);
    });
  }
}
