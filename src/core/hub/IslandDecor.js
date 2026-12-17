import * as THREE from 'three';
import { MeshFactory } from '../MeshFactory.js';
import { WORLD_CURVE_UNIFORMS, WORLD_CURVE_GLSL_DECL } from '../WorldCurve.js';

let _rimPostGeo = null;
let _rimOrbGeo = null;

function addPerimeterLanterns(hub, island, g) {
  const r = island.radius;
  const bridgeAngles = [];
  for (const br of hub._bridges || []) {
    if (br.a === island.id || br.b === island.id) {
      bridgeAngles.push(Math.atan2(br.midZ - island.z, br.midX - island.x));
    }
  }

  const count = Math.max(10, Math.min(16, Math.round(r * 1.15)));
  const spots = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.19;
    let blocked = false;
    for (const ba of bridgeAngles) {
      const diff = Math.abs(Math.atan2(Math.sin(a - ba), Math.cos(a - ba)));
      if (diff < 0.28) {
        blocked = true;
        break;
      }
    }
    if (!blocked) spots.push(a);
  }
  if (!spots.length) return;

  if (!_rimPostGeo) {
    _rimPostGeo = new THREE.CylinderGeometry(0.11, 0.16, 0.42, 8);
    _rimOrbGeo = new THREE.OctahedronGeometry(0.18, 1);
  }

  const postMat = new THREE.MeshStandardMaterial({
    color: island.rimColor,
    roughness: 0.42,
    metalness: 0.35
  });
  const orbMat = new THREE.MeshStandardMaterial({
    color: island.accent,
    emissive: island.accent,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.2
  });

  const posts = new THREE.InstancedMesh(_rimPostGeo, postMat, spots.length);
  const orbs = new THREE.InstancedMesh(_rimOrbGeo, orbMat, spots.length);
  const dummy = new THREE.Object3D();
  const ringR = r * 0.915;

  spots.forEach((a, idx) => {
    const x = Math.cos(a) * ringR;
    const z = Math.sin(a) * ringR;
    dummy.position.set(x, 0.28, z);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    posts.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(x, 0.62, z);
    dummy.scale.set(1, 1.12, 1);
    dummy.updateMatrix();
    orbs.setMatrixAt(idx, dummy.matrix);
  });
  posts.instanceMatrix.needsUpdate = true;
  orbs.instanceMatrix.needsUpdate = true;
  posts.raycast = () => {};
  orbs.raycast = () => {};
  g.add(posts, orbs);
}

export function addIslandDecor(hub, island) {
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
      hub._animatedProps.push({ mesh: badge, baseY: 1.6, bobAmp: 0.14, spinSpeed: 0.9 });

      ['water', 'earth', 'fire', 'air'].forEach((el, idx) => {
        const orb = MeshFactory.createElementOrb(el);
        orb.scale.setScalar(0.3);
        monument.add(orb);
        hub._centerOrbs.push({ orb, angleOffset: (idx / 4) * Math.PI * 2 });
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
      hub._animatedProps.push({ mesh: badge, baseY: 2.1, bobAmp: 0.12, spinSpeed: 0.8 });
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
        hub._animatedProps.push({ mesh: orb, baseY: 1.9, bobAmp: 0.16, spinSpeed: 1.1 });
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
      hub._bison = MeshFactory.createSkyBisonBuddy({ scale: 0.78 });
      hub._bison.position.set(island.x, 5.4, island.z);
      hub.worldContentGroup.add(hub._bison);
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
        hub._animatedProps.push({ mesh: m, baseY: sp.y, bobAmp: 0.18, spinSpeed: 0.85 });
      }
    } else if (island.id === 'hanukkah') {
      // Grand glowing golden Menorah centerpiece + spinning dreidels + Star of David!
      const menorah = MeshFactory.createMenorah({ scale: 1.28, litCount: 8, includeShamash: true });
      menorah.position.set(0, 0.08, 0);
      g.add(menorah);
      if (menorah.userData.candles) {
        for (const c of menorah.userData.candles) {
          hub._hanukkahFlames.push(c.flame);
        }
      }
      for (const [dx, dz] of [[-r * 0.48, -r * 0.36], [r * 0.48, r * 0.36]]) {
        const dr = MeshFactory.createDreidel({ scale: 1.0, color: 0x2563eb });
        dr.position.set(dx, 0.14, dz);
        g.add(dr);
        hub._animatedProps.push({ mesh: dr, baseY: 0.14, bobAmp: 0.06, spinSpeed: 1.1 });
      }
      const star = MeshFactory.createStarOfDavid({ scale: 0.9, color: 0xfde047 });
      star.position.set(0, 3.55, 0);
      g.add(star);
      hub._animatedProps.push({ mesh: star, baseY: 3.55, bobAmp: 0.12, spinSpeed: 0.65 });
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
      hub._animatedProps.push({ mesh: codeCube, baseY: 2.55, bobAmp: 0.16, spinSpeed: 0.9 });
    } else if (island.id === 'legoland') {
      const brickStack = new THREE.Group();
      const b1 = MeshFactory.createLegoBrick({ cols: 3, rows: 2, color: 0xef4444, scale: 1.05 });
      const b2 = MeshFactory.createLegoBrick({ cols: 2, rows: 2, color: 0xfacc15, scale: 1.05 });
      b2.position.y = 0.44;
      const b3 = MeshFactory.createLegoBrick({ cols: 2, rows: 1, color: 0x2563eb, scale: 1.05 });
      b3.position.y = 0.88;
      brickStack.add(b1, b2, b3);
      brickStack.position.set(0, 0.08, -0.3);
      g.add(brickStack);

      const tree = MeshFactory.createLegoTree({ scale: 0.88 });
      tree.position.set(2.3, 0.08, 1.4);
      g.add(tree);

      const mini = MeshFactory.createLegoMinifigure({ scale: 0.92 });
      mini.position.set(-2.3, 0.08, 1.3);
      g.add(mini);
      hub._skeletons.push(mini); // Reuses cheerful arm-wave animation!
    } else if (island.id === 'mickey') {
      const clubhouse = MeshFactory.createClubhouse({ scale: 1.12 });
      clubhouse.position.set(0, 0.08, -0.35);
      g.add(clubhouse);

      hub._toodles = MeshFactory.createToodles({ scale: 0.92 });
      hub._toodles.position.set(island.x, 4.4, island.z);
      hub.worldContentGroup.add(hub._toodles);
    } else if (island.id === 'arcade') {
      const cab = MeshFactory.createArcadeCabinet({
        neonColor: 0x22d3ee,
        screenLabel: 'ARCADE',
        scale: 1.05
      });
      cab.position.set(0, 0.08, -0.35);
      g.add(cab);

      const inv = MeshFactory.createPixelInvader({ color: 0xec4899, scale: 0.72 });
      inv.position.set(island.x - 2.6, 3.85, island.z);
      hub.worldContentGroup.add(inv);
      hub._arcadeOrbiters.push({ mesh: inv, centerX: island.x, centerZ: island.z, orbitR: r * 0.48, phase: 0 });

      const pac = MeshFactory.createPacHero({ scale: 0.72 });
      pac.position.set(island.x + 2.6, 3.85, island.z);
      hub.worldContentGroup.add(pac);
      hub._arcadeOrbiters.push({ mesh: pac, centerX: island.x, centerZ: island.z, orbitR: r * 0.48, phase: Math.PI });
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
      circuit: '🔌',
      legoland: '🧱',
      mickey: '🐭',
      arcade: '🕹️'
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
    const signY =
      island.id === 'hanukkah'
        ? 5.35
        : island.id === 'christmas' || island.id === 'minecraft' || island.id === 'mickey' || island.id === 'arcade'
        ? 5.15
        : 4.55;
    sign.position.set(0, signY, 0);
    sign.traverse((o) => {
      o.raycast = () => {};
    });
    island.group.add(sign);
    island.sign = sign;

    // Lightweight 2-draw-call instanced rim lanterns/gems along each island's coastline (skipping bridges!)
    addPerimeterLanterns(hub, island, g);
}

/**
 * Wraps Christmas Isle & Hanukkah Isle in a gleaming Fresnel glass snow-globe dome
 * with an ornate wooden/metallic collar that smoothly fades away on entry.
 */
export function addSnowGlobe(hub, island) {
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

    hub._snowGlobes.push({
      id: island.id,
      x: island.x,
      z: island.z,
      radius: r,
      dome,
      uniforms,
      currentFade: 1.0
    });
}
