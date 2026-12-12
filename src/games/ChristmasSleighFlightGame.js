import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

/**
 * Christmas Snow Globe Isle — Santa's Sleigh Gift Drop!
 * Fly Santa & Rudolph over a glowing snowy village with twinkling trees and steaming chimneys,
 * scoop floating star cookies, and drop parachuting presents right into each chimney!
 */
export class ChristmasSleighFlightGame extends MiniGame {
  static meta = {
    id: 'christmas-sleigh-drops',
    title: "Santa's Sleigh Gift Drop",
    subtitle: 'Fly Santa & Rudolph over snowy rooftops and drop parachuting gifts into steaming chimneys!',
    category: 'action',
    skills: ['timing', 'gravity-trajectory', 'coordination'],
    themes: ['christmas', 'hot-chocolate'],
    icon: '🛷',
    color: '#dc2626',
    rounds: 5,
    sticker: {
      id: 'sticker-sleigh-pilot',
      name: 'Super Sleigh Pilot',
      emoji: '🛷'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 4.1, 16.0),
      lookAt: new THREE.Vector3(0, 2.75, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0c2954,
      skyHorizon: 0x3b7fb5,
      fogColor: 0x286294,
      fogDensity: 0.009,
      auroraColor: 0x5eead4,
      auroraStrength: 0.78,
      weather: 'snow'
    };
  }

  onSetup() {
    this.sleighPos = new THREE.Vector2(-3.4, 4.35);
    this.houses = [];
    this.presents = [];
    this.cookies = [];
    this.bgTrees = [];
    this.smokePuffs = [];
    this.reindeerLegs = [];

    // Snowy village ground + soft background snow hills
    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(34, 1.2, 8.5),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 })
    );
    ground.position.set(0, -0.6, -0.8);
    ground.receiveShadow = true;
    this.group.add(ground);

    // Scrolling snow-dusted pine trees in background lane
    for (let i = 0; i < 8; i++) {
      const tree = MeshFactory.createChristmasTree({ scale: 0.72 + (i % 3) * 0.14 });
      tree.position.set(-12 + i * 3.8, 0, -2.9 - (i % 2) * 0.8);
      this.group.add(tree);
      this.bgTrees.push(tree);
    }

    // Santa's Articulated 3D Sleigh + 2 Prancing Reindeer!
    this.sleigh = this._buildSleigh();
    this.sleigh.position.set(this.sleighPos.x, this.sleighPos.y, 0);
    this.group.add(this.sleigh);

    // Click sky anywhere to drop a present!
    const skyHit = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 15),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    skyHit.position.set(0, 4.5, 0.3);
    this.group.add(skyHit);
    this.makeClickable(skyHit, () => this._dropGift(), { persistent: true, hoverScale: 1.0 });
  }

  _buildSleigh() {
    const g = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.62, roughness: 0.22 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 });
    const brownMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0xd6b88e, roughness: 0.7 });

    // Sleigh body + curled gold front + runners
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.58, 0.96), redMat);
    body.position.y = 0.44;
    body.castShadow = true;
    g.add(body);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.12, 1.02), goldMat);
    trim.position.y = 0.72;
    g.add(trim);

    for (const rz of [-0.42, 0.42]) {
      const runner = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.09, 0.08), goldMat);
      runner.position.set(0.05, 0.05, rz);
      g.add(runner);
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 12, Math.PI), goldMat);
      curl.position.set(1.16, 0.21, rz);
      curl.rotation.z = -Math.PI / 2;
      g.add(curl);
    }

    // Overflowing Gift Sack in back of sleigh
    const sack = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    sack.scale.set(1.0, 0.9, 1.1);
    sack.position.set(-0.55, 0.88, 0);
    g.add(sack);
    [[0x22c55e, -0.62, 1.24, 0.18], [0x38bdf8, -0.45, 1.28, -0.16], [0xfacc15, -0.7, 1.15, -0.15]].forEach(([c, x, y, z]) => {
      const mini = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), new THREE.MeshStandardMaterial({ color: c }));
      mini.position.set(x, y, z);
      g.add(mini);
    });

    // Cheerful Santa with beard & pom-pom hat!
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.42, 12), redMat);
    torso.position.set(0.16, 0.9, 0);
    g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), skinMat);
    head.position.set(0.18, 1.22, 0);
    g.add(head);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), whiteMat);
    beard.scale.set(0.9, 1.1, 1.0);
    beard.position.set(0.28, 1.12, 0);
    g.add(beard);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 12), redMat);
    hat.position.set(0.14, 1.48, 0);
    hat.rotation.z = 0.24;
    g.add(hat);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), whiteMat);
    pom.position.set(0.04, 1.66, 0);
    g.add(pom);

    // Golden reins leading to prancing Rudolph & Dasher!
    const reinMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    for (const rz of [-0.22, 0.22]) {
      const rein = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.03, 0.03), reinMat);
      rein.position.set(1.9, 0.72, rz);
      g.add(rein);
    }

    const buildDeer = (ox, oz, isRudolph) => {
      const dg = new THREE.Group();
      dg.position.set(ox, 0.52, oz);
      const torsoD = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.38, 0.32), brownMat);
      dg.add(torsoD);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.22), brownMat);
      neck.position.set(0.34, 0.22, 0);
      neck.rotation.z = -0.3;
      dg.add(neck);
      const headD = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.22), brownMat);
      headD.position.set(0.46, 0.36, 0);
      dg.add(headD);
      for (const az of [-0.08, 0.08]) {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.26, 6), antlerMat);
        ant.position.set(0.42, 0.54, az);
        ant.rotation.x = az * 4;
        dg.add(ant);
      }
      if (isRudolph) {
        this.rudolphNose = new THREE.Mesh(
          new THREE.SphereGeometry(0.095, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xff3333 })
        );
        this.rudolphNose.position.set(0.65, 0.36, 0);
        dg.add(this.rudolphNose);
      }
      // Articulated legs for prancing cycle
      const legs = [];
      for (const [lx, lz] of [[-0.26, -0.1], [-0.26, 0.1], [0.26, -0.1], [0.26, 0.1]]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.32, 0.09), brownMat);
        leg.position.set(lx, -0.28, lz);
        dg.add(leg);
        legs.push(leg);
      }
      this.reindeerLegs.push({ legs, phase: isRudolph ? 0 : Math.PI * 0.7 });
      g.add(dg);
    };
    buildDeer(1.95, 0.26, false);
    buildDeer(2.95, -0.18, true);

    return g;
  }

  _buildHouse(colorHex) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 2.2, 2.2),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.7 })
    );
    body.position.y = 1.1;
    body.castShadow = true;
    g.add(body);

    // Warm lit cabin windows!
    const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const wx of [-0.62, 0.62]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.55), winMat);
      win.position.set(wx, 1.25, 1.12);
      g.add(win);
    }
    const door = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
    );
    door.position.set(0, 0.45, 1.12);
    g.add(door);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(2.05, 1.28, 4),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.8;
    g.add(roof);

    // Steaming target brick chimney
    const chim = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 1.2, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55 })
    );
    chim.position.set(0.45, 3.02, 0);
    g.add(chim);

    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.58, 20),
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.set(0.45, 3.66, 0);
    g.add(glowRing);

    g.userData.glowRing = glowRing;
    return g;
  }

  onRoundStart(roundIndex, level) {
    this.houses = [];
    this.presents = [];
    this.cookies = [];
    this.smokePuffs = [];
    this.delivered = 0;
    this.cookiesGot = 0;
    this.needDeliveries = 2 + Math.floor((roundIndex + 1) / 2);
    this.scrollSpeed = 3.6 + level * 0.85 + roundIndex * 0.45;
    this.dropCooldown = 0;
    this.smokeTimer = 0;

    const palette = [0x1e3a8a, 0x7c2d12, 0x065f46, 0x6b21a8];
    for (let i = 0; i < 3; i++) {
      const hx = 4.5 + i * 7.4;
      const hm = this._buildHouse(palette[i % palette.length]);
      hm.position.set(hx, 0, 0);
      this.roundGroup.add(hm);
      this.houses.push({ x: hx, chimOffset: 0.45, mesh: hm, scored: false });
    }

    // Spawn 2 floating sky star-cookies for bonus joy!
    for (let i = 0; i < 2; i++) {
      const cookie = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 0),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.8 })
      );
      cookie.position.set(5 + i * 8, 4.3 + (i % 2) * 0.65, 0);
      this.roundGroup.add(cookie);
      this.cookies.push({ x: cookie.position.x, y: cookie.position.y, mesh: cookie, taken: false });
    }

    this.ctx.hud.setPrompt({
      display: `🛷 Flight ${roundIndex + 1}/5! Deliver ${this.needDeliveries} gifts (0/${this.needDeliveries}) — Space or Drop!`,
      spoken: roundIndex === 0 ? "Santa's Sleigh! Drop parachuting gifts right into the steaming golden chimneys!" : `Winter flight ${roundIndex + 1}! Ho ho ho!`
    });

    this.ctx.hud.setChoices([
      {
        label: '⬅️ Left',
        color: '#2563eb',
        onClick: () => {
          this.sleighPos.x = Math.max(-5.5, this.sleighPos.x - 1.5);
        }
      },
      {
        label: '🎁 Drop Gift!',
        color: '#dc2626',
        onClick: () => this._dropGift()
      },
      {
        label: '➡️ Right',
        color: '#2563eb',
        onClick: () => {
          this.sleighPos.x = Math.min(4.5, this.sleighPos.x + 1.5);
        }
      }
    ]);
  }

  _dropGift() {
    if (this.locked || this.dropCooldown > 0) return;
    this.dropCooldown = 0.28;
    const g = new THREE.Group();
    const giftColors = [0xef4444, 0x22c55e, 0x3b82f6, 0xfacc15];
    const col = giftColors[Math.floor(Math.random() * giftColors.length)];
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.58, 0.58),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 })
    );
    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.14, 0.62),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    // Cute opening parachute canopy above the falling gift!
    const chute = new THREE.Mesh(
      new THREE.SphereGeometry(0.52, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: col, emissiveIntensity: 0.25, side: THREE.DoubleSide })
    );
    chute.position.y = 0.72;
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.65, 6),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    cord.position.y = 0.44;
    g.add(box, ribbon, chute, cord);
    g.position.set(this.sleighPos.x, this.sleighPos.y - 0.3, 0);
    this.roundGroup.add(g);
    this.presents.push({ x: g.position.x, y: g.position.y, vx: 0.6, vy: -1.6, age: 0, mesh: g, done: false });
    this.ctx.audio.playLaunchWhoosh();
  }

  onKeyDown(code) {
    if (code === 'Space' || code === 'KeyE') this._dropGift();
  }

  onUpdate(dt, elapsed) {
    if (this.dropCooldown > 0) this.dropCooldown = Math.max(0, this.dropCooldown - dt);

    // Prancing reindeer gallop & pulsing Rudolph nose!
    for (const rd of this.reindeerLegs) {
      rd.legs.forEach((leg, i) => {
        leg.rotation.z = Math.sin(elapsed * 12 + rd.phase + i * 1.4) * 0.45;
      });
    }
    if (this.rudolphNose) {
      this.rudolphNose.scale.setScalar(1 + Math.sin(elapsed * 10) * 0.25);
    }

    for (const t of this.bgTrees) {
      t.position.x -= this.scrollSpeed * 0.45 * dt;
      if (t.position.x < -15) t.position.x += 30.4;
    }

    if (this.locked) return;

    let ix = (this.isKeyDown('KeyD') || this.isKeyDown('ArrowRight') ? 1 : 0) -
             (this.isKeyDown('KeyA') || this.isKeyDown('ArrowLeft') ? 1 : 0);
    let iy = (this.isKeyDown('KeyW') || this.isKeyDown('ArrowUp') ? 1 : 0) -
             (this.isKeyDown('KeyS') || this.isKeyDown('ArrowDown') ? 1 : 0);
    if (ix === 0 && iy === 0 && this.ctx?.engine?.virtualStick) {
      const vs = this.ctx.engine.virtualStick;
      if (Math.hypot(vs.x, vs.z) > 0.12) {
        ix = vs.x;
        iy = -vs.z;
      }
    }

    this.sleighPos.x = THREE.MathUtils.clamp(this.sleighPos.x + ix * 6.8 * dt, -5.8, 5.2);
    this.sleighPos.y = THREE.MathUtils.clamp(this.sleighPos.y + iy * 4.2 * dt, 3.6, 5.4);

    this.sleigh.position.set(this.sleighPos.x, this.sleighPos.y + Math.sin(elapsed * 3.5) * 0.14, 0);
    this.sleigh.rotation.z = Math.sin(elapsed * 3.5) * 0.05 + iy * 0.08;

    // Gentle rising chimney smoke puffs!
    this.smokeTimer -= dt;
    if (this.smokeTimer <= 0) {
      this.smokeTimer = 0.42;
      for (const h of this.houses) {
        if (h.scored) continue;
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.45 })
        );
        puff.position.set(h.x + h.chimOffset, 3.72, 0);
        this.roundGroup.add(puff);
        this.smokePuffs.push({ mesh: puff, age: 0 });
      }
    }
    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const sp = this.smokePuffs[i];
      sp.age += dt;
      sp.mesh.position.y += 1.2 * dt;
      sp.mesh.position.x -= this.scrollSpeed * 0.35 * dt;
      sp.mesh.scale.setScalar(1 + sp.age * 1.1);
      sp.mesh.material.opacity = Math.max(0, 0.45 - sp.age * 0.42);
      if (sp.age > 1.05) {
        this.roundGroup.remove(sp.mesh);
        this.smokePuffs.splice(i, 1);
      }
    }

    for (const h of this.houses) {
      h.x -= this.scrollSpeed * dt;
      if (h.x < -11) {
        h.x += 22.2;
        h.scored = false;
        if (h.mesh.userData.glowRing) h.mesh.userData.glowRing.visible = true;
      }
      h.mesh.position.x = h.x;
    }

    // Floating Star Cookies!
    for (const ck of this.cookies) {
      if (ck.taken) continue;
      ck.x -= this.scrollSpeed * 0.72 * dt;
      if (ck.x < -10) ck.x += 20;
      ck.mesh.position.set(ck.x, ck.y + Math.sin(elapsed * 4 + ck.x) * 0.18, 0);
      ck.mesh.rotation.y = elapsed * 3.2;
      if (Math.hypot(ck.x - (this.sleighPos.x + 1.2), ck.y - this.sleighPos.y) < 1.35) {
        ck.taken = true;
        ck.mesh.visible = false;
        this.cookiesGot += 1;
        this.ctx.audio.playHolidayChime();
        this.ctx.fx.burstStars(ck.mesh.position.clone(), 12);
      }
    }

    for (let i = this.presents.length - 1; i >= 0; i--) {
      const p = this.presents[i];
      p.age += dt;
      p.vy = Math.max(-6.8, p.vy - 8.2 * dt); // Parachute terminal speed!
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.mesh.position.set(p.x, p.y, 0);
      p.mesh.rotation.z = Math.sin(p.age * 7) * 0.16;

      if (!p.done) {
        for (const h of this.houses) {
          const cx = h.x + h.chimOffset;
          if (!h.scored && Math.abs(p.x - cx) < 1.15 && p.y <= 3.8 && p.y >= 2.1) {
            p.done = true;
            h.scored = true;
            if (h.mesh.userData.glowRing) h.mesh.userData.glowRing.visible = false;
            p.mesh.visible = false;
            this.delivered += 1;
            this.ctx.audio.playHolidayChime();
            this.ctx.fx.burstConfetti(new THREE.Vector3(cx, 3.85, 0), [0xef4444, 0x22c55e, 0xfacc15], 24);
            this.ctx.hud.setPrompt({
              display: `🛷 Flight ${this.roundIndex + 1}/5 • Delivered ${this.delivered}/${this.needDeliveries}!${this.cookiesGot ? ` 🍪×${this.cookiesGot}` : ''}`
            });
            if (this.delivered >= this.needDeliveries) {
              this.winRound({
                spokenPraise: 'Ho ho ho! Chimney bullseye!',
                bannerText: '🎁 SPECIAL DELIVERY!',
                burstPos: new THREE.Vector3(cx, 3.85, 0)
              });
            }
            break;
          }
        }
      }

      if (p.done || p.y < 0.2) {
        if (!p.done) this.ctx.audio.playSnowSplat();
        this.roundGroup.remove(p.mesh);
        this.presents.splice(i, 1);
      }
    }
  }
}
