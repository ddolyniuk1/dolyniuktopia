import * as THREE from 'three';
import { ISLAND_ATMOSPHERES, WeatherEmitter } from './Atmospheres.js';
import { getStarSpriteTexture } from './SurfaceTextures.js';
import {
  WORLD_CURVE_UNIFORMS,
  computeWorldCurveDrop,
  applyWorldCurveToMaterial
} from './WorldCurve.js';

const DEFAULT_ENV = ISLAND_ATMOSPHERES.center;

function makeEnvState(src = DEFAULT_ENV) {
  return {
    skyTop: new THREE.Color(src.skyTop ?? DEFAULT_ENV.skyTop),
    skyHorizon: new THREE.Color(src.skyHorizon ?? src.fogColor ?? src.skyTop ?? DEFAULT_ENV.skyHorizon),
    skyBottom: new THREE.Color(src.skyBottom ?? src.fogColor ?? src.skyTop ?? DEFAULT_ENV.skyBottom),
    fogColor: new THREE.Color(src.fogColor ?? src.skyHorizon ?? src.skyTop ?? DEFAULT_ENV.fogColor),
    seaColor: new THREE.Color(src.seaColor ?? DEFAULT_ENV.seaColor),
    seaEmissive: new THREE.Color(src.seaEmissive ?? DEFAULT_ENV.seaEmissive),
    fogDensity: src.fogDensity ?? DEFAULT_ENV.fogDensity,
    moonColor: new THREE.Color(src.moonColor ?? DEFAULT_ENV.moonColor),
    sunColor: new THREE.Color(src.sunColor ?? src.moonColor ?? DEFAULT_ENV.sunColor),
    sunStrength: src.sunStrength ?? DEFAULT_ENV.sunStrength,
    auroraColor: new THREE.Color(src.auroraColor ?? DEFAULT_ENV.auroraColor),
    auroraStrength: src.auroraStrength ?? DEFAULT_ENV.auroraStrength,
    starOpacity: src.starOpacity ?? DEFAULT_ENV.starOpacity,
    hemiSky: new THREE.Color(src.hemiSky ?? DEFAULT_ENV.hemiSky),
    hemiGround: new THREE.Color(src.hemiGround ?? DEFAULT_ENV.hemiGround),
    hemiIntensity: src.hemiIntensity ?? DEFAULT_ENV.hemiIntensity,
    dirColor: new THREE.Color(src.dirColor ?? DEFAULT_ENV.dirColor),
    dirIntensity: src.dirIntensity ?? DEFAULT_ENV.dirIntensity,
    rimColor: new THREE.Color(src.rimColor ?? DEFAULT_ENV.rimColor),
    rimIntensity: src.rimIntensity ?? DEFAULT_ENV.rimIntensity,
    exposure: src.exposure ?? DEFAULT_ENV.exposure
  };
}

function detectDeviceProfile() {
  if (typeof window === 'undefined') return { isMobile: false, isTablet: false, isPhone: false, isTouch: false };
  const coarse = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const minSide = Math.min(window.innerWidth || 1024, window.innerHeight || 768);
  const ua = navigator.userAgent || '';
  const uaPhone = /iPhone|iPod|Android.*Mobile/i.test(ua);
  const uaTablet = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua) ||
    (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
  const isTouch = Boolean('ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0 || coarse || uaPhone || uaTablet);
  const isTablet = Boolean(uaTablet || (!uaPhone && isTouch && minSide >= 640));
  const isPhone = Boolean(uaPhone || (isTouch && !isTablet && minSide < 640) || minSide <= 540);
  return { isMobile: isPhone || isTablet, isTablet, isPhone, isTouch };
}

/**
 * Shared Three.js rendering engine:
 * - Blended procedural skybox with drifting clouds, aurora, sun/moon corona, & PMREM reflections
 * - Adaptive mobile-friendly quality profiles & dynamic resolution scaling
 * - Responsive portrait/landscape camera auto-framing so all 33 games fit cleanly on phones
 * - Camera-following crisp directional shadow frustum
 * - Throttled hover raycasting, virtual touch keys, screen shake, and tween system
 */
export class Engine {
  constructor(container, { progress = null } = {}) {
    this.container = container;
    this.progress = progress;
    const device = detectDeviceProfile();
    this.isMobile = device.isMobile;
    this.isTablet = device.isTablet;
    this.isPhone = device.isPhone;
    this.isTouchDevice = device.isTouch;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(DEFAULT_ENV.skyTop);
    this.scene.fog = new THREE.FogExp2(DEFAULT_ENV.fogColor, DEFAULT_ENV.fogDensity);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this._viewWidth = width;
    this._viewHeight = height;
    this.splitScreen = null;
    this.baseFov = 46;

    this.camera = new THREE.PerspectiveCamera(this.baseFov, width / Math.max(1, height), 0.1, 360);
    this.camera.position.set(0, 6.5, 14.5);

    this.qualityMode = progress ? progress.get('graphicsQuality', 'auto') : 'auto';
    this.worldCurveEnabled = progress ? progress.get('worldCurveEnabled', true) : true;
    this._adaptiveDprScale = 1.0;
    this._fpsAccum = 0;
    this._fpsFrames = 0;
    this._lowFpsStreak = 0;
    this._qualityListeners = new Set();

    const tier = this.getEffectiveQualityTier();
    const useSoftShadows = tier === 'high' || (tier === 'balanced' && this.isTablet);
    this.renderer = new THREE.WebGLRenderer({
      antialias: tier !== 'lite',
      powerPreference: 'high-performance',
      alpha: false
    });
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = tier !== 'lite';
    this.renderer.shadowMap.type = useSoftShadows ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = DEFAULT_ENV.exposure;
    this.renderer.domElement.style.touchAction = 'none';
    this._applyPixelRatio();
    container.appendChild(this.renderer.domElement);

    // Camera damping targets & scratch vectors (zero per-frame allocations)
    this._camTargetPos = new THREE.Vector3(0, 6.5, 14.5);
    this._camTargetLook = new THREE.Vector3(0, 1.4, 0);
    this._camCurrentLook = new THREE.Vector3(0, 1.4, 0);
    this._camBasePos = new THREE.Vector3(0, 6.5, 14.5);
    this._tmpOffset = new THREE.Vector3();
    this._tmpTargetPos = new THREE.Vector3();
    this._shakeIntensity = 0;
    this._shakeDuration = 0;
    this._shakeAge = 0;

    // Smoothly blended skybox & lighting states
    this._envCurrent = makeEnvState(DEFAULT_ENV);
    this._envTarget = makeEnvState(DEFAULT_ENV);
    this._envDirty = true;
    this._weatherCurrentOpacity = 0;
    this._weatherTargetOpacity = 0;
    this._weatherTargetType = 'none';

    // Interaction & raycasting
    this.raycaster = new THREE.Raycaster();
    this._curvedRaycaster = new THREE.Raycaster();
    this._rayP0 = new THREE.Vector3();
    this._rayP1 = new THREE.Vector3();
    this._rayDir = new THREE.Vector3();
    this.pointer = new THREE.Vector2(-99, -99);
    this.interactives = [];
    this.hoveredEntry = null;
    this._hoverDirty = false;

    // Tweens, keyboard, virtual touch keys & update hooks
    this.tweens = [];
    this.updateHooks = new Set();
    this.keysDown = new Set();
    this.virtualKeysDown = new Set();
    this.virtualStick = { x: 0, z: 0 };
    this._keyDownHooks = new Set();
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this._rafId = null;
    this._paused = false;

    this._setupEnvironmentReflection();
    this._setupAtmosphere();
    this._applyResponsiveCameraProjection();
    this._applyEnvironmentState();
    this._bindEvents();
  }

  getEffectiveQualityTier() {
    if (this.qualityMode === 'high' || this.qualityMode === 'balanced' || this.qualityMode === 'lite') {
      return this.qualityMode;
    }
    // Auto tier: Balanced on mobile phones for silky 60fps, High on desktop
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    if (this.isMobile) {
      return cores <= 4 ? 'balanced' : 'balanced';
    }
    return cores <= 2 ? 'balanced' : 'high';
  }

  getParticleScale() {
    const tier = this.getEffectiveQualityTier();
    if (tier === 'high') return 1.0;
    if (tier === 'balanced') return this.isTablet ? 0.78 : 0.56;
    return 0.32;
  }

  getShaderQualityLevel() {
    const tier = this.getEffectiveQualityTier();
    if (tier === 'high') return 1.0;
    if (tier === 'balanced') return this.isTablet ? 0.9 : 0.55;
    return 0.0;
  }

  setQualityMode(mode) {
    const valid = ['auto', 'high', 'balanced', 'lite'].includes(mode) ? mode : 'auto';
    this.qualityMode = valid;
    this._adaptiveDprScale = 1.0;
    if (this.progress) this.progress.set('graphicsQuality', valid);

    const tier = this.getEffectiveQualityTier();
    const useSoftShadows = tier === 'high' || (tier === 'balanced' && this.isTablet);
    this.renderer.shadowMap.enabled = tier !== 'lite';
    this.renderer.shadowMap.type = useSoftShadows ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    if (this.dirLight) {
      this.dirLight.castShadow = tier !== 'lite';
      const sz = useSoftShadows ? 1024 : 512;
      if (this.dirLight.shadow.mapSize.width !== sz) {
        this.dirLight.shadow.mapSize.set(sz, sz);
        if (this.dirLight.shadow.map) {
          this.dirLight.shadow.map.dispose();
          this.dirLight.shadow.map = null;
        }
      }
    }
    if (this.skyUniforms?.uQuality) {
      this.skyUniforms.uQuality.value = this.getShaderQualityLevel();
    }
    this._applyPixelRatio();
    for (const fn of this._qualityListeners) fn(tier, valid);
  }

  onQualityChange(fn) {
    this._qualityListeners.add(fn);
    return () => this._qualityListeners.delete(fn);
  }

  _applyPixelRatio() {
    const nativeDpr = window.devicePixelRatio || 1;
    const tier = this.getEffectiveQualityTier();
    const maxCap = tier === 'high' ? 2.0 : tier === 'balanced' ? (this.isTablet ? 1.75 : 1.45) : 1.1;
    const dpr = Math.max(0.85, Math.min(nativeDpr, maxCap) * this._adaptiveDprScale);
    this.renderer.setPixelRatio(dpr);
  }

  /**
   * Builds a 1-shot procedural studio + sky PMREM reflection cubemap (zero runtime cost!)
   * so metallic & glossy materials (badges, gold domes, bricks, ice, coins, marbles, cars)
   * have lush Pixar-toy specular depth across all 67 games!
   */
  _setupEnvironmentReflection() {
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = new THREE.Scene();

      const skyGeo = new THREE.SphereGeometry(20, 24, 16);
      const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: `
          varying vec3 vPos;
          void main() {
            vPos = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec3 vPos;
          void main() {
            float y = vPos.y;
            vec3 top = vec3(0.42, 0.66, 1.0);
            vec3 horizon = vec3(1.0, 0.94, 0.86);
            vec3 bottom = vec3(0.18, 0.25, 0.42);
            float upT = smoothstep(0.0, 0.85, max(y, 0.0));
            float downT = smoothstep(0.0, 0.75, max(-y, 0.0));
            vec3 col = mix(horizon, top, pow(upT, 0.7));
            col = mix(col, bottom, pow(downT, 0.75));
            // Warm studio key softbox reflection lobe
            float sunKey = max(dot(vPos, normalize(vec3(0.48, 0.72, 0.5))), 0.0);
            col += vec3(1.0, 0.96, 0.82) * (pow(sunKey, 12.0) * 1.1 + pow(sunKey, 48.0) * 0.85);
            // Cool cyan rim reflection lobe for crisp silhouette edge highlights
            float coolRim = max(dot(vPos, normalize(vec3(-0.62, 0.35, -0.7))), 0.0);
            col += vec3(0.45, 0.82, 1.0) * pow(coolRim, 8.0) * 0.68;
            // Subtle warm horizon bounce band
            float eqBand = exp(-abs(y) * 9.0);
            col += vec3(0.95, 0.85, 0.72) * eqBand * 0.22;
            gl_FragColor = vec4(col, 1.0);
          }
        `
      });
      envScene.add(new THREE.Mesh(skyGeo, skyMat));

      const rt = pmrem.fromScene(envScene, 0.035);
      this.scene.environment = rt.texture;
      if ('environmentIntensity' in this.scene) {
        this.scene.environmentIntensity = 0.84;
      }
      skyGeo.dispose();
      skyMat.dispose();
      pmrem.dispose();
    } catch {
      // Safe fallback if PMREM is unavailable on an older WebGL driver
    }
  }

  _setupAtmosphere() {
    // Seamless C1-continuous procedural skybox:
    // Rayleigh horizon glow + 2-layer sunlit fluffy cumulus clouds + silky Aurora curtains + solar/lunar corona
    this.skyUniforms = {
      uSkyTop: { value: this._envCurrent.skyTop.clone() },
      uSkyHorizon: { value: this._envCurrent.skyHorizon.clone() },
      uSkyBottom: { value: this._envCurrent.skyBottom.clone() },
      uAuroraColor: { value: this._envCurrent.auroraColor.clone() },
      uAuroraStrength: { value: this._envCurrent.auroraStrength },
      uSunColor: { value: this._envCurrent.sunColor.clone() },
      uSunStrength: { value: this._envCurrent.sunStrength },
      uSunDir: { value: new THREE.Vector3(-18, 18, -52).normalize() },
      uQuality: { value: this.getShaderQualityLevel() },
      uTime: { value: 0 }
    };

    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vLocalDir;
        void main() {
          vLocalDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSkyTop;
        uniform vec3 uSkyHorizon;
        uniform vec3 uSkyBottom;
        uniform vec3 uAuroraColor;
        uniform float uAuroraStrength;
        uniform vec3 uSunColor;
        uniform float uSunStrength;
        uniform vec3 uSunDir;
        uniform float uQuality;
        uniform float uTime;
        varying vec3 vLocalDir;

        float cloudNoise(vec2 p, float t) {
          float n = 0.0;
          n += sin(p.x * 1.15 + t * 0.035) * cos(p.y * 1.05 - t * 0.025) * 0.52;
          n += sin(p.x * 2.45 - p.y * 1.85 + t * 0.05) * 0.30;
          if (uQuality > 0.4) {
            n += cos(p.x * 4.3 + p.y * 3.6 - t * 0.07) * 0.18;
          }
          return n;
        }

        void main() {
          vec3 dir = normalize(vLocalDir);
          float h = dir.y;

          // C1-continuous sky dome gradient (zero harsh horizon seam!)
          float upMix = smoothstep(-0.04, 0.82, h);
          float downMix = smoothstep(0.06, -0.45, h);
          vec3 col = mix(uSkyHorizon, uSkyTop, pow(upMix, 0.62));
          col = mix(col, uSkyBottom, pow(downMix, 0.78));

          // Soft atmospheric horizon mist glow
          float horizonBand = exp(-pow((h - 0.02) * 5.8, 2.0));
          col += mix(uSkyHorizon, uSunColor, 0.25 * uSunStrength) * horizonBand * 0.2;

          // Layered fluffy stylized storybook cumulus clouds with warm sunlit edges
          if (h > 0.02 && h < 0.78) {
            vec2 uv = dir.xz / (h + 0.34);
            float nMain = cloudNoise(uv * 1.1, uTime);
            float nRim = cloudNoise(uv * 1.1 + vec2(0.14, 0.12), uTime);
            float cloud = smoothstep(0.16, 0.78, nMain);
            float edgeLight = clamp((nMain - nRim) * 2.2 + 0.55, 0.0, 1.0);
            float cloudMask = smoothstep(0.02, 0.16, h) * smoothstep(0.76, 0.24, h);
            vec3 cloudShade = mix(uSkyHorizon * 0.82, uSkyTop * 0.75 + vec3(0.22), 0.4);
            vec3 cloudBright = mix(vec3(1.0, 0.99, 0.95), uSunColor, 0.22 * uSunStrength);
            vec3 cloudCol = mix(cloudShade, cloudBright, edgeLight * (0.55 + uSunStrength * 0.45));
            col = mix(col, cloudCol, cloud * cloudMask * (0.16 + uSunStrength * 0.18));
          }

          // Silky shimmering Aurora Borealis vertical curtains
          if (uAuroraStrength > 0.01 && h > 0.03 && h < 0.82) {
            float curtain1 = sin(dir.x * 6.5 + dir.z * 3.8 + uTime * 0.55 + sin(dir.z * 2.5) * 1.4);
            float curtain2 = sin(dir.z * 8.2 - dir.x * 4.6 - uTime * 0.38);
            float ribbon = smoothstep(0.1, 0.95, (curtain1 * 0.58 + curtain2 * 0.42) * 0.5 + 0.5);
            float verticalFade = smoothstep(0.03, 0.2, h) * exp(-(h - 0.24) * 3.4);
            float shimmer = 0.78 + 0.22 * sin(dir.x * 16.0 - uTime * 1.3);
            vec3 auroraTint = mix(uAuroraColor, vec3(0.75, 0.98, 1.0), ribbon * 0.35);
            col += auroraTint * ribbon * verticalFade * shimmer * uAuroraStrength * 0.72;
          }

          // Soft radiant sun/moon atmospheric corona
          if (uSunStrength > 0.01) {
            float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
            col += uSunColor * pow(sunAmt, 7.0) * 0.24 * uSunStrength;
            col += mix(uSunColor, vec3(1.0), 0.45) * pow(sunAmt, 42.0) * 0.62 * uSunStrength;
          }

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(195, 32, 22), skyMat);
    this.skyDome.renderOrder = -10;
    this.skyDome.raycast = () => {};
    this.scene.add(this.skyDome);

    // Soft multi-zone atmospheric light rig
    this.hemiLight = new THREE.HemisphereLight(DEFAULT_ENV.hemiSky, DEFAULT_ENV.hemiGround, DEFAULT_ENV.hemiIntensity);
    this.scene.add(this.hemiLight);

    const tier = this.getEffectiveQualityTier();
    const useCrispShadows = tier === 'high' || (tier === 'balanced' && this.isTablet);
    const shadowSize = useCrispShadows ? 1024 : 512;
    this.dirLight = new THREE.DirectionalLight(DEFAULT_ENV.dirColor, DEFAULT_ENV.dirIntensity);
    this.dirLight.position.set(10, 18, 12);
    this.dirLight.castShadow = tier !== 'lite';
    this.dirLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 50;
    const d = 13.5;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.025;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    // Rim fill for crisp silhouette pop
    this.rimLight = new THREE.DirectionalLight(DEFAULT_ENV.rimColor, DEFAULT_ENV.rimIntensity);
    this.rimLight.position.set(-10, 8, -12);
    this.scene.add(this.rimLight);

    // Celestial moon / sun orb with soft layered glowing corona
    const moonGroup = new THREE.Group();
    const moonGeo = new THREE.SphereGeometry(3.3, 24, 24);
    this.moonMat = new THREE.MeshBasicMaterial({ color: DEFAULT_ENV.moonColor, fog: false });
    const moonMesh = new THREE.Mesh(moonGeo, this.moonMat);
    moonGroup.add(moonMesh);

    const haloGeo = new THREE.SphereGeometry(4.9, 20, 20);
    this.moonHaloMat = new THREE.MeshBasicMaterial({
      color: DEFAULT_ENV.sunColor,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false
    });
    moonGroup.add(new THREE.Mesh(haloGeo, this.moonHaloMat));

    const outerHaloGeo = new THREE.SphereGeometry(7.2, 18, 18);
    this.moonOuterHaloMat = new THREE.MeshBasicMaterial({
      color: DEFAULT_ENV.sunColor,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false
    });
    moonGroup.add(new THREE.Mesh(outerHaloGeo, this.moonOuterHaloMat));

    moonGroup.position.set(-18, 18, -52);
    this.scene.add(moonGroup);
    this.moonGroup = moonGroup;

    // Twinkling soft-glow 4-point starfield with pastel star hues (replaces harsh square pixels!)
    const starCount = this.isPhone ? 150 : this.isTablet ? 210 : 280;
    const positions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const starPalette = [
      new THREE.Color(0xfffbeb),
      new THREE.Color(0xfef08a),
      new THREE.Color(0xe0f2fe),
      new THREE.Color(0xe9d5ff)
    ];
    for (let i = 0; i < starCount; i++) {
      const r = 48 + Math.random() * 34;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.45;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = 8 + r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const sc = starPalette[i % starPalette.length];
      const bright = 0.65 + Math.random() * 0.35;
      starColors[i * 3] = sc.r * bright;
      starColors[i * 3 + 1] = sc.g * bright;
      starColors[i * 3 + 2] = sc.b * bright;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    this.starMat = new THREE.PointsMaterial({
      map: getStarSpriteTexture(),
      vertexColors: true,
      size: 1.05,
      transparent: true,
      opacity: DEFAULT_ENV.starOpacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false
    });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.stars.raycast = () => {};
    this.scene.add(this.stars);

    // Foreground/active weather veil (scaled to device tier)
    const activeCount = Math.round(220 * this.getParticleScale());
    this.activeWeather = new WeatherEmitter({
      type: 'snow',
      count: Math.max(70, activeCount),
      radius: 17,
      opacityScale: 0
    });
    applyWorldCurveToMaterial(this.activeWeather.material);
    this.scene.add(this.activeWeather.points);
  }

  setWorldCurveEnabled(enabled) {
    this.worldCurveEnabled = Boolean(enabled);
    if (this.progress) this.progress.set('worldCurveEnabled', this.worldCurveEnabled);
    if (!this.worldCurveEnabled) {
      WORLD_CURVE_UNIFORMS.uCurveStrength.value = 0.0;
    }
  }

  /**
   * Adapts vertical FOV smoothly on portrait phones & narrow screens so horizontal game stages
   * (Angry Birds slingshot-to-fort, Q drawing board, balance scales, etc.) stay 100% visible!
   */
  _applyResponsiveCameraProjection() {
    const aspect = this._viewWidth / Math.max(1, this._viewHeight);
    let targetFov = this.baseFov;
    if (!this.splitScreen && aspect < 1.28) {
      const refAspect = 1.28;
      const clampedAspect = Math.max(0.46, aspect);
      const baseHalfRad = THREE.MathUtils.degToRad(this.baseFov * 0.5);
      // Blend toward horizontal-preserving FOV so portrait screens widen comfortably without fisheye distortion
      const hPreserving = 2 * Math.atan(Math.tan(baseHalfRad) * (refAspect / clampedAspect));
      const hDeg = THREE.MathUtils.radToDeg(hPreserving);
      targetFov = THREE.MathUtils.clamp(THREE.MathUtils.lerp(this.baseFov, hDeg, 0.72), this.baseFov, 72);
    }
    this.camera.fov = targetFov;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  _getPortraitPullbackFactor() {
    if (this.splitScreen) return 1.0;
    const aspect = this._viewWidth / Math.max(1, this._viewHeight);
    if (aspect >= 0.92) return 1.0;
    // Gently pull camera back 10%–26% on narrow portrait phones so wide 18-unit stages never clip
    const t = THREE.MathUtils.clamp((0.92 - aspect) / 0.46, 0, 1);
    return 1.0 + t * 0.24;
  }

  shake(intensity = 0.35, duration = 0.28) {
    this._shakeIntensity = Math.max(this._shakeIntensity, intensity);
    this._shakeDuration = Math.max(this._shakeDuration, duration);
    this._shakeAge = 0;
  }

  _applyEnvironmentState() {
    const cur = this._envCurrent;
    this.scene.background.copy(cur.skyTop);
    this.scene.fog.color.copy(cur.fogColor);
    this.scene.fog.density = cur.fogDensity;

    this.skyUniforms.uSkyTop.value.copy(cur.skyTop);
    this.skyUniforms.uSkyHorizon.value.copy(cur.skyHorizon);
    this.skyUniforms.uSkyBottom.value.copy(cur.skyBottom);
    this.skyUniforms.uAuroraColor.value.copy(cur.auroraColor);
    this.skyUniforms.uAuroraStrength.value = cur.auroraStrength;
    this.skyUniforms.uSunColor.value.copy(cur.sunColor);
    this.skyUniforms.uSunStrength.value = cur.sunStrength;

    this.hemiLight.color.copy(cur.hemiSky);
    this.hemiLight.groundColor.copy(cur.hemiGround);
    this.hemiLight.intensity = cur.hemiIntensity;
    this.dirLight.color.copy(cur.dirColor);
    this.dirLight.intensity = cur.dirIntensity;
    this.rimLight.color.copy(cur.rimColor);
    this.rimLight.intensity = cur.rimIntensity;

    this.moonMat.color.copy(cur.moonColor);
    this.moonHaloMat.color.copy(cur.sunColor);
    this.moonHaloMat.opacity = 0.16 + cur.sunStrength * 0.18;
    if (this.moonOuterHaloMat) {
      this.moonOuterHaloMat.color.copy(cur.sunColor);
      this.moonOuterHaloMat.opacity = 0.06 + cur.sunStrength * 0.1;
    }
    this.starMat.opacity = cur.starOpacity;
    this.stars.visible = cur.starOpacity > 0.02;
    this.renderer.toneMappingExposure = cur.exposure;
  }

  setEnvironmentTheme(theme = {}, { immediate = false } = {}) {
    const t = this._envTarget;
    const skyTopHex = theme.skyTop ?? DEFAULT_ENV.skyTop;
    const fogHex = theme.fogColor ?? theme.skyHorizon ?? skyTopHex;
    const horizonHex = theme.skyHorizon ?? fogHex;
    const bottomHex = theme.skyBottom ?? fogHex;

    t.skyTop.setHex(skyTopHex);
    t.skyHorizon.setHex(horizonHex);
    t.skyBottom.setHex(bottomHex);
    t.fogColor.setHex(fogHex);
    t.seaColor.setHex(theme.seaColor ?? DEFAULT_ENV.seaColor);
    t.seaEmissive.setHex(theme.seaEmissive ?? DEFAULT_ENV.seaEmissive);
    t.fogDensity = theme.fogDensity ?? DEFAULT_ENV.fogDensity;
    t.moonColor.setHex(theme.moonColor ?? DEFAULT_ENV.moonColor);
    t.sunColor.setHex(theme.sunColor ?? theme.moonColor ?? DEFAULT_ENV.sunColor);
    t.sunStrength = theme.sunStrength ?? DEFAULT_ENV.sunStrength;
    t.auroraColor.setHex(theme.auroraColor ?? DEFAULT_ENV.auroraColor);
    t.auroraStrength = theme.auroraStrength ?? DEFAULT_ENV.auroraStrength;
    t.starOpacity = theme.starOpacity ?? DEFAULT_ENV.starOpacity;
    t.hemiSky.setHex(theme.hemiSky ?? DEFAULT_ENV.hemiSky);
    t.hemiGround.setHex(theme.hemiGround ?? DEFAULT_ENV.hemiGround);
    t.hemiIntensity = theme.hemiIntensity ?? DEFAULT_ENV.hemiIntensity;
    t.dirColor.setHex(theme.dirColor ?? DEFAULT_ENV.dirColor);
    t.dirIntensity = theme.dirIntensity ?? DEFAULT_ENV.dirIntensity;
    t.rimColor.setHex(theme.rimColor ?? DEFAULT_ENV.rimColor);
    t.rimIntensity = theme.rimIntensity ?? DEFAULT_ENV.rimIntensity;
    t.exposure = theme.exposure ?? DEFAULT_ENV.exposure;
    this._envDirty = true;

    if (immediate) {
      const cur = this._envCurrent;
      cur.skyTop.copy(t.skyTop);
      cur.skyHorizon.copy(t.skyHorizon);
      cur.skyBottom.copy(t.skyBottom);
      cur.fogColor.copy(t.fogColor);
      cur.seaColor.copy(t.seaColor);
      cur.seaEmissive.copy(t.seaEmissive);
      cur.fogDensity = t.fogDensity;
      cur.moonColor.copy(t.moonColor);
      cur.sunColor.copy(t.sunColor);
      cur.sunStrength = t.sunStrength;
      cur.auroraColor.copy(t.auroraColor);
      cur.auroraStrength = t.auroraStrength;
      cur.starOpacity = t.starOpacity;
      cur.hemiSky.copy(t.hemiSky);
      cur.hemiGround.copy(t.hemiGround);
      cur.hemiIntensity = t.hemiIntensity;
      cur.dirColor.copy(t.dirColor);
      cur.dirIntensity = t.dirIntensity;
      cur.rimColor.copy(t.rimColor);
      cur.rimIntensity = t.rimIntensity;
      cur.exposure = t.exposure;
      this._applyEnvironmentState();
    }
  }

  setWeather(type = 'none', intensity = 1, { immediate = false } = {}) {
    if (!type || type === 'none' || intensity <= 0.01) {
      this._weatherTargetOpacity = 0;
      if (immediate) {
        this._weatherCurrentOpacity = 0;
        this.activeWeather.setOpacityScale(0);
      }
      return;
    }
    if (this._weatherTargetType !== type) {
      this._weatherTargetType = type;
      this.activeWeather.setType(type);
    }
    this._weatherTargetOpacity = THREE.MathUtils.clamp(intensity, 0, 1);
    if (immediate) {
      this._weatherCurrentOpacity = this._weatherTargetOpacity;
      this.activeWeather.setOpacityScale(this._weatherCurrentOpacity);
    }
  }

  getEnvironmentSnapshot() {
    const cur = this._envCurrent;
    return {
      skyTop: `#${cur.skyTop.getHexString()}`,
      skyHorizon: `#${cur.skyHorizon.getHexString()}`,
      fogColor: `#${cur.fogColor.getHexString()}`,
      auroraStrength: Number(cur.auroraStrength.toFixed(2)),
      sunStrength: Number(cur.sunStrength.toFixed(2)),
      starOpacity: Number(cur.starOpacity.toFixed(2)),
      weatherType: this._weatherTargetType,
      weatherOpacity: Number(this._weatherCurrentOpacity.toFixed(2)),
      qualityTier: this.getEffectiveQualityTier(),
      pixelRatio: Number(this.renderer.getPixelRatio().toFixed(2))
    };
  }

  setCameraView(position, lookAt, immediate = false) {
    this._camTargetPos.copy(position);
    this._camTargetLook.copy(lookAt);
    if (immediate) {
      const pull = this._getPortraitPullbackFactor();
      this._tmpOffset.subVectors(position, lookAt).multiplyScalar(pull);
      this._camBasePos.copy(lookAt).add(this._tmpOffset);
      this.camera.position.copy(this._camBasePos);
      this._camCurrentLook.copy(lookAt);
      this.camera.lookAt(lookAt);
    }
  }

  _bindEvents() {
    this._onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this._viewWidth = w;
      this._viewHeight = h;
      this._applyPixelRatio();
      this._applyResponsiveCameraProjection();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', () => {
      window.setTimeout(() => this._onResize(), 120);
    });

    document.addEventListener('visibilitychange', () => {
      this._paused = document.hidden;
      if (!this._paused) {
        this.clock.getDelta(); // Reset clock delta so returning to tab has no huge jump
      }
    });

    window.addEventListener('keydown', (ev) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) {
        ev.preventDefault();
      }
      const firstPress = !this.keysDown.has(ev.code);
      this.keysDown.add(ev.code);
      if (firstPress) {
        for (const fn of this._keyDownHooks) {
          fn(ev.code, ev);
        }
      }
    });

    window.addEventListener('keyup', (ev) => {
      this.keysDown.delete(ev.code);
    });

    window.addEventListener('blur', () => {
      this.keysDown.clear();
      this.virtualKeysDown.clear();
      this.virtualStick.x = 0;
      this.virtualStick.z = 0;
    });

    const dom = this.renderer.domElement;
    this._updatePointer = (ev) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    dom.addEventListener('pointermove', (ev) => {
      // Skip expensive hover raycasts on touch screens
      if (ev.pointerType === 'touch') return;
      this._updatePointer(ev);
      this._hoverDirty = true;
    });

    dom.addEventListener('pointerdown', (ev) => {
      this._updatePointer(ev);
      this._handleClick();
    });
  }

  registerInteractive(object3d, { onClick, onHover = null, hoverScale = 1.08, cursor = 'pointer' } = {}) {
    const entry = {
      object3d,
      baseScale: object3d.scale.clone(),
      onClick,
      onHover,
      hoverScale,
      cursor
    };
    this.interactives.push(entry);
    return entry;
  }

  unregisterInteractive(entry) {
    if (!entry) return;
    if (this.hoveredEntry === entry) {
      this.hoveredEntry = null;
      this.renderer.domElement.style.cursor = 'default';
    }
    const idx = this.interactives.indexOf(entry);
    if (idx !== -1) this.interactives.splice(idx, 1);
  }

  _findInteractiveHit(hits) {
    for (const hit of hits) {
      let cur = hit.object;
      while (cur) {
        const found = this.interactives.find((e) => e.object3d === cur);
        if (found) return { entry: found, hit };
        cur = cur.parent;
      }
    }
    return null;
  }

  _raycastInteractives() {
    if (!this.interactives.length) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    // Skip raycasting against culled/invisible objects for faster click & hover!
    const roots = [];
    for (let i = 0; i < this.interactives.length; i++) {
      const obj = this.interactives[i].object3d;
      if (obj && obj.visible) roots.push(obj);
    }
    if (!roots.length) return null;

    // When the Animal Crossing world curve is active, trace a 5-segment curved ray so distant curved clicks are spot-on!
    if (WORLD_CURVE_UNIFORMS.uCurveStrength.value > 0.001) {
      const origin = this.raycaster.ray.origin;
      const dir = this.raycaster.ray.direction;
      const tStops = [0, 10, 22, 36, 54, 84];
      for (let i = 0; i < tStops.length - 1; i++) {
        const t0 = tStops[i];
        const t1 = tStops[i + 1];
        const x0 = origin.x + dir.x * t0;
        const z0 = origin.z + dir.z * t0;
        const y0 = origin.y + dir.y * t0 + computeWorldCurveDrop(x0, z0);

        const x1 = origin.x + dir.x * t1;
        const z1 = origin.z + dir.z * t1;
        const y1 = origin.y + dir.y * t1 + computeWorldCurveDrop(x1, z1);

        this._rayP0.set(x0, y0, z0);
        this._rayP1.set(x1, y1, z1);
        this._rayDir.subVectors(this._rayP1, this._rayP0);
        const segLen = this._rayDir.length();
        if (segLen < 1e-4) continue;
        this._rayDir.divideScalar(segLen);

        this._curvedRaycaster.near = 0;
        this._curvedRaycaster.far = segLen;
        this._curvedRaycaster.set(this._rayP0, this._rayDir);
        const hits = this._curvedRaycaster.intersectObjects(roots, true);
        if (hits.length) {
          const matched = this._findInteractiveHit(hits);
          if (matched) return matched;
        }
      }
      return null;
    }

    const hits = this.raycaster.intersectObjects(roots, true);
    if (!hits.length) return null;
    return this._findInteractiveHit(hits);
  }

  _handleHover() {
    const res = this._raycastInteractives();
    const next = res ? res.entry : null;
    if (this.hoveredEntry && this.hoveredEntry !== next) {
      this.hoveredEntry.object3d.scale.copy(this.hoveredEntry.baseScale);
    }
    this.hoveredEntry = next;
    if (next) {
      this.renderer.domElement.style.cursor = next.cursor || 'pointer';
      next.object3d.scale.copy(next.baseScale).multiplyScalar(next.hoverScale);
      if (next.onHover) next.onHover(res.hit);
    } else {
      this.renderer.domElement.style.cursor = 'default';
    }
  }

  _handleClick() {
    const res = this._raycastInteractives();
    if (res && res.entry.onClick) {
      res.entry.onClick(res.hit);
    }
  }

  tween({ duration = 0.5, onUpdate, onComplete = null }) {
    const item = { age: 0, duration: Math.max(0.01, duration), onUpdate, onComplete };
    this.tweens.push(item);
    return item;
  }

  clearTweens() {
    this.tweens = [];
  }

  setSplitScreen(leftCamera, rightCamera) {
    this.splitScreen = { leftCamera, rightCamera };
    this._applyResponsiveCameraProjection();
  }

  clearSplitScreen() {
    this.splitScreen = null;
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, this._viewWidth, this._viewHeight);
    this._applyResponsiveCameraProjection();
  }

  setVirtualKey(code, isDown) {
    if (isDown) {
      const first = !this.virtualKeysDown.has(code);
      this.virtualKeysDown.add(code);
      if (first) {
        for (const fn of this._keyDownHooks) fn(code, null);
      }
    } else {
      this.virtualKeysDown.delete(code);
    }
  }

  setVirtualStick(x, z) {
    this.virtualStick.x = x;
    this.virtualStick.z = z;
  }

  isKeyDown(code) {
    return this.keysDown.has(code) || this.virtualKeysDown.has(code);
  }

  onKeyDown(fn) {
    this._keyDownHooks.add(fn);
    return () => this._keyDownHooks.delete(fn);
  }

  onUpdate(fn) {
    this.updateHooks.add(fn);
    return () => this.updateHooks.delete(fn);
  }

  _updateAdaptivePerformance(rawDt) {
    if (this.qualityMode !== 'auto' || rawDt <= 0 || rawDt > 0.25) return;
    this._fpsAccum += rawDt;
    this._fpsFrames += 1;
    if (this._fpsAccum >= 1.5) {
      const fps = this._fpsFrames / this._fpsAccum;
      this._fpsAccum = 0;
      this._fpsFrames = 0;
      if (fps < 38) {
        this._lowFpsStreak += 1;
        if (this._lowFpsStreak >= 2 && this._adaptiveDprScale > 0.72) {
          this._adaptiveDprScale = Math.max(0.7, this._adaptiveDprScale - 0.14);
          this._applyPixelRatio();
          this._lowFpsStreak = 0;
        }
      } else if (fps > 55 && this._adaptiveDprScale < 1.0) {
        this._lowFpsStreak = 0;
        this._adaptiveDprScale = Math.min(1.0, this._adaptiveDprScale + 0.08);
        this._applyPixelRatio();
      } else {
        this._lowFpsStreak = 0;
      }
    }
  }

  start() {
    if (this._rafId !== null) return;
    const tick = () => {
      this._rafId = window.requestAnimationFrame(tick);
      if (this._paused) return;

      const rawDt = this.clock.getDelta();
      this._updateAdaptivePerformance(rawDt);

      const dt = Math.min(rawDt, 0.05);
      const blendDt = Math.min(rawDt, 0.25);
      this.elapsed += dt;

      // Throttled mouse hover check (at most once per frame)
      if (this._hoverDirty) {
        this._hoverDirty = false;
        this._handleHover();
      }

      // Smooth camera transition with portrait pullback auto-framing & optional shake
      const pull = this._getPortraitPullbackFactor();
      this._tmpOffset.subVectors(this._camTargetPos, this._camTargetLook).multiplyScalar(pull);
      this._tmpTargetPos.copy(this._camTargetLook).add(this._tmpOffset);

      const lerpAlpha = 1 - Math.exp(-5.5 * dt);
      this._camBasePos.lerp(this._tmpTargetPos, lerpAlpha);
      this._camCurrentLook.lerp(this._camTargetLook, lerpAlpha);
      this.camera.position.copy(this._camBasePos);

      if (this._shakeIntensity > 0.001) {
        this._shakeAge += dt;
        const remain = Math.max(0, 1 - this._shakeAge / Math.max(0.01, this._shakeDuration));
        const mag = this._shakeIntensity * remain * remain;
        this.camera.position.x += (Math.random() - 0.5) * mag * 2;
        this.camera.position.y += (Math.random() - 0.5) * mag * 2;
        if (remain <= 0) {
          this._shakeIntensity = 0;
          this._shakeDuration = 0;
        }
      }
      this.camera.lookAt(this._camCurrentLook);

      // Keep crisp directional shadows centered around the active focus/island!
      if (this.dirLight.castShadow) {
        const fx = this.splitScreen ? 0 : Math.round(this._camCurrentLook.x * 2) * 0.5;
        const fz = this.splitScreen ? 0 : Math.round(this._camCurrentLook.z * 2) * 0.5;
        this.dirLight.target.position.set(fx, 0, fz);
        this.dirLight.position.set(fx + 10, 18, fz + 12);
      }

      // Smoothly blend skybox, sea tint, aurora, fog, and atmospheric lighting (skip when converged!)
      this.skyUniforms.uTime.value = this.elapsed;
      if (this._envDirty) {
        const envAlpha = 1 - Math.exp(-3.6 * blendDt);
        const cur = this._envCurrent;
        const tgt = this._envTarget;
        cur.skyTop.lerp(tgt.skyTop, envAlpha);
        cur.skyHorizon.lerp(tgt.skyHorizon, envAlpha);
        cur.skyBottom.lerp(tgt.skyBottom, envAlpha);
        cur.fogColor.lerp(tgt.fogColor, envAlpha);
        cur.seaColor.lerp(tgt.seaColor, envAlpha);
        cur.seaEmissive.lerp(tgt.seaEmissive, envAlpha);
        cur.moonColor.lerp(tgt.moonColor, envAlpha);
        cur.sunColor.lerp(tgt.sunColor, envAlpha);
        cur.auroraColor.lerp(tgt.auroraColor, envAlpha);
        cur.hemiSky.lerp(tgt.hemiSky, envAlpha);
        cur.hemiGround.lerp(tgt.hemiGround, envAlpha);
        cur.dirColor.lerp(tgt.dirColor, envAlpha);
        cur.rimColor.lerp(tgt.rimColor, envAlpha);

        cur.fogDensity = THREE.MathUtils.lerp(cur.fogDensity, tgt.fogDensity, envAlpha);
        cur.sunStrength = THREE.MathUtils.lerp(cur.sunStrength, tgt.sunStrength, envAlpha);
        cur.auroraStrength = THREE.MathUtils.lerp(cur.auroraStrength, tgt.auroraStrength, envAlpha);
        cur.starOpacity = THREE.MathUtils.lerp(cur.starOpacity, tgt.starOpacity, envAlpha);
        cur.hemiIntensity = THREE.MathUtils.lerp(cur.hemiIntensity, tgt.hemiIntensity, envAlpha);
        cur.dirIntensity = THREE.MathUtils.lerp(cur.dirIntensity, tgt.dirIntensity, envAlpha);
        cur.rimIntensity = THREE.MathUtils.lerp(cur.rimIntensity, tgt.rimIntensity, envAlpha);
        cur.exposure = THREE.MathUtils.lerp(cur.exposure, tgt.exposure, envAlpha);
        this._applyEnvironmentState();

        const diff =
          Math.abs(cur.skyTop.r - tgt.skyTop.r) +
          Math.abs(cur.skyTop.g - tgt.skyTop.g) +
          Math.abs(cur.skyTop.b - tgt.skyTop.b) +
          Math.abs(cur.fogColor.r - tgt.fogColor.r) +
          Math.abs(cur.auroraStrength - tgt.auroraStrength) +
          Math.abs(cur.sunStrength - tgt.sunStrength);
        if (diff < 0.0008) {
          this._envDirty = false;
        }
      }

      // Anchor skybox, moon, and stars relative to viewer
      const skyX = this.splitScreen ? 0 : this.camera.position.x;
      const skyZ = this.splitScreen ? 0 : this.camera.position.z;
      this.skyDome.position.set(skyX, 0, skyZ);
      this.stars.position.set(skyX, 0, skyZ);
      this.stars.rotation.y += dt * 0.01;
      if (this.stars.visible) {
        this.starMat.opacity = this._envCurrent.starOpacity * (0.86 + 0.14 * Math.sin(this.elapsed * 2.4));
      }
      this.moonGroup.position.set(skyX - 18, 18 + Math.sin(this.elapsed * 0.5) * 0.25, skyZ - 52);

      // Update foreground/camera atmospheric weather veil
      const wxAlpha = 1 - Math.exp(-3.8 * blendDt);
      this._weatherCurrentOpacity = THREE.MathUtils.lerp(
        this._weatherCurrentOpacity,
        this._weatherTargetOpacity,
        wxAlpha
      );
      const wxCenter = this.splitScreen ? { x: 0, z: 0 } : this._camCurrentLook;
      this.activeWeather.setCenter(wxCenter.x, wxCenter.z);
      this.activeWeather.setOpacityScale(this._weatherCurrentOpacity);
      this.activeWeather.update(dt, this.elapsed);

      // Active tweens
      for (let i = this.tweens.length - 1; i >= 0; i--) {
        const tw = this.tweens[i];
        tw.age += dt;
        const t = Math.min(1, tw.age / tw.duration);
        tw.onUpdate(t);
        if (t >= 1) {
          this.tweens.splice(i, 1);
          if (tw.onComplete) tw.onComplete();
        }
      }

      for (const hook of this.updateHooks) {
        hook(dt, this.elapsed);
      }

      if (this.splitScreen) {
        const w = this._viewWidth;
        const h = this._viewHeight;
        const leftW = Math.floor(w / 2);
        const rightW = w - leftW;
        const { leftCamera, rightCamera } = this.splitScreen;

        this.renderer.setScissorTest(true);

        leftCamera.aspect = Math.max(0.1, leftW / Math.max(1, h));
        leftCamera.updateProjectionMatrix();
        this.renderer.setViewport(0, 0, leftW, h);
        this.renderer.setScissor(0, 0, leftW, h);
        this.renderer.render(this.scene, leftCamera);

        rightCamera.aspect = Math.max(0.1, rightW / Math.max(1, h));
        rightCamera.updateProjectionMatrix();
        this.renderer.setViewport(leftW, 0, rightW, h);
        this.renderer.setScissor(leftW, 0, rightW, h);
        this.renderer.render(this.scene, rightCamera);
      } else {
        this.renderer.setScissorTest(false);
        this.renderer.setViewport(0, 0, this._viewWidth, this._viewHeight);
        this.renderer.render(this.scene, this.camera);
      }
    };
    tick();
  }
}
