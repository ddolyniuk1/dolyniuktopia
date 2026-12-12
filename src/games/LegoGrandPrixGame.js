import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

const RX = 11.2;
const RZ = 6.8;
const KART_COLORS = [
  { name: 'Red', hex: 0xef4444, css: '#ef4444' },
  { name: 'Blue', hex: 0x2563eb, css: '#2563eb' },
  { name: 'Gold', hex: 0xfacc15, css: '#ca8a04' },
  { name: 'Lime', hex: 0x22c55e, css: '#16a34a' }
];

/**
 * LEGOLAND Brick Isle — LEGO Build & Race Grand Prix!
 * Snap custom LEGO paint & aero wings onto your brick kart and race AI challengers
 * around an oval studded racetrack lined with apex curbs, nitro pads, and cheering minifig grandstands!
 */
export class LegoGrandPrixGame extends MiniGame {
  static meta = {
    id: 'lego-grand-prix',
    title: 'LEGO Grand Prix',
    subtitle: 'Snap upgrades onto your LEGO racer & blast over nitro pads to win the Grand Prix!',
    category: 'action',
    skills: ['racing', 'timing', 'steering', 'building'],
    themes: ['legoland', 'lego'],
    icon: '🏎️',
    color: '#ef4444',
    rounds: 5,
    sticker: {
      id: 'sticker-lego-racer',
      name: 'Brick Grand Prix Champion',
      emoji: '🏎️'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 14.5, 16.5),
      lookAt: new THREE.Vector3(0, 0.2, 0.2)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0284c7,
      skyHorizon: 0x93c5fd,
      fogColor: 0x60a5fa,
      weather: 'bricks'
    };
  }

  onSetup() {
    this.kartColorIdx = 0;
    this.hasWing = true;
    this.boostTimer = 0;
    this.racers = [];
    this.boostPads = [];
    this.spectators = [];
    this.lastHudKey = '';

    // Green studded meadow infield + asphalt brick loop
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(15.6, 16.4, 0.5, 42),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 })
    );
    base.scale.set(1.12, 1, 0.82);
    base.position.y = -0.25;
    base.receiveShadow = true;
    this.group.add(base);

    // Smooth Oval Asphalt Track (1 draw call) + Red & White Instanced LEGO Apex Curbs (2 draw calls)!
    const trackGeo = new THREE.RingGeometry(0.76, 1.18, 56);
    const trackMesh = new THREE.Mesh(
      trackGeo,
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.62, side: THREE.DoubleSide })
    );
    trackMesh.rotation.x = -Math.PI / 2;
    trackMesh.scale.set(RX, RZ, 1);
    trackMesh.position.y = 0.04;
    trackMesh.receiveShadow = true;
    this.group.add(trackMesh);

    const curbGeo = new THREE.BoxGeometry(0.45, 0.14, 1.55);
    const curbRedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
    const curbWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const count = 36;
    const redInst = new THREE.InstancedMesh(curbGeo, curbRedMat, count);
    const whiteInst = new THREE.InstancedMesh(curbGeo, curbWhiteMat, count);
    const dummy = new THREE.Object3D();
    let rIdx = 0;
    let wIdx = 0;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const isRed = i % 2 === 0;
      for (const side of [-2.25, 2.05]) {
        const cx = Math.cos(a) * (RX + side);
        const cz = Math.sin(a) * (RZ + side * 0.72);
        dummy.position.set(cx, 0.12, cz);
        dummy.lookAt(Math.cos(a + 0.05) * (RX + side), 0.12, Math.sin(a + 0.05) * (RZ + side * 0.72));
        dummy.updateMatrix();
        if (isRed) redInst.setMatrixAt(rIdx++, dummy.matrix);
        else whiteInst.setMatrixAt(wIdx++, dummy.matrix);
      }
    }
    redInst.count = rIdx;
    whiteInst.count = wIdx;
    redInst.instanceMatrix.needsUpdate = true;
    whiteInst.instanceMatrix.needsUpdate = true;
    this.group.add(redInst, whiteInst);

    // 3D Start/Finish Checkered Archway Pillars + Overhead FINISH Sign
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    for (const pz of [RZ - 2.1, RZ + 2.1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.0, 0.45), pillarMat);
      post.position.set(0, 1.5, pz);
      this.group.add(post);
    }
    const gate = MeshFactory.createBlockTile('FINISH', {
      width: 4.4,
      height: 1.0,
      color: 0x111827,
      bg: '#111827',
      border: '#facc15'
    });
    gate.position.set(0, 2.75, RZ);
    this.group.add(gate);

    // Trackside LEGO Brick Grandstand behind the back straight with cheering mini-spectators!
    const standGroup = new THREE.Group();
    const tierColors = [0x2563eb, 0xef4444, 0xfacc15];
    for (let t = 0; t < 3; t++) {
      const tier = new THREE.Mesh(
        new THREE.BoxGeometry(9.6, 0.65, 1.2),
        new THREE.MeshStandardMaterial({ color: tierColors[t], roughness: 0.45 })
      );
      tier.position.set(0, 0.32 + t * 0.65, -t * 1.0);
      standGroup.add(tier);
    }
    const fanColors = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7, 0xf97316, 0xec4899];
    const headMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.35 });
    for (let i = 0; i < 10; i++) {
      const row = i % 3;
      const fan = new THREE.Group();
      const torso = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.55, 0.35),
        new THREE.MeshStandardMaterial({ color: fanColors[i % fanColors.length], roughness: 0.4 })
      );
      torso.position.y = 0.28;
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 10), headMat);
      head.position.y = 0.72;
      fan.add(torso, head);
      const baseY = 0.65 + row * 0.65;
      fan.position.set(-4.0 + i * 0.88, baseY, -row * 1.0);
      fan.userData.baseY = baseY;
      fan.userData.phase = i * 0.9;
      standGroup.add(fan);
      this.spectators.push(fan);
    }
    standGroup.position.set(0, 0, -1.0);
    standGroup.scale.setScalar(0.88);
    this.group.add(standGroup);

    // Glowing Nitro Boost Pads on the back and side straights
    for (const ang of [0, Math.PI, -Math.PI * 0.5]) {
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.18, 1.65),
        new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.9 })
      );
      pad.position.set(Math.cos(ang) * RX, 0.1, Math.sin(ang) * RZ);
      pad.lookAt(Math.cos(ang + 0.05) * RX, 0.1, Math.sin(ang + 0.05) * RZ);
      this.group.add(pad);
      this.boostPads.push(ang);
    }

    this.playerKart = this._buildKart(KART_COLORS[0].hex, true, true);
    this.group.add(this.playerKart);
  }

  _buildKart(colorHex, withWing = true, isPlayer = false) {
    const g = new THREE.Group();
    const chassis = MeshFactory.createLegoBrick({ cols: 2, rows: 3, heightUnits: 1, color: colorHex, scale: 0.85 });
    chassis.position.y = 0.15;
    g.add(chassis);

    const cab = MeshFactory.createLegoBrick({ cols: 1, rows: 1, heightUnits: 1, color: 0x38bdf8, scale: 0.8 });
    cab.position.set(0, 0.5, 0.05);
    g.add(cab);

    if (withWing) {
      const wing = MeshFactory.createLegoBrick({ cols: 2, rows: 1, heightUnits: 1, color: 0xfacc15, scale: 0.72 });
      wing.position.set(0, 0.58, -0.58);
      g.add(wing);
    }

    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 });
    for (const [wx, wz] of [[-0.52, 0.44], [0.52, 0.44], [-0.52, -0.44], [0.52, -0.44]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.22, wz);
      g.add(w);
    }

    if (isPlayer) {
      const flames = [];
      const flameMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.9 });
      for (const fx of [-0.26, 0.26]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 8), flameMat);
        cone.rotation.x = -Math.PI / 2;
        cone.position.set(fx, 0.3, -1.08);
        cone.visible = false;
        g.add(cone);
        flames.push(cone);
      }
      g.userData.flames = flames;
    }
    return g;
  }

  _rebuildPlayerKart() {
    const oldPos = this.playerKart ? this.playerKart.position.clone() : new THREE.Vector3();
    const oldRot = this.playerKart ? this.playerKart.rotation.clone() : new THREE.Euler();
    if (this.playerKart) this.group.remove(this.playerKart);
    this.playerKart = this._buildKart(KART_COLORS[this.kartColorIdx].hex, this.hasWing, true);
    this.playerKart.position.copy(oldPos);
    this.playerKart.rotation.copy(oldRot);
    this.group.add(this.playerKart);
    this.playerSpeed = 1.12 + (this.hasWing ? 0.14 : 0);
  }

  onRoundStart(roundIndex, level) {
    this.racers = [];
    this.boostTimer = 0;
    this.lastHudKey = '';

    // Player starts on the finish line moving counterclockwise (increasing angle)
    this.playerProgress = 0;
    this.playerLane = 0;
    this.playerSpeed = 1.12 + (this.hasWing ? 0.14 : 0);

    const rivalSpecs = [
      { color: 0x22c55e, lane: -0.95, spd: 0.96 + level * 0.08 + roundIndex * 0.04, lead: 0.45 },
      { color: 0xa855f7, lane: 0.95, spd: 1.04 + level * 0.09 + roundIndex * 0.04, lead: 0.7 }
    ];
    rivalSpecs.forEach((rs) => {
      const mesh = this._buildKart(rs.color, true, false);
      this.roundGroup.add(mesh);
      this.racers.push({ progress: rs.lead, lane: rs.lane, spd: rs.spd, mesh });
    });

    this.ctx.hud.setPrompt({
      display: `🏎️ Race ${roundIndex + 1}/5! Hit Nitro Boost (Space) & finish the lap in 1st Place!`,
      spoken: roundIndex === 0 ? 'LEGO Grand Prix! Customize your kart and press Space or Nitro Boost to fly past the green and purple racers!' : `Lap ${roundIndex + 1}! Full throttle!`
    });

    this.ctx.hud.setChoices([
      {
        label: '🎨 Paint',
        color: '#2563eb',
        onClick: () => {
          this.kartColorIdx = (this.kartColorIdx + 1) % KART_COLORS.length;
          this._rebuildPlayerKart();
          this.ctx.audio.playBrickSnap();
        }
      },
      {
        label: '🪽 Aero Wing',
        color: '#ca8a04',
        onClick: () => {
          this.hasWing = !this.hasWing;
          this._rebuildPlayerKart();
          this.ctx.audio.playBrickSnap();
        }
      },
      {
        label: '🔥 NITRO BOOST!',
        color: '#ef4444',
        onClick: () => this._triggerBoost()
      },
      {
        label: '⬅️ Inside',
        color: '#475569',
        onClick: () => {
          this.playerLane = Math.max(-1.05, this.playerLane - 0.65);
        }
      },
      {
        label: '➡️ Outside',
        color: '#475569',
        onClick: () => {
          this.playerLane = Math.min(1.05, this.playerLane + 0.65);
        }
      }
    ]);
  }

  _triggerBoost() {
    if (this.locked) return;
    const wasFresh = this.boostTimer > 0.45;
    this.boostTimer = 1.15;
    if (!wasFresh) {
      this.ctx.audio.playLaunchWhoosh();
      this.ctx.engine.shake(0.18, 0.14);
      this.ctx.fx.burstStars(this.playerKart.position.clone().add(new THREE.Vector3(0, 0.7, 0)), 14);
    }
  }

  onKeyDown(code) {
    if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') this._triggerBoost();
  }

  _posOnTrack(angle, laneOffset) {
    const x = Math.cos(angle) * (RX + laneOffset);
    const z = Math.sin(angle) * (RZ + laneOffset * 0.75);
    const nx = Math.cos(angle + 0.05) * (RX + laneOffset);
    const nz = Math.sin(angle + 0.05) * (RZ + laneOffset * 0.75);
    return { x, z, nx, nz };
  }

  onUpdate(dt, elapsed) {
    // Animate cheering grandstand brick spectators!
    for (const fan of this.spectators) {
      fan.position.y = fan.userData.baseY + Math.abs(Math.sin(elapsed * 6.5 + fan.userData.phase)) * 0.24;
    }

    if (this.locked) return;

    const stick = this.ctx.engine.virtualStick;
    let steer = (this.isKeyDown('KeyD') || this.isKeyDown('ArrowRight') ? 1 : 0) -
                (this.isKeyDown('KeyA') || this.isKeyDown('ArrowLeft') ? 1 : 0);
    if (steer === 0 && stick && Math.abs(stick.x) > 0.12) steer = stick.x;
    this.playerLane = THREE.MathUtils.clamp(this.playerLane + steer * 2.3 * dt, -1.1, 1.1);

    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);

    const throttle = (this.isKeyDown('KeyW') || this.isKeyDown('ArrowUp') ? 0.25 : 0) + (this.boostTimer > 0 ? 0.74 : 0);
    this.playerProgress += (this.playerSpeed + throttle) * dt;

    const pAngle = Math.PI * 0.5 + this.playerProgress;
    // Check glowing cyan nitro boost strips on track!
    for (const padA of this.boostPads) {
      const diff = Math.abs(Math.atan2(Math.sin(pAngle - padA), Math.cos(pAngle - padA)));
      if (diff < 0.08 && Math.abs(this.playerLane) < 0.88 && this.boostTimer <= 0.1) {
        this._triggerBoost();
      }
    }

    const pt = this._posOnTrack(pAngle, this.playerLane);
    this.playerKart.position.set(pt.x, 0.08, pt.z);
    this.playerKart.lookAt(pt.nx, 0.08, pt.nz);

    // Blaze twin nitro flames when boosting!
    const flames = this.playerKart.userData?.flames || [];
    for (const fl of flames) {
      fl.visible = this.boostTimer > 0;
      if (this.boostTimer > 0) {
        fl.scale.set(1, 0.9 + Math.sin(elapsed * 35) * 0.35, 1);
      }
    }

    for (const r of this.racers) {
      r.progress += r.spd * dt;
      const rAngle = Math.PI * 0.5 + r.progress;
      const rt = this._posOnTrack(rAngle, r.lane);
      r.mesh.position.set(rt.x, 0.08, rt.z);
      r.mesh.lookAt(rt.nx, 0.08, rt.nz);
    }

    const lapPct = Math.min(100, Math.round((this.playerProgress / (Math.PI * 2)) * 100));
    const place = 1 + this.racers.filter((r) => r.progress > this.playerProgress).length;
    const hudKey = `${place}-${Math.floor(lapPct / 5)}`;
    if (hudKey !== this.lastHudKey) {
      this.lastHudKey = hudKey;
      const wingBadge = this.hasWing ? '🪽 Aero+' : '';
      this.ctx.hud.setPrompt({
        display: `🏎️ Race ${this.roundIndex + 1}/5 • Pos #${place} • Lap ${lapPct}% ${wingBadge} • Space Nitro!`
      });
    }

    if (this.playerProgress >= Math.PI * 2) {
      this.ctx.audio.playHolidayChime();
      this.winRound({
        spokenPraise: place === 1 ? 'First place LEGO Grand Prix win!' : 'Finished the Grand Prix lap!',
        bannerText: `🏁 FINISHED #${place}!`,
        burstPos: this.playerKart.position.clone().add(new THREE.Vector3(0, 1.2, 0))
      });
    }
  }
}
