import * as THREE from 'three';

/** Procedural 3D mesh builders for LEGOLAND Isle, Mickey Mouse Clubhouse Island, and Retro Arcade Land. */
export const LegoMickeyArcadeMeshes = {
  createLegoBrick({
    cols = 2,
    rows = 2,
    heightUnits = 1,
    color = 0xef4444,
    label = '',
    subtext = '',
    fg = '#ffffff',
    bg = null,
    border = '#fef08a',
    scale = 1,
    ghost = false
  } = {}) {
    const group = new THREE.Group();
    const studStep = 0.48;
    const width = cols * studStep;
    const depth = rows * studStep;
    const height = heightUnits * 0.42;

    const baseMat = ghost
      ? new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.36,
          roughness: 0.35
        })
      : new THREE.MeshStandardMaterial({
          color,
          roughness: 0.24,
          metalness: 0.08
        });

    let bodyMat = baseMat;
    if (label && !ghost) {
      const hexBg = bg || `#${new THREE.Color(color).getHexString()}`;
      const tex = this.createLabelTexture(String(label), {
        bg: hexBg,
        fg,
        border,
        subtext,
        size: 384,
        aspectRatio: width / Math.max(0.28, height)
      });
      const faceMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: 0xffffff,
        emissiveIntensity: 0.28,
        roughness: 0.28
      });
      bodyMat = [baseMat, baseMat, baseMat, baseMat, faceMat, faceMat];
    }

    const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), bodyMat);
    body.position.y = height / 2;
    if (!ghost) {
      body.castShadow = true;
      body.receiveShadow = true;
    }
    group.add(body);

    const studGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.1, 14);
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const stud = new THREE.Mesh(studGeo, baseMat);
        stud.position.set(
          (c - (cols - 1) / 2) * studStep,
          height + 0.05,
          (r - (rows - 1) / 2) * studStep
        );
        if (!ghost) {
          stud.castShadow = true;
          stud.receiveShadow = true;
        }
        group.add(stud);
      }
    }

    group.userData.brickDims = { width, height, depth, cols, rows };
    group.scale.setScalar(scale);
    return group;
  },

  createLegoMinifigure({
    shirtColor = 0xef4444,
    pantsColor = 0x2563eb,
    hatColor = 0xeab308,
    scale = 1
  } = {}) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.26 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.28 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.34 });
    const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.25 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 18),
      new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.38 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    group.add(shadow);

    const makeLeg = (x) => {
      const leg = new THREE.Group();
      leg.position.set(x, 0.48, 0);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.24), pantsMat);
      mesh.position.y = -0.24;
      mesh.castShadow = true;
      leg.add(mesh);
      rig.add(leg);
      return leg;
    };
    const leftLeg = makeLeg(-0.14);
    const rightLeg = makeLeg(0.14);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.28), shirtMat);
    torso.position.y = 0.77;
    torso.castShadow = true;
    rig.add(torso);

    const makeArm = (x) => {
      const arm = new THREE.Group();
      arm.position.set(x, 0.96, 0);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.18), shirtMat);
      sleeve.position.y = -0.18;
      sleeve.castShadow = true;
      arm.add(sleeve);
      const hand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.11, 10), yellowMat);
      hand.position.y = -0.41;
      arm.add(hand);
      rig.add(arm);
      return arm;
    };
    const leftArm = makeArm(-0.37);
    const rightArm = makeArm(0.37);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 16), yellowMat);
    head.position.y = 1.28;
    head.castShadow = true;
    rig.add(head);

    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 12), yellowMat);
    stud.position.y = 1.54;
    rig.add(stud);

    for (const ex of [-0.08, 0.08]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
      eye.position.set(ex, 1.32, 0.225);
      rig.add(eye);
    }

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.16, 16), hatMat);
    cap.position.y = 1.5;
    rig.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.24), hatMat);
    brim.position.set(0, 1.44, 0.22);
    rig.add(brim);

    group.userData = { rig, leftLeg, rightLeg, leftArm, rightArm, shadow };
    group.scale.setScalar(scale);
    return group;
  },

  createLegoTree({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const trunk = this.createLegoBrick({ cols: 1, rows: 1, heightUnits: 3, color: 0x78350f });
    group.add(trunk);
    const crown1 = this.createLegoBrick({ cols: 3, rows: 3, heightUnits: 1, color: 0x16a34a });
    crown1.position.y = 1.26;
    group.add(crown1);
    const crown2 = this.createLegoBrick({ cols: 2, rows: 2, heightUnits: 1, color: 0x22c55e });
    crown2.position.y = 1.68;
    group.add(crown2);
    const crown3 = this.createLegoBrick({ cols: 1, rows: 1, heightUnits: 1, color: 0x4ade80 });
    crown3.position.y = 2.1;
    group.add(crown3);
    group.scale.setScalar(scale);
    return group;
  },

  createClubhouse({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.28 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });

    const basePad = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, 0.26, 24), yellowMat);
    basePad.position.y = 0.13;
    basePad.receiveShadow = true;
    group.add(basePad);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.32, 24, 20), redMat);
    dome.position.y = 1.15;
    dome.castShadow = true;
    group.add(dome);

    const shortsBand = new THREE.Mesh(new THREE.CylinderGeometry(1.33, 1.34, 0.38, 24), redMat);
    shortsBand.position.y = 0.45;
    group.add(shortsBand);

    for (const bx of [-0.28, 0.28]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), whiteMat);
      btn.scale.set(1, 1.25, 0.5);
      btn.position.set(bx, 0.65, 1.24);
      group.add(btn);
    }

    // Classic giant black ears
    for (const ex of [-1.05, 1.05]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.68, 18, 16), blackMat);
      ear.scale.set(1, 1, 0.55);
      ear.position.set(ex, 2.38, 0);
      ear.castShadow = true;
      group.add(ear);
    }

    // Yellow shoe-style arched entrance
    const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.45, 16), yellowMat);
    doorArch.rotation.x = Math.PI / 2;
    doorArch.position.set(0, 0.72, 1.18);
    group.add(doorArch);
    const doorHole = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.48), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    doorHole.position.set(0, 0.46, 1.2);
    group.add(doorHole);

    // Blue slide tower accent on side
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.3, 14), blueMat);
    pillar.position.set(1.42, 0.65, 0.25);
    group.add(pillar);

    group.scale.setScalar(scale);
    return group;
  },

  createToodles({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.28 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.3 });
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.65,
      roughness: 0.2
    });

    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.22, 24), blackMat);
    face.rotation.x = Math.PI / 2;
    face.castShadow = true;
    group.add(face);

    const screen = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.24, 24), screenMat);
    screen.rotation.x = Math.PI / 2;
    group.add(screen);

    // Cute glowing eyes on screen
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const ex of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), eyeMat);
      eye.position.set(ex, 0.1, 0.12);
      group.add(eye);
    }

    const earSpecs = [
      { x: -0.62, mat: redMat },
      { x: 0.62, mat: blueMat }
    ];
    for (const es of earSpecs) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.2, 20), es.mat);
      ear.rotation.x = Math.PI / 2;
      ear.position.set(es.x, 0.65, 0);
      group.add(ear);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createMickeyBadge(
    label = '',
    {
      color = 0xef4444,
      bg = '#1e1b4b',
      fg = '#ffffff',
      border = '#fde047',
      subtext = '',
      scale = 1
    } = {}
  ) {
    const group = new THREE.Group();
    const earMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 });
    const rimMat = new THREE.MeshStandardMaterial({ color, roughness: 0.32 });

    const tex = this.createLabelTexture(String(label || '★'), {
      bg,
      fg,
      border,
      subtext,
      size: 384,
      aspectRatio: 1
    });
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.35
    });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.26, 28), [rimMat, faceMat, faceMat]);
    body.rotation.x = Math.PI / 2;
    body.castShadow = true;
    const pivot = new THREE.Group();
    pivot.rotation.z = Math.PI / 2;
    pivot.add(body);
    group.add(pivot);

    for (const ex of [-0.68, 0.68]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 20), earMat);
      ear.rotation.x = Math.PI / 2;
      ear.position.set(ex, 0.72, -0.02);
      ear.castShadow = true;
      group.add(ear);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createMouseketoolProp(kind = 'magnifying', { scale = 1 } = {}) {
    const group = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.28 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });

    if (kind === 'key') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 10, 20), goldMat);
      ring.position.y = 0.4;
      group.add(ring);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.75, 0.1), goldMat);
      shaft.position.y = -0.1;
      group.add(shaft);
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.1), goldMat);
      tooth.position.set(0.16, -0.36, 0);
      group.add(tooth);
    } else if (kind === 'umbrella') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.65, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        redMat
      );
      dome.position.y = 0.2;
      group.add(dome);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8), goldMat);
      handle.position.y = -0.15;
      group.add(handle);
    } else if (kind === 'ladder') {
      for (const lx of [-0.26, 0.26]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 0.1), goldMat);
        rail.position.x = lx;
        group.add(rail);
      }
      for (const ry of [-0.36, -0.12, 0.12, 0.36]) {
        const rung = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.08), redMat);
        rung.position.y = ry;
        group.add(rung);
      }
    } else {
      // Magnifying glass default
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 10, 22), goldMat);
      rim.position.y = 0.28;
      group.add(rim);
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 0.05, 20),
        new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.65 })
      );
      lens.rotation.x = Math.PI / 2;
      lens.position.y = 0.28;
      group.add(lens);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.65, 10), blueMat);
      handle.position.set(0.28, -0.25, 0);
      handle.rotation.z = 0.55;
      group.add(handle);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createArcadeCabinet({
    bodyColor = 0x1e1b4b,
    neonColor = 0xec4899,
    screenLabel = 'ARCADE',
    screenBg = '#090420',
    screenBorder = '#22d3ee',
    scale = 1
  } = {}) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.42, metalness: 0.25 });
    const neonMat = new THREE.MeshStandardMaterial({
      color: neonColor,
      emissive: neonColor,
      emissiveIntensity: 0.75
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 0.86), bodyMat);
    base.position.y = 0.525;
    base.castShadow = true;
    group.add(base);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 0.62), bodyMat);
    upper.position.set(0, 1.56, -0.1);
    upper.castShadow = true;
    group.add(upper);

    // Control deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.48), bodyMat);
    deck.position.set(0, 1.06, 0.24);
    deck.rotation.x = 0.14;
    group.add(deck);

    // Joystick & neon buttons
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), neonMat);
    stick.position.set(-0.26, 1.2, 0.26);
    group.add(stick);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), neonMat);
    knob.position.set(-0.26, 1.32, 0.26);
    group.add(knob);

    [0x22d3ee, 0xfacc15].forEach((bc, idx) => {
      const btn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.06, 12),
        new THREE.MeshStandardMaterial({ color: bc, emissive: bc, emissiveIntensity: 0.55 })
      );
      btn.position.set(0.14 + idx * 0.18, 1.15, 0.28);
      group.add(btn);
    });

    // Glowing CRT Screen
    const screenTex = this.createLabelTexture(screenLabel, {
      bg: screenBg,
      fg: '#ffffff',
      border: screenBorder,
      size: 384,
      aspectRatio: 1.15
    });
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.88, 0.72),
      new THREE.MeshBasicMaterial({ map: screenTex })
    );
    screen.position.set(0, 1.52, 0.22);
    screen.rotation.x = -0.14;
    group.add(screen);

    // Side neon edge strips
    for (const sx of [-0.58, 0.58]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.98, 0.06), neonMat);
      strip.position.set(sx, 1.02, 0.22);
      group.add(strip);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createPixelInvader({ color = 0x22d3ee, label = '', scale = 1 } = {}) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.35,
      roughness: 0.3
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x090420 });
    const rows = [
      '0100010',
      '0011100',
      '0111110',
      '1101011',
      '1111111',
      '1011101',
      '1010101'
    ];
    const unit = 0.21;
    const voxelGeo = new THREE.BoxGeometry(unit * 0.94, unit * 0.94, unit * 1.1);
    rows.forEach((rowStr, r) => {
      for (let c = 0; c < rowStr.length; c++) {
        if (rowStr[c] === '0') continue;
        const isEye = r === 3 && (c === 2 || c === 4);
        const cube = new THREE.Mesh(voxelGeo, isEye ? eyeMat : mat);
        cube.position.set((c - 3) * unit, (3 - r) * unit + 0.75, 0);
        cube.castShadow = true;
        group.add(cube);
      }
    });

    if (label) {
      const badge = this.createBlockTile(String(label), {
        width: 1.15,
        height: 0.82,
        depth: 0.16,
        color,
        bg: '#090420',
        fg: '#ffffff',
        border: '#fde047'
      });
      badge.position.set(0, 0.72, 0.24);
      group.add(badge);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createPacHero({ color = 0xfacc15, scale = 1 } = {}) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: 0xca8a04,
      emissiveIntensity: 0.25,
      roughness: 0.28
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const topJaw = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mat
    );
    topJaw.rotation.x = -0.25;
    topJaw.castShadow = true;
    group.add(topJaw);

    const botJaw = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 22, 16, 0, Math.PI * 2, Math.PI * 0.44, Math.PI * 0.56),
      mat
    );
    botJaw.rotation.x = 0.25;
    botJaw.castShadow = true;
    group.add(botJaw);

    for (const ex of [-0.24, 0.24]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), eyeMat);
      eye.position.set(ex, 0.34, 0.52);
      group.add(eye);
    }

    group.userData = { topJaw, botJaw };
    group.scale.setScalar(scale);
    return group;
  },

  createArcadeGhost({ color = 0xef4444, label = '', scale = 1 } = {}) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.32,
      roughness: 0.3
    });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 14), mat);
    head.position.y = 0.9;
    head.castShadow = true;
    group.add(head);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.65, 18), mat);
    body.position.y = 0.56;
    group.add(body);

    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x1d4ed8 });
    for (const ex of [-0.2, 0.2]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), eyeWhiteMat);
      ew.position.set(ex, 0.96, 0.46);
      group.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), pupilMat);
      ep.position.set(ex, 0.95, 0.57);
      group.add(ep);
    }

    if (label) {
      const badge = this.createBlockTile(String(label), {
        width: 0.9,
        height: 0.62,
        depth: 0.14,
        color,
        bg: '#0f172a',
        fg: '#ffffff',
        border: '#fde047'
      });
      badge.position.set(0, 0.52, 0.55);
      group.add(badge);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createArcadeFrog({ color = 0x22c55e, scale = 1 } = {}) {
    const group = new THREE.Group();
    const greenMat = new THREE.MeshStandardMaterial({ color, roughness: 0.35 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xbef264, roughness: 0.4 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 0.92), greenMat);
    body.position.y = 0.34;
    body.castShadow = true;
    group.add(body);

    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.72), bellyMat);
    belly.position.y = 0.16;
    group.add(belly);

    for (const ex of [-0.26, 0.26]) {
      const bump = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), greenMat);
      bump.position.set(ex, 0.58, -0.22);
      group.add(bump);
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), eyeMat);
      ew.position.set(ex, 0.62, -0.34);
      group.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), pupilMat);
      ep.position.set(ex, 0.62, -0.43);
      group.add(ep);
    }

    for (const lx of [-0.46, 0.46]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.45), greenMat);
      leg.position.set(lx, 0.18, 0.24);
      group.add(leg);
    }

    group.scale.setScalar(scale);
    return group;
  }
};
