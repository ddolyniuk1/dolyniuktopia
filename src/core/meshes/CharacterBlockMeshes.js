import * as THREE from 'three';
import { getSoftShadowTexture } from '../SurfaceTextures.js';

export const CharacterBlockMeshes = {
  createExplorerCharacter({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    const jacketMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.36, metalness: 0.12 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.32, metalness: 0.18 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.58 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.18 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.28,
      metalness: 0.65,
      roughness: 0.22
    });
    const capeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.42 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });

    // Articulated legs with cute rounded explorer boots
    const makeLeg = (sx) => {
      const legGroup = new THREE.Group();
      legGroup.position.set(sx, 0.56, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.44, 12), pantsMat);
      leg.position.y = -0.22;
      leg.castShadow = true;
      legGroup.add(leg);

      const boot = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), bootMat);
      boot.scale.set(0.95, 0.68, 1.32);
      boot.position.set(0, -0.45, 0.05);
      boot.castShadow = true;
      legGroup.add(boot);

      const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.04, 10), trimMat);
      sole.position.set(0, -0.52, 0.04);
      legGroup.add(sole);
      return legGroup;
    };
    const leftLeg = makeLeg(-0.17);
    const rightLeg = makeLeg(0.17);
    rig.add(leftLeg, rightLeg);

    // Sculpted hero jacket torso + collar + utility belt + shiny gold badge
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.66, 14), jacketMat);
    torso.scale.set(1.12, 1, 0.78);
    torso.position.y = 0.89;
    torso.castShadow = true;
    rig.add(torso);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 18), trimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.21;
    rig.add(collar);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.33, 0.11, 16), pantsMat);
    belt.scale.set(1.12, 1, 0.79);
    belt.position.y = 0.62;
    rig.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), goldMat);
    buckle.position.set(0, 0.62, 0.25);
    rig.add(buckle);

    // Police / Avatar gold star crest on chest
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), goldMat);
    badge.position.set(0, 0.96, 0.24);
    rig.add(badge);

    // Sculpted Airbender glider backpack + fluttering orange cape on back
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.18), packMat);
    pack.position.set(0, 0.93, -0.25);
    pack.castShadow = true;
    rig.add(pack);

    const cape = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.56, 6), capeMat);
    cape.scale.set(1.05, 1, 0.28);
    cape.position.set(0, 0.74, -0.3);
    cape.rotation.x = 0.22;
    rig.add(cape);

    // Articulated arms with sleeves + cute hands
    const makeArm = (sx) => {
      const armGroup = new THREE.Group();
      armGroup.position.set(sx * 0.39, 1.12, 0);
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), trimMat);
      armGroup.add(shoulder);

      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.44, 10), jacketMat);
      arm.position.set(sx * 0.05, -0.22, 0);
      arm.rotation.z = sx * -0.18;
      arm.castShadow = true;
      armGroup.add(arm);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), skinMat);
      hand.position.set(sx * 0.1, -0.44, 0.02);
      hand.castShadow = true;
      armGroup.add(hand);
      return armGroup;
    };
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    rig.add(leftArm, rightArm);

    // Expressive cartoon head + hair tufts + glossy eyes with catchlights + rosy cheeks + smile!
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), skinMat);
    head.position.y = 1.56;
    head.castShadow = true;
    rig.add(head);

    // Cute peeking hair rim at back & sides under cap
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.365, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hair.position.set(0, 1.58, -0.04);
    rig.add(hair);

    for (const ex of [-0.125, 0.125]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), eyeMat);
      eye.scale.set(0.92, 1.15, 0.72);
      eye.position.set(ex, 1.58, 0.315);
      rig.add(eye);

      const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), whiteMat);
      catchlight.position.set(ex + 0.02, 1.605, 0.355);
      rig.add(catchlight);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), cheekMat);
      cheek.scale.set(1.15, 0.7, 0.4);
      cheek.position.set(ex * 1.65, 1.49, 0.295);
      rig.add(cheek);
    }

    // Cheerful curved smile
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 6, 12, Math.PI), eyeMat);
    smile.position.set(0, 1.47, 0.33);
    smile.rotation.z = Math.PI;
    rig.add(smile);

    // Sculpted explorer cap with gold front crest & curved visor
    const capCrown = new THREE.Mesh(new THREE.SphereGeometry(0.385, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), jacketMat);
    capCrown.position.y = 1.67;
    capCrown.castShadow = true;
    rig.add(capCrown);

    const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.395, 0.08, 18), trimMat);
    capBand.position.y = 1.71;
    rig.add(capBand);

    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.33, 0.05, 16, 1, false, -Math.PI * 0.42, Math.PI * 0.84), goldMat);
    visor.position.set(0, 1.7, 0.16);
    visor.rotation.x = 0.08;
    rig.add(visor);

    const capEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), goldMat);
    capEmblem.position.set(0, 1.84, 0.35);
    rig.add(capEmblem);

    // Soft feathered radial ground contact shadow (stays on floor when jumping)
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 1.18),
      new THREE.MeshBasicMaterial({
        map: getSoftShadowTexture(),
        transparent: true,
        depthWrite: false
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.05;
    group.add(shadow);

    group.userData = { rig, leftLeg, rightLeg, leftArm, rightArm, shadow };
    group.scale.setScalar(scale);
    return group;
  },

  /**
   * Builds a cute female Minnie-Mouse-inspired 3D character with iconic round mouse ears,
   * oversized pink polka-dot hair bow, flared polka-dot dress, white gloves, bow shoes, and bouncy tail!
   */
  createMinnieCharacter({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    // Crisp procedural polka-dot fabric texture for her dress & bow
    const dotCanvas = document.createElement('canvas');
    dotCanvas.width = 128;
    dotCanvas.height = 128;
    const dctx = dotCanvas.getContext('2d');
    dctx.fillStyle = '#e11d48';
    dctx.fillRect(0, 0, 128, 128);
    dctx.fillStyle = '#ffffff';
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const x = col * 32 + (row % 2 === 0 ? 16 : 0);
        const y = row * 32 + 16;
        dctx.beginPath();
        dctx.arc(x, y, 8.5, 0, Math.PI * 2);
        dctx.fill();
      }
    }
    const polkaTex = new THREE.CanvasTexture(dotCanvas);
    polkaTex.colorSpace = THREE.SRGBColorSpace;
    polkaTex.wrapS = THREE.RepeatWrapping;
    polkaTex.wrapT = THREE.RepeatWrapping;
    polkaTex.repeat.set(2.5, 1.6);

    const furMat = new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.5 });
    const faceMat = new THREE.MeshStandardMaterial({ color: 0xffe4c4, roughness: 0.55 });
    const dressMat = new THREE.MeshStandardMaterial({ map: polkaTex, roughness: 0.42 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32, metalness: 0.12 });
    const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    // Legs + cute cartoon yellow bow shoes
    const makeLeg = (sx) => {
      const legGroup = new THREE.Group();
      legGroup.position.set(sx, 0.52, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.44, 10), furMat);
      leg.position.y = -0.22;
      leg.castShadow = true;
      legGroup.add(leg);

      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), shoeMat);
      shoe.scale.set(0.95, 0.65, 1.35);
      shoe.position.set(0, -0.44, 0.07);
      shoe.castShadow = true;
      legGroup.add(shoe);

      const shoeBow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.06), pinkMat);
      shoeBow.position.set(0, -0.35, 0.17);
      legGroup.add(shoeBow);
      return legGroup;
    };
    const leftLeg = makeLeg(-0.16);
    const rightLeg = makeLeg(0.16);
    rig.add(leftLeg, rightLeg);

    // Flared polka-dot skirt + ruffled white petticoat trim + bodice
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.62, 20), dressMat);
    skirt.position.y = 0.72;
    skirt.castShadow = true;
    rig.add(skirt);

    const ruffle = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.065, 8, 24), whiteMat);
    ruffle.rotation.x = Math.PI / 2;
    ruffle.position.y = 0.43;
    rig.add(ruffle);

    const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.34, 14), furMat);
    bodice.position.y = 1.12;
    bodice.castShadow = true;
    rig.add(bodice);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 18), whiteMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.26;
    rig.add(collar);

    // Slender arms + cute puffed sleeves + white cartoon gloves!
    const makeArm = (sx) => {
      const armGroup = new THREE.Group();
      armGroup.position.set(sx * 0.32, 1.18, 0);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), dressMat);
      puff.castShadow = true;
      armGroup.add(puff);

      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.44, 10), furMat);
      arm.position.set(sx * 0.1, -0.22, 0);
      arm.rotation.z = sx * -0.24;
      arm.castShadow = true;
      armGroup.add(arm);

      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), whiteMat);
      glove.position.set(sx * 0.16, -0.44, 0.03);
      glove.castShadow = true;
      armGroup.add(glove);
      return armGroup;
    };
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    rig.add(leftArm, rightArm);

    // Cute curved mouse tail behind skirt
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 6, 14, Math.PI * 1.1), furMat);
    tail.position.set(0, 0.56, -0.45);
    tail.rotation.y = Math.PI / 2;
    tail.rotation.z = -0.35;
    rig.add(tail);

    // Mouse Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), furMat);
    head.position.y = 1.58;
    head.castShadow = true;
    rig.add(head);

    // Sweet cream face & muzzle
    const faceMask = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 14), faceMat);
    faceMask.scale.set(0.95, 0.88, 0.65);
    faceMask.position.set(0, 1.54, 0.18);
    rig.add(faceMask);

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), faceMat);
    snout.scale.set(1.1, 0.78, 1.0);
    snout.position.set(0, 1.46, 0.34);
    rig.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), eyeMat);
    nose.scale.set(1.15, 0.85, 0.9);
    nose.position.set(0, 1.5, 0.48);
    rig.add(nose);

    // Expressive eyes + eyelashes + rosy cheeks
    for (const sx of [-1, 1]) {
      const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), whiteMat);
      eyeWhite.scale.set(0.82, 1.18, 0.5);
      eyeWhite.position.set(sx * 0.11, 1.62, 0.33);
      rig.add(eyeWhite);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), eyeMat);
      pupil.scale.set(0.85, 1.15, 0.6);
      pupil.position.set(sx * 0.11, 1.61, 0.37);
      rig.add(pupil);

      // Cute tilted eyelash accent
      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.02), eyeMat);
      lash.position.set(sx * 0.17, 1.7, 0.35);
      lash.rotation.z = sx * 0.45;
      rig.add(lash);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), cheekMat);
      cheek.scale.set(1.1, 0.7, 0.4);
      cheek.position.set(sx * 0.21, 1.5, 0.31);
      rig.add(cheek);
    }

    // Iconic big round mouse ears!
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.09, 20), furMat);
      ear.rotation.x = Math.PI / 2;
      ear.rotation.z = sx * -0.18;
      ear.position.set(sx * 0.36, 1.98, -0.02);
      ear.castShadow = true;
      rig.add(ear);
    }

    // Oversized pink polka-dot hair bow perched right between the ears!
    const bowGroup = new THREE.Group();
    bowGroup.position.set(0, 1.97, 0.08);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), dressMat);
    knot.scale.set(1.0, 0.9, 0.8);
    bowGroup.add(knot);
    for (const sx of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), dressMat);
      loop.scale.set(1.15, 0.82, 0.55);
      loop.position.set(sx * 0.23, 0.04, 0);
      loop.rotation.z = sx * 0.22;
      loop.castShadow = true;
      bowGroup.add(loop);
    }
    rig.add(bowGroup);

    // Soft feathered radial ground contact shadow
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.24, 1.24),
      new THREE.MeshBasicMaterial({
        map: getSoftShadowTexture(),
        transparent: true,
        depthWrite: false
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.05;
    group.add(shadow);

    group.userData = { rig, leftLeg, rightLeg, leftArm, rightArm, shadow };
    group.scale.setScalar(scale);
    return group;
  },

  /**
   * Builds a 3D Numberblocks-inspired character (1–20+) with show-accurate colors,
   * stacked unit cubes, Square/Octoblock/Ten-block shapes, cartoon face, and floating Numberling!
   */
  createNumberblock(num, { scale = 1, showNumberling = true, cubeSize = 0.42 } = {}) {
    const n = Math.max(1, Math.min(25, Math.round(num)));
    const group = new THREE.Group();

    const palette = {
      1: [0xef4444],
      2: [0xf97316],
      3: [0xfacc15],
      4: [0x22c55e],
      5: [0x0ea5e9],
      6: [0x7c3aed],
      7: [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0x6366f1, 0xa855f7],
      8: [0xec4899],
      9: [0xcbd5e1, 0x94a3b8, 0x64748b],
      10: [0xf8fafc]
    };

    // Determine (col, row) coordinates of each unit cube to match classic Numberblock silhouettes
    const coords = [];
    if (n <= 3) {
      for (let r = 0; r < n; r++) coords.push([0, r, palette[n][0]]);
    } else if (n === 4) {
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) coords.push([c - 0.5, r, palette[4][0]]);
    } else if (n === 5) {
      for (let r = 0; r < 5; r++) coords.push([0, r, palette[5][0]]);
    } else if (n === 6) {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) coords.push([c - 0.5, r, palette[6][0]]);
    } else if (n === 7) {
      for (let r = 0; r < 7; r++) coords.push([0, r, palette[7][r]]);
    } else if (n === 8) {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) coords.push([c - 0.5, r, palette[8][0]]);
    } else if (n === 9) {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) coords.push([c - 1, r, palette[9][c]]);
      }
    } else if (n === 10) {
      for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) coords.push([c - 0.5, r, 0xf8fafc]);
    } else {
      // 11..20+: White Ten-frame (2x5) on left + colored unit cubes on right!
      const tens = Math.floor(n / 10);
      const ones = n % 10;
      const totalCols = tens * 2 + (ones > 0 ? (ones >= 6 ? 2 : 1) : 0);
      const leftStart = -(totalCols - 1) / 2;

      for (let t = 0; t < tens; t++) {
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 2; c++) {
            coords.push([leftStart + t * 2 + c, r, 0xf8fafc]);
          }
        }
      }
      if (ones > 0) {
        const unitColors = palette[ones] || [0x38bdf8];
        const unitCols = ones >= 6 ? 2 : 1;
        for (let i = 0; i < ones; i++) {
          const uc = i % unitCols;
          const ur = Math.floor(i / unitCols);
          const hex = unitColors[i % unitColors.length];
          coords.push([leftStart + tens * 2 + uc, ur, hex]);
        }
      }
    }

    const gap = cubeSize * 1.04;
    const cubeGeo = new THREE.BoxGeometry(cubeSize * 0.94, cubeSize * 0.94, cubeSize * 0.94);
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.35 });
    const cubeEdgesGeo = new THREE.EdgesGeometry(cubeGeo);

    let maxY = 0;
    const matCache = new Map();
    const unitCubes = [];

    for (const [cx, cy, hex] of coords) {
      if (!matCache.has(hex)) {
        matCache.set(
          hex,
          new THREE.MeshStandardMaterial({
            color: hex,
            roughness: 0.32,
            metalness: 0.08
          })
        );
      }
      const cube = new THREE.Mesh(cubeGeo, matCache.get(hex));
      const py = 0.24 + (cy + 0.5) * gap;
      cube.position.set(cx * gap, py, 0);
      cube.castShadow = true;
      cube.receiveShadow = true;
      cube.add(new THREE.LineSegments(cubeEdgesGeo, edgeMat));
      group.add(cube);
      unitCubes.push(cube);
      if (py > maxY) maxY = py;
    }

    // Little legs at bottom
    const footMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    for (const fx of [-cubeSize * 0.38, cubeSize * 0.38]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(cubeSize * 0.34, 0.22, cubeSize * 0.45), footMat);
      foot.position.set(fx, 0.11, 0.05);
      group.add(foot);
    }

    // Expressive cartoon eyes & smile on top block row
    const eyeY = maxY + cubeSize * 0.02;
    const eyeZ = cubeSize * 0.49;
    const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyePupil = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    if (n === 1) {
      // Iconic One cyclops eye!
      const ew = new THREE.Mesh(new THREE.SphereGeometry(cubeSize * 0.22, 12, 12), eyeWhite);
      ew.scale.set(1, 1, 0.45);
      ew.position.set(0, eyeY + 0.04, eyeZ);
      group.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(cubeSize * 0.11, 10, 10), eyePupil);
      ep.position.set(0, eyeY + 0.04, eyeZ + 0.04);
      group.add(ep);
    } else {
      for (const ex of [-cubeSize * 0.2, cubeSize * 0.2]) {
        const ew = new THREE.Mesh(new THREE.SphereGeometry(cubeSize * 0.14, 10, 10), eyeWhite);
        ew.scale.set(1, 1, 0.45);
        ew.position.set(ex, eyeY + 0.04, eyeZ);
        group.add(ew);
        const ep = new THREE.Mesh(new THREE.SphereGeometry(cubeSize * 0.075, 8, 8), eyePupil);
        ep.position.set(ex, eyeY + 0.04, eyeZ + 0.03);
        group.add(ep);
      }
    }

    const smile = new THREE.Mesh(
      new THREE.BoxGeometry(cubeSize * 0.32, cubeSize * 0.07, 0.04),
      eyePupil
    );
    smile.position.set(0, eyeY - cubeSize * 0.18, eyeZ);
    group.add(smile);

    // Floating Numberling badge above head
    if (showNumberling) {
      const badgeColor = n === 10 ? '#ef4444' : `#${(palette[n]?.[0] || 0x38bdf8).toString(16).padStart(6, '0')}`;
      const badge = this.createBlockTile(String(n), {
        width: 0.72,
        height: 0.62,
        depth: 0.14,
        color: 0x0f172a,
        bg: '#0f172a',
        fg: '#ffffff',
        border: badgeColor
      });
      badge.position.set(0, maxY + cubeSize * 0.98, 0);
      group.add(badge);
      group.userData.numberling = badge;
    }

    group.userData.unitCubes = unitCubes;
    group.userData.topY = maxY + cubeSize * 0.5;
    group.scale.setScalar(scale);
    return group;
  },

  /**
   * Builds a 3D Alphablocks-inspired living letter cube with vowel/consonant styling,
   * expressive eyes, holding-hand pegs, and crisp letter badge!
   */
  createAlphablock(letter = 'A', { scale = 1, showFace = true } = {}) {
    const ch = String(letter).toUpperCase();
    const isVowel = 'AEIOU'.includes(ch);
    const vowelColor = 0xef4444;
    const consonantPalette = [0x3b82f6, 0x22c55e, 0xa855f7, 0xf97316, 0x0ea5e9, 0x10b981, 0xec4899];
    const colorHex = isVowel
      ? vowelColor
      : consonantPalette[ch.charCodeAt(0) % consonantPalette.length];
    const borderHex = isVowel ? '#fde047' : '#e0f2fe';
    const bgHex = `#${colorHex.toString(16).padStart(6, '0')}`;

    const group = new THREE.Group();

    const body = this.createBlockTile(ch, {
      width: 1.08,
      height: 1.08,
      depth: 0.85,
      color: colorHex,
      bg: bgHex,
      fg: '#ffffff',
      border: borderHex
    });
    body.position.y = 0.74;
    group.add(body);

    // Little boots/feet
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    for (const fx of [-0.26, 0.26]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.34), bootMat);
      foot.position.set(fx, 0.1, 0.06);
      group.add(foot);
    }

    // Little holding-hands arms!
    const armMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.4 });
    for (const sx of [-0.62, 0.62]) {
      const arm = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), armMat);
      arm.position.set(sx, 0.72, 0);
      group.add(arm);
    }

    // Expressive cartoon eyes perched atop the Alphablock cube
    if (showFace) {
      const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const eyePupil = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      for (const ex of [-0.18, 0.18]) {
        const ew = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), eyeWhite);
        ew.position.set(ex, 1.38, 0.22);
        group.add(ew);
        const ep = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyePupil);
        ep.position.set(ex, 1.39, 0.34);
        group.add(ep);
      }
    }

    group.scale.setScalar(scale);
    return group;
  },

  createBanana({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.36, -0.05, 0),
      new THREE.Vector3(0, 0.28, 0),
      new THREE.Vector3(0.36, -0.05, 0)
    );
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.11, 10, false),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 })
    );
    tube.castShadow = true;
    group.add(tube);

    const tipMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    for (const px of [-0.37, 0.37]) {
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), tipMat);
      tip.position.set(px, -0.06, 0);
      group.add(tip);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createBananaBunch({ scale = 1, count = 3 } = {}) {
    const group = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const b = this.createBanana({ scale: 0.9 });
      b.position.set(0, 0.28, (i - (count - 1) / 2) * 0.22);
      b.rotation.z = (i - (count - 1) / 2) * 0.18;
      group.add(b);
    }
    group.scale.setScalar(scale);
    return group;
  },

  createYellowHat({ scale = 1 } = {}) {
    const group = new THREE.Group();
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.08, 20), hatMat);
    brim.position.y = 0.04;
    brim.castShadow = true;
    group.add(brim);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.39, 0.14, 18), bandMat);
    band.position.y = 0.14;
    group.add(band);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.52, 18), hatMat);
    crown.position.y = 0.44;
    crown.castShadow = true;
    group.add(crown);

    group.scale.setScalar(scale);
    return group;
  },

  createCuriousMonkey({ scale = 1, wearingHat = true } = {}) {
    const group = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0x7c3f16, roughness: 0.72 });
    const tanMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.65 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 16), furMat);
    body.scale.set(0.9, 1.15, 0.85);
    body.position.y = 0.68;
    body.castShadow = true;
    group.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), tanMat);
    belly.position.set(0, 0.66, 0.22);
    group.add(belly);

    // Head + tan muzzle + big round monkey ears
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), furMat);
    head.position.y = 1.42;
    head.castShadow = true;
    group.add(head);

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), tanMat);
    muzzle.scale.set(1.05, 0.85, 0.78);
    muzzle.position.set(0, 1.34, 0.22);
    group.add(muzzle);

    for (const sx of [-0.4, 0.4]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), furMat);
      ear.position.set(sx, 1.46, 0);
      group.add(ear);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), tanMat);
      inner.position.set(sx * 1.02, 1.46, 0.08);
      group.add(inner);
    }

    for (const ex of [-0.13, 0.13]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), whiteMat);
      ew.position.set(ex, 1.48, 0.34);
      group.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
      ep.position.set(ex, 1.48, 0.39);
      group.add(ep);
    }

    // Arms & legs
    for (const sx of [-0.45, 0.45]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.56, 8), furMat);
      arm.position.set(sx, 0.78, 0.08);
      arm.rotation.z = sx > 0 ? -0.45 : 0.45;
      group.add(arm);
    }
    for (const lx of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.42, 8), furMat);
      leg.position.set(lx, 0.22, 0);
      group.add(leg);
    }

    // Curled tail
    const tailCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0.45, -0.35),
      new THREE.Vector3(0.35, 0.65, -0.75),
      new THREE.Vector3(0.15, 1.1, -0.65)
    );
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.055, 8, false), furMat);
    group.add(tail);

    if (wearingHat) {
      const hat = this.createYellowHat({ scale: 0.75 });
      hat.position.y = 1.72;
      group.add(hat);
    }

    group.scale.setScalar(scale);
    return group;
  },

  createCoin(cents = 1, { scale = 1 } = {}) {
    const isCopper = cents === 1;
    const hex = isCopper ? 0xd97706 : 0x94a3b8;
    const bg = isCopper ? '#78350f' : '#334155';
    const border = isCopper ? '#fbbf24' : '#e2e8f0';
    const label = `${cents}¢`;
    const sub = cents === 1 ? 'PENNY' : cents === 5 ? 'NICKEL' : 'DIME';
    const sizeScale = cents === 5 ? 1.15 : cents === 10 ? 0.92 : 1.0;

    const group = new THREE.Group();
    const tex = this.createLabelTexture(label, {
      bg,
      fg: '#ffffff',
      border,
      subtext: sub,
      size: 512,
      aspectRatio: 1
    });
    const edgeMat = new THREE.MeshStandardMaterial({ color: hex, metalness: 0.75, roughness: 0.25 });
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.35,
      metalness: 0.35,
      roughness: 0.4
    });
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75 * sizeScale, 0.75 * sizeScale, 0.16, 28),
      [edgeMat, faceMat, faceMat]
    );
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = true;
    const pivot = new THREE.Group();
    pivot.rotation.z = Math.PI / 2;
    pivot.add(disc);
    group.add(pivot);
    group.scale.setScalar(scale);
    return group;
  },

  createAnalogClock(hour = 3, minute = 0, { scale = 1 } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const cx = 256;
    const cy = 256;

    ctx.fillStyle = '#fefce8';
    ctx.beginPath();
    ctx.arc(cx, cy, 240, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 20;
    ctx.stroke();

    // Numbers 1–12
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 44px "Fredoka", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let n = 1; n <= 12; n++) {
      const ang = (n / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(String(n), cx + Math.cos(ang) * 180, cy + Math.sin(ang) * 180);
    }

    // Minute hand (long blue)
    const minAng = (minute / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(minAng) * 150, cy + Math.sin(minAng) * 150);
    ctx.stroke();

    // Hour hand (short red)
    const hrAng = (((hour % 12) + minute / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hrAng) * 102, cy + Math.sin(hrAng) * 102);
    ctx.stroke();

    // Center cap
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;

    const group = new THREE.Group();
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35 });
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.35
    });
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.15, 0.25, 32),
      [rimMat, faceMat, rimMat]
    );
    body.rotation.x = Math.PI / 2;
    body.castShadow = true;
    const pivot = new THREE.Group();
    pivot.rotation.z = Math.PI / 2;
    pivot.add(body);
    group.add(pivot);
    group.scale.setScalar(scale);
    return group;
  },

  /** Friendly themed Town NPC villager / bender / robot / officer with animated walking rig. */
  createTownNPC({
    robeColor = 0x7c3aed,
    accentColor = 0xfbbf24,
    skinColor = 0xfde68a,
    hatType = 'cap', // 'cap' | 'tophat' | 'hood' | 'cone' | 'none'
    isRobot = false,
    scale = 0.9
  } = {}) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    const robeMat = new THREE.MeshStandardMaterial({
      color: robeColor,
      roughness: isRobot ? 0.3 : 0.5,
      metalness: isRobot ? 0.5 : 0.08
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.35,
      metalness: 0.25,
      emissive: isRobot ? accentColor : 0x000000,
      emissiveIntensity: isRobot ? 0.35 : 0
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: isRobot ? 0x94a3b8 : skinColor, roughness: 0.55 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: isRobot ? 0x38bdf8 : 0x0f172a });

    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.52, 10), robeMat);
    leftLeg.position.set(-0.15, 0.26, 0);
    leftLeg.castShadow = true;
    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.52, 10), robeMat);
    rightLeg.position.set(0.15, 0.26, 0);
    rightLeg.castShadow = true;
    rig.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.66, 0.36), robeMat);
    torso.position.y = 0.85;
    torso.castShadow = true;
    rig.add(torso);

    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.61, 0.14, 0.39), accentMat);
    sash.position.y = 0.82;
    rig.add(sash);

    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.48, 8), robeMat);
    leftArm.position.set(-0.39, 0.86, 0);
    leftArm.rotation.z = 0.24;
    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.48, 8), robeMat);
    rightArm.position.set(0.39, 0.86, 0);
    rightArm.rotation.z = -0.24;
    rig.add(leftArm, rightArm);

    const head = new THREE.Mesh(
      isRobot ? new THREE.BoxGeometry(0.58, 0.52, 0.52) : new THREE.SphereGeometry(0.33, 14, 14),
      skinMat
    );
    head.position.y = 1.48;
    head.castShadow = true;
    rig.add(head);

    for (const ex of [-0.11, 0.11]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
      eye.position.set(ex, 1.5, 0.29);
      rig.add(eye);
    }

    if (hatType === 'tophat') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.07, 16), accentMat);
      brim.position.y = 1.76;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.38, 16), robeMat);
      top.position.y = 1.97;
      rig.add(brim, top);
    } else if (hatType === 'cone') {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.58, 12), accentMat);
      cone.position.y = 1.98;
      rig.add(cone);
    } else if (hatType === 'cap') {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.36, 0.2, 14), accentMat);
      cap.position.y = 1.75;
      rig.add(cap);
    }

    group.userData = { rig, leftLeg, rightLeg, leftArm, rightArm };
    group.scale.setScalar(scale);
    return group;
  }
};
