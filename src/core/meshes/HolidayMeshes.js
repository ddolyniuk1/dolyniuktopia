import * as THREE from 'three';

export const HolidayMeshes = {
  createGingerbreadHouse({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const cookieMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 });
    const icingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
    const redCandy = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
    const greenCandy = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35 });
    const windowGlow = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const walls = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 2.2), cookieMat);
    walls.position.y = 0.85;
    walls.castShadow = true;
    walls.receiveShadow = true;
    group.add(walls);

    // Snow icing base trim
    const snowTrim = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 2.4), icingMat);
    snowTrim.position.y = 0.09;
    group.add(snowTrim);

    // Pitched roof (4-sided cone rotated 45 deg or two sloped slabs)
    const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.18, 2.45), roofMat);
    roofLeft.position.set(-0.68, 2.1, 0);
    roofLeft.rotation.z = 0.62;
    roofLeft.castShadow = true;
    group.add(roofLeft);

    const roofRight = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.18, 2.45), roofMat);
    roofRight.position.set(0.68, 2.1, 0);
    roofRight.rotation.z = -0.62;
    roofRight.castShadow = true;
    group.add(roofRight);

    // Snow frosting cap along roof ridge
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.5, 12), icingMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.y = 2.62;
    group.add(ridge);

    // Peppermint gumdrops along roof edge
    for (let i = -2; i <= 2; i++) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 10),
        i % 2 === 0 ? redCandy : greenCandy
      );
      drop.position.set(i * 0.45, 2.66, 1.15);
      group.add(drop);
    }

    // Warm glowing arched door & windows
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.95, 0.12), windowGlow);
    door.position.set(0, 0.5, 1.1);
    group.add(door);

    for (const wx of [-0.75, 0.75]) {
      const win = new THREE.Mesh(new THREE.CircleGeometry(0.24, 16), windowGlow);
      win.position.set(wx, 1.05, 1.12);
      group.add(win);
    }

    // Chimney
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.75, 0.45), redCandy);
    chimney.position.set(0.7, 2.45, -0.45);
    group.add(chimney);

    group.scale.setScalar(scale);
    return group;
  },

  createHotChocolateMug({ scale = 1, cupColor = 0xdc2626 } = {}) {
    const group = new THREE.Group();
    const mugMat = new THREE.MeshStandardMaterial({ color: cupColor, roughness: 0.3 });
    const cocoaMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.25 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.25, 1.9, 28), mugMat);
    body.position.y = 0.95;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.14, 10, 20), mugMat);
    handle.position.set(1.5, 0.98, 0);
    group.add(handle);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.09, 10, 28), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.9;
    group.add(rim);

    const cocoa = new THREE.Mesh(new THREE.CircleGeometry(1.36, 28), cocoaMat);
    cocoa.rotation.x = -Math.PI / 2;
    cocoa.position.y = 1.82;
    group.add(cocoa);

    group.scale.setScalar(scale);
    return group;
  },

  createMarshmallow({ scale = 1 } = {}) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.32, 14), mat);
    mesh.castShadow = true;
    mesh.scale.setScalar(scale);
    return mesh;
  },

  createChristmasTree({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.7
    });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.8, 12), trunkMat);
    trunk.position.y = 0.4;
    trunk.castShadow = true;
    group.add(trunk);

    const tiers = [
      { r: 1.65, h: 1.45, y: 1.4 },
      { r: 1.25, h: 1.3, y: 2.25 },
      { r: 0.85, h: 1.15, y: 3.05 }
    ];
    for (const t of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 16), pineMat);
      cone.position.y = t.y;
      cone.castShadow = true;
      group.add(cone);
    }

    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), starMat);
    star.position.y = 3.85;
    group.add(star);

    group.scale.setScalar(scale);
    return group;
  },

  createSnowman({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
    const coalMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

    const bot = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 16), snowMat);
    bot.position.y = 0.68;
    bot.castShadow = true;
    group.add(bot);

    const mid = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 16), snowMat);
    mid.position.y = 1.62;
    mid.castShadow = true;
    group.add(mid);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), snowMat);
    head.position.y = 2.38;
    head.castShadow = true;
    group.add(head);

    // Scarf
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.09, 8, 18), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 2.02;
    group.add(scarf);

    // Carrot nose & eyes
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 10), carrotMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 2.38, 0.5);
    group.add(nose);

    for (const ex of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), coalMat);
      eye.position.set(ex, 2.5, 0.35);
      group.add(eye);
    }

    // Coal buttons
    for (const by of [1.45, 1.68, 1.88]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), coalMat);
      btn.position.set(0, by, 0.52);
      group.add(btn);
    }

    // Top hat
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.07, 16), hatMat);
    brim.position.y = 2.75;
    group.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.42, 16), hatMat);
    crown.position.y = 2.98;
    group.add(crown);

    // Stick arms
    const stickMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.72, 6), stickMat);
    leftArm.position.set(-0.7, 1.75, 0);
    leftArm.rotation.z = 0.7;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.72, 6), stickMat);
    rightArm.position.set(0.7, 1.75, 0);
    rightArm.rotation.z = -0.7;
    group.add(rightArm);

    group.userData.leftArm = leftArm;
    group.userData.rightArm = rightArm;
    group.scale.setScalar(scale);
    return group;
  },

  createOrnament(colorHex = 0xef4444, { scale = 1, glowing = true } = {}) {
    const group = new THREE.Group();
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 18, 18),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: glowing ? 0.35 : 0.08,
        metalness: 0.35,
        roughness: 0.2
      })
    );
    bulb.castShadow = true;
    group.add(bulb);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.18, 10),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 })
    );
    cap.position.y = 0.58;
    group.add(cap);

    group.scale.setScalar(scale);
    return group;
  },

  createCandyCane({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });

    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.2, 12),
        i % 2 === 0 ? redMat : whiteMat
      );
      seg.position.y = 0.15 + i * 0.2;
      seg.castShadow = true;
      group.add(seg);
    }
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.13, 10, 14, Math.PI), redMat);
    hook.position.set(0.24, 1.25, 0);
    group.add(hook);

    group.scale.setScalar(scale);
    return group;
  },

  createGeometryShape(shapeId = 'circle', colorHex = 0x38bdf8, { scale = 1 } = {}) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.22,
      roughness: 0.28,
      metalness: 0.15
    });

    let mesh;
    switch (shapeId) {
      case 'circle':
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.26, 32), mat);
        mesh.rotation.x = Math.PI / 2;
        break;
      case 'triangle':
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.28, 3), mat);
        mesh.rotation.x = Math.PI / 2;
        mesh.rotation.z = Math.PI;
        break;
      case 'square':
        mesh = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.45, 0.28), mat);
        break;
      case 'rectangle':
        mesh = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.05, 0.28), mat);
        break;
      case 'diamond':
        mesh = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.25, 0.28), mat);
        mesh.rotation.z = Math.PI / 4;
        break;
      case 'hexagon':
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.28, 6), mat);
        mesh.rotation.x = Math.PI / 2;
        break;
      case 'star': {
        const starShape = new THREE.Shape();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 0.96 : 0.44;
          const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (i === 0) starShape.moveTo(x, y);
          else starShape.lineTo(x, y);
        }
        starShape.closePath();
        const geo = new THREE.ExtrudeGeometry(starShape, { depth: 0.24, bevelEnabled: false });
        geo.center();
        mesh = new THREE.Mesh(geo, mat);
        break;
      }
      case 'cube':
        mesh = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.28, 1.28), mat);
        mesh.rotation.set(0.35, 0.55, 0);
        break;
      case 'sphere':
        mesh = new THREE.Mesh(new THREE.SphereGeometry(0.82, 24, 24), mat);
        break;
      case 'cone':
        mesh = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.5, 24), mat);
        break;
      case 'cylinder':
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.4, 24), mat);
        break;
      case 'pyramid':
        mesh = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.45, 4), mat);
        mesh.rotation.y = Math.PI / 4;
        break;
      default:
        mesh = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), mat);
    }

    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    group.scale.setScalar(scale);
    return group;
  },

  createMenorah({ scale = 1, litCount = 8, includeShamash = true } = {}) {
    const group = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.78,
      roughness: 0.22,
      emissive: 0xb45309,
      emissiveIntensity: 0.12
    });
    const blueWaxMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 });
    const whiteWaxMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });

    // Ornate tiered base
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 0.22, 16), goldMat);
    base1.position.y = 0.11;
    base1.castShadow = true;
    group.add(base1);
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 0.2, 16), goldMat);
    base2.position.y = 0.3;
    group.add(base2);

    // Central stem
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.85, 12), goldMat);
    stem.position.y = 1.25;
    stem.castShadow = true;
    group.add(stem);

    // 4 curved paired branches (8 outer candle cups)
    const branchRadii = [0.46, 0.82, 1.18, 1.54];
    const branchY = 1.85;
    for (const r of branchRadii) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.065, 8, 24, Math.PI),
        goldMat
      );
      arc.rotation.z = Math.PI;
      arc.position.set(0, branchY, 0);
      arc.castShadow = true;
      group.add(arc);
    }

    const candles = [];
    const flames = [];
    const xPositions = [-1.54, -1.18, -0.82, -0.46, 0, 0.46, 0.82, 1.18, 1.54];

    xPositions.forEach((cx, idx) => {
      const isShamash = idx === 4;
      const cupY = isShamash ? 2.24 : branchY + 0.04;

      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.16, 12), goldMat);
      cup.position.set(cx, cupY, 0);
      group.add(cup);

      const waxH = isShamash ? 0.68 : 0.56;
      const wax = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.08, waxH, 10),
        isShamash || idx % 2 === 0 ? whiteWaxMat : blueWaxMat
      );
      wax.position.set(cx, cupY + waxH * 0.5 + 0.04, 0);
      wax.castShadow = true;
      group.add(wax);

      // Glowing teardrop flame
      const flameGroup = new THREE.Group();
      flameGroup.position.set(cx, cupY + waxH + 0.18, 0);
      const outerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.1, 0.3, 10),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      const innerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.18, 8),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      innerFlame.position.y = -0.03;
      flameGroup.add(outerFlame, innerFlame);

      // Determine lit state (left-to-right or right-to-left across the 8 main candles)
      const mainIdx = idx < 4 ? idx : idx > 4 ? idx - 1 : -1;
      const isLit = isShamash ? includeShamash : mainIdx < litCount;
      flameGroup.visible = isLit;
      group.add(flameGroup);

      candles.push({ idx, mainIdx, isShamash, x: cx, cup, wax, flame: flameGroup });
      if (!isShamash) flames.push(flameGroup);
    });

    group.userData.candles = candles;
    group.userData.flames = flames;
    group.scale.setScalar(scale);
    return group;
  },

  createDreidel({ scale = 1, color = 0x2563eb } = {}) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.3,
      metalness: 0.2
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.7,
      roughness: 0.25
    });

    // Tapered bottom spinning point
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.68, 4), bodyMat);
    tip.rotation.x = Math.PI;
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 0.34;
    tip.castShadow = true;
    group.add(tip);

    // 4-sided cube body with Hebrew letters נ ג ה ש
    const letters = ['נ', 'ג', 'ה', 'ש'];
    const faceMats = letters.map((ch) => {
      const tex = this.createLabelTexture(ch, {
        bg: '#1d4ed8',
        fg: '#fef08a',
        border: '#facc15',
        size: 192
      });
      return new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: 0xffffff,
        emissiveIntensity: 0.28,
        roughness: 0.35
      });
    });
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.82, 0.78),
      [faceMats[0], faceMats[1], goldMat, bodyMat, faceMats[2], faceMats[3]]
    );
    cube.position.y = 1.08;
    cube.castShadow = true;
    group.add(cube);

    // Top handle
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.52, 10), goldMat);
    handle.position.y = 1.72;
    handle.castShadow = true;
    group.add(handle);

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), goldMat);
    knob.position.y = 2.0;
    group.add(knob);

    group.scale.setScalar(scale);
    return group;
  },

  createGeltCoin({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.78,
      roughness: 0.22,
      emissive: 0xd97706,
      emissiveIntensity: 0.18
    });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.12, 20), goldMat);
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = true;
    group.add(disc);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.04, 8, 22),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.85, roughness: 0.2 })
    );
    rim.position.z = 0.06;
    group.add(rim);

    group.scale.setScalar(scale);
    return group;
  },

  createStarOfDavid({ scale = 1, color = 0xfde047 } = {}) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.35,
      metalness: 0.65,
      roughness: 0.22
    });
    const makeTri = (flip) => {
      const shape = new THREE.Shape();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + (flip ? -Math.PI / 2 : Math.PI / 2);
        const x = Math.cos(a) * 0.7;
        const y = Math.sin(a) * 0.7;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();
      const hole = new THREE.Path();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + (flip ? -Math.PI / 2 : Math.PI / 2);
        const x = Math.cos(a) * 0.44;
        const y = Math.sin(a) * 0.44;
        if (i === 0) hole.moveTo(x, y);
        else hole.lineTo(x, y);
      }
      hole.closePath();
      shape.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false });
      geo.translate(0, 0, -0.07);
      return new THREE.Mesh(geo, mat);
    };
    group.add(makeTri(false), makeTri(true));
    group.scale.setScalar(scale);
    return group;
  }
};
