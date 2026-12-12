import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

const ARENA_R = 6.6;
const TRAIL_COUNT = 6;

/**
 * Hanukkah Snow Globe Isle — Dreidel Stadium Brawl!
 * Beyblade-style 3D spinning top physics combat inside a glowing bowl!
 * Steer your spinning golden Dreidel, scoop gelt power boosts, bounce off crystal bumpers,
 * & knock rivals out of the golden ring!
 */
export class HanukkahDreidelArenaGame extends MiniGame {
  static meta = {
    id: 'hanukkah-dreidel-arena',
    title: 'Dreidel Stadium Brawl',
    subtitle: 'Spin into rival dreidels inside the glowing bowl & knock them out of the ring!',
    category: 'action',
    skills: ['physics', 'momentum', 'timing', 'spatial-strategy'],
    themes: ['hanukkah', 'dreidel'],
    icon: '🌀',
    color: '#2563eb',
    rounds: 5,
    sticker: {
      id: 'sticker-dreidel-champ',
      name: 'Stadium Spin Champion',
      emoji: '🌀'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 12.2, 11.4),
      lookAt: new THREE.Vector3(0, 0.2, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0b1f4b,
      skyHorizon: 0x1d4ed8,
      fogColor: 0x172554,
      auroraColor: 0x93c5fd,
      auroraStrength: 0.55
    };
  }

  onSetup() {
    this.rivals = [];
    this.gelts = [];
    this.bumpers = [];
    this.playerTop = { x: 0, z: 3.0, vx: 0, vz: 0, power: 1.0, dashCooldown: 0 };
    this.pointerPull = null;
    this.trailHistory = [];

    // Stadium outer decorative base & glowing bowl surface
    const outerRim = new THREE.Mesh(
      new THREE.CylinderGeometry(ARENA_R + 0.55, ARENA_R + 0.75, 0.42, 42),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45, metalness: 0.3 })
    );
    outerRim.position.y = -0.34;
    this.group.add(outerRim);

    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(ARENA_R, ARENA_R * 0.85, 0.5, 42),
      new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.3, metalness: 0.28 })
    );
    bowl.position.y = -0.25;
    bowl.receiveShadow = true;
    this.group.add(bowl);

    // Out-of-bounds danger rim ring + inner stadium lane ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(ARENA_R - 0.34, ARENA_R, 42),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    this.group.add(ring);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 3.34, 36),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.38, side: THREE.DoubleSide })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.025;
    this.group.add(innerRing);

    const star = MeshFactory.createStarOfDavid({ scale: 1.65, color: 0x3b82f6 });
    star.rotation.x = Math.PI / 2;
    star.position.y = 0.04;
    this.group.add(star);

    // Player Dreidel + Golden Power Aura Ring
    this.playerMesh = MeshFactory.createDreidel({ scale: 1.28, color: 0x38bdf8 });
    this.group.add(this.playerMesh);

    this.powerAura = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 0.96, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide
      })
    );
    this.powerAura.rotation.x = -Math.PI / 2;
    this.powerAura.position.y = 0.05;
    this.group.add(this.powerAura);

    // Glowing Cyan Spin Trail Discs behind Player Dreidel
    const trailGeo = new THREE.CircleGeometry(0.45, 16);
    trailGeo.userData.__shared = true;
    this.trailMeshes = [];
    for (let i = 0; i < TRAIL_COUNT; i++) {
      const m = new THREE.Mesh(
        trailGeo,
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.35 * (1 - i / TRAIL_COUNT),
          depthWrite: false
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, 0.035, 3.0);
      this.group.add(m);
      this.trailMeshes.push(m);
    }

    const clickDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(ARENA_R + 1.5, ARENA_R + 1.5, 0.2, 32),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    clickDeck.position.y = 0.05;
    this.group.add(clickDeck);
    this.makeClickable(
      clickDeck,
      (hit) => {
        if (!hit?.point) return;
        this.pointerPull = { x: hit.point.x, z: hit.point.z };
      },
      { persistent: true, hoverScale: 1.0 }
    );
  }

  _updatePrompt() {
    const remaining = this.rivals.filter((r) => !r.out).length;
    const pwr = this.playerTop.power.toFixed(2).replace(/\.00$/, '');
    this.ctx.hud.setPrompt({
      display: `🌀 Wave ${this.roundIndex + 1}/5 • Rivals Left: ${remaining} • ⚡ Power x${pwr} — WASD + Space Dash!`
    });
  }

  onRoundStart(roundIndex, level) {
    this.rivals = [];
    this.gelts = [];
    this.bumpers = [];
    this.playerTop = { x: 0, z: 3.4, vx: 0, vz: 0, power: 1.0, dashCooldown: 0 };
    this.pointerPull = null;
    this.trailHistory = [];

    const rivalCount = Math.min(3, 1 + Math.floor((roundIndex + level) / 2));
    const colors = [0xec4899, 0xf97316, 0xa855f7];
    for (let i = 0; i < rivalCount; i++) {
      const a = (i / rivalCount) * Math.PI * 1.4 - Math.PI * 0.7;
      const rx = Math.sin(a) * 3.4;
      const rz = -Math.cos(a) * 2.8;
      const mesh = MeshFactory.createDreidel({ scale: 1.18, color: colors[i % colors.length] });
      mesh.position.set(rx, 0.05, rz);
      this.roundGroup.add(mesh);
      const rival = { x: rx, z: rz, vx: 0, vz: 0, mesh, out: false, hitFlash: 0 };
      this.rivals.push(rival);
      this.makeClickable(mesh, () => this._dashAtRival(rival));
    }

    // Crystal Bumper Pillars on waves 3–5 for extra pinball-style knockouts!
    if (roundIndex >= 2) {
      const positions = roundIndex >= 4 ? [[-2.6, 0.2], [2.6, 0.2], [0, -2.5]] : [[-2.5, 0], [2.5, 0]];
      const pillarGeo = new THREE.CylinderGeometry(0.46, 0.56, 1.35, 10);
      pillarGeo.userData.__shared = true;
      for (const [bx, bz] of positions) {
        const pillarMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.65,
          roughness: 0.2
        });
        const pillar = new THREE.Mesh(pillarGeo, pillarMat);
        pillar.position.set(bx, 0.68, bz);
        this.roundGroup.add(pillar);
        this.bumpers.push({ x: bx, z: bz, r: 0.58, mesh: pillar, flash: 0 });
      }
    }

    for (let i = 0; i < 3; i++) {
      const ga = (i / 3) * Math.PI * 2 + 0.4;
      const gx = Math.cos(ga) * 4.1;
      const gz = Math.sin(ga) * 4.1;
      const coin = MeshFactory.createGeltCoin({ scale: 0.92 });
      coin.position.set(gx, 0.55, gz);
      this.roundGroup.add(coin);
      this.gelts.push({ x: gx, z: gz, mesh: coin, taken: false });
    }

    this.ctx.hud.setPrompt({
      display: `🌀 Stadium Wave ${roundIndex + 1}/5! Steer with WASD / Arrows & knock out ${rivalCount} rival top${rivalCount > 1 ? 's' : ''}!`,
      spoken: roundIndex === 0 ? 'Dreidel Stadium Brawl! Spin into rival tops to knock them out of the golden ring!' : `Stadium round ${roundIndex + 1}! Spin to win!`
    });

    this.ctx.hud.setChoices([
      {
        label: '⚡ Spin Dash!',
        color: '#f59e0b',
        onClick: () => this._dashAtNearest()
      }
    ]);
  }

  _dashAtRival(rival) {
    if (this.locked || !rival || rival.out) return;
    const dx = rival.x - this.playerTop.x;
    const dz = rival.z - this.playerTop.z;
    const L = Math.hypot(dx, dz) || 1;
    const spd = 12.2 * this.playerTop.power;
    this.playerTop.vx = (dx / L) * spd;
    this.playerTop.vz = (dz / L) * spd;
    this.ctx.audio.playLaunchWhoosh();
    this.ctx.fx.burstStars(new THREE.Vector3(this.playerTop.x, 0.55, this.playerTop.z), 8);
  }

  _dashAtNearest() {
    const alive = this.rivals.filter((r) => !r.out);
    if (!alive.length) return;
    let best = alive[0];
    let bestD = Infinity;
    for (const r of alive) {
      const d = Math.hypot(r.x - this.playerTop.x, r.z - this.playerTop.z);
      if (d < bestD) {
        best = r;
        bestD = d;
      }
    }
    this._dashAtRival(best);
  }

  onKeyDown(code) {
    if (code === 'Space') this._dashAtNearest();
  }

  _bounceOffBumpers(body, radius = 0.65) {
    for (const b of this.bumpers) {
      const dx = body.x - b.x;
      const dz = body.z - b.z;
      const dist = Math.hypot(dx, dz);
      const minD = b.r + radius;
      if (dist > 0.001 && dist < minD) {
        const nx = dx / dist;
        const nz = dz / dist;
        body.x = b.x + nx * (minD + 0.02);
        body.z = b.z + nz * (minD + 0.02);
        const speed = Math.max(7.2, Math.hypot(body.vx, body.vz) * 1.15);
        body.vx = nx * speed;
        body.vz = nz * speed;
        b.flash = 0.35;
        this.ctx.audio.playHolidayChime();
        this.ctx.fx.burstStars(new THREE.Vector3(b.x, 1.0, b.z), 10);
      }
    }
  }

  onUpdate(dt, elapsed) {
    if (this.locked) return;

    const p = this.playerTop;
    const stick = this.ctx.engine.virtualStick;
    let ix = (this.isKeyDown('KeyD') || this.isKeyDown('ArrowRight') ? 1 : 0) -
             (this.isKeyDown('KeyA') || this.isKeyDown('ArrowLeft') ? 1 : 0);
    let iz = (this.isKeyDown('KeyS') || this.isKeyDown('ArrowDown') ? 1 : 0) -
             (this.isKeyDown('KeyW') || this.isKeyDown('ArrowUp') ? 1 : 0);
    if (ix === 0 && iz === 0 && stick && Math.hypot(stick.x, stick.z) > 0.12) {
      ix = stick.x;
      iz = stick.z;
    }

    if (Math.abs(ix) > 0.05 || Math.abs(iz) > 0.05) {
      this.pointerPull = null;
      const L = Math.hypot(ix, iz) || 1;
      p.vx += (ix / L) * 25 * dt;
      p.vz += (iz / L) * 25 * dt;
    } else if (this.pointerPull) {
      const dx = this.pointerPull.x - p.x;
      const dz = this.pointerPull.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.2) {
        p.vx += (dx / d) * 21 * dt;
        p.vz += (dz / d) * 21 * dt;
      }
    }

    // Gentle stadium bowl inward centering force + friction
    p.vx += (-p.x * 1.45) * dt;
    p.vz += (-p.z * 1.45) * dt;
    const fric = Math.exp(-2.1 * dt);
    p.vx *= fric;
    p.vz *= fric;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    this._bounceOffBumpers(p, 0.72);

    // Keep player softly inside outer guard rim
    const pr = Math.hypot(p.x, p.z);
    if (pr > ARENA_R - 0.55) {
      p.x *= (ARENA_R - 0.55) / pr;
      p.z *= (ARENA_R - 0.55) / pr;
      p.vx *= -0.5;
      p.vz *= -0.5;
    }

    this.playerMesh.position.set(p.x, 0.06, p.z);
    this.playerMesh.rotation.y += dt * (15 + p.power * 3);
    this.playerMesh.rotation.z = THREE.MathUtils.clamp(-p.vx * 0.04, -0.35, 0.35);

    // Growing golden Power Aura Ring under player dreidel
    const auraScale = 0.92 + (p.power - 1.0) * 1.25 + Math.sin(elapsed * 8) * 0.06;
    this.powerAura.position.set(p.x, 0.05, p.z);
    this.powerAura.scale.set(auraScale, auraScale, 1);
    this.powerAura.material.opacity = 0.42 + (p.power - 1.0) * 0.6;

    // Spin energy trail behind player
    this.trailHistory.unshift({ x: p.x, z: p.z });
    if (this.trailHistory.length > TRAIL_COUNT * 2) this.trailHistory.pop();
    for (let i = 0; i < TRAIL_COUNT; i++) {
      const sample = this.trailHistory[Math.min(this.trailHistory.length - 1, (i + 1) * 2 - 1)] || { x: p.x, z: p.z };
      const tm = this.trailMeshes[i];
      tm.position.set(sample.x, 0.035, sample.z);
      const s = Math.max(0.25, 1.0 - i * 0.14);
      tm.scale.set(s, s, 1);
    }

    // Update crystal bumper glow flash
    for (const b of this.bumpers) {
      if (b.flash > 0) b.flash = Math.max(0, b.flash - dt);
      b.mesh.material.emissiveIntensity = b.flash > 0 ? 2.4 : 0.65;
      b.mesh.rotation.y = elapsed * 1.8;
    }

    // Gelt powerups
    for (const g of this.gelts) {
      if (g.taken) continue;
      g.mesh.rotation.y = elapsed * 3.5;
      g.mesh.position.y = 0.55 + Math.sin(elapsed * 4 + g.x) * 0.12;
      if (Math.hypot(p.x - g.x, p.z - g.z) < 1.2) {
        g.taken = true;
        g.mesh.visible = false;
        p.power = Math.min(1.75, p.power + 0.25);
        this.ctx.audio.playHolidayChime();
        this.ctx.fx.burstStars(g.mesh.position.clone(), 14);
        this._updatePrompt();
      }
    }

    // Rivals AI + physics clash
    let aliveCount = 0;
    for (const r of this.rivals) {
      if (r.out) continue;
      const dx = p.x - r.x;
      const dz = p.z - r.z;
      const d = Math.hypot(dx, dz) || 1;
      const aiChase = 4.2 + this.getLevel() * 0.85;
      r.vx += ((dx / d) * aiChase - r.x * 0.9) * dt;
      r.vz += ((dz / d) * aiChase - r.z * 0.9) * dt;
      r.vx *= Math.exp(-1.5 * dt);
      r.vz *= Math.exp(-1.5 * dt);
      r.x += r.vx * dt;
      r.z += r.vz * dt;
      this._bounceOffBumpers(r, 0.65);

      // Top-to-top collision!
      const cDx = r.x - p.x;
      const cDz = r.z - p.z;
      const cDist = Math.hypot(cDx, cDz);
      if (cDist < 1.38 && cDist > 0.001) {
        const nx = cDx / cDist;
        const nz = cDz / cDist;
        const overlap = 1.38 - cDist;
        p.x -= nx * overlap * 0.35;
        p.z -= nz * overlap * 0.35;
        r.x += nx * overlap * 0.65;
        r.z += nz * overlap * 0.65;

        const smash = (6.2 + Math.hypot(p.vx, p.vz) * 1.15) * p.power;
        r.vx += nx * smash;
        r.vz += nz * smash;
        r.hitFlash = 0.4;
        p.vx -= nx * 3.0;
        p.vz -= nz * 3.0;
        this.ctx.audio.playMetalBend();
        this.ctx.engine.shake(0.28, 0.2);
        this.ctx.fx.burstStars(new THREE.Vector3((p.x + r.x) * 0.5, 0.75, (p.z + r.z) * 0.5), 18);
      }

      const rDist = Math.hypot(r.x, r.z);
      if (rDist > ARENA_R + 0.15) {
        r.out = true;
        r.mesh.visible = false;
        this.ctx.audio.playExplosion();
        this.ctx.engine.shake(0.45, 0.3);
        this.ctx.fx.burstConfetti(new THREE.Vector3(r.x * 0.85, 0.9, r.z * 0.85), [0xec4899, 0xfacc15, 0x38bdf8], 24);
        this._updatePrompt();
      } else {
        aliveCount += 1;
        if (r.hitFlash > 0) r.hitFlash = Math.max(0, r.hitFlash - dt);
        r.mesh.position.set(r.x, 0.06, r.z);
        r.mesh.rotation.y += dt * 13;
        // Dramatic wobble tilt as rival approaches the outer ring!
        const dangerRatio = THREE.MathUtils.clamp((rDist - 3.2) / (ARENA_R - 3.2), 0, 1);
        const wobbleAmp = 0.08 + dangerRatio * 0.35 + r.hitFlash * 0.4;
        r.mesh.rotation.z = Math.sin(elapsed * 20) * wobbleAmp;
        r.mesh.rotation.x = Math.cos(elapsed * 18) * wobbleAmp * 0.7;
      }
    }

    if (aliveCount === 0) {
      this.winRound({
        spokenPraise: 'Ring out! Champion Dreidel!',
        bannerText: '🌀 STADIUM RING-OUT!',
        burstPos: new THREE.Vector3(0, 1.5, 0)
      });
    }
  }
}
