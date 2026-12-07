import * as THREE from 'three';

export const VoxelCircuitMeshes = {
  /** Creates a crisp Minecraft-style procedural pixel-art voxel texture (cached by kind). */
  _getVoxelTexture(kind) {
    if (!this._voxelTexCache) this._voxelTexCache = new Map();
    if (this._voxelTexCache.has(kind)) return this._voxelTexCache.get(kind);

    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const palettes = {
      grass_top: ['#22c55e', '#16a34a', '#4ade80', '#15803d'],
      grass_side: ['#78350f', '#6b4226', '#5c3a21', '#854d0e'],
      dirt: ['#78350f', '#6b4226', '#5c3a21', '#854d0e'],
      wood: ['#7c2d12', '#6b3416', '#582810', '#8b4513'],
      plank: ['#d97706', '#b45309', '#c26912', '#e08b1b'],
      stone: ['#94a3b8', '#64748b', '#788598', '#475569'],
      brick: ['#b91c1c', '#991b1b', '#c82d2d', '#7f1d1d'],
      gold: ['#facc15', '#eab308', '#fde047', '#ca8a04'],
      diamond: ['#64748b', '#475569', '#38bdf8', '#22d3ee'],
      emerald: ['#64748b', '#475569', '#10b981', '#34d399'],
      leaves: ['#15803d', '#166534', '#22c55e', '#14532d'],
      glass: ['#bae6fd', '#e0f2fe', '#7dd3fc', '#ffffff'],
      craft: ['#b45309', '#92400e', '#d97706', '#78350f'],
      redstone_ore: ['#64748b', '#475569', '#ef4444', '#fca5a5'],
      redstone_block: ['#dc2626', '#b91c1c', '#ef4444', '#991b1b'],
      redstone_lamp_off: ['#5c3a21', '#451a03', '#78350f', '#3b1d0a'],
      redstone_lamp_on: ['#fef08a', '#fde047', '#f59e0b', '#ffffff']
    };
    const pal = palettes[kind] || palettes.stone;

    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const h = (x * 13 + y * 29 + x * y * 7) % 13;
        let col = pal[h % pal.length];
        if (kind === 'grass_side') {
          if (y < 2 || (y === 2 && h % 2 === 0)) {
            col = h % 2 === 0 ? '#22c55e' : '#4ade80';
          }
        } else if (kind === 'plank') {
          col = y % 2 === 0 ? pal[0] : pal[1];
          if (y === 3 || y === 7) col = '#78350f';
        } else if (kind === 'brick') {
          const isMortar = y % 2 === 1 || (x + (Math.floor(y / 2) % 2) * 2) % 4 === 0;
          col = isMortar ? '#e2e8f0' : pal[h % 3];
        } else if (kind === 'diamond' || kind === 'emerald' || kind === 'redstone_ore') {
          const isOre = (x === 2 && y === 2) || (x === 3 && y === 2) || (x === 5 && y === 4) || (x === 2 && y === 5) || (x === 5 && y === 5);
          col = isOre ? pal[2 + (h % 2)] : pal[h % 2];
        } else if (kind === 'redstone_lamp_off' || kind === 'redstone_lamp_on') {
          const isFrame = x === 0 || y === 0 || x === 7 || y === 7 || ((x === 3 || x === 4) && (y === 0 || y === 7));
          const isCenter = x >= 2 && x <= 5 && y >= 2 && y <= 5;
          if (kind === 'redstone_lamp_on') {
            col = isFrame ? '#78350f' : isCenter ? '#ffffff' : pal[h % 2];
          } else {
            col = isFrame ? '#292524' : isCenter ? '#78350f' : pal[h % 2];
          }
        } else if (kind === 'glass') {
          const isBorder = x === 0 || y === 0 || x === 7 || y === 7;
          const isGlint = (x === 2 && y === 2) || (x === 3 && y === 1);
          col = isBorder ? '#38bdf8' : isGlint ? '#ffffff' : '#bae6fd';
        } else if (kind === 'craft') {
          const isGrid = x === 0 || y === 0 || x === 7 || y === 7 || x === 3 || x === 5 || y === 3 || y === 5;
          col = isGrid ? '#451a03' : pal[h % 3];
        }
        ctx.fillStyle = col;
        ctx.fillRect(x * 8, y * 8, 8, 8);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    tex.userData.__shared = true;
    this._voxelTexCache.set(kind, tex);
    return tex;
  },

  _getVoxelBoxGeo(size = 1.0, isGrass = false) {
    if (!this._voxelGeoCache) this._voxelGeoCache = new Map();
    const key = `${Number(size).toFixed(3)}:${isGrass ? 'grass' : 'std'}`;
    if (this._voxelGeoCache.has(key)) return this._voxelGeoCache.get(key);
    const geo = new THREE.BoxGeometry(size, size, size);
    if (isGrass && geo.index) {
      // Reorder the 36 BoxGeometry indices into 3 contiguous groups (4 sides, top, bottom) -> 3 calls instead of 6!
      const src = geo.index.array;
      const reordered = new src.constructor(36);
      // +X (0..5), -X (6..11), +Z (24..29), -Z (30..35) -> materialIndex 0 (sides)
      reordered.set(src.subarray(0, 12), 0);
      reordered.set(src.subarray(24, 36), 12);
      // +Y (12..17) -> materialIndex 1 (top)
      reordered.set(src.subarray(12, 18), 24);
      // -Y (18..23) -> materialIndex 2 (bottom)
      reordered.set(src.subarray(18, 24), 30);
      geo.setIndex(new THREE.BufferAttribute(reordered, 1));
      geo.clearGroups();
      geo.addGroup(0, 24, 0);
      geo.addGroup(24, 6, 1);
      geo.addGroup(30, 6, 2);
    } else {
      geo.clearGroups();
    }
    geo.userData.__shared = true;
    this._voxelGeoCache.set(key, geo);
    return geo;
  },

  createVoxelBlock(kind = 'grass', { size = 1.0 } = {}) {
    if (kind === 'grass') {
      const geo = this._getVoxelBoxGeo(size, true);
      const topMat = new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('grass_top'), roughness: 0.78 });
      const sideMat = new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('grass_side'), roughness: 0.82 });
      const botMat = new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('dirt'), roughness: 0.88 });
      const m = new THREE.Mesh(geo, [sideMat, topMat, botMat]);
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    }
    const geo = this._getVoxelBoxGeo(size, false);
    const isGlass = kind === 'glass';
    const mat = new THREE.MeshStandardMaterial({
      map: this._getVoxelTexture(kind),
      roughness: isGlass ? 0.15 : kind === 'gold' || kind === 'diamond' ? 0.28 : 0.75,
      metalness: kind === 'gold' ? 0.65 : kind === 'diamond' ? 0.35 : 0.05,
      transparent: isGlass,
      opacity: isGlass ? 0.68 : 1.0
    });
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = !isGlass;
    m.receiveShadow = true;
    return m;
  },

  createVoxelTree({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const blockGeo = this._getVoxelBoxGeo(0.72, false);
    const woodMat = new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('wood'), roughness: 0.78 });
    const leafMat = new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('leaves'), roughness: 0.78 });

    // Batch all 3 trunk voxels into 1 InstancedMesh & all 14 leaf voxels into 1 InstancedMesh (17 -> 2 draw calls!)
    const dummy = new THREE.Object3D();
    const trunkInst = new THREE.InstancedMesh(blockGeo, woodMat, 3);
    trunkInst.castShadow = true;
    trunkInst.receiveShadow = true;
    for (let y = 0; y < 3; y++) {
      dummy.position.set(0, 0.36 + y * 0.72, 0);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(y, dummy.matrix);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    group.add(trunkInst);

    const leafCoords = [
      [-1, 3, -1], [0, 3, -1], [1, 3, -1],
      [-1, 3, 0], [0, 3, 0], [1, 3, 0],
      [-1, 3, 1], [0, 3, 1], [1, 3, 1],
      [-1, 4, 0], [1, 4, 0], [0, 4, -1], [0, 4, 1], [0, 4, 0]
    ];
    const leafInst = new THREE.InstancedMesh(blockGeo, leafMat, leafCoords.length);
    leafInst.castShadow = true;
    leafInst.receiveShadow = true;
    for (let i = 0; i < leafCoords.length; i++) {
      const [lx, ly, lz] = leafCoords[i];
      dummy.position.set(lx * 0.72, 0.36 + ly * 0.72, lz * 0.72);
      dummy.updateMatrix();
      leafInst.setMatrixAt(i, dummy.matrix);
    }
    leafInst.instanceMatrix.needsUpdate = true;
    group.add(leafInst);

    group.scale.setScalar(scale);
    return group;
  },

  createVoxelHouse({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const s = 0.68;
    // Stone base + oak walls
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(s * 4, s * 1.1, s * 3.4),
      new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('stone'), roughness: 0.8 })
    );
    base.position.y = s * 0.55;
    base.castShadow = true;
    group.add(base);

    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(s * 3.8, s * 2.2, s * 3.2),
      new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('plank'), roughness: 0.75 })
    );
    walls.position.y = s * 2.15;
    walls.castShadow = true;
    group.add(walls);

    // Door & glass windows
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(s * 0.9, s * 1.65, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x582810, roughness: 0.8 })
    );
    door.position.set(0, s * 1.3, s * 1.64);
    group.add(door);

    for (const wx of [-s * 1.15, s * 1.15]) {
      const win = this.createVoxelBlock('glass', { size: s * 0.75 });
      win.position.set(wx, s * 2.25, s * 1.56);
      group.add(win);
    }

    // Stepped voxel roof
    for (let tier = 0; tier < 3; tier++) {
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(s * (4.4 - tier * 1.0), s * 0.55, s * (3.8 - tier * 0.75)),
        new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('brick'), roughness: 0.75 })
      );
      roof.position.y = s * (3.45 + tier * 0.55);
      roof.castShadow = true;
      group.add(roof);
    }

    // Warm glowing Minecraft torch beside the door!
    const torchStick = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.42, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x78350f })
    );
    torchStick.position.set(s * 0.72, s * 1.75, s * 1.74);
    group.add(torchStick);
    const torchFlame = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.14, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    torchFlame.position.set(s * 0.72, s * 2.02, s * 1.74);
    group.add(torchFlame);

    group.scale.setScalar(scale);
    return group;
  },

  /** Blocky Minecraft-style Villager NPC with walking rig. */
  createVoxelVillager({ scale = 1, robeColor = 0x15803d } = {}) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    const robeMat = new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.7 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.65 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.8 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.24), pantsMat);
    leftLeg.position.set(-0.14, 0.28, 0);
    leftLeg.castShadow = true;
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.24), pantsMat);
    rightLeg.position.set(0.14, 0.28, 0);
    rightLeg.castShadow = true;
    rig.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.76, 0.36), robeMat);
    torso.position.y = 0.94;
    torso.castShadow = true;
    rig.add(torso);

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.22), robeMat);
    leftArm.position.set(-0.4, 0.94, 0.08);
    leftArm.rotation.x = -0.35;
    leftArm.castShadow = true;
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.22), robeMat);
    rightArm.position.set(0.4, 0.94, 0.08);
    rightArm.rotation.x = -0.35;
    rightArm.castShadow = true;
    rig.add(leftArm, rightArm);

    // Tall blocky villager head + iconic big nose!
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.48), skinMat);
    head.position.y = 1.64;
    head.castShadow = true;
    rig.add(head);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.18), skinMat);
    nose.position.set(0, 1.54, 0.29);
    rig.add(nose);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.04), pantsMat);
    brow.position.set(0, 1.72, 0.25);
    rig.add(brow);

    for (const ex of [-0.12, 0.12]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.03), eyeMat);
      eye.position.set(ex, 1.64, 0.25);
      rig.add(eye);
    }

    group.userData = { rig, leftLeg, rightLeg, leftArm, rightArm };
    group.scale.setScalar(scale);
    return group;
  },

  /** Adorable blocky Minecraft-style wandering Sheep NPC. */
  createVoxelSheep({ scale = 1, woolColor = 0xf8fafc } = {}) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    const woolMat = new THREE.MeshStandardMaterial({ color: woolColor, roughness: 0.85 });
    const faceMat = new THREE.MeshStandardMaterial({ color: 0xfde2d2, roughness: 0.7 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.64, 1.05), woolMat);
    body.position.y = 0.74;
    body.castShadow = true;
    rig.add(body);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.5), faceMat);
    head.position.set(0, 0.92, 0.66);
    head.castShadow = true;
    rig.add(head);

    const woolCap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.46), woolMat);
    woolCap.position.set(0, 1.12, 0.62);
    rig.add(woolCap);

    for (const ex of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), eyeMat);
      eye.position.set(ex, 0.96, 0.92);
      rig.add(eye);
    }

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.18), faceMat);
    leftLeg.position.set(-0.22, 0.23, 0.34);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.18), faceMat);
    rightLeg.position.set(0.22, 0.23, 0.34);
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.18), faceMat);
    leftArm.position.set(-0.22, 0.23, -0.34);
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.18), faceMat);
    rightArm.position.set(0.22, 0.23, -0.34);
    rig.add(leftLeg, rightLeg, leftArm, rightArm);

    group.userData = { rig, leftLeg, rightLeg, leftArm, rightArm };
    group.scale.setScalar(scale);
    return group;
  },

  /** 3D CPU Microchip with instanced metallic DIP pins & glowing golden core! */
  createMicrochip({ scale = 1, glowColor = 0x34d399 } = {}) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.25 });
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.82 });
    const coreMat = new THREE.MeshStandardMaterial({
      color: glowColor,
      emissive: glowColor,
      emissiveIntensity: 0.72,
      roughness: 0.25
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.36, 1.5), bodyMat);
    body.position.y = 0.26;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Recessed glowing core square on top of the chip
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.68), coreMat);
    core.position.y = 0.46;
    group.add(core);

    // Instanced golden DIP legs on all 4 sides (16 pins in 1 draw call!)
    const pinGeo = new THREE.BoxGeometry(0.11, 0.2, 0.28);
    const pinsInst = new THREE.InstancedMesh(pinGeo, pinMat, 16);
    const dummy = new THREE.Object3D();
    let idx = 0;
    const offsets = [-0.48, -0.16, 0.16, 0.48];
    for (const off of offsets) {
      // North & South sides
      for (const sz of [-0.84, 0.84]) {
        dummy.position.set(off, 0.14, sz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        pinsInst.setMatrixAt(idx++, dummy.matrix);
      }
      // East & West sides
      for (const sx of [-0.84, 0.84]) {
        dummy.position.set(sx, 0.14, off);
        dummy.rotation.set(0, Math.PI / 2, 0);
        dummy.updateMatrix();
        pinsInst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    pinsInst.instanceMatrix.needsUpdate = true;
    group.add(pinsInst);

    group.scale.setScalar(scale);
    return group;
  },

  /** 3D Circuit Board LED component (metallic legs + dome bulb). */
  createCircuitLED({ color = 0x22d3ee, lit = true, scale = 1 } = {}) {
    const group = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: lit ? color : 0x475569,
      emissive: lit ? color : 0x000000,
      emissiveIntensity: lit ? 0.95 : 0,
      roughness: 0.18,
      metalness: 0.1
    });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.14, 14), baseMat);
    base.position.y = 0.07;
    group.add(base);

    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.38, 14), bulbMat);
    cyl.position.y = 0.33;
    cyl.castShadow = true;
    group.add(cyl);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), bulbMat);
    dome.position.y = 0.52;
    group.add(dome);

    for (const lx of [-0.1, 0.1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 6), legMat);
      leg.position.set(lx, 0.02, 0);
      group.add(leg);
    }

    group.userData.bulbMat = bulbMat;
    group.userData.ledColor = color;
    group.scale.setScalar(scale);
    return group;
  },

  /** Adorable 3D programmable Code-Bot with glowing visor, antenna LED, and directional arrow! */
  createCodeBot({ scale = 1, accentColor = 0x38bdf8 } = {}) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.28 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.38, metalness: 0.35 });
    const visorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.4 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.85,
      roughness: 0.2
    });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });

    // Twin wheels/treads
    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 14), wheelMat);
    leftLeg.rotation.z = Math.PI / 2;
    leftLeg.position.set(-0.38, 0.22, 0);
    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 14), wheelMat);
    rightLeg.rotation.z = Math.PI / 2;
    rightLeg.position.set(0.38, 0.22, 0);
    rig.add(leftLeg, rightLeg);

    // Rounded chassis
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.56), bodyMat);
    torso.position.y = 0.56;
    torso.castShadow = true;
    rig.add(torso);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.6), trimMat);
    belt.position.y = 0.36;
    rig.add(belt);

    // Bright glowing forward-pointing arrow badge on front chest (+Z is forward!)
    const arrowCone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 3), glowMat);
    arrowCone.rotation.x = Math.PI / 2;
    arrowCone.position.set(0, 0.58, 0.34);
    rig.add(arrowCone);

    // Arms
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.16), trimMat);
    leftArm.position.set(-0.44, 0.6, 0.04);
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.16), trimMat);
    rightArm.position.set(0.44, 0.6, 0.04);
    rig.add(leftArm, rightArm);

    // Cute wide screen head with glowing cyan eyes
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.5), bodyMat);
    head.position.y = 1.12;
    head.castShadow = true;
    rig.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.08), visorMat);
    visor.position.set(0, 1.14, 0.24);
    rig.add(visor);

    for (const ex of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.04), glowMat);
      eye.position.set(ex, 1.14, 0.28);
      rig.add(eye);
    }

    // Antenna + blinking LED tip
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 6), trimMat);
    stem.position.y = 1.44;
    rig.add(stem);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), glowMat);
    tip.position.y = 1.6;
    rig.add(tip);

    group.userData = { rig, leftLeg, rightLeg, leftArm, rightArm, antennaTip: tip, glowMat };
    group.scale.setScalar(scale);
    return group;
  },

  /** Authentic Minecraft Redstone Torch (wood stick + glowing crimson crystal tip). */
  createRedstoneTorch({ scale = 1, lit = true } = {}) {
    const group = new THREE.Group();
    const stick = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.78, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    stick.position.y = 0.39;
    stick.castShadow = true;
    group.add(stick);

    const tipMat = new THREE.MeshStandardMaterial({
      color: lit ? 0xef4444 : 0x5c1a1a,
      emissive: lit ? 0xdc2626 : 0x000000,
      emissiveIntensity: lit ? 1.1 : 0,
      roughness: 0.25
    });
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), tipMat);
    tip.position.y = 0.86;
    group.add(tip);

    group.userData = { tipMat, tip };
    group.scale.setScalar(scale);
    return group;
  },

  /** Authentic Minecraft Redstone Lever (cobblestone base + pivoting handle). */
  createRedstoneLever({ scale = 1, on = false } = {}) {
    const group = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.22, 0.68),
      new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('stone'), roughness: 0.85 })
    );
    base.position.y = 0.11;
    base.castShadow = true;
    group.add(base);

    const pivot = new THREE.Group();
    pivot.position.y = 0.2;
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.72, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 })
    );
    handle.position.y = 0.34;
    handle.castShadow = true;
    pivot.add(handle);

    const knobMat = new THREE.MeshStandardMaterial({
      color: on ? 0xef4444 : 0x94a3b8,
      emissive: on ? 0xdc2626 : 0x000000,
      emissiveIntensity: on ? 0.9 : 0
    });
    const knob = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.2), knobMat);
    knob.position.y = 0.7;
    pivot.add(knob);

    pivot.rotation.x = on ? 0.55 : -0.55;
    group.add(pivot);

    group.userData = { pivot, knobMat };
    group.scale.setScalar(scale);
    return group;
  },

  /** Authentic Minecraft Redstone Lamp block (dark wood-framed glass when off -> warm golden glow when powered!). */
  createRedstoneLamp({ scale = 1, lit = false } = {}) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      map: this._getVoxelTexture(lit ? 'redstone_lamp_on' : 'redstone_lamp_off'),
      emissive: lit ? 0xf59e0b : 0x000000,
      emissiveIntensity: lit ? 0.85 : 0,
      roughness: lit ? 0.25 : 0.75
    });
    const box = new THREE.Mesh(this._getVoxelBoxGeo(0.92, false), mat);
    box.position.y = 0.46;
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);

    group.userData = {
      mat,
      box,
      setLit: (isLit) => {
        mat.map = this._getVoxelTexture(isLit ? 'redstone_lamp_on' : 'redstone_lamp_off');
        mat.emissive.setHex(isLit ? 0xf59e0b : 0x000000);
        mat.emissiveIntensity = isLit ? 0.88 : 0;
        mat.roughness = isLit ? 0.25 : 0.75;
        mat.needsUpdate = true;
      }
    };
    group.scale.setScalar(scale);
    return group;
  },

  /** Authentic Minecraft Redstone Repeater (stone slab + directional arrow + twin redstone torches). */
  createRedstoneRepeater({ scale = 1, powered = false } = {}) {
    const group = new THREE.Group();
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.2, 0.88),
      new THREE.MeshStandardMaterial({ map: this._getVoxelTexture('stone'), roughness: 0.8 })
    );
    slab.position.y = 0.1;
    slab.castShadow = true;
    group.add(slab);

    const torchMat = new THREE.MeshStandardMaterial({
      color: powered ? 0xef4444 : 0x6b1d1d,
      emissive: powered ? 0xdc2626 : 0x000000,
      emissiveIntensity: powered ? 1.15 : 0
    });
    const arrowMat = new THREE.MeshStandardMaterial({
      color: powered ? 0xfef08a : 0x475569,
      emissive: powered ? 0xf59e0b : 0x000000,
      emissiveIntensity: powered ? 0.8 : 0
    });

    // Twin mini torches pointing forward (+Z)
    for (const tz of [-0.22, 0.22]) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), torchMat);
      t.position.set(0, 0.34, tz);
      group.add(t);
    }
    // Crisp directional chevron arrow pointing along +Z
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 3), arrowMat);
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.24, 0.02);
    group.add(arrow);

    group.userData = {
      torchMat,
      arrowMat,
      setPowered: (isOn) => {
        torchMat.color.setHex(isOn ? 0xef4444 : 0x6b1d1d);
        torchMat.emissive.setHex(isOn ? 0xdc2626 : 0x000000);
        torchMat.emissiveIntensity = isOn ? 1.15 : 0;
        arrowMat.color.setHex(isOn ? 0xfef08a : 0x475569);
        arrowMat.emissive.setHex(isOn ? 0xf59e0b : 0x000000);
        arrowMat.emissiveIntensity = isOn ? 0.8 : 0;
      }
    };
    group.scale.setScalar(scale);
    return group;
  }
};
