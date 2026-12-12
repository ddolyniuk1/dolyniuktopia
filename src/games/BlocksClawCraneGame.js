import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

const PIT_HALF_X = 4.0;
const PIT_HALF_Z = 3.2;
const CHUTE_X = -3.15;
const CHUTE_Z = 2.35;

/**
 * Numberblocks & Alphablocks Isle — Arcade Toy Claw Catcher!
 * Operate an overhead 3D motorized gantry crane with articulated 3-prong mechanical claws
 * over a pit of Numberblocks & Alphablocks! Grab the glowing target block & deliver it to the Prize Chute!
 */
export class BlocksClawCraneGame extends MiniGame {
  static meta = {
    id: 'blocks-claw-arcade',
    title: 'Arcade Toy Claw Catcher',
    subtitle: 'Aim the 3D gantry claw spotlight over the glowing target toy & drop to grab!',
    category: 'action',
    skills: ['spatial-alignment', 'timing', 'coordination'],
    themes: ['blocks', 'numberblocks', 'alphablocks'],
    icon: '🕹️',
    color: '#eab308',
    rounds: 5,
    sticker: {
      id: 'sticker-claw-master',
      name: 'Toy Claw Champion',
      emoji: '🕹️'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 8.2, 13.2),
      lookAt: new THREE.Vector3(0, 2.0, 0.2)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x1d4ed8,
      skyHorizon: 0x7dd3fc,
      fogColor: 0x4b93f5
    };
  }

  onSetup() {
    this.clawPos = new THREE.Vector2(0, 0);
    this.clawState = 'idle'; // 'idle' | 'lowering' | 'clamping' | 'lifting' | 'delivering'
    this.clawY = 4.6;
    this.clampTimer = 0;
    this.prongOpen = 0.25; // 0 = clamped tight, 1 = wide open
    this.grabbedToy = null;
    this.toys = [];

    // Arcade Claw Cabinet base & glowing trim
    const pitBase = new THREE.Mesh(
      new THREE.BoxGeometry(PIT_HALF_X * 2 + 0.8, 0.5, PIT_HALF_Z * 2 + 0.8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
    );
    pitBase.position.y = -0.25;
    pitBase.receiveShadow = true;
    this.group.add(pitBase);

    // 4 Corner Pillars + Top Perimeter Gantry Rails
    const railMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.25 });
    for (const cx of [-PIT_HALF_X - 0.2, PIT_HALF_X + 0.2]) {
      for (const cz of [-PIT_HALF_Z - 0.2, PIT_HALF_Z + 0.2]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5.8, 12), railMat);
        post.position.set(cx, 2.9, cz);
        this.group.add(post);
      }
    }
    for (const cz of [-PIT_HALF_Z - 0.2, PIT_HALF_Z + 0.2]) {
      const topRailX = new THREE.Mesh(new THREE.BoxGeometry(PIT_HALF_X * 2 + 0.6, 0.18, 0.18), railMat);
      topRailX.position.set(0, 5.75, cz);
      this.group.add(topRailX);
    }

    // Glowing Prize Drop Chute in front-left corner!
    const chuteGroup = new THREE.Group();
    const chuteBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.72, 1.4),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
    );
    chuteBox.position.y = 0.36;
    const chuteHole = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 1.08),
      new THREE.MeshBasicMaterial({ color: 0x090d16 })
    );
    chuteHole.rotation.x = -Math.PI / 2;
    chuteHole.position.y = 0.81;
    const chuteRim = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.12, 1.52),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.65 })
    );
    chuteRim.position.y = 0.74;
    chuteGroup.add(chuteBox, chuteHole, chuteRim);
    chuteGroup.position.set(CHUTE_X, 0, CHUTE_Z);
    this.group.add(chuteGroup);

    // Bridge crossbar along Z + Red trolley sled
    this.gantryBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.22, PIT_HALF_Z * 2 + 0.5),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
    );
    this.gantryBar.position.set(0, 5.55, 0);
    this.group.add(this.gantryBar);

    this.trolley = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.34, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.35, roughness: 0.3 })
    );
    this.trolley.position.set(0, 5.55, 0);
    this.group.add(this.trolley);

    // Trolley Cable + Articulated 3-Prong Mechanical Claw
    this.clawHead = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.45, 14), railMat);
    this.clawHead.add(hub);

    this.prongHinges = [];
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.65, roughness: 0.2 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const radialPivot = new THREE.Group();
      radialPivot.rotation.y = a;

      const hinge = new THREE.Group();
      hinge.position.set(0.28, -0.18, 0);

      const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.14), steelMat);
      upperArm.position.set(0.14, -0.25, 0);
      upperArm.rotation.z = 0.42;

      const lowerTip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.13), tipMat);
      lowerTip.position.set(0.16, -0.66, 0);
      lowerTip.rotation.z = -0.32;

      hinge.add(upperArm, lowerTip);
      radialPivot.add(hinge);
      this.clawHead.add(radialPivot);
      this.prongHinges.push(hinge);
    }
    this.group.add(this.clawHead);

    // Cable connecting gantry top to clawHead
    this.cable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1, 8),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
    );
    this.group.add(this.cable);

    // Translucent Yellow Aim Spotlight Cone + Floor Ring!
    this.spotBeam = new THREE.Mesh(
      new THREE.ConeGeometry(0.76, 4.4, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    this.group.add(this.spotBeam);

    this.spotRing = new THREE.Mesh(
      new THREE.RingGeometry(0.56, 0.8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
    );
    this.spotRing.rotation.x = -Math.PI / 2;
    this.spotRing.position.y = 0.05;
    this.group.add(this.spotRing);

    const floorHit = new THREE.Mesh(
      new THREE.PlaneGeometry(PIT_HALF_X * 2, PIT_HALF_Z * 2),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    floorHit.rotation.x = -Math.PI / 2;
    floorHit.position.y = 0.04;
    this.group.add(floorHit);
    this.makeClickable(
      floorHit,
      (hit) => {
        if (!hit?.point || this.clawState !== 'idle' || this.locked) return;
        this.clawPos.x = THREE.MathUtils.clamp(hit.point.x, -PIT_HALF_X + 0.6, PIT_HALF_X - 0.6);
        this.clawPos.y = THREE.MathUtils.clamp(hit.point.z, -PIT_HALF_Z + 0.6, PIT_HALF_Z - 0.6);
      },
      { persistent: true, hoverScale: 1.0 }
    );
  }

  onRoundStart(roundIndex, level) {
    this.clawPos.set(0.4, 0);
    this.clawState = 'idle';
    this.clawY = 4.6;
    this.prongOpen = 0.35;
    this.grabbedToy = null;
    this.toys = [];

    // Keep prize spots clear of the front-left Prize Drop Chute
    const spots = [
      [-2.5, -1.7], [0.1, -1.9], [2.6, -1.5],
      [-1.0, 1.4], [2.1, 1.6], [0.5, 0.2]
    ];
    const targetIdx = Math.floor(Math.random() * spots.length);

    spots.forEach(([sx, sz], idx) => {
      const isTarget = idx === targetIdx;
      const mesh = isTarget
        ? MeshFactory.createNumberblock(Math.min(10, 3 + roundIndex), { scale: 0.72, showNumberling: true })
        : idx % 2 === 0
        ? MeshFactory.createAlphablock(String.fromCharCode(65 + idx), { scale: 0.72 })
        : MeshFactory.createNumberblock(1 + (idx % 4), { scale: 0.68 });

      mesh.position.set(sx, 0.1, sz);
      this.roundGroup.add(mesh);

      if (isTarget) {
        const aura = new THREE.Mesh(
          new THREE.RingGeometry(0.75, 0.98, 22),
          new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide })
        );
        aura.rotation.x = -Math.PI / 2;
        aura.position.y = 0.06;
        mesh.add(aura);
      }

      const toy = { x: sx, z: sz, baseX: sx, baseZ: sz, drift: level >= 2 && isTarget, isTarget, mesh };
      this.toys.push(toy);
      this.makeClickable(mesh, () => {
        if (this.clawState !== 'idle' || this.locked) return;
        this.clawPos.set(toy.x, toy.z);
        this._dropClaw();
      });
    });

    this.ctx.hud.setPrompt({
      display: `🕹️ Prize #${roundIndex + 1}/5! Aim spotlight over the Golden Halo Toy & press Space / Drop Claw!`,
      spoken: roundIndex === 0 ? 'Arcade Claw Catcher! Line up the yellow spotlight over the glowing target block and press Drop Claw!' : `Prize ${roundIndex + 1}! Grab the glowing toy!`
    });

    const nudge = (dx, dz) => {
      if (this.clawState !== 'idle' || this.locked) return;
      this.clawPos.x = THREE.MathUtils.clamp(this.clawPos.x + dx, -PIT_HALF_X + 0.6, PIT_HALF_X - 0.6);
      this.clawPos.y = THREE.MathUtils.clamp(this.clawPos.y + dz, -PIT_HALF_Z + 0.6, PIT_HALF_Z - 0.6);
    };

    this.ctx.hud.setChoices([
      { label: '⬅️ Left', color: '#2563eb', onClick: () => nudge(-1.1, 0) },
      { label: '⬆️ Back', color: '#0284c7', onClick: () => nudge(0, -1.0) },
      { label: '🕹️ DROP CLAW!', color: '#ef4444', onClick: () => this._dropClaw() },
      { label: '⬇️ Front', color: '#0284c7', onClick: () => nudge(0, 1.0) },
      { label: '➡️ Right', color: '#2563eb', onClick: () => nudge(1.1, 0) }
    ]);
  }

  _dropClaw() {
    if (this.locked || this.clawState !== 'idle') return;
    this.clawState = 'lowering';
    this.ctx.audio.playLaunchWhoosh();
  }

  onKeyDown(code) {
    if (code === 'Space' || code === 'Enter') this._dropClaw();
  }

  onUpdate(dt, elapsed) {
    for (const t of this.toys) {
      if (t === this.grabbedToy) continue;
      if (t.drift) {
        t.x = t.baseX + Math.sin(elapsed * (0.9 + this.getLevel() * 0.25)) * 1.05;
        t.mesh.position.x = t.x;
      }
      t.mesh.rotation.y = elapsed * (t.isTarget ? 1.8 : 0.6);
    }

    let targetOpen = 0.35;

    if (this.clawState === 'idle' && !this.locked) {
      const stick = this.ctx.engine.virtualStick;
      let ix = (this.isKeyDown('KeyD') || this.isKeyDown('ArrowRight') ? 1 : 0) -
               (this.isKeyDown('KeyA') || this.isKeyDown('ArrowLeft') ? 1 : 0);
      let iz = (this.isKeyDown('KeyS') || this.isKeyDown('ArrowDown') ? 1 : 0) -
               (this.isKeyDown('KeyW') || this.isKeyDown('ArrowUp') ? 1 : 0);
      if (ix === 0 && iz === 0 && stick && Math.hypot(stick.x, stick.z) > 0.12) {
        ix = stick.x;
        iz = stick.z;
      }
      this.clawPos.x = THREE.MathUtils.clamp(this.clawPos.x + ix * 5.4 * dt, -PIT_HALF_X + 0.6, PIT_HALF_X - 0.6);
      this.clawPos.y = THREE.MathUtils.clamp(this.clawPos.y + iz * 5.4 * dt, -PIT_HALF_Z + 0.6, PIT_HALF_Z - 0.6);
      targetOpen = 0.35;
    } else if (this.clawState === 'lowering') {
      targetOpen = 1.0; // Wide open prongs while descending!
      this.clawY -= 6.8 * dt;
      if (this.clawY <= 1.28) {
        this.clawY = 1.28;
        let hit = null;
        let bestD = 1.42;
        for (const t of this.toys) {
          const d = Math.hypot(t.x - this.clawPos.x, t.z - this.clawPos.y);
          if (d < bestD) {
            bestD = d;
            hit = t;
          }
        }
        this.grabbedToy = hit;
        this.clawState = 'clamping';
        this.clampTimer = 0.22;
        this.ctx.audio.playBrickSnap();
        if (hit) {
          this.ctx.fx.burstStars(new THREE.Vector3(this.clawPos.x, 1.0, this.clawPos.y), 10);
        }
      }
    } else if (this.clawState === 'clamping') {
      targetOpen = 0.0; // Clamp tight around the toy!
      this.clampTimer -= dt;
      if (this.clampTimer <= 0) {
        this.clawState = 'lifting';
      }
    } else if (this.clawState === 'lifting') {
      targetOpen = this.grabbedToy ? 0.0 : 0.2;
      this.clawY += 5.8 * dt;
      if (this.grabbedToy) {
        this.grabbedToy.mesh.position.set(this.clawPos.x, this.clawY - 1.05, this.clawPos.y);
      }
      if (this.clawY >= 4.6) {
        this.clawY = 4.6;
        if (this.grabbedToy && this.grabbedToy.isTarget) {
          this.clawState = 'delivering';
          this.ctx.hud.setPrompt({
            display: `🕹️ Got it! Carrying prize to the red Prize Drop Chute!`
          });
        } else {
          if (this.grabbedToy) {
            this.grabbedToy.mesh.position.set(this.grabbedToy.baseX, 0.1, this.grabbedToy.baseZ);
            this.grabbedToy = null;
          }
          this.ctx.audio.playWrong();
          this.ctx.hud.flashBanner('🕹️ Almost! Aim for the glowing golden halo toy!', 'hint');
          this.clawState = 'idle';
        }
      }
    } else if (this.clawState === 'delivering') {
      targetOpen = 0.0;
      const dx = CHUTE_X - this.clawPos.x;
      const dz = CHUTE_Z - this.clawPos.y;
      const d = Math.hypot(dx, dz);
      const step = 8.2 * dt;
      if (d > step) {
        this.clawPos.x += (dx / d) * step;
        this.clawPos.y += (dz / d) * step;
        if (this.grabbedToy) {
          this.grabbedToy.mesh.position.set(this.clawPos.x, this.clawY - 1.05, this.clawPos.y);
        }
      } else {
        this.clawPos.set(CHUTE_X, CHUTE_Z);
        this.prongOpen = 1.0; // Release into chute!
        if (this.grabbedToy) {
          this.grabbedToy.mesh.position.set(CHUTE_X, 0.85, CHUTE_Z);
        }
        this.clawState = 'idle';
        this.winRound({
          spokenPraise: 'Winner! Dropped straight into the prize chute!',
          bannerText: '🕹️ PRIZE DELIVERED!',
          burstPos: new THREE.Vector3(CHUTE_X, 1.8, CHUTE_Z)
        });
      }
    }

    // Smoothly articulate mechanical claw prongs + subtle pendulum sway
    this.prongOpen += (targetOpen - this.prongOpen) * Math.min(1, dt * 14);
    const hingeAngle = -0.22 + this.prongOpen * 0.72;
    for (const hinge of this.prongHinges) {
      hinge.rotation.z = hingeAngle;
    }

    const swayAmp = this.clawState === 'delivering' || this.clawState === 'lifting' ? 0.1 : 0.025;
    this.clawHead.rotation.z = Math.sin(elapsed * 6.5) * swayAmp;
    this.clawHead.rotation.x = Math.cos(elapsed * 5.2) * swayAmp * 0.7;

    this.gantryBar.position.x = this.clawPos.x;
    this.trolley.position.set(this.clawPos.x, 5.55, this.clawPos.y);
    this.clawHead.position.set(this.clawPos.x, this.clawY, this.clawPos.y);

    const cableLen = Math.max(0.2, 5.55 - this.clawY);
    this.cable.scale.set(1, cableLen, 1);
    this.cable.position.set(this.clawPos.x, this.clawY + cableLen / 2, this.clawPos.y);

    this.spotRing.position.set(this.clawPos.x, 0.05, this.clawPos.y);
    const beamH = Math.max(0.4, this.clawY - 0.1);
    this.spotBeam.scale.set(1, beamH / 4.4, 1);
    this.spotBeam.position.set(this.clawPos.x, beamH / 2 + 0.05, this.clawPos.y);
    this.spotBeam.visible = this.clawState === 'idle' || this.clawState === 'lowering';
  }
}
