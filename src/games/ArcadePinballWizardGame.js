import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';

const TBL_W = 7.4;
const TBL_L = 11.4;
const HALF_W = TBL_W / 2;
const HALF_L = TBL_L / 2;
const BALL_R = 0.34;
const FLIPPER_LEN = 1.62;
const FLIPPER_THICK = 0.22;
const BALL_TRAIL_N = 5;

/**
 * Retro Arcade Land — Neon 3D Pinball Wizard!
 * True line-segment swept dual flippers, triangular neon slingshots, top A/B/C drop-target bonus lanes,
 * chrome pinball trail, and exploding flash-ring pop-bumpers!
 */
export class ArcadePinballWizardGame extends MiniGame {
  static meta = {
    id: 'arcade-pinball-wizard',
    title: 'Neon 3D Pinball Wizard',
    subtitle: 'Fire the pinball & smack pop-bumpers, slingshots & bonus lanes with dual active flippers!',
    category: 'action',
    skills: ['reflexes', 'timing', 'angles', 'physics'],
    themes: ['arcade', 'retro'],
    icon: '🪙',
    color: '#ec4899',
    rounds: 5,
    sticker: {
      id: 'sticker-pinball-wizard',
      name: 'Neon Pinball Wizard',
      emoji: '🪙'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 13.6, 10.8),
      lookAt: new THREE.Vector3(0, 0.2, 0.5)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0c0324,
      skyHorizon: 0x581c87,
      fogColor: 0x2e1065,
      auroraColor: 0xec4899,
      auroraStrength: 0.72,
      weather: 'neon'
    };
  }

  onSetup() {
    this.bumpers = [];
    this.slingshots = [];
    this.rollovers = [];
    this.leftFlipActive = 0;
    this.rightFlipActive = 0;
    this.leftAngle = -0.38;
    this.rightAngle = 0.38;
    this.ballPos = new THREE.Vector2(0, 1.5);
    this.ballVel = new THREE.Vector2(0, 0);
    this.ballHistory = [];
    this.inShooter = true;

    // Angled Pinball Cabinet Playfield + Glowing Synthwave Grid Lines
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(TBL_W + 0.8, 0.45, TBL_L + 0.8),
      new THREE.MeshStandardMaterial({ color: 0x090420, roughness: 0.32, metalness: 0.2 })
    );
    deck.position.y = -0.22;
    this.group.add(deck);

    const gridMat = new THREE.MeshBasicMaterial({ color: 0x6d28d9, transparent: true, opacity: 0.32 });
    for (let gz = -4.5; gz <= 4.5; gz += 1.5) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(TBL_W - 0.3, 0.05), gridMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.015, gz);
      this.group.add(line);
    }

    // Neon Pink Side Rails & Upper Curve
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0xec4899, emissiveIntensity: 0.5 });
    for (const wx of [-HALF_W - 0.15, HALF_W + 0.15]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.6, TBL_L + 0.4), wallMat);
      side.position.set(wx, 0.3, 0);
      this.group.add(side);
    }
    const topWall = new THREE.Mesh(new THREE.BoxGeometry(TBL_W + 0.6, 0.6, 0.3), wallMat);
    topWall.position.set(0, 0.3, -HALF_L - 0.15);
    this.group.add(topWall);

    // Solid Angled Pink Drain Inlane Rails connecting flush from side walls to flipper pivots!
    this.guideSegments = [
      { ax: -HALF_W - 0.05, az: 3.22, bx: -1.75, bz: 4.3, halfThick: 0.16 },
      { ax: HALF_W + 0.05, az: 3.22, bx: 1.75, bz: 4.3, halfThick: 0.16 }
    ];
    for (const seg of this.guideSegments) {
      const dx = seg.bx - seg.ax;
      const dz = seg.bz - seg.az;
      const len = Math.hypot(dx, dz);
      const guide = new THREE.Mesh(new THREE.BoxGeometry(len, 0.5, seg.halfThick * 2), wallMat);
      guide.position.set((seg.ax + seg.bx) * 0.5, 0.25, (seg.az + seg.bz) * 0.5);
      guide.rotation.y = -Math.atan2(dz, dx);
      this.group.add(guide);
    }

    // Two Glowing Triangular Neon Slingshot Kickers above the Flippers (generous clearance all around!)
    const slingGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.42, 3);
    slingGeo.userData.__shared = true;
    for (const sx of [-1, 1]) {
      const sMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xf43f5e,
        emissiveIntensity: 0.72,
        roughness: 0.22
      });
      const mesh = new THREE.Mesh(slingGeo, sMat);
      mesh.position.set(sx * 2.05, 0.22, 1.95);
      mesh.rotation.y = sx > 0 ? Math.PI / 6 : -Math.PI / 6;
      this.group.add(mesh);
      this.slingshots.push({ x: sx * 2.05, z: 1.95, r: 0.54, side: sx, mesh, flash: 0 });
    }

    // Active Left & Right Neon Flippers!
    const flipMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.75 });
    this.leftFlipPivot = new THREE.Group();
    this.leftFlipPivot.position.set(-1.75, 0.28, 4.3);
    const lfMesh = new THREE.Mesh(new THREE.BoxGeometry(FLIPPER_LEN, 0.36, 0.34), flipMat);
    lfMesh.position.x = FLIPPER_LEN * 0.5;
    this.leftFlipPivot.add(lfMesh);
    this.group.add(this.leftFlipPivot);

    this.rightFlipPivot = new THREE.Group();
    this.rightFlipPivot.position.set(1.75, 0.28, 4.3);
    const rfMesh = new THREE.Mesh(new THREE.BoxGeometry(FLIPPER_LEN, 0.36, 0.34), flipMat);
    rfMesh.position.x = -FLIPPER_LEN * 0.5;
    this.rightFlipPivot.add(rfMesh);
    this.group.add(this.rightFlipPivot);

    // Chrome Pinball Sphere + 5-Sphere Fading Cyan Trail
    this.ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(BALL_R, 18, 16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.78, roughness: 0.14 })
    );
    this.group.add(this.ballMesh);

    const trailGeo = new THREE.SphereGeometry(BALL_R * 0.72, 10, 8);
    trailGeo.userData.__shared = true;
    this.trailMeshes = [];
    for (let i = 0; i < BALL_TRAIL_N; i++) {
      const tm = new THREE.Mesh(
        trailGeo,
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.42 * (1 - i / BALL_TRAIL_N),
          depthWrite: false
        })
      );
      tm.visible = false;
      this.group.add(tm);
      this.trailMeshes.push(tm);
    }

    const hitDeck = new THREE.Mesh(
      new THREE.PlaneGeometry(TBL_W, TBL_L),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitDeck.rotation.x = -Math.PI / 2;
    hitDeck.position.y = 0.05;
    this.group.add(hitDeck);
    this.makeClickable(
      hitDeck,
      (hit) => {
        if (this.inShooter) {
          this._launchBall();
        } else if (hit?.point?.x < 0) {
          this._flipLeft();
        } else {
          this._flipRight();
        }
      },
      { persistent: true, hoverScale: 1.0 }
    );
  }

  onRoundStart(roundIndex, level) {
    this.bumpers = [];
    this.rollovers = [];
    this.score = 0;
    this.goalScore = 300 + roundIndex * 100 + (level - 1) * 100;
    this._teeUpBall();

    // Top A / B / C Glowing Bonus Rollover Lanes!
    const laneXs = [-1.7, 0, 1.7];
    const laneCols = [0x4ade80, 0xfacc15, 0x38bdf8];
    laneXs.forEach((lx, idx) => {
      const mat = new THREE.MeshBasicMaterial({ color: laneCols[idx], transparent: true, opacity: 0.32 });
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), mat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(lx, 0.03, -4.35);
      this.roundGroup.add(strip);
      this.rollovers.push({ x: lx, z: -4.35, lit: false, mat, idx });
    });

    // 5 Pop-Bumpers with white-hot expanding flash halo rings!
    const bumperSpecs = [
      { x: -1.65, z: -2.65, color: 0xec4899 },
      { x: 1.65, z: -2.65, color: 0x22d3ee },
      { x: 0, z: -1.15, color: 0xfacc15 },
      { x: -1.85, z: 0.25, color: 0xa855f7 },
      { x: 1.85, z: 0.25, color: 0x4ade80 }
    ];
    const ringGeo = new THREE.RingGeometry(0.75, 0.92, 24);
    ringGeo.userData.__shared = true;

    bumperSpecs.forEach((bs, idx) => {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.76, 0.45, 18),
        new THREE.MeshStandardMaterial({ color: bs.color, emissive: bs.color, emissiveIntensity: 0.65, roughness: 0.2 })
      );
      cap.position.set(bs.x, 0.24, bs.z);
      this.roundGroup.add(cap);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(bs.x, 0.49, bs.z);
      this.roundGroup.add(ring);

      const bObj = { x: bs.x, z: bs.z, r: 0.76, mesh: cap, ring, flash: 0, idx };
      this.bumpers.push(bObj);
      this.makeClickable(cap, () => this._launchTowardBumper(bObj));
    });

    this.ctx.hud.setPrompt({
      display: `🪙 Table ${roundIndex + 1}/5! Launch (Space) & Flip (Left / Right) to score ${this.goalScore} pts!`,
      spoken: roundIndex === 0 ? 'Neon Pinball Wizard! Press Space or Launch to fire the ball, and hit Left and Right flippers to bounce off bumpers and bonus lanes!' : `Table ${roundIndex + 1}! Hit those bumpers!`
    });

    this.ctx.hud.setChoices([
      { label: '⬅️ Flip Left', color: '#06b6d4', onClick: () => this._flipLeft() },
      { label: '🚀 Launch Ball!', color: '#ec4899', onClick: () => this._launchBall() },
      { label: '➡️ Flip Right', color: '#06b6d4', onClick: () => this._flipRight() }
    ]);
  }

  _addScore(pts, burstPos = null) {
    this.score += pts;
    this.ctx.hud.setPrompt({
      display: `🪙 Table ${this.roundIndex + 1}/5 • Score: ${this.score}/${this.goalScore}!`
    });
    if (this.score >= this.goalScore) {
      this.winRound({
        spokenPraise: 'Pinball Wizard! High score!',
        bannerText: `🪙 ${this.score} POINTS!`,
        burstPos: burstPos || new THREE.Vector3(0, 1.5, 0)
      });
      return true;
    }
    return false;
  }

  _teeUpBall() {
    this.inShooter = true;
    this.ballPos.set(0, 3.15);
    this.ballVel.set(0, 0);
    this.ballHistory = [];
  }

  _launchBall() {
    if (this.locked) return;
    if (this.inShooter) {
      this.inShooter = false;
      this.ballVel.set((Math.random() - 0.5) * 4.2, -15.2);
      this.ctx.audio.playLaunchWhoosh();
    } else {
      this.ballVel.y = Math.min(-9.5, this.ballVel.y - 6.0);
      this._flipLeft();
      this._flipRight();
    }
  }

  _launchTowardBumper(b) {
    if (this.locked) return;
    if (this.inShooter) {
      this.inShooter = false;
      const dx = b.x - this.ballPos.x;
      const dz = b.z - this.ballPos.y;
      const L = Math.hypot(dx, dz) || 1;
      this.ballVel.set((dx / L) * 14.8, (dz / L) * 14.8);
      this.ctx.audio.playLaunchWhoosh();
    } else {
      this._flipLeft();
      this._flipRight();
    }
  }

  _flipLeft() {
    if (this.locked) return;
    this.leftFlipActive = 0.22;
    this.ctx.audio.playClick();
  }

  _flipRight() {
    if (this.locked) return;
    this.rightFlipActive = 0.22;
    this.ctx.audio.playClick();
  }

  onKeyDown(code) {
    if (code === 'Space') this._launchBall();
    if (code === 'ArrowLeft' || code === 'KeyA' || code === 'KeyZ') this._flipLeft();
    if (code === 'ArrowRight' || code === 'KeyD' || code === 'Slash') this._flipRight();
  }

  /**
   * Solid static line-segment collision for the angled pink inlane rails!
   * Prevents the ball from EVER passing through the pink rectangles and funnels it smoothly to the flippers.
   */
  _collideWallSegment(ax, az, bx, bz, halfThick = 0.16, bounce = 0.42) {
    const abx = bx - ax;
    const abz = bz - az;
    const abLenSq = abx * abx + abz * abz || 1;
    const apx = this.ballPos.x - ax;
    const apz = this.ballPos.y - az;
    const t = THREE.MathUtils.clamp((apx * abx + apz * abz) / abLenSq, 0, 1);
    const cx = ax + abx * t;
    const cz = az + abz * t;
    const dx = this.ballPos.x - cx;
    const dz = this.ballPos.y - cz;
    const dist = Math.hypot(dx, dz);
    const minDist = BALL_R + halfThick;

    if (dist < minDist) {
      let nx, nz;
      if (dist > 0.0001) {
        nx = dx / dist;
        nz = dz / dist;
      } else {
        // Fallback normal pointing upward into the playfield (-Z)
        const abLen = Math.sqrt(abLenSq);
        nx = -abz / abLen;
        nz = abx / abLen;
        if (nz > 0) {
          nx = -nx;
          nz = -nz;
        }
      }
      this.ballPos.x = cx + nx * (minDist + 0.015);
      this.ballPos.y = cz + nz * (minDist + 0.015);
      const dot = this.ballVel.x * nx + this.ballVel.y * nz;
      if (dot < 0) {
        this.ballVel.x -= (1 + bounce) * dot * nx;
        this.ballVel.y -= (1 + bounce) * dot * nz;
      }
      return true;
    }
    return false;
  }

  /**
   * Real line-segment swept collision for a pinball flipper!
   * Pushes ball cleanly off flipper blade & launches with tip-leverage spin.
   */
  _collideFlipper(ax, az, bx, bz, isActive) {
    const abx = bx - ax;
    const abz = bz - az;
    const abLenSq = abx * abx + abz * abz || 1;
    const apx = this.ballPos.x - ax;
    const apz = this.ballPos.y - az;
    const t = THREE.MathUtils.clamp((apx * abx + apz * abz) / abLenSq, 0, 1);
    const cx = ax + abx * t;
    const cz = az + abz * t;
    const dx = this.ballPos.x - cx;
    const dz = this.ballPos.y - cz;
    const dist = Math.hypot(dx, dz);
    const minDist = BALL_R + FLIPPER_THICK;

    if (dist < minDist && dist > 0.0001) {
      const nx = dx / dist;
      const nz = dz / dist;
      this.ballPos.x = cx + nx * (minDist + 0.02);
      this.ballPos.y = cz + nz * (minDist + 0.02);

      if (isActive) {
        // Strong upward tip-leveraged flipper launch!
        const power = 12.2 + t * 5.2;
        const aimNx = nx * 0.65;
        const aimNz = Math.min(-0.72, nz);
        const aL = Math.hypot(aimNx, aimNz) || 1;
        this.ballVel.set((aimNx / aL) * power, (aimNz / aL) * power);
        this.ctx.audio.playBoing();
        this.ctx.engine.shake(0.14, 0.1);
        this.ctx.fx.burstStars(new THREE.Vector3(cx, 0.45, cz), 10);
      } else {
        // Gentle roll/bounce along resting angled flipper toward center gap
        const dot = this.ballVel.x * nx + this.ballVel.y * nz;
        if (dot < 0) {
          this.ballVel.x -= 1.45 * dot * nx;
          this.ballVel.y -= 1.45 * dot * nz;
        }
      }
      return true;
    }
    return false;
  }

  onUpdate(dt) {
    const prevLeft = this.leftAngle;
    const prevRight = this.rightAngle;
    if (this.leftFlipActive > 0) this.leftFlipActive = Math.max(0, this.leftFlipActive - dt);
    if (this.rightFlipActive > 0) this.rightFlipActive = Math.max(0, this.rightFlipActive - dt);

    const leftHeld = this.leftFlipActive > 0 || this.isKeyDown('ArrowLeft') || this.isKeyDown('KeyA') || this.isKeyDown('KeyZ');
    const rightHeld = this.rightFlipActive > 0 || this.isKeyDown('ArrowRight') || this.isKeyDown('KeyD') || this.isKeyDown('Slash');

    const targetL = leftHeld ? 0.58 : -0.36;
    const targetR = rightHeld ? -0.58 : 0.36;
    this.leftAngle += (targetL - this.leftAngle) * Math.min(1, dt * 30);
    this.rightAngle += (targetR - this.rightAngle) * Math.min(1, dt * 30);
    this.leftFlipPivot.rotation.y = this.leftAngle;
    this.rightFlipPivot.rotation.y = this.rightAngle;

    const leftSwingingUp = this.leftFlipActive > 0.04 || this.leftAngle > prevLeft + 0.015;
    const rightSwingingUp = this.rightFlipActive > 0.04 || this.rightAngle < prevRight - 0.015;

    for (const b of this.bumpers) {
      if (b.flash > 0) b.flash = Math.max(0, b.flash - dt);
      b.mesh.scale.setScalar(1 + b.flash * 0.9);
      const p = 1 - Math.min(1, b.flash / 0.28);
      b.ring.material.opacity = b.flash > 0 ? (1 - p) * 0.9 : 0;
      b.ring.scale.setScalar(1 + p * 0.95);
    }

    for (const s of this.slingshots) {
      if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);
      s.mesh.scale.setScalar(1 + s.flash * 0.5);
      s.mesh.material.emissiveIntensity = 0.72 + s.flash * 2.4;
    }

    if (this.locked) return;

    if (!this.inShooter) {
      // Run 4 physics substeps so fast pinballs NEVER tunnel through pink guide rails or flippers!
      const SUBSTEPS = 4;
      const subDt = dt / SUBSTEPS;
      const lTipX = -1.75 + Math.cos(this.leftAngle) * FLIPPER_LEN;
      const lTipZ = 4.3 - Math.sin(this.leftAngle) * FLIPPER_LEN;
      const rTipX = 1.75 - Math.cos(this.rightAngle) * FLIPPER_LEN;
      const rTipZ = 4.3 + Math.sin(this.rightAngle) * FLIPPER_LEN;

      for (let step = 0; step < SUBSTEPS; step++) {
        // Slanted table downward gravity (+Z) + speed cap
        this.ballVel.y += 11.4 * subDt;
        const curSpd = this.ballVel.length();
        if (curSpd > 19.5) this.ballVel.multiplyScalar(19.5 / curSpd);
        this.ballPos.x += this.ballVel.x * subDt;
        this.ballPos.y += this.ballVel.y * subDt;

        // Side & top wall rebounds
        if (this.ballPos.x < -HALF_W + BALL_R) {
          this.ballPos.x = -HALF_W + BALL_R;
          this.ballVel.x = Math.abs(this.ballVel.x) * 0.88;
        } else if (this.ballPos.x > HALF_W - BALL_R) {
          this.ballPos.x = HALF_W - BALL_R;
          this.ballVel.x = -Math.abs(this.ballVel.x) * 0.88;
        }
        if (this.ballPos.y < -HALF_L + BALL_R) {
          this.ballPos.y = -HALF_L + BALL_R;
          this.ballVel.y = Math.abs(this.ballVel.y) * 0.88;
        }

        // Solid Pink Inlane Guide Rails!
        for (const seg of this.guideSegments) {
          this._collideWallSegment(seg.ax, seg.az, seg.bx, seg.bz, seg.halfThick, 0.35);
        }

        // Real line-segment swept Flipper Collisions!
        this._collideFlipper(-1.75, 4.3, lTipX, lTipZ, leftSwingingUp);
        this._collideFlipper(1.75, 4.3, rTipX, rTipZ, rightSwingingUp);

        // Triangular Slingshot Kickers!
        for (const s of this.slingshots) {
          const dx = this.ballPos.x - s.x;
          const dz = this.ballPos.y - s.z;
          const d = Math.hypot(dx, dz);
          if (d < s.r + BALL_R && d > 0.001) {
            const nx = dx / d;
            const nz = dz / d;
            this.ballPos.x = s.x + nx * (s.r + BALL_R + 0.03);
            this.ballPos.y = s.z + nz * (s.r + BALL_R + 0.03);
            this.ballVel.set(-s.side * 9.5 + nx * 3.5, -11.5);
            s.flash = 0.25;
            this.ctx.audio.playBoing();
            this.ctx.fx.burstStars(new THREE.Vector3(s.x, 0.55, s.z), 10);
            if (this._addScore(50, new THREE.Vector3(s.x, 0.7, s.z))) return;
          }
        }

        // Top A / B / C Bonus Rollover Lanes!
        for (const lane of this.rollovers) {
          if (!lane.lit && Math.hypot(this.ballPos.x - lane.x, this.ballPos.y - lane.z) < 0.78) {
            lane.lit = true;
            lane.mat.opacity = 0.95;
            this.ctx.audio.playHolidayChime();
            this.ctx.fx.burstStars(new THREE.Vector3(lane.x, 0.45, lane.z), 10);
            if (this._addScore(75, new THREE.Vector3(lane.x, 0.6, lane.z))) return;

            if (this.rollovers.every((r) => r.lit)) {
              this.ctx.fx.burstConfetti(new THREE.Vector3(0, 1.0, -4.3), [0x4ade80, 0xfacc15, 0x38bdf8], 24);
              this.ctx.hud.flashBanner('✨ A-B-C SUPER LANE BONUS +200!', 'success');
              this.rollovers.forEach((r) => {
                r.lit = false;
                r.mat.opacity = 0.32;
              });
              if (this._addScore(200, new THREE.Vector3(0, 1.2, -4.3))) return;
            }
          }
        }

        // Pop-bumper collisions with white-hot ring bursts!
        for (const b of this.bumpers) {
          const dx = this.ballPos.x - b.x;
          const dz = this.ballPos.y - b.z;
          const d = Math.hypot(dx, dz);
          if (d < b.r + BALL_R && d > 0.001) {
            const nx = dx / d;
            const nz = dz / d;
            this.ballPos.x = b.x + nx * (b.r + BALL_R + 0.03);
            this.ballPos.y = b.z + nz * (b.r + BALL_R + 0.03);
            this.ballVel.set(nx * 10.8, nz * 10.8);
            b.flash = 0.28;
            this.ctx.audio.playXylophone(b.idx + 1);
            this.ctx.engine.shake(0.14, 0.1);
            this.ctx.fx.burstStars(new THREE.Vector3(b.x, 0.7, b.z), 14);
            if (this._addScore(100, new THREE.Vector3(b.x, 0.8, b.z))) return;
          }
        }

        // Drain below flippers cleanly resets to shooter
        if (this.ballPos.y > HALF_L - 0.35) {
          this.ctx.audio.playWrong();
          this._teeUpBall();
          break;
        }
      }
    }

    // Update chrome ball + 5-sphere cyan speed trail
    this.ballMesh.position.set(this.ballPos.x, BALL_R, this.ballPos.y);
    this.ballHistory.unshift({ x: this.ballPos.x, z: this.ballPos.y });
    if (this.ballHistory.length > BALL_TRAIL_N * 2) this.ballHistory.pop();
    for (let i = 0; i < BALL_TRAIL_N; i++) {
      const tm = this.trailMeshes[i];
      const show = !this.inShooter && this.ballHistory.length > i * 2 + 1;
      tm.visible = show;
      if (show) {
        const pt = this.ballHistory[i * 2 + 1];
        tm.position.set(pt.x, BALL_R, pt.z);
        tm.scale.setScalar(Math.max(0.35, 0.92 - i * 0.14));
      }
    }
  }
}
