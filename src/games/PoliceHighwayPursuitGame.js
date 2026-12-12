import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

const LANES = [-2.5, 0, 2.5];

/**
 * Police Station Isle — Turbo Police Interceptor Chase!
 * Race down a neon-lit scrolling city skyline freeway, grab cyan Nitro Pads,
 * fire Siren Nitro flames to smash straight through traffic cones, and catch the Getaway Van!
 */
export class PoliceHighwayPursuitGame extends MiniGame {
  static meta = {
    id: 'police-highway-pursuit',
    title: 'Turbo Police Interceptor',
    subtitle: 'Swerve neon freeway lanes, hit Nitro flames, smash cones, & catch the getaway van!',
    category: 'action',
    skills: ['reflexes', 'spatial-awareness', 'timing', 'driving'],
    themes: ['police'],
    icon: '🚨',
    color: '#2563eb',
    rounds: 5,
    sticker: {
      id: 'sticker-police-interceptor',
      name: 'Turbo Pursuit Ace',
      emoji: '🚨'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 6.2, 13.8),
      lookAt: new THREE.Vector3(0, 1.5, -2.5)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x061026,
      skyHorizon: 0x1d4085,
      fogColor: 0x102552,
      fogDensity: 0.011,
      auroraStrength: 0,
      starOpacity: 0.55
    };
  }

  onSetup() {
    this.laneIdx = 1;
    this.cruiserX = 0;
    this.banditLane = 1;
    this.banditZ = -13.5;
    this.banditGap = 72;
    this.nitroCharge = 100;
    this.boostTimer = 0;
    this.spawnTimer = 0;
    this.items = [];
    this.flyingCones = [];
    this.dashes = [];
    this.scenery = [];
    this._stickCool = 0;
    this._lastHudKey = '';

    // Freeway deck + neon shoulder rails
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.3, 48),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.68 })
    );
    road.position.set(0, -0.15, -15);
    road.receiveShadow = true;
    this.group.add(road);

    for (const sx of [-4.6, 4.6]) {
      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.38, 48),
        new THREE.MeshStandardMaterial({ color: 0x475569 })
      );
      curb.position.set(sx, 0.06, -15);
      this.group.add(curb);
      const neonEdge = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.08, 48),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      neonEdge.position.set(sx * 0.94, 0.26, -15);
      this.group.add(neonEdge);
    }

    const dashGeo = new THREE.BoxGeometry(0.18, 0.04, 1.8);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    for (const dx of [-1.25, 1.25]) {
      for (let z = 6; z >= -34; z -= 4) {
        const dash = new THREE.Mesh(dashGeo, dashMat);
        dash.position.set(dx, 0.03, z);
        this.group.add(dash);
        this.dashes.push(dash);
      }
    }

    // Scrolling City Skyline Buildings & Highway Streetlamps (shared geos for fast FPS!)
    const bldgMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5 });
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.1, 4.4, 6);
    const armGeo = new THREE.BoxGeometry(1.4, 0.1, 0.1);
    const bulbGeo = new THREE.SphereGeometry(0.22, 6, 6);
    [poleGeo, armGeo, bulbGeo].forEach((g) => {
      g.userData.__shared = true;
    });
    for (let i = 0; i < 5; i++) {
      const z = 4 - i * 8.2;
      for (const side of [-1, 1]) {
        const prop = new THREE.Group();
        prop.position.set(side * 5.2, 0, z);

        // Glowing arching streetlamp
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.y = 2.2;
        const arm = new THREE.Mesh(armGeo, poleMat);
        arm.position.set(-side * 0.65, 4.35, 0);
        const bulb = new THREE.Mesh(bulbGeo, lampMat);
        bulb.position.set(-side * 1.25, 4.28, 0);
        prop.add(pole, arm, bulb);

        // Stylized skyline tower behind streetlamp
        const h = 4.6 + ((i * 3 + (side > 0 ? 2 : 0)) % 4) * 1.5;
        const tower = new THREE.Mesh(new THREE.BoxGeometry(2.8, h, 3.2), bldgMat);
        tower.position.set(side * 3.4, h / 2 - 0.3, 0);
        const winStrip = new THREE.Mesh(new THREE.BoxGeometry(0.15, h * 0.65, 2.1), winMat);
        winStrip.position.set(side * 1.98, h / 2, 0);
        prop.add(tower, winStrip);

        this.group.add(prop);
        this.scenery.push(prop);
      }
    }

    // Hero Police Cruiser + Twin Nitro Flame Exhaust Cones!
    this.cruiser = MeshFactory.createPoliceCruiser({ scale: 1.05 });
    this.cruiser.position.set(0, 0.02, 5.2);
    this.cruiser.rotation.y = Math.PI;
    this.flames = [];
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.9 });
    for (const fx of [-0.36, 0.36]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.25, 10), flameMat);
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(fx, 0.38, -1.65);
      cone.visible = false;
      this.cruiser.add(cone);
      this.flames.push(cone);
    }
    this.group.add(this.cruiser);

    // Fleeing Bandit Getaway Van + Flashing Roof Marker
    this.banditVan = MeshFactory.createPoliceCruiser({ scale: 1.15, bodyColor: 0x7c2d12 });
    this.banditVan.position.set(0, 0.02, this.banditZ);
    this.banditVan.rotation.y = Math.PI;
    const tag = MeshFactory.createBlockTile('BANDIT', {
      width: 1.8,
      height: 0.58,
      depth: 0.14,
      color: 0xdc2626,
      bg: '#450a0a',
      border: '#facc15'
    });
    tag.position.set(0, 2.1, 0);
    tag.rotation.y = Math.PI;
    this.banditVan.add(tag);
    this.group.add(this.banditVan);

    // Direct lane click targets on road
    LANES.forEach((lx, idx) => {
      const lanePad = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 0.25, 28),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      lanePad.position.set(lx, 0.2, -5);
      this.group.add(lanePad);
      this.makeClickable(lanePad, () => this._setLane(idx), { persistent: true, hoverScale: 1.0 });
    });
  }

  onRoundStart(roundIndex, level) {
    this.items = [];
    this.flyingCones = [];
    this.laneIdx = 1;
    this.cruiserX = 0;
    this.banditLane = Math.floor(Math.random() * 3);
    this.banditGap = 62;
    this.nitroCharge = 100;
    this.boostTimer = 0;
    this.spawnTimer = 0.45;
    this._lastHudKey = '';
    this.speed = 12.2 + level * 2.2 + roundIndex * 1.4;

    this.ctx.hud.setPrompt({
      display: `🚨 Chase #${roundIndex + 1}/5! Distance: 62m • A/D Swerve • Space Nitro Smash!`,
      spoken: roundIndex === 0 ? 'Police Interceptor! Swerve around cones, hit Nitro flames to smash through, and catch the Bandit van!' : `Pursuit ${roundIndex + 1}! Hit the sirens!`
    });
    this.ctx.hud.setChoices([
      {
        label: '⬅️ Lane Left',
        color: '#2563eb',
        onClick: () => this._setLane(Math.max(0, this.laneIdx - 1))
      },
      {
        label: '⚡ Siren Nitro!',
        color: '#06b6d4',
        onClick: () => this._triggerNitro()
      },
      {
        label: '➡️ Lane Right',
        color: '#2563eb',
        onClick: () => this._setLane(Math.min(2, this.laneIdx + 1))
      }
    ]);
  }

  _setLane(idx) {
    if (this.locked) return;
    if (idx !== this.laneIdx) {
      this.laneIdx = idx;
      this.ctx.audio.playClick();
    }
  }

  _triggerNitro() {
    if (this.locked) return;
    if (this.nitroCharge >= 30 || this.boostTimer <= 0) {
      const wasFresh = this.boostTimer > 0.6;
      this.nitroCharge = Math.max(0, this.nitroCharge - 30);
      this.boostTimer = 1.55;
      if (!wasFresh) {
        this.ctx.audio.playSirenChirp();
        this.ctx.fx.burstStars(this.cruiser.position.clone().add(new THREE.Vector3(0, 1.0, 0)), 14);
      }
    }
  }

  onKeyDown(code) {
    if (code === 'ArrowLeft' || code === 'KeyA') this._setLane(Math.max(0, this.laneIdx - 1));
    if (code === 'ArrowRight' || code === 'KeyD') this._setLane(Math.min(2, this.laneIdx + 1));
    if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') this._triggerNitro();
  }

  _spawnObstacleOrPad() {
    const lane = Math.floor(Math.random() * 3);
    const isBoost = Math.random() < 0.4;
    const g = new THREE.Group();
    if (isBoost) {
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.14, 2.0),
        new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.95 })
      );
      pad.position.y = 0.08;
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      orb.position.y = 0.72;
      g.add(pad, orb);
    } else {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.54, 1.08, 12),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.38 })
      );
      cone.position.y = 0.54;
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.4, 0.25, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      stripe.position.y = 0.44;
      g.add(cone, stripe);
    }
    g.position.set(LANES[lane], 0, -28);
    this.roundGroup.add(g);
    this.items.push({ lane, isBoost, mesh: g, z: -28, hit: false });
  }

  onUpdate(dt, elapsed) {
    if (this._stickCool > 0) this._stickCool = Math.max(0, this._stickCool - dt);
    if (this.locked) return;

    if (this._stickCool <= 0 && this.ctx?.engine?.virtualStick) {
      const vx = this.ctx.engine.virtualStick.x;
      if (vx < -0.45) {
        this._setLane(Math.max(0, this.laneIdx - 1));
        this._stickCool = 0.24;
      } else if (vx > 0.45) {
        this._setLane(Math.min(2, this.laneIdx + 1));
        this._stickCool = 0.24;
      }
    }

    const redOn = Math.sin(elapsed * 16) > 0;
    if (this.cruiser.userData.redLight && this.cruiser.userData.blueLight) {
      this.cruiser.userData.redLight.emissiveIntensity = redOn ? 2.6 : 0.2;
      this.cruiser.userData.blueLight.emissiveIntensity = redOn ? 0.2 : 2.6;
    }

    const activeBoost = this.boostTimer > 0;
    if (activeBoost) this.boostTimer = Math.max(0, this.boostTimer - dt);
    this.flames.forEach((f, idx) => {
      f.visible = activeBoost;
      if (activeBoost) f.scale.set(1, 0.8 + Math.sin(elapsed * 32 + idx) * 0.35, 1);
    });

    const rollSpeed = this.speed + (activeBoost ? 11.5 : 0);
    for (const d of this.dashes) {
      d.position.z += rollSpeed * dt;
      if (d.position.z > 9) d.position.z -= 40;
    }
    for (const sc of this.scenery) {
      sc.position.z += rollSpeed * dt;
      if (sc.position.z > 10) sc.position.z -= 41.0;
    }

    // Smooth steering + dynamic tilt
    const targetX = LANES[this.laneIdx];
    const diffX = targetX - this.cruiserX;
    this.cruiserX += diffX * Math.min(1, dt * 13.5);
    this.cruiser.position.x = this.cruiserX;
    this.cruiser.rotation.z = -diffX * 0.09;

    this.banditGap -= (activeBoost ? 38 : 14.5) * dt;
    this.banditLane = Math.floor((elapsed * 0.85) % 3);
    this.banditVan.position.x += (LANES[this.banditLane] - this.banditVan.position.x) * Math.min(1, dt * 3.8);
    const targetBZ = 5.2 - Math.max(2.1, (this.banditGap / 62) * 18.5);
    this.banditVan.position.z += (targetBZ - this.banditVan.position.z) * Math.min(1, dt * 5);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this._spawnObstacleOrPad();
      this.spawnTimer = Math.max(0.45, 0.96 - this.getLevel() * 0.1 - this.roundIndex * 0.05);
    }

    // Spinning smashed cones flying into the sky!
    for (let i = this.flyingCones.length - 1; i >= 0; i--) {
      const fc = this.flyingCones[i];
      fc.vy -= 18 * dt;
      fc.mesh.position.x += fc.vx * dt;
      fc.mesh.position.y += fc.vy * dt;
      fc.mesh.position.z += fc.vz * dt;
      fc.mesh.rotation.x += dt * 10;
      fc.mesh.rotation.z += dt * 8;
      if (fc.mesh.position.y < -1) {
        this.roundGroup.remove(fc.mesh);
        this.flyingCones.splice(i, 1);
      }
    }

    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.z += rollSpeed * dt;
      it.mesh.position.z = it.z;
      if (it.isBoost && it.mesh.children[1]) {
        it.mesh.children[1].rotation.y = elapsed * 4.5;
      }

      if (!it.hit && Math.abs(it.z - 5.2) < 1.1 && Math.abs(LANES[it.lane] - this.cruiserX) < 1.15) {
        it.hit = true;
        if (it.isBoost) {
          it.mesh.visible = false;
          this.boostTimer = 1.65;
          this.nitroCharge = Math.min(100, this.nitroCharge + 45);
          this.ctx.audio.playSirenChirp();
          this.ctx.fx.burstStars(this.cruiser.position.clone().add(new THREE.Vector3(0, 1, 0)), 14);
        } else if (activeBoost) {
          // Launch cone spinning dramatically through the air!
          this.ctx.audio.playPopTarget();
          this.ctx.fx.burstConfetti(it.mesh.position.clone().add(new THREE.Vector3(0, 0.6, 0)), [0xf97316, 0x22d3ee], 12);
          this.flyingCones.push({
            mesh: it.mesh,
            vx: (Math.random() > 0.5 ? 1 : -1) * (6 + Math.random() * 4),
            vy: 9.5,
            vz: -6
          });
          this.items.splice(i, 1);
          continue;
        } else {
          it.mesh.visible = false;
          this.banditGap = Math.min(80, this.banditGap + 12);
          this.ctx.audio.playStoneThud(0.8);
          this.ctx.engine.shake(0.28, 0.25);
          this.ctx.hud.flashBanner('🚧 Hit a cone! Fire Nitro to smash right through!', 'hint');
        }
      }

      if (it.z > 10) {
        this.roundGroup.remove(it.mesh);
        this.items.splice(i, 1);
      }
    }

    const distRounded = Math.max(0, Math.round(this.banditGap));
    const hudKey = `${distRounded}-${activeBoost ? 1 : 0}`;
    if (hudKey !== this._lastHudKey) {
      this._lastHudKey = hudKey;
      this.ctx.hud.setPrompt({
        display: `🚨 Chase #${this.roundIndex + 1}/5 • Distance: ${distRounded}m • ${activeBoost ? '🔥 TURBO SMASH!' : 'A/D or Tap Lane'}`
      });
    }

    if (this.banditGap <= 0) {
      this.ctx.audio.playSirenChirp();
      this.winRound({
        spokenPraise: 'Caught the getaway van! Super pursuit driving!',
        bannerText: '🚔 BUSTED! Bandit stopped!',
        burstPos: this.banditVan.position.clone().add(new THREE.Vector3(0, 1.2, 0))
      });
    }
  }
}
