import * as THREE from 'three';
import { MeshFactory } from './MeshFactory.js';
import { ISLAND_ATMOSPHERES, WeatherEmitter, blendAtmospheres } from './Atmospheres.js';
import { getBridgeDeckTexture, getStationPadTexture } from './SurfaceTextures.js';
import {
  WORLD_CURVE_UNIFORMS,
  WORLD_CURVE_GLSL_DECL,
  applyWorldCurveToObject
} from './WorldCurve.js';
import { OcclusionCuller } from './OcclusionCuller.js';

import { ISLAND_DEFS, BRIDGE_DEFS, STATION_ARCS, BRIDGE_PALETTES, assignIslandId } from './hub/IslandConfigs.js';
import { addIslandDecor, addSnowGlobe } from './hub/IslandDecor.js';
import { spawnIslandNPCs } from './hub/IslandNPCs.js';
import { buildPropForGame } from './hub/StationProps.js';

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
    this._toodles = null;
    this._arcadeOrbiters = [];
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
      bridgeCap: new THREE.SphereGeometry(0.17, 10, 8),
      stationPad: new THREE.CylinderGeometry(1.32, 1.5, 0.26, 24),
      stationHit: new THREE.CylinderGeometry(1.5, 1.5, 3.0, 10),
      npcHit: new THREE.CylinderGeometry(0.95, 0.95, 2.2, 10),
      stripeSmall: new THREE.BoxGeometry(3.1, 0.04, 0.35),
      stripeRainbow: new THREE.BoxGeometry(3.0, 0.045, 0.55),
      islandUnderside: new THREE.ConeGeometry(0.95, 2.6, 14),
      islandRing: new THREE.RingGeometry(0.885, 0.945, 48),
      islandFoam: new THREE.RingGeometry(1.02, 1.34, 48)
    };
    this._stationPadTex = getStationPadTexture();
    this._foamUniforms = {
      uTime: { value: 0 },
      uFoamColor: { value: new THREE.Color(0xe0f2fe) },
      uCurveFocus: WORLD_CURVE_UNIFORMS.uCurveFocus,
      uCurveStrength: WORLD_CURVE_UNIFORMS.uCurveStrength
    };
    this._foamMat = new THREE.ShaderMaterial({
      uniforms: this._foamUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        ${WORLD_CURVE_GLSL_DECL}
        varying vec2 vLocalPos;
        void main() {
          vLocalPos = position.xy;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          wp.y -= calcWorldCurveDrop(wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uFoamColor;
        varying vec2 vLocalPos;
        void main() {
          float r = length(vLocalPos);
          float t = clamp((r - 1.02) / 0.32, 0.0, 1.0);
          float ang = atan(vLocalPos.y, vLocalPos.x);
          float wobble = sin(ang * 12.0 + uTime * 1.4) * 0.055 + cos(ang * 19.0 - uTime * 1.8) * 0.035;
          float wave1 = sin((t + wobble) * 14.0 - uTime * 2.5) * 0.5 + 0.5;
          float innerCrest = smoothstep(0.34, 0.0, t + wobble * 0.45);
          float rippleRing = smoothstep(0.64, 0.94, wave1) * (1.0 - t) * smoothstep(0.0, 0.16, t);
          float alpha = clamp((innerCrest * 0.62 + rippleRing * 0.45) * (1.0 - smoothstep(0.72, 1.0, t)), 0.0, 0.74);
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(uFoamColor, alpha);
        }
      `
    });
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

    // Animated stylized sparkling ocean shader (caustic wave lattice + Fresnel sky reflection + solar glint)
    this.seaUniforms = {
      uSeaColor: { value: new THREE.Color(0x0f172a) },
      uSeaEmissive: { value: new THREE.Color(0x1e1b4b) },
      uFogColor: { value: new THREE.Color(0x251d59) },
      uSkyHorizon: { value: new THREE.Color(0x2e236c) },
      uSunColor: { value: new THREE.Color(0xfef08a) },
      uQuality: { value: engine.getShaderQualityLevel ? engine.getShaderQualityLevel() : 1.0 },
      uTime: { value: 0 },
      uCurveFocus: WORLD_CURVE_UNIFORMS.uCurveFocus,
      uCurveStrength: WORLD_CURVE_UNIFORMS.uCurveStrength
    };
    if (engine.onQualityChange) {
      engine.onQualityChange(() => {
        this.seaUniforms.uQuality.value = engine.getShaderQualityLevel ? engine.getShaderQualityLevel() : 1.0;
      });
    }
    this.seaMat = new THREE.ShaderMaterial({
      uniforms: this.seaUniforms,
      vertexShader: `
        ${WORLD_CURVE_GLSL_DECL}
        varying vec3 vWorldPos;
        varying vec3 vCurvedPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          wp.y -= calcWorldCurveDrop(wp.xyz);
          vCurvedPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uSeaColor;
        uniform vec3 uSeaEmissive;
        uniform vec3 uFogColor;
        uniform vec3 uSkyHorizon;
        uniform vec3 uSunColor;
        uniform float uQuality;
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec3 vCurvedPos;

        void main() {
          vec2 p = vWorldPos.xz;
          float t = uTime;

          // Multi-directional stylized ocean swells
          float s1 = sin(p.x * 0.22 + p.y * 0.14 + t * 0.72);
          float s2 = cos(p.x * 0.15 - p.y * 0.24 - t * 0.58);
          float swell = (s1 + s2) * 0.25 + 0.5;

          // Deep-to-shallow rich marine color blend
          vec3 deepCol = uSeaColor * 0.78;
          vec3 midCol = mix(uSeaColor, uSeaEmissive * 1.35 + vec3(0.03, 0.09, 0.14), 0.58);
          vec3 base = mix(deepCol, midCol, swell);

          // Delicate stylized Wind-Waker / crystal ocean caustic lattice (fast dual interference)
          if (uQuality > 0.2) {
            vec2 q1 = p * 0.62 + vec2(t * 0.26, -t * 0.2);
            vec2 q2 = p * 0.54 + vec2(-t * 0.22, t * 0.28);
            float c1 = abs(sin(q1.x + sin(q1.y * 1.15)) + cos(q1.y + cos(q1.x * 1.1)));
            float c2 = abs(sin(q2.x - cos(q2.y * 1.25)) + cos(q2.y + sin(q2.x * 1.15)));
            float caustic = smoothstep(0.28, 0.03, min(c1, c2));
            float nearFade = exp(-length(p - cameraPosition.xz) * 0.019);
            vec3 causticCol = mix(uSkyHorizon, vec3(0.84, 0.97, 1.0), 0.45);
            base += causticCol * caustic * (0.1 + 0.07 * uQuality) * nearFade;
          }

          // Grazing-angle Fresnel sky reflection + subtle sparkling wave crests
          vec3 V = normalize(cameraPosition - vCurvedPos);
          float fresnel = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0);
          base = mix(base, mix(uSkyHorizon, uFogColor, 0.35), fresnel * 0.46);

          float glintA = sin(p.x * 0.92 + p.y * 0.44 + t * 1.35) * cos(p.y * 0.88 - p.x * 0.35 - t * 1.1);
          float sparkle = pow(clamp(glintA, 0.0, 1.0), 14.0);
          float crest = smoothstep(0.84, 0.98, swell) * 0.14;
          base += mix(uSunColor, vec3(1.0), 0.45) * (sparkle * 0.26 + crest * 0.16);

          // Seamless radial distance blend into sky horizon fog (hides outer ocean edge cleanly!)
          float dist = length(vWorldPos.xz - cameraPosition.xz);
          float fogFactor = 1.0 - exp(-pow(dist * 0.0112, 2.0));
          float edgeFade = smoothstep(95.0, 148.0, dist);
          vec3 finalCol = mix(base, uFogColor, clamp(max(fogFactor, edgeFade), 0.0, 0.98));

          gl_FragColor = vec4(finalCol, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    // Tessellated ocean plane so the water bends smoothly over the Animal Crossing curved horizon!
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(320, 320, 72, 72), this.seaMat);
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
    return assignIslandId(meta);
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
    this._toodles = null;
    this._arcadeOrbiters = [];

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
      } else if (def.id === 'legoland') {
        const minZ = Math.max(54, 22 * verticalScale + radii.spooky + radii.legoland + 10.5);
        x = -Math.max(35, radii.george + radii.legoland + 13.0);
        z = Math.min(z, -minZ);
      } else if (def.id === 'mickey') {
        const minZ = Math.max(54, 22 * verticalScale + radii.police + radii.mickey + 10.5);
        x = Math.max(35, radii.george + radii.mickey + 13.0);
        z = Math.min(z, -minZ);
      } else if (def.id === 'arcade') {
        const minNorth = Math.max(78, 43 + radii.george + radii.arcade + 10.5);
        x = 0;
        z = Math.min(z, -minNorth);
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
        rimColor: def.rimColor,
        themeStyle: def.id
      });
      island.group.add(platform);

      // Tapered floating-island underside (shared pooled geometry scaled per island!)
      const underside = new THREE.Mesh(
        this._sharedGeos.islandUnderside,
        new THREE.MeshStandardMaterial({
          color: def.rimColor,
          roughness: 0.78,
          metalness: 0.1,
          flatShading: true
        })
      );
      underside.scale.set(island.radius, 1, island.radius);
      underside.rotation.x = Math.PI;
      underside.position.y = -1.95;
      island.group.add(underside);

      const ring = new THREE.Mesh(
        this._sharedGeos.islandRing,
        new THREE.MeshBasicMaterial({
          color: def.accent,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.52
        })
      );
      ring.scale.set(island.radius, island.radius, 1);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.11;
      island.group.add(ring);

      // Animated frothy shoreline seafoam ring around the waterline of every island!
      const foam = new THREE.Mesh(this._sharedGeos.islandFoam, this._foamMat);
      foam.scale.set(island.radius, island.radius, 1);
      foam.rotation.x = -Math.PI / 2;
      foam.position.y = -0.57;
      foam.raycast = () => {};
      island.group.add(foam);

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
          color: 0x334155,
          map: this._stationPadTex,
          emissive: padColor,
          emissiveMap: this._stationPadTex,
          emissiveIntensity: 0.5,
          metalness: 0.28,
          roughness: 0.34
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
    } else if (island.id === 'mickey' && this._toodles) {
      applyWorldCurveToObject(this._toodles);
    } else if (island.id === 'arcade') {
      for (const item of this._arcadeOrbiters) {
        applyWorldCurveToObject(item.mesh);
      }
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
    addIslandDecor(this, island);
  }

  _spawnIslandNPCs(island) {
    spawnIslandNPCs(this, island);
  }

  _addSnowGlobe(island) {
    addSnowGlobe(this, island);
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

    const pal = BRIDGE_PALETTES[theme] || BRIDGE_PALETTES.spooky;

    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(midX, 0, midZ);
    bridgeGroup.rotation.y = yaw;

    const deckTexKind =
      theme === 'jungle' || theme === 'minecraft' || theme === 'christmas' || theme === 'spooky' || theme === 'clubhouse'
        ? 'wood'
        : theme === 'avatar' || theme === 'hanukkah' || theme === 'twilight' || theme === 'winter'
        ? 'stone'
        : theme === 'arcade' || theme === 'circuit' || theme === 'physics'
        ? 'neon'
        : 'asphalt';
    const deck = new THREE.Mesh(
      this._sharedGeos.bridgeDeck,
      new THREE.MeshStandardMaterial({
        color: pal.deck,
        map: getBridgeDeckTexture(deckTexKind),
        roughness: deckTexKind === 'neon' ? 0.38 : 0.62,
        metalness: deckTexKind === 'neon' ? 0.25 : 0.08
      })
    );
    deck.scale.set(1, 1, spanLen);
    deck.position.y = -0.02;
    deck.receiveShadow = true;
    bridgeGroup.add(deck);

    const railMat = new THREE.MeshStandardMaterial({ color: pal.rail, roughness: 0.36, metalness: 0.22 });
    const postMat = new THREE.MeshStandardMaterial({
      color: pal.post,
      emissive: pal.post,
      emissiveIntensity: 0.85,
      roughness: 0.2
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
    } else if (theme === 'lego') {
      const legoColors = [0xef4444, 0xfacc15, 0x2563eb, 0x22c55e];
      const zs = [];
      for (let z = -spanLen * 0.4; z <= spanLen * 0.4; z += 1.2) zs.push(z);
      if (zs.length) {
        const studGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12);
        const studsInst = new THREE.InstancedMesh(studGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }), zs.length * 2);
        const tmpCol = new THREE.Color();
        let sIdx = 0;
        zs.forEach((z, idx) => {
          tmpCol.setHex(legoColors[idx % legoColors.length]);
          for (const sx of [-0.95, 0.95]) {
            dummy.position.set(sx, 0.13, z);
            dummy.updateMatrix();
            studsInst.setMatrixAt(sIdx, dummy.matrix);
            studsInst.setColorAt(sIdx, tmpCol);
            sIdx += 1;
          }
        });
        studsInst.instanceMatrix.needsUpdate = true;
        if (studsInst.instanceColor) studsInst.instanceColor.needsUpdate = true;
        bridgeGroup.add(studsInst);
      }
    } else if (theme === 'arcade') {
      for (const sx of [-1.25, 1.25]) {
        const glowStrip = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.05, spanLen * 0.9),
          new THREE.MeshBasicMaterial({ color: sx < 0 ? 0x22d3ee : 0xec4899 })
        );
        glowStrip.position.set(sx, 0.12, 0);
        bridgeGroup.add(glowStrip);
      }
    } else if (theme === 'clubhouse') {
      const zs = [];
      for (let z = -spanLen * 0.38; z <= spanLen * 0.38; z += 1.35) zs.push(z);
      if (zs.length) {
        const dotsInst = new THREE.InstancedMesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.04, 14),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }),
          zs.length
        );
        zs.forEach((z, idx) => {
          dummy.position.set(0, 0.11, z);
          dummy.updateMatrix();
          dotsInst.setMatrixAt(idx, dummy.matrix);
        });
        dotsInst.instanceMatrix.needsUpdate = true;
        bridgeGroup.add(dotsInst);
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
        new THREE.RingGeometry(1.52, 1.94, 36),
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          blending: THREE.AdditiveBlending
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
    return buildPropForGame(this, meta);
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

    const [a0, a1] = STATION_ARCS[island.id] || [0, Math.PI * 1.5];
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

    // 5. Cull Appa, Toodles, and Retro Arcade orbiters when their island is culled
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

    if (this._toodles) {
      this._toodles.visible = visibleIslandIds.has('mickey');
    }

    const arcadeVis = visibleIslandIds.has('arcade');
    for (const item of this._arcadeOrbiters) {
      item.mesh.visible = arcadeVis;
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
    if (npc.voicePersona === 'officer') this.audio.playSirenChirp();
    else if (npc.voicePersona === 'robot' || npc.voicePersona === 'arcade') this.audio.playLaserPew();
    else if (npc.voicePersona === 'spooky' || npc.voicePersona === 'ghost') this.audio.playSlimePop();
    else this.audio.playHolidayChime();
    this.audio.speak(npc.greeting, { interrupt: true, persona: npc.voicePersona || 'narrator' });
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
        this.seaUniforms.uSkyHorizon.value.copy(this.engine._envCurrent.skyHorizon);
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
      this.seaUniforms.uSkyHorizon.value.copy(this.engine._envCurrent.skyHorizon);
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
      const snap = 320 / 72;
      this.sea.position.x = Math.round(this.playerPos.x / snap) * snap;
      this.sea.position.z = Math.round(this.playerPos.z / snap) * snap;
    }

    if (this.seaUniforms) {
      this.seaUniforms.uTime.value = elapsed;
    }
    if (this._foamUniforms) {
      this._foamUniforms.uTime.value = elapsed;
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

    if (this._toodles && this._toodles.visible) {
      const mickeyIsland = this._islandsById.get('mickey');
      const mx = mickeyIsland ? mickeyIsland.x : 36;
      const mz = mickeyIsland ? mickeyIsland.z : -56;
      const orbitR = mickeyIsland ? mickeyIsland.radius * 0.5 : 4.6;
      const a = elapsed * 0.65;
      this._toodles.position.set(mx + Math.cos(a) * orbitR, 4.4 + Math.sin(elapsed * 2.2) * 0.28, mz + Math.sin(a) * orbitR);
      this._toodles.rotation.y = -a;
    }

    for (const item of this._arcadeOrbiters) {
      if (!item.mesh.visible) continue;
      const a = elapsed * 0.7 + item.phase;
      item.mesh.position.set(
        item.centerX + Math.cos(a) * item.orbitR,
        3.85 + Math.sin(elapsed * 2.6 + item.phase) * 0.25,
        item.centerZ + Math.sin(a) * item.orbitR
      );
      item.mesh.rotation.y = -a + Math.PI / 2;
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

