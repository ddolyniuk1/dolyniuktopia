import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

const LANES = [-2.2, 0, 2.2];

/**
 * Curious George Banana Isle — Jungle Vine Banana Dash!
 * Sprint along a lush palm-lined treetop boardwalk, leap over rolling jungle barrels,
 * latch onto hanging emerald vines for soaring vine swings, & scoop golden banana bunches!
 */
export class GeorgeVineRunnerGame extends MiniGame {
  static meta = {
    id: 'george-vine-runner',
    title: 'Jungle Vine Banana Dash',
    subtitle: 'Sprint across palm-lined treetop bridges, swing on emerald vines, & leap barrels!',
    category: 'action',
    skills: ['reflexes', 'jumping-timing', 'coordination'],
    themes: ['george', 'bananas'],
    icon: '🌴',
    color: '#16a34a',
    rounds: 5,
    sticker: {
      id: 'sticker-jungle-dash',
      name: 'Jungle Vine Swinger',
      emoji: '🌴'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.6, 13.4),
      lookAt: new THREE.Vector3(0, 1.8, -3.5)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0d6b7d,
      skyHorizon: 0x389c6c,
      fogColor: 0x237552,
      fogDensity: 0.009,
      auroraStrength: 0,
      weather: 'jungle'
    };
  }

  onSetup() {
    this.laneIdx = 1;
    this.georgeX = 0;
    this.georgeY = 0;
    this.georgeVelY = 0;
    this.vineSwingTimer = 0;
    this.planks = [];
    this.palms = [];
    this.objects = [];
    this._stickCool = 0;

    // Continuous jungle treetop boardwalk + rope railings
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.4, 44),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 })
    );
    bridge.position.set(0, -0.2, -14);
    bridge.receiveShadow = true;
    this.group.add(bridge);

    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.7 });
    for (const rx of [-3.55, 3.55]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 44, 6), ropeMat);
      rope.rotation.x = Math.PI / 2;
      rope.position.set(rx, 0.88, -14);
      this.group.add(rope);
    }

    for (let z = 6; z >= -34; z -= 2.2) {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.06, 0.65),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 })
      );
      p.position.set(0, 0.03, z);
      this.group.add(p);
      this.planks.push(p);
    }

    // Lush Jungle Palm Trees & Bridge Posts scrolling along BOTH sides!
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    for (let i = 0; i < 8; i++) {
      const z = 5 - i * 5.2;
      for (const side of [-1, 1]) {
        const g = new THREE.Group();
        g.position.set(side * 3.55, 0, z);

        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.15, 8), postMat);
        post.position.y = 0.52;
        g.add(post);

        // Palm tree rising up from jungle canopy beside the bridge
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 5.8, 8), trunkMat);
        trunk.position.set(side * 2.1, 2.2, 0);
        trunk.rotation.z = -side * 0.14;
        g.add(trunk);
        for (let f = 0; f < 5; f++) {
          const a = (f / 5) * Math.PI * 2;
          const frond = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.65), leafMat);
          frond.position.set(side * 2.5 + Math.cos(a) * 1.0, 5.0, Math.sin(a) * 1.0);
          frond.rotation.y = -a;
          frond.rotation.z = -0.3;
          g.add(frond);
        }
        this.group.add(g);
        this.palms.push(g);
      }
    }

    this.george = MeshFactory.createCuriousMonkey({ scale: 0.94, wearingHat: false });
    this.george.position.set(0, 0.05, 4.6);
    this.george.rotation.y = Math.PI;
    this.group.add(this.george);

    // Overhead swing-vine tether visible while vine swinging!
    this.swingRope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.07, 4.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.3 })
    );
    this.swingRope.visible = false;
    this.group.add(this.swingRope);

    LANES.forEach((lx, idx) => {
      const hitLane = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 0.2, 26),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitLane.position.set(lx, 0.2, -5);
      this.group.add(hitLane);
      this.makeClickable(hitLane, () => this._setLane(idx), { persistent: true, hoverScale: 1.0 });
    });
  }

  onRoundStart(roundIndex, level) {
    this.objects = [];
    this.laneIdx = 1;
    this.georgeX = 0;
    this.georgeY = 0;
    this.georgeVelY = 0;
    this.vineSwingTimer = 0;
    this.bananasGot = 0;
    this.needBananas = 4 + Math.min(3, roundIndex);
    this.runSpeed = 9.8 + level * 1.9 + roundIndex * 1.1;
    this.spawnTimer = 0.25;

    this._spawnItem(-7);
    this._spawnItem(-16);

    this.ctx.hud.setPrompt({
      display: `🌴 Course ${roundIndex + 1}/5! Grab ${this.needBananas} Bananas (0/${this.needBananas}) — A/D + Space Jump/Vine!`,
      spoken: roundIndex === 0 ? 'Run Curious George! Switch lanes, jump rolling barrels, and swing on green vines!' : `Jungle dash ${roundIndex + 1}! Go!`
    });

    this.ctx.hud.setChoices([
      {
        label: '⬅️ Left',
        color: '#15803d',
        onClick: () => this._setLane(Math.max(0, this.laneIdx - 1))
      },
      {
        label: '🦘 Jump / Swing!',
        color: '#eab308',
        onClick: () => this._jump()
      },
      {
        label: '➡️ Right',
        color: '#15803d',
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

  _jump() {
    if (this.locked) return;
    if (this.georgeY <= 0.08 && this.vineSwingTimer <= 0) {
      this.georgeVelY = 10.8;
      this.ctx.audio.playHop();
    }
  }

  onKeyDown(code) {
    if (code === 'ArrowLeft' || code === 'KeyA') this._setLane(Math.max(0, this.laneIdx - 1));
    if (code === 'ArrowRight' || code === 'KeyD') this._setLane(Math.min(2, this.laneIdx + 1));
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') this._jump();
  }

  _spawnItem(startZ = -28) {
    const lane = Math.floor(Math.random() * 3);
    const r = Math.random();
    const kind = r < 0.45 ? 'banana' : r < 0.72 ? 'vine' : 'barrel';
    let mesh;
    if (kind === 'banana') {
      mesh = MeshFactory.createBananaBunch({ scale: 1.3 });
      mesh.position.set(LANES[lane], 0.9, startZ);
    } else if (kind === 'vine') {
      mesh = new THREE.Group();
      const vine = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 4.0, 8),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.35 })
      );
      vine.position.y = 2.8;
      const banana = MeshFactory.createBananaBunch({ scale: 1.25 });
      banana.position.y = 1.9;
      mesh.add(vine, banana);
      mesh.position.set(LANES[lane], 0, startZ);
    } else {
      mesh = new THREE.Group();
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.66, 0.66, 1.38, 14),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 })
      );
      barrel.rotation.z = Math.PI / 2;
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.68, 0.25, 14),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.4 })
      );
      band.rotation.z = Math.PI / 2;
      mesh.add(barrel, band);
      mesh.position.set(LANES[lane], 0.66, startZ);
    }
    this.roundGroup.add(mesh);
    this.objects.push({ lane, kind, z: startZ, mesh, hit: false });
  }

  onUpdate(dt, elapsed) {
    if (this._stickCool > 0) this._stickCool = Math.max(0, this._stickCool - dt);

    const activeSwing = this.vineSwingTimer > 0;
    const speedMult = activeSwing ? 1.45 : 1.0;

    for (const p of this.planks) {
      p.position.z += this.runSpeed * speedMult * dt;
      if (p.position.z > 8) p.position.z -= 42;
    }
    for (const pm of this.palms) {
      pm.position.z += this.runSpeed * speedMult * dt;
      if (pm.position.z > 9) pm.position.z -= 41.6;
    }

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

    const tx = LANES[this.laneIdx];
    this.georgeX += (tx - this.georgeX) * Math.min(1, dt * 13);

    if (activeSwing) {
      this.vineSwingTimer = Math.max(0, this.vineSwingTimer - dt);
      const t = 1 - this.vineSwingTimer / 0.75;
      this.georgeY = 1.9 + Math.sin(t * Math.PI) * 0.85;
      this.georgeVelY = 0;
      this.swingRope.visible = true;
      this.swingRope.position.set(this.georgeX, this.georgeY + 2.4, 4.6);
      this.swingRope.rotation.x = (t - 0.5) * 0.65;
      this.george.rotation.x = (t - 0.5) * 0.55;
    } else {
      this.swingRope.visible = false;
      this.george.rotation.x = 0;
      if (this.georgeY > 0 || this.georgeVelY > 0) {
        this.georgeY += this.georgeVelY * dt;
        this.georgeVelY -= 25 * dt;
        if (this.georgeY <= 0) {
          this.georgeY = 0;
          this.georgeVelY = 0;
        }
      }
    }

    const bob = this.georgeY <= 0.02 ? Math.abs(Math.sin(elapsed * 12)) * 0.14 : 0;
    this.george.position.set(this.georgeX, 0.05 + this.georgeY + bob, 4.6);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this._spawnItem(-28);
      this.spawnTimer = Math.max(0.48, 0.96 - this.getLevel() * 0.09);
    }

    for (let i = this.objects.length - 1; i >= 0; i--) {
      const o = this.objects[i];
      o.z += this.runSpeed * speedMult * dt;
      o.mesh.position.z = o.z;
      if (o.kind === 'barrel') o.mesh.rotation.x += dt * 7;
      if (o.kind === 'banana') o.mesh.rotation.y = elapsed * 3.5;

      if (!o.hit && Math.abs(o.z - 4.6) < 1.0 && Math.abs(LANES[o.lane] - this.georgeX) < 1.15) {
        if (o.kind === 'banana' || o.kind === 'vine') {
          o.hit = true;
          o.mesh.visible = false;
          if (o.kind === 'vine') {
            this.vineSwingTimer = 0.75;
            this.ctx.audio.playLaunchWhoosh();
            this.ctx.hud.flashBanner('🌿 VINE SWING BOOST!', 'success');
          } else {
            this.ctx.audio.playPopTarget();
          }
          this.bananasGot += 1;
          this.ctx.fx.burstStars(this.george.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 14);
          this.ctx.hud.setPrompt({
            display: `🌴 Course ${this.roundIndex + 1}/5 • Bananas: ${this.bananasGot}/${this.needBananas}${this.vineSwingTimer > 0 ? ' • 🌿 SWINGING!' : ''}`
          });
          if (this.bananasGot >= this.needBananas) {
            this.winRound({
              spokenPraise: 'Oook oook! Super Jungle Vine Dash!',
              bannerText: '🍌 BANANA DASH CLEARED!',
              burstPos: this.george.position.clone().add(new THREE.Vector3(0, 1.4, 0))
            });
          }
        } else if (o.kind === 'barrel' && this.georgeY < 0.85 && !activeSwing) {
          o.hit = true;
          this.ctx.audio.playBoing();
          this.ctx.engine.shake(0.24, 0.25);
          this.ctx.hud.flashBanner('🪵 Leap over rolling barrels with Space!', 'hint');
        }
      }

      if (o.z > 8.5) {
        this.roundGroup.remove(o.mesh);
        this.objects.splice(i, 1);
      }
    }
  }
}
