import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

/**
 * Republic City — Appa Sky-Bison Bending Flight!
 * Soar high above Republic City's golden spires & emerald clouds, dive through glowing
 * Spirit Portal Rings, and bend Fire/Water/Earth/Air blasts with smart targeting!
 */
export class AvatarBisonFlightGame extends MiniGame {
  static meta = {
    id: 'avatar-bison-flight',
    title: 'Appa Sky-Bison Flight',
    subtitle: 'Soar above Republic City spires through Spirit Rings and bend four-element blasts!',
    category: 'action',
    skills: ['flight-control', 'aiming', 'timing', 'coordination'],
    themes: ['avatar', 'korra', 'metalbenders'],
    icon: '🦬',
    color: '#0d9488',
    rounds: 5,
    sticker: {
      id: 'sticker-bison-ace',
      name: 'Sky-Bison Ace Flyer',
      emoji: '🦬'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 4.7, 12.2),
      lookAt: new THREE.Vector3(0, 2.7, -8.0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x092438,
      skyHorizon: 0x1d6a6b,
      fogColor: 0x165258,
      fogDensity: 0.0052,
      auroraColor: 0x2dd4bf,
      auroraStrength: 0.56
    };
  }

  onSetup() {
    this.appaPos = new THREE.Vector2(0, 2.7);
    this.rings = [];
    this.blasts = [];
    this.boulders = [];
    this.clouds = [];
    this.spires = [];
    this.elements = ['fire', 'water', 'earth', 'air'];
    this.elIdx = 0;

    // Fluffy cloud bank + Republic City Art Deco Golden Spires gliding below!
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.9 });
    for (let i = 0; i < 12; i++) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(1.4 + (i % 3) * 0.4, 12, 10), cloudMat);
      c.scale.set(1.85, 0.48, 1.3);
      c.position.set(((i % 4) - 1.5) * 4.5, -0.5, -i * 3.5);
      this.group.add(c);
      this.clouds.push(c);
    }

    const towerMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const domeMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.25 });
    for (let i = 0; i < 6; i++) {
      const spire = new THREE.Group();
      const side = i % 2 === 0 ? -1 : 1;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 5.2, 1.8), towerMat);
      body.position.y = -3.4;
      const dome = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.8, 4), domeMat);
      dome.rotation.y = Math.PI / 4;
      dome.position.y = 0.05;
      spire.add(body, dome);
      spire.position.set(side * (6.2 + (i % 3) * 1.4), 0, -i * 7.2);
      this.group.add(spire);
      this.spires.push(spire);
    }

    this.appa = MeshFactory.createSkyBisonBuddy({ scale: 1.05 });
    this.appa.rotation.y = Math.PI / 2;
    this.appa.position.set(0, 2.7, 4.2);
    this.group.add(this.appa);
  }

  onRoundStart(roundIndex, level) {
    this.rings = [];
    this.blasts = [];
    this.boulders = [];
    this.score = 0;
    this.goalScore = 4 + Math.min(3, roundIndex);
    this.flySpeed = 9.5 + level * 1.8 + roundIndex * 1.1;
    this.spawnTimer = 0.2;

    this._spawnSkyObj(-10, false); // Always start with a brilliant golden ring right ahead!
    this._spawnSkyObj(-19, true);

    this.ctx.hud.setPrompt({
      display: `🦬 Stage ${roundIndex + 1}/5! Fly through Spirit Rings & Bend Targets (0/${this.goalScore}) • WASD + Space`,
      spoken: roundIndex === 0 ? 'Yip yip! Steer Appa through golden Spirit Rings and bend four-element blasts at sky boulders!' : `Air Temple flight ${roundIndex + 1}! Go!`
    });

    this.ctx.hud.setChoices([
      {
        label: '⬅️ Left',
        color: '#0f766e',
        onClick: () => {
          this.appaPos.x = Math.max(-4.5, this.appaPos.x - 1.6);
        }
      },
      {
        label: '🔥 Bend Blast!',
        color: '#f59e0b',
        onClick: () => this._fireBlast()
      },
      {
        label: '➡️ Right',
        color: '#0f766e',
        onClick: () => {
          this.appaPos.x = Math.min(4.5, this.appaPos.x + 1.6);
        }
      }
    ]);
  }

  _spawnSkyObj(startZ = -30, forceBoulder = null) {
    const x = (Math.random() - 0.5) * 7.2;
    const y = 1.7 + Math.random() * 2.5;
    const isBoulder = forceBoulder !== null ? forceBoulder : Math.random() < 0.45;
    if (isBoulder) {
      const m = MeshFactory.createMeteorite('⚡', { scale: 1.12 });
      m.position.set(x, y, startZ);
      this.roundGroup.add(m);
      const b = { x, y, z: startZ, mesh: m, destroyed: false };
      this.boulders.push(b);
      this.makeClickable(m, () => {
        if (b.destroyed || this.locked) return;
        this.appaPos.x = x;
        this.appaPos.y = y;
        this._fireBlast(b);
      });
    } else {
      const grp = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.5, 0.19, 12, 28),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.0 })
      );
      const inner = new THREE.Mesh(
        new THREE.TorusGeometry(1.12, 0.06, 8, 22),
        new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.72 })
      );
      grp.add(ring, inner);
      grp.position.set(x, y, startZ);
      this.roundGroup.add(grp);
      const rObj = { x, y, z: startZ, mesh: grp, cleared: false };
      this.rings.push(rObj);
      this.makeClickable(grp, () => {
        this.appaPos.x = x;
        this.appaPos.y = y;
      });
    }
  }

  _fireBlast(aimTarget = null) {
    if (this.locked) return;
    const el = this.elements[this.elIdx % this.elements.length];
    this.elIdx += 1;
    this.ctx.audio.playElementWhoosh(el);

    const orb = MeshFactory.createElementOrb(el, { scale: 0.56 });
    orb.position.set(this.appaPos.x, this.appaPos.y, 3.2);
    this.roundGroup.add(orb);

    // Gentle auto-aim assist toward closest front boulder so firing feels heroic!
    let target = aimTarget;
    if (!target) {
      let bestD = Infinity;
      for (const b of this.boulders) {
        if (!b.destroyed && b.z < 2.5 && b.z > -28) {
          const d = Math.hypot(b.x - this.appaPos.x, b.y - this.appaPos.y);
          if (d < 4.5 && d < bestD) {
            bestD = d;
            target = b;
          }
        }
      }
    }

    let vx = 0;
    let vy = 0;
    const vz = -25;
    if (target) {
      const dz = Math.max(1, 3.2 - target.z);
      const t = dz / 25;
      vx = (target.x - this.appaPos.x) / t;
      vy = (target.y - this.appaPos.y) / t;
    }
    this.blasts.push({ x: orb.position.x, y: orb.position.y, z: 3.2, vx, vy, vz, mesh: orb, hit: false });
  }

  onKeyDown(code) {
    if (code === 'Space') this._fireBlast();
  }

  _addPoint(pos) {
    if (this.locked) return;
    this.score += 1;
    this.ctx.audio.playPopTarget();
    this.ctx.fx.burstStars(pos, 18);
    this.ctx.hud.setPrompt({
      display: `🦬 Stage ${this.roundIndex + 1}/5 • Spirit Points: ${this.score}/${this.goalScore}`
    });
    if (this.score >= this.goalScore) {
      this.winRound({
        spokenPraise: 'Yip yip! Master of the Four Elements!',
        bannerText: '🌀 SPIRIT SKY CLEARED!',
        burstPos: pos
      });
    }
  }

  onUpdate(dt, elapsed) {
    for (const c of this.clouds) {
      c.position.z += 7.5 * dt;
      if (c.position.z > 9) c.position.z -= 42;
    }
    for (const sp of this.spires) {
      sp.position.z += 5.5 * dt;
      if (sp.position.z > 9) sp.position.z -= 43.2;
    }

    if (this.locked) return;

    let ax = (this.isKeyDown('KeyD') || this.isKeyDown('ArrowRight') ? 1 : 0) -
             (this.isKeyDown('KeyA') || this.isKeyDown('ArrowLeft') ? 1 : 0);
    let ay = (this.isKeyDown('KeyW') || this.isKeyDown('ArrowUp') ? 1 : 0) -
             (this.isKeyDown('KeyS') || this.isKeyDown('ArrowDown') ? 1 : 0);
    if (ax === 0 && ay === 0 && this.ctx?.engine?.virtualStick) {
      const vs = this.ctx.engine.virtualStick;
      if (Math.hypot(vs.x, vs.z) > 0.12) {
        ax = vs.x;
        ay = -vs.z;
      }
    }

    this.appaPos.x = THREE.MathUtils.clamp(this.appaPos.x + ax * 8.6 * dt, -4.5, 4.5);
    this.appaPos.y = THREE.MathUtils.clamp(this.appaPos.y + ay * 6.6 * dt, 1.3, 4.7);

    const prevX = this.appa.position.x;
    this.appa.position.x += (this.appaPos.x - prevX) * Math.min(1, dt * 10);
    this.appa.position.y += (this.appaPos.y + Math.sin(elapsed * 4.2) * 0.16 - this.appa.position.y) * Math.min(1, dt * 10);
    this.appa.rotation.x = THREE.MathUtils.clamp(-(this.appaPos.x - prevX) * 0.16, -0.35, 0.35);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this._spawnSkyObj(-30);
      this.spawnTimer = Math.max(0.68, 1.3 - this.getLevel() * 0.12);
    }

    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const bl = this.blasts[i];
      bl.x += bl.vx * dt;
      bl.y += bl.vy * dt;
      bl.z += bl.vz * dt;
      bl.mesh.position.set(bl.x, bl.y, bl.z);
      bl.mesh.rotation.y = elapsed * 7;

      for (const b of this.boulders) {
        if (!b.destroyed && Math.hypot(bl.x - b.x, bl.y - b.y, bl.z - b.z) < 1.75) {
          b.destroyed = true;
          b.mesh.visible = false;
          bl.hit = true;
          this.ctx.audio.playExplosion();
          this._addPoint(b.mesh.position.clone());
          break;
        }
      }

      if (bl.hit || bl.z < -34) {
        this.roundGroup.remove(bl.mesh);
        this.blasts.splice(i, 1);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.z += this.flySpeed * dt;
      r.mesh.position.z = r.z;
      r.mesh.rotation.z = elapsed * 1.6;
      if (!r.cleared && Math.abs(r.z - 4.2) < 1.3 && Math.hypot(this.appa.position.x - r.x, this.appa.position.y - r.y) < 1.95) {
        r.cleared = true;
        r.mesh.visible = false;
        this._addPoint(this.appa.position.clone());
      }
      if (r.z > 8) {
        this.roundGroup.remove(r.mesh);
        this.rings.splice(i, 1);
      }
    }

    for (let i = this.boulders.length - 1; i >= 0; i--) {
      const b = this.boulders[i];
      b.z += this.flySpeed * 0.88 * dt;
      b.mesh.position.z = b.z;
      b.mesh.rotation.y = elapsed * 1.8;
      if (b.z > 8) {
        this.roundGroup.remove(b.mesh);
        this.boulders.splice(i, 1);
      }
    }
  }
}
