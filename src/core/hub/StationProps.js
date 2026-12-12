import * as THREE from 'three';
import { MeshFactory } from '../MeshFactory.js';

/** Builds the themed 3D miniature prop displayed atop each minigame station pad. */
export function buildPropForGame(hub, meta) {
    switch (meta.id) {
      case 'skeleton-count': {
        const g = new THREE.Group();
        const sk = MeshFactory.createSkeleton({ scale: 0.78 });
        sk.position.set(-0.32, 0, 0);
        g.add(sk);
        hub._skeletons.push(sk);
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
        hub._cruisers.push(cruiser);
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
      case 'lego-open-world': {
        const g = new THREE.Group();
        const mini = MeshFactory.createLegoMinifigure({ scale: 0.72 });
        mini.position.set(-0.36, 0, 0.12);
        g.add(mini);
        const tree = MeshFactory.createLegoTree({ scale: 0.45 });
        tree.position.set(0.5, 0, -0.15);
        g.add(tree);
        return g;
      }
      case 'lego-brick-math': {
        const g = new THREE.Group();
        const b1 = MeshFactory.createLegoBrick({ cols: 2, rows: 2, color: 0xef4444, scale: 0.95 });
        const b2 = MeshFactory.createLegoBrick({ cols: 2, rows: 1, color: 0xfacc15, scale: 0.95 });
        b2.position.y = 0.4;
        const b3 = MeshFactory.createLegoBrick({ cols: 1, rows: 1, color: 0x2563eb, scale: 0.95 });
        b3.position.y = 0.8;
        g.add(b1, b2, b3);
        return g;
      }
      case 'lego-word-builder': {
        const g = new THREE.Group();
        ['L', 'E', 'G', 'O'].forEach((ch, idx) => {
          const b = MeshFactory.createLegoBrick({
            cols: 1,
            rows: 1,
            heightUnits: 2,
            color: [0xef4444, 0xfacc15, 0x22c55e, 0x2563eb][idx],
            label: ch,
            scale: 0.85
          });
          b.position.set((idx - 1.5) * 0.44, 0, 0);
          g.add(b);
        });
        return g;
      }
      case 'mickey-toodles-tools': {
        const t = MeshFactory.createToodles({ scale: 0.82 });
        t.position.y = 0.95;
        return t;
      }
      case 'mickey-hotdog-math': {
        const b = MeshFactory.createMickeyBadge('1·2·3', {
          color: 0xdc2626,
          bg: '#0f172a',
          border: '#facc15',
          scale: 0.72
        });
        b.position.y = 0.9;
        return b;
      }
      case 'mickey-alphabet-clubhouse': {
        const b = MeshFactory.createMickeyBadge('ABC', {
          color: 0x2563eb,
          bg: '#1e1b4b',
          border: '#fde047',
          scale: 0.72
        });
        b.position.y = 0.9;
        return b;
      }
      case 'arcade-pac-math': {
        const g = new THREE.Group();
        const pac = MeshFactory.createPacHero({ scale: 0.65 });
        pac.position.set(-0.35, 0.58, 0);
        pac.rotation.y = Math.PI / 2;
        g.add(pac);
        const gh = MeshFactory.createArcadeGhost({ color: 0xec4899, scale: 0.55 });
        gh.position.set(0.48, 0, 0);
        g.add(gh);
        return g;
      }
      case 'arcade-space-invaders': {
        const inv = MeshFactory.createPixelInvader({ color: 0x22d3ee, scale: 0.8 });
        inv.position.y = 0.25;
        return inv;
      }
      case 'arcade-breakout-math':
        return MeshFactory.createArcadeCabinet({
          neonColor: 0xfacc15,
          screenLabel: 'BRICK',
          scale: 0.68
        });
      case 'arcade-frogger-leap':
        return MeshFactory.createArcadeFrog({ scale: 1.05 });
      case 'arcade-tetris-math': {
        const g = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35 });
        const box = new THREE.BoxGeometry(0.42, 0.42, 0.42);
        [[-0.44, 0.25], [0, 0.25], [0.44, 0.25], [0, 0.69]].forEach(([bx, by]) => {
          const c = new THREE.Mesh(box, mat);
          c.position.set(bx, by, 0);
          g.add(c);
        });
        return g;
      }
      case 'arcade-snake-math': {
        const g = new THREE.Group();
        const smat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.35 });
        [[-0.45, 0], [0, 0.12], [0.45, 0.24]].forEach(([sx, sz], idx) => {
          const seg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), smat);
          seg.position.set(sx, 0.22, sz);
          if (idx === 2) seg.scale.setScalar(1.15);
          g.add(seg);
        });
        const apple = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 10, 10),
          new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.35 })
        );
        apple.position.set(-0.35, 0.65, -0.35);
        g.add(apple);
        return g;
      }
      case 'center-neon-hockey': {
        const g = new THREE.Group();
        const puck = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.45, 0.22, 18),
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.55 })
        );
        puck.position.set(0, 0.14, 0.2);
        const mallet1 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 })
        );
        mallet1.position.set(-0.5, 0.2, -0.2);
        const mallet2 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.45 })
        );
        mallet2.position.set(0.5, 0.2, -0.2);
        g.add(puck, mallet1, mallet2);
        return g;
      }
      case 'police-highway-pursuit': {
        const g = new THREE.Group();
        const cop = MeshFactory.createPoliceCruiser({ scale: 0.68 });
        cop.position.set(-0.28, 0, 0.3);
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(0.24, 0.52, 10),
          new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
        );
        cone.position.set(0.55, 0.26, -0.2);
        g.add(cop, cone);
        hub._cruisers.push(cop);
        return g;
      }
      case 'spooky-skeleton-rhythm': {
        const g = new THREE.Group();
        const sk = MeshFactory.createSkeleton({ scale: 0.72, hatColor: 0xa855f7 });
        sk.position.set(-0.25, 0, 0);
        hub._skeletons.push(sk);
        const key = MeshFactory.createBlockTile('🎸', {
          width: 0.9,
          height: 0.75,
          depth: 0.2,
          color: 0xa855f7,
          bg: '#2e1065',
          fg: '#4ade80'
        });
        key.position.set(0.48, 0.6, 0.2);
        g.add(sk, key);
        return g;
      }
      case 'avatar-bison-flight': {
        const g = new THREE.Group();
        const bison = MeshFactory.createSkyBisonBuddy({ scale: 0.6 });
        bison.position.y = 0.6;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.75, 0.08, 8, 20),
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.55 })
        );
        ring.position.set(0, 0.9, -0.35);
        g.add(bison, ring);
        return g;
      }
      case 'christmas-sleigh-drops': {
        const g = new THREE.Group();
        const sleigh = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.42, 0.65),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
        );
        sleigh.position.set(0, 0.75, 0);
        const gift = new THREE.Mesh(
          new THREE.BoxGeometry(0.44, 0.44, 0.44),
          new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.3 })
        );
        gift.position.set(0.15, 0.24, 0.38);
        g.add(sleigh, gift);
        return g;
      }
      case 'hanukkah-dreidel-arena': {
        const g = new THREE.Group();
        const dr1 = MeshFactory.createDreidel({ scale: 0.62, color: 0x38bdf8 });
        dr1.position.set(-0.36, 0.1, 0.1);
        const dr2 = MeshFactory.createDreidel({ scale: 0.62, color: 0xec4899 });
        dr2.position.set(0.4, 0.1, -0.1);
        g.add(dr1, dr2);
        return g;
      }
      case 'blocks-claw-arcade': {
        const g = new THREE.Group();
        const nb = MeshFactory.createNumberblock(5, { scale: 0.68 });
        nb.position.y = 0.02;
        const claw = new THREE.Mesh(
          new THREE.ConeGeometry(0.55, 0.55, 4),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.25 })
        );
        claw.rotation.x = Math.PI;
        claw.position.y = 1.6;
        g.add(nb, claw);
        return g;
      }
      case 'george-vine-runner': {
        const g = new THREE.Group();
        const m = MeshFactory.createCuriousMonkey({ scale: 0.66, wearingHat: false });
        m.position.set(-0.24, 0, 0);
        const b = MeshFactory.createBananaBunch({ scale: 0.9 });
        b.position.set(0.52, 0.45, 0.1);
        g.add(m, b);
        return g;
      }
      case 'lego-grand-prix': {
        const g = new THREE.Group();
        const body = MeshFactory.createLegoBrick({ cols: 2, rows: 3, heightUnits: 1, color: 0xef4444, scale: 0.72 });
        body.position.y = 0.2;
        const wing = MeshFactory.createLegoBrick({ cols: 2, rows: 1, heightUnits: 1, color: 0xfacc15, scale: 0.62 });
        wing.position.set(0, 0.52, -0.45);
        g.add(body, wing);
        return g;
      }
      case 'mickey-roadster-soccer': {
        const g = new THREE.Group();
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 16, 14),
          new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfde047, emissiveIntensity: 0.25 })
        );
        ball.position.set(0.35, 0.45, 0.15);
        const car = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 0.36, 1.05),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 })
        );
        car.position.set(-0.35, 0.26, -0.1);
        g.add(ball, car);
        return g;
      }
      case 'minecraft-dungeon-quest': {
        const g = new THREE.Group();
        const em = MeshFactory.createVoxelBlock('emerald', { size: 0.65 });
        em.position.set(0.32, 0.36, 0.1);
        const sword = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 1.25, 0.18),
          new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.55 })
        );
        sword.position.set(-0.35, 0.65, 0);
        sword.rotation.z = -0.32;
        g.add(em, sword);
        return g;
      }
      case 'circuit-laser-optics': {
        const g = new THREE.Group();
        const chip = MeshFactory.createMicrochip({ scale: 0.56, glowColor: 0x22d3ee });
        chip.position.set(-0.35, 0, 0.2);
        const led = MeshFactory.createCircuitLED({ color: 0xa855f7, lit: true, scale: 0.9 });
        led.position.set(0.45, 0, -0.2);
        const ray = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 1.1, 8),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee })
        );
        ray.rotation.z = Math.PI / 2;
        ray.rotation.y = 0.45;
        ray.position.set(0.05, 0.4, 0);
        g.add(chip, led, ray);
        return g;
      }
      case 'arcade-pinball-wizard': {
        const g = new THREE.Group();
        const bumper = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.52, 0.36, 16),
          new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xec4899, emissiveIntensity: 0.65 })
        );
        bumper.position.set(0, 0.35, -0.25);
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.26, 14, 14),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.75, roughness: 0.15 })
        );
        ball.position.set(0.35, 0.4, 0.42);
        g.add(bumper, ball);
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
