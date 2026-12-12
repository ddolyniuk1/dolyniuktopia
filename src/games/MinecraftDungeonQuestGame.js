import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

const ROOM_HALF = 5.6;

/**
 * Minecraft Town — Minecraft Emerald Dungeon!
 * Isometric voxel dungeon combat arena! Roam the torchlit cobblestone chamber,
 * unleash Diamond Sword slashes & emerald bolts against hopping Slimes & Creepers,
 * pop open Golden Supply Chests, and claim the glowing Emerald Crystal!
 */
export class MinecraftDungeonQuestGame extends MiniGame {
  static meta = {
    id: 'minecraft-dungeon-quest',
    title: 'Minecraft Emerald Dungeon',
    subtitle: 'Battle voxel Slimes & Creepers in a torchlit dungeon chamber to rescue the Emerald!',
    category: 'action',
    skills: ['movement', 'aiming', 'dodging', 'timing'],
    themes: ['minecraft', 'voxel'],
    icon: '⚔️',
    color: '#16a34a',
    rounds: 5,
    sticker: {
      id: 'sticker-emerald-hero',
      name: 'Emerald Dungeon Hero',
      emoji: '⚔️'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 11.8, 10.6),
      lookAt: new THREE.Vector3(0, 0.5, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0f172a,
      skyHorizon: 0x1e293b,
      fogColor: 0x0f172a,
      sunStrength: 0.22,
      auroraStrength: 0,
      starOpacity: 0.25
    };
  }

  onSetup() {
    this.heroPos = new THREE.Vector2(0, 3.8);
    this.heroYaw = Math.PI;
    this.mobs = [];
    this.arrows = [];
    this.pillars = [];
    this.torchFlames = [];
    this.chest = null;
    this.emerald = null;
    this.pointerTarget = null;
    this.fireCooldown = 0;
    this.rapidTimer = 0;
    this.slashTimer = 0;

    // Shared bolt geometry
    this._boltGeo = new THREE.OctahedronGeometry(0.26, 0);
    this._boltGeo.userData.__shared = true;
    this._boltMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    // Cobblestone dungeon floor + checkerboard voxel tile inset
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(ROOM_HALF * 2 + 1.2, 0.4, ROOM_HALF * 2 + 1.2),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 })
    );
    floor.position.y = -0.2;
    floor.receiveShadow = true;
    this.group.add(floor);

    const tileGeo = new THREE.PlaneGeometry(1.55, 1.55);
    tileGeo.userData.__shared = true;
    const tileLightMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82 });
    const tileDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.86 });
    for (let gx = -3; gx <= 3; gx++) {
      for (let gz = -3; gz <= 3; gz++) {
        const tile = new THREE.Mesh(tileGeo, (gx + gz) % 2 === 0 ? tileLightMat : tileDarkMat);
        tile.rotation.x = -Math.PI / 2;
        tile.position.set(gx * 1.58, 0.01, gz * 1.58);
        tile.receiveShadow = true;
        this.group.add(tile);
      }
    }

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
    for (const [wx, wz, sx, sz] of [
      [0, -ROOM_HALF - 0.35, ROOM_HALF * 2 + 1.4, 0.7],
      [-ROOM_HALF - 0.35, 0, 0.7, ROOM_HALF * 2 + 1.4],
      [ROOM_HALF + 0.35, 0, 0.7, ROOM_HALF * 2 + 1.4]
    ]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, 1.45, sz), wallMat);
      wall.position.set(wx, 0.72, wz);
      this.group.add(wall);
    }

    // 4 Corner Redstone / Flickering Flame Torches
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xfb923c });
    for (const [tx, tz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) {
      const t = MeshFactory.createRedstoneTorch({ scale: 1.25, lit: true });
      t.position.set(tx, 0, tz);
      this.group.add(t);
      const flame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.24), flameMat);
      flame.position.set(tx, 1.38, tz);
      this.group.add(flame);
      this.torchFlames.push(flame);
    }

    this.hero = MeshFactory.createExplorerCharacter({ scale: 0.92 });
    this.group.add(this.hero);

    // Pixelated cyan diamond sword attached to Hero's rig + glowing 3D Sword Slash Arc!
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.92, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.55 })
    );
    blade.position.set(0.45, 1.0, -0.35);
    blade.rotation.x = Math.PI / 3;
    this.hero.userData.rig.add(blade);
    this.swordBlade = blade;

    this.slashArc = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.65, 18, 1, -Math.PI * 0.45, Math.PI * 0.9),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.slashArc.rotation.x = -Math.PI / 2;
    this.slashArc.position.y = 0.85;
    this.slashArc.visible = false;
    this.group.add(this.slashArc);

    const floorHit = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM_HALF * 2, ROOM_HALF * 2),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    floorHit.rotation.x = -Math.PI / 2;
    floorHit.position.y = 0.04;
    this.group.add(floorHit);
    this.makeClickable(
      floorHit,
      (hit) => {
        if (!hit?.point) return;
        this.pointerTarget = { x: hit.point.x, z: hit.point.z };
      },
      { persistent: true, hoverScale: 1.0 }
    );
  }

  onRoundStart(roundIndex, level) {
    this.heroPos.set(0, 3.8);
    this.mobs = [];
    this.arrows = [];
    this.pillars = [];
    this.chest = null;
    this.emerald = null;
    this.pointerTarget = null;
    this.fireCooldown = 0;
    this.rapidTimer = 0;
    this.slashTimer = 0;

    // Stone Cover Pillars on sides (keeping spawn & center corridor clear)
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 });
    const pSpots = roundIndex >= 2 ? [[-3.1, 0.5], [3.1, 0.5]] : [[-3.4, 0.6]];
    for (const [px, pz] of pSpots) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.9, 1.15), pillarMat);
      p.position.set(px, 0.95, pz);
      this.roundGroup.add(p);
      this.pillars.push({ x: px, z: pz, r: 0.85 });
    }

    // Breakable Golden Supply Chest for rapid-fire powerup!
    const chestGroup = new THREE.Group();
    const chestBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.72, 0.72),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 })
    );
    chestBody.position.y = 0.36;
    const latch = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.24, 0.76),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.5 })
    );
    latch.position.y = 0.42;
    chestGroup.add(chestBody, latch);
    const chestX = roundIndex % 2 === 0 ? 3.5 : -3.5;
    const chestZ = 2.6;
    chestGroup.position.set(chestX, 0, chestZ);
    this.roundGroup.add(chestGroup);
    this.chest = { x: chestX, z: chestZ, opened: false, mesh: chestGroup };
    this.makeClickable(chestGroup, () => this._openChest());

    const mobCount = Math.min(5, 2 + Math.floor((roundIndex + level) / 2));
    for (let i = 0; i < mobCount; i++) {
      const a = (i / Math.max(1, mobCount - 1)) * Math.PI * 0.9 - Math.PI * 0.45;
      const mx = Math.sin(a) * 4.2;
      const mz = -3.6 + (i % 2) * 1.4;
      const isCreeper = i % 2 === 1;
      const mobMesh = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: isCreeper ? 0x16a34a : 0x84cc16,
        emissive: isCreeper ? 0x15803d : 0x4d7c0f,
        emissiveIntensity: 0.3
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, isCreeper ? 1.45 : 0.88, 0.95), bodyMat);
      body.position.y = isCreeper ? 0.72 : 0.44;
      mobMesh.add(body);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      for (const ex of [-0.2, 0.2]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.1), eyeMat);
        eye.position.set(ex, isCreeper ? 1.08 : 0.56, 0.46);
        mobMesh.add(eye);
      }
      mobMesh.position.set(mx, 0, mz);
      this.roundGroup.add(mobMesh);

      const mob = { x: mx, z: mz, hp: 1, isCreeper, bodyMat, mesh: mobMesh, dead: false };
      this.mobs.push(mob);
      this.makeClickable(mobMesh, () => this._shootAtMob(mob));
    }

    this.ctx.hud.setPrompt({
      display: `⚔️ Dungeon Wave ${roundIndex + 1}/5! Defeat ${mobCount} Mobs (WASD + Space) & grab the Emerald!`,
      spoken: roundIndex === 0 ? 'Minecraft Emerald Dungeon! Tap enemies or press Space to slash and fire diamond bolts to unlock the treasure!' : `Wave ${roundIndex + 1}! Watch out for Creepers!`
    });

    this.ctx.hud.setChoices([
      {
        label: '⚔️ Sword & Bolt!',
        color: '#06b6d4',
        onClick: () => this._shootAtNearest()
      }
    ]);
  }

  _openChest() {
    if (!this.chest || this.chest.opened || this.locked) return;
    this.chest.opened = true;
    this.chest.mesh.visible = false;
    this.rapidTimer = 6.0;
    this.ctx.audio.playHolidayChime();
    this.ctx.fx.burstConfetti(new THREE.Vector3(this.chest.x, 0.8, this.chest.z), [0xfacc15, 0x22d3ee, 0x4ade80], 22);
    this.ctx.hud.flashBanner('📦 GOLDEN CHEST! Turbo Sword Speed!', 'success');
  }

  _triggerSwordSlash() {
    this.slashTimer = 0.22;
    this.slashArc.visible = true;
    this.slashArc.position.set(this.heroPos.x, 0.85, this.heroPos.y);
    this.slashArc.rotation.z = -this.heroYaw + Math.PI / 2;

    // Instant close-range melee cleave!
    for (const m of this.mobs) {
      if (!m.dead && Math.hypot(m.x - this.heroPos.x, m.z - this.heroPos.y) < 2.25) {
        this._defeatMob(m);
      }
    }
  }

  _defeatMob(m) {
    if (m.dead) return;
    m.dead = true;
    m.mesh.visible = false;
    this.ctx.audio.playPopTarget();
    this.ctx.engine.shake(0.18, 0.14);
    this.ctx.fx.burstConfetti(new THREE.Vector3(m.x, 0.9, m.z), [0x4ade80, 0x22d3ee, 0xfacc15], 20);
  }

  _shootAtMob(mob) {
    if (this.locked || !mob || mob.dead) return;
    const dx = mob.x - this.heroPos.x;
    const dz = mob.z - this.heroPos.y;
    const L = Math.hypot(dx, dz) || 1;
    this.heroYaw = Math.atan2(dx, dz);
    this._triggerSwordSlash();
    if (!mob.dead) {
      this._spawnArrow(dx / L, dz / L);
    }
  }

  _shootAtNearest() {
    if (this.locked) return;
    if (this.emerald && !this.emerald.collected) {
      this.pointerTarget = { x: this.emerald.x, z: this.emerald.z };
      return;
    }
    const alive = this.mobs.filter((m) => !m.dead);
    if (!alive.length) return;
    let best = alive[0];
    let bestD = Infinity;
    for (const m of alive) {
      const d = Math.hypot(m.x - this.heroPos.x, m.z - this.heroPos.y);
      if (d < bestD) {
        best = m;
        bestD = d;
      }
    }
    this._shootAtMob(best);
  }

  _spawnArrow(ux, uz) {
    if (this.fireCooldown > 0) return;
    this.fireCooldown = this.rapidTimer > 0 ? 0.1 : 0.22;
    const bolt = new THREE.Mesh(this._boltGeo, this._boltMat);
    bolt.position.set(this.heroPos.x, 0.85, this.heroPos.y);
    this.roundGroup.add(bolt);
    this.arrows.push({ x: this.heroPos.x, z: this.heroPos.y, vx: ux * 18.5, vz: uz * 18.5, mesh: bolt, hit: false });
    this.ctx.audio.playLaserPew();
  }

  onKeyDown(code) {
    if (code === 'Space') this._shootAtNearest();
  }

  _spawnEmerald() {
    if (this.emerald) return;
    const em = MeshFactory.createVoxelBlock('emerald', { size: 0.95 });
    em.position.set(0, 0.9, -1.5);
    this.roundGroup.add(em);
    const obj = { x: 0, z: -1.5, mesh: em, collected: false };
    this.emerald = obj;
    this.makeClickable(em, () => {
      if (!obj.collected && !this.locked) {
        this.heroPos.set(obj.x, obj.z);
      }
    });
    this.ctx.hud.setPrompt({
      display: `💚 All mobs defeated! Step onto the Glowing Emerald!`
    });
    this.ctx.hud.setChoices([
      {
        label: '💚 Grab Emerald!',
        color: '#16a34a',
        onClick: () => {
          this.heroPos.set(obj.x, obj.z);
        }
      }
    ]);
  }

  onUpdate(dt, elapsed) {
    // Flickering corner torch flames
    this.torchFlames.forEach((f, idx) => {
      const sc = 0.85 + Math.sin(elapsed * 16 + idx * 1.9) * 0.25;
      f.scale.set(sc, 0.85 + Math.cos(elapsed * 19 + idx) * 0.3, sc);
    });

    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.rapidTimer > 0) this.rapidTimer = Math.max(0, this.rapidTimer - dt);
    if (this.slashTimer > 0) {
      this.slashTimer = Math.max(0, this.slashTimer - dt);
      const p = 1 - this.slashTimer / 0.22;
      this.slashArc.scale.setScalar(0.85 + p * 0.55);
      this.slashArc.material.opacity = (1 - p) * 0.85;
      this.slashArc.rotation.z -= dt * 7;
      if (this.slashTimer <= 0) this.slashArc.visible = false;
    }

    if (this.locked) return;

    const stick = this.ctx.engine.virtualStick;
    let ix = (this.isKeyDown('KeyD') || this.isKeyDown('ArrowRight') ? 1 : 0) -
             (this.isKeyDown('KeyA') || this.isKeyDown('ArrowLeft') ? 1 : 0);
    let iz = (this.isKeyDown('KeyS') || this.isKeyDown('ArrowDown') ? 1 : 0) -
             (this.isKeyDown('KeyW') || this.isKeyDown('ArrowUp') ? 1 : 0);
    if (ix === 0 && iz === 0 && stick && Math.hypot(stick.x, stick.z) > 0.12) {
      ix = stick.x;
      iz = stick.z;
    }

    const moveSpd = this.rapidTimer > 0 ? 9.6 : 7.8;
    let moving = false;
    if (Math.abs(ix) > 0.05 || Math.abs(iz) > 0.05) {
      this.pointerTarget = null;
      const L = Math.hypot(ix, iz) || 1;
      this.heroPos.x += (ix / L) * moveSpd * dt;
      this.heroPos.y += (iz / L) * moveSpd * dt;
      this.heroYaw = Math.atan2(ix, iz);
      moving = true;
    } else if (this.pointerTarget) {
      const dx = this.pointerTarget.x - this.heroPos.x;
      const dz = this.pointerTarget.z - this.heroPos.y;
      const d = Math.hypot(dx, dz);
      if (d > 0.28) {
        this.heroPos.x += (dx / d) * (moveSpd + 0.6) * dt;
        this.heroPos.y += (dz / d) * (moveSpd + 0.6) * dt;
        this.heroYaw = Math.atan2(dx, dz);
        moving = true;
      } else {
        this.pointerTarget = null;
      }
    }

    // Keep hero out of stone cover pillars
    for (const p of this.pillars) {
      const dx = this.heroPos.x - p.x;
      const dz = this.heroPos.y - p.z;
      const d = Math.hypot(dx, dz);
      if (d < p.r + 0.45 && d > 0.001) {
        this.heroPos.x = p.x + (dx / d) * (p.r + 0.45);
        this.heroPos.y = p.z + (dz / d) * (p.r + 0.45);
      }
    }

    this.heroPos.x = THREE.MathUtils.clamp(this.heroPos.x, -ROOM_HALF + 0.7, ROOM_HALF - 0.7);
    this.heroPos.y = THREE.MathUtils.clamp(this.heroPos.y, -ROOM_HALF + 0.7, ROOM_HALF - 0.7);
    this.hero.position.set(this.heroPos.x, 0, this.heroPos.y);
    const ud = this.hero.userData;
    if (ud?.rig) ud.rig.rotation.y = this.heroYaw;
    if (ud?.leftLeg && ud?.rightLeg) {
      const sw = moving ? Math.sin(elapsed * 12) * 0.6 : 0;
      ud.leftLeg.rotation.x = sw;
      ud.rightLeg.rotation.x = -sw;
      if (ud.leftArm) ud.leftArm.rotation.x = -sw * 0.7;
      if (ud.rightArm) ud.rightArm.rotation.x = sw * 0.7;
    }

    // Walk up to golden Supply Chest to pop it open!
    if (this.chest && !this.chest.opened) {
      this.chest.mesh.position.y = Math.sin(elapsed * 4) * 0.06;
      if (Math.hypot(this.heroPos.x - this.chest.x, this.heroPos.y - this.chest.z) < 1.25) {
        this._openChest();
      }
    }

    // Move mobs gently toward hero with Creeper warning flash!
    let alive = 0;
    for (const m of this.mobs) {
      if (m.dead) continue;
      alive += 1;
      const dx = this.heroPos.x - m.x;
      const dz = this.heroPos.y - m.z;
      const d = Math.hypot(dx, dz) || 1;
      const spd = 1.65 + this.getLevel() * 0.35;
      m.x += (dx / d) * spd * dt;
      m.z += (dz / d) * spd * dt;
      m.mesh.position.set(m.x, Math.abs(Math.sin(elapsed * 5 + m.x)) * 0.32, m.z);
      m.mesh.lookAt(this.heroPos.x, 0.3, this.heroPos.y);

      if (m.isCreeper) {
        m.bodyMat.emissiveIntensity = d < 2.6 ? 0.4 + Math.abs(Math.sin(elapsed * 20)) * 1.1 : 0.3;
      }

      if (d < 0.85) {
        m.x -= (dx / d) * 1.45;
        m.z -= (dz / d) * 1.45;
        this.ctx.audio.playBoing();
      }
    }

    if (alive === 0 && !this.emerald) {
      this._spawnEmerald();
    }

    // Emerald / Diamond Bolts
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      a.x += a.vx * dt;
      a.z += a.vz * dt;
      a.mesh.position.set(a.x, 0.85, a.z);
      a.mesh.rotation.y = elapsed * 10;

      for (const m of this.mobs) {
        if (!m.dead && Math.hypot(a.x - m.x, a.z - m.z) < 0.95) {
          this._defeatMob(m);
          a.hit = true;
          break;
        }
      }

      if (a.hit || Math.abs(a.x) > ROOM_HALF || Math.abs(a.z) > ROOM_HALF) {
        this.roundGroup.remove(a.mesh);
        this.arrows.splice(i, 1);
      }
    }

    if (this.emerald && !this.emerald.collected) {
      this.emerald.mesh.rotation.y = elapsed * 2.5;
      this.emerald.mesh.position.y = 0.85 + Math.sin(elapsed * 3.5) * 0.16;
      if (Math.hypot(this.heroPos.x - this.emerald.x, this.heroPos.y - this.emerald.z) < 1.25) {
        this.emerald.collected = true;
        this.emerald.mesh.visible = false;
        this.ctx.audio.playSuccess();
        this.winRound({
          spokenPraise: 'Emerald rescued! Dungeon master!',
          bannerText: '💚 EMERALD COLLECTED!',
          burstPos: this.emerald.mesh.position.clone()
        });
      }
    }
  }
}
