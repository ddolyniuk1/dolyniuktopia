import * as THREE from 'three';

export const SpookyAvatarMeshes = {
  createSkeleton({ scale = 1, hatColor = null } = {}) {
    const group = new THREE.Group();
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });

    // Skull
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), boneMat);
    skull.position.y = 1.85;
    skull.castShadow = true;
    group.add(skull);

    // Jaw
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.4), boneMat);
    jaw.position.set(0, 1.5, 0.08);
    jaw.castShadow = true;
    group.add(jaw);

    // Friendly big cartoon eyes
    for (const sx of [-0.15, 0.15]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), darkMat);
      eye.position.set(sx, 1.88, 0.36);
      group.add(eye);
      const gleam = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      gleam.position.set(sx + 0.03, 1.91, 0.45);
      group.add(gleam);
    }

    // Optional police or witch hat!
    if (hatColor !== null) {
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.08, 16),
        new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.5 })
      );
      brim.position.y = 2.22;
      group.add(brim);
      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.4, 0.26, 16),
        new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.5 })
      );
      top.position.y = 2.38;
      group.add(top);
    }

    // Spine
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.82, 8), boneMat);
    spine.position.y = 1.05;
    spine.castShadow = true;
    group.add(spine);

    // Xylophone ribs!
    const ribColors = [0xf43f5e, 0xf97316, 0xfacc15, 0x22c55e];
    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.58 - i * 0.04, 8),
        new THREE.MeshStandardMaterial({
          color: ribColors[i],
          emissive: ribColors[i],
          emissiveIntensity: 0.2
        })
      );
      rib.rotation.z = Math.PI / 2;
      rib.position.set(0, 1.28 - i * 0.14, 0.06);
      rib.castShadow = true;
      group.add(rib);
    }

    // Pelvis
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.26), boneMat);
    pelvis.position.y = 0.62;
    group.add(pelvis);

    // Arms (saved for dancing!)
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.62, 8), boneMat);
    leftArm.position.set(-0.42, 1.15, 0);
    leftArm.rotation.z = 0.45;
    leftArm.castShadow = true;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.62, 8), boneMat);
    rightArm.position.set(0.42, 1.15, 0);
    rightArm.rotation.z = -0.45;
    rightArm.castShadow = true;
    group.add(rightArm);

    // Legs
    for (const sx of [-0.16, 0.16]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.58, 8), boneMat);
      leg.position.set(sx, 0.3, 0);
      leg.castShadow = true;
      group.add(leg);
    }

    group.userData.leftArm = leftArm;
    group.userData.rightArm = rightArm;
    group.userData.skull = skull;
    group.scale.setScalar(scale);
    return group;
  },

  createPumpkin({ scale = 1, glowing = true } = {}) {
    const group = new THREE.Group();
    const orangeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.5,
      emissive: glowing ? 0xea580c : 0x000000,
      emissiveIntensity: glowing ? 0.25 : 0
    });

    // Ridged lobes
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 12), orangeMat);
      lobe.scale.set(0.82, 0.85, 0.82);
      lobe.position.set(Math.cos(a) * 0.16, 0.42, Math.sin(a) * 0.16);
      lobe.castShadow = true;
      group.add(lobe);
    }

    // Stem
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.11, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 })
    );
    stem.position.y = 0.85;
    stem.rotation.z = 0.15;
    group.add(stem);

    // Glowing carved eyes & happy smile
    const faceMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const sx of [-0.16, 0.16]) {
      const eye = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 3), faceMat);
      eye.position.set(sx, 0.52, 0.48);
      group.add(eye);
    }
    const smile = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.08), faceMat);
    smile.position.set(0, 0.3, 0.5);
    group.add(smile);

    group.scale.setScalar(scale);
    return group;
  },

  createGhost({ scale = 1, color = 0xe0f2fe } = {}) {
    const group = new THREE.Group();
    const ghostMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.25,
      roughness: 0.35,
      transparent: true,
      opacity: 0.92
    });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 16), ghostMat);
    head.position.y = 0.95;
    head.castShadow = true;
    group.add(head);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.72, 16), ghostMat);
    body.position.y = 0.58;
    body.castShadow = true;
    group.add(body);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const sx of [-0.15, 0.15]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), eyeMat);
      eye.position.set(sx, 1.0, 0.4);
      group.add(eye);
    }
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), eyeMat);
    mouth.scale.set(1, 1.3, 0.6);
    mouth.position.set(0, 0.82, 0.42);
    group.add(mouth);

    group.scale.setScalar(scale);
    return group;
  },

  createPoliceCruiser({ scale = 1, bodyColor = 0x1e3a8a } = {}) {
    const group = new THREE.Group();
    const navyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.3 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.2 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

    // Lower body
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.75, 1.35), navyMat);
    chassis.position.y = 0.55;
    chassis.castShadow = true;
    group.add(chassis);

    // White police doors
    const doors = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 1.39), whiteMat);
    doors.position.y = 0.56;
    group.add(doors);

    // Gold stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.12, 1.4), goldMat);
    stripe.position.y = 0.48;
    group.add(stripe);

    // Cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.62, 1.16), whiteMat);
    cabin.position.set(-0.08, 1.18, 0);
    cabin.castShadow = true;
    group.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.42, 1.05), glassMat);
    windshield.position.set(-0.08, 1.2, 0);
    group.add(windshield);

    // Lightbar (Red & Blue)
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.4
    });
    const blueMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x3b82f6,
      emissiveIntensity: 1.4
    });
    const redLight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.48), redMat);
    redLight.position.set(-0.08, 1.58, -0.26);
    group.add(redLight);

    const blueLight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.48), blueMat);
    blueLight.position.set(-0.08, 1.58, 0.26);
    group.add(blueLight);

    // Headlights
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const sz of [-0.42, 0.42]) {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), headMat);
      hl.position.set(1.31, 0.58, sz);
      group.add(hl);
    }

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14);
    wheelGeo.rotateX(Math.PI / 2);
    for (const wx of [-0.8, 0.8]) {
      for (const wz of [-0.68, 0.68]) {
        const wheel = new THREE.Mesh(wheelGeo, tireMat);
        wheel.position.set(wx, 0.32, wz);
        wheel.castShadow = true;
        group.add(wheel);
      }
    }

    group.userData.redLight = redMat;
    group.userData.blueLight = blueMat;
    group.scale.setScalar(scale);
    return group;
  },

  createPoliceBadge({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.7,
      roughness: 0.25,
      emissive: 0xd97706,
      emissiveIntensity: 0.18
    });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 6), goldMat);
    disc.rotation.x = Math.PI / 2;
    group.add(disc);
    const center = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.18, 16),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.3, roughness: 0.35 })
    );
    center.rotation.x = Math.PI / 2;
    group.add(center);
    group.scale.setScalar(scale);
    return group;
  },

  createGoosebumpsBook({ scale = 1, slimeColor = 0x4ade80 } = {}) {
    const group = new THREE.Group();
    const coverMat = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.55 });
    const pageMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });
    const slimeMat = new THREE.MeshStandardMaterial({
      color: slimeColor,
      emissive: slimeColor,
      emissiveIntensity: 0.55,
      roughness: 0.2
    });

    const pages = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.34, 2.2), pageMat);
    pages.castShadow = true;
    group.add(pages);

    const topCover = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 2.3), coverMat);
    topCover.position.y = 0.2;
    topCover.castShadow = true;
    group.add(topCover);

    const botCover = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 2.3), coverMat);
    botCover.position.y = -0.2;
    group.add(botCover);

    // Eerie Goosebumps-style neon slime drips across the top!
    for (let i = -2; i <= 2; i++) {
      const drip = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (Math.abs(i) % 2) * 0.06, 10, 10), slimeMat);
      drip.scale.set(1, 1.5, 0.8);
      drip.position.set(i * 0.33, 0.24, -0.75 + (i % 2) * 0.25);
      group.add(drip);
    }
    const slimePuddle = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.05, 16), slimeMat);
    slimePuddle.position.set(0, 0.25, 0.15);
    group.add(slimePuddle);

    group.scale.setScalar(scale);
    return group;
  },

  createCauldron({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.45 });
    const slimeMat = new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      emissive: 0x22c55e,
      emissiveIntensity: 0.8,
      roughness: 0.2
    });

    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14, 0, Math.PI * 2, 0.5, Math.PI - 0.5), ironMat);
    pot.position.y = 0.88;
    pot.castShadow = true;
    group.add(pot);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.11, 10, 24), ironMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.45;
    group.add(rim);

    const brew = new THREE.Mesh(new THREE.CircleGeometry(0.78, 24), slimeMat);
    brew.rotation.x = -Math.PI / 2;
    brew.position.y = 1.4;
    group.add(brew);

    group.scale.setScalar(scale);
    return group;
  },

  createMetalPlate(label, { width = 1.75, height = 1.4, dotCount = 0 } = {}) {
    const group = new THREE.Group();
    const subtext = dotCount > 0 ? '●'.repeat(Math.min(dotCount, 8)) : '';
    const tile = this.createBlockTile(label, {
      width,
      height,
      depth: 0.36,
      color: 0x64748b,
      bg: '#334155',
      fg: '#f8fafc',
      border: '#34d399',
      subtext,
      metalness: 0.72,
      roughness: 0.28
    });
    group.add(tile);

    // Metallic corner bolts
    const boltMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
    for (const bx of [-width * 0.38, width * 0.38]) {
      for (const by of [-height * 0.36, height * 0.36]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 8), boltMat);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(bx, by, 0);
        group.add(bolt);
      }
    }
    return group;
  },

  createMeteorite(label, { scale = 1 } = {}) {
    const group = new THREE.Group();
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.65,
      roughness: 0.55,
      flatShading: true
    });
    const veinMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.7,
      roughness: 0.3
    });

    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 0), rockMat);
    rock.castShadow = true;
    group.add(rock);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), veinMat);
    core.scale.set(0.96, 0.35, 0.96);
    group.add(core);

    const badge = this.createBlockTile(label, {
      width: 1.05,
      height: 1.05,
      depth: 0.25,
      color: 0x0f172a,
      bg: '#064e3b',
      fg: '#ecfdf5',
      border: '#34d399'
    });
    badge.position.z = 0.82;
    group.add(badge);

    group.scale.setScalar(scale);
    return group;
  },

  createCabbage({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const outerMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.55 });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 12), innerMat);
    core.castShadow = true;
    group.add(core);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), outerMat);
      leaf.scale.set(1.1, 0.95, 0.7);
      leaf.position.set(Math.cos(a) * 0.18, -0.02, Math.sin(a) * 0.18);
      leaf.castShadow = true;
      group.add(leaf);
    }
    group.scale.setScalar(scale);
    return group;
  },

  createCabbageCart({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });

    const bed = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 2.1), woodMat);
    bed.position.y = 0.72;
    bed.castShadow = true;
    bed.receiveShadow = true;
    group.add(bed);

    const sideConfigs = [
      [3.4, 0.62, 0.16, 0, 1.05, 1.0],
      [3.4, 0.62, 0.16, 0, 1.05, -1.0],
      [0.16, 0.62, 2.1, -1.65, 1.05, 0],
      [0.16, 0.62, 2.1, 1.65, 1.05, 0]
    ];
    for (const [w, h, d, x, y, z] of sideConfigs) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), rimMat);
      wall.position.set(x, y, z);
      wall.castShadow = true;
      group.add(wall);
    }

    // Wooden spoked-style wheels
    const wheelGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.18, 14);
    wheelGeo.rotateX(Math.PI / 2);
    for (const wz of [-1.15, 1.15]) {
      const wheel = new THREE.Mesh(wheelGeo, rimMat);
      wheel.position.set(0, 0.55, wz);
      wheel.castShadow = true;
      group.add(wheel);
    }

    // Cart handles
    for (const hz of [-0.6, 0.6]) {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), rimMat);
      handle.rotation.z = Math.PI / 2;
      handle.position.set(-2.2, 0.85, hz);
      group.add(handle);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createElementOrb(element = 'air', { label = '', emoji = '' } = {}) {
    const palette = {
      water: { color: 0x0ea5e9, ring: 0x7dd3fc, bg: '#0c4a6e' },
      earth: { color: 0x10b981, ring: 0x6ee7b7, bg: '#064e3b' },
      fire: { color: 0xf97316, ring: 0xfde047, bg: '#7c2d12' },
      air: { color: 0x38bdf8, ring: 0xe0f2fe, bg: '#1e3a8a' },
      metal: { color: 0x94a3b8, ring: 0x34d399, bg: '#1e293b' }
    };
    const theme = palette[element] || palette.air;
    const group = new THREE.Group();

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 20, 20),
      new THREE.MeshStandardMaterial({
        color: theme.color,
        emissive: theme.color,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        transparent: true,
        opacity: 0.88
      })
    );
    orb.castShadow = true;
    group.add(orb);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.12, 0.07, 10, 28),
      new THREE.MeshBasicMaterial({ color: theme.ring })
    );
    ring.rotation.x = Math.PI / 2.4;
    group.add(ring);
    group.userData.ring = ring;

    if (label || emoji) {
      const sign = this.createBlockTile(label, {
        width: 1.5,
        height: 1.05,
        depth: 0.2,
        color: theme.color,
        bg: theme.bg,
        fg: '#ffffff',
        border: '#fef08a',
        emoji
      });
      sign.position.set(0, 0, 1.22);
      group.add(sign);
    }
    return group;
  },

  createSkyBisonBuddy({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
    const brownMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.82, 16, 16), furMat);
    body.scale.set(1.25, 0.9, 0.95);
    body.position.y = 0.95;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 16), furMat);
    head.position.set(0.85, 1.08, 0);
    head.castShadow = true;
    group.add(head);

    // Classic forehead arrow tribute
    const arrow = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.26), brownMat);
    arrow.position.set(0.92, 1.58, 0);
    group.add(arrow);

    // Flat beaver-like tail
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 0.66), brownMat);
    tail.position.set(-1.28, 0.85, 0);
    group.add(tail);

    // 6 cute stubby legs
    for (const lx of [-0.55, 0, 0.55]) {
      for (const lz of [-0.45, 0.45]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.55, 10), furMat);
        leg.position.set(lx, 0.35, lz);
        leg.castShadow = true;
        group.add(leg);
      }
    }

    for (const ez of [-0.24, 0.24]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeMat);
      eye.position.set(1.36, 1.15, ez);
      group.add(eye);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createTombstone(label = 'BOO', { scale = 1 } = {}) {
    const group = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.32), stoneMat);
    base.position.y = 0.55;
    base.castShadow = true;
    group.add(base);

    const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.32, 16), stoneMat);
    arch.rotation.x = Math.PI / 2;
    arch.position.y = 1.1;
    arch.castShadow = true;
    group.add(arch);

    if (label) {
      const plaque = this.createBlockTile(label, {
        width: 0.82,
        height: 0.82,
        depth: 0.08,
        color: 0x475569,
        bg: '#1e293b',
        fg: '#f8fafc',
        border: '#94a3b8'
      });
      plaque.position.set(0, 0.8, 0.18);
      group.add(plaque);
    }

    group.scale.setScalar(scale);
    return group;
  }
};
