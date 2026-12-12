import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

const FIELD_W = 10.6;
const FIELD_L = 13.0;
const HALF_W = FIELD_W / 2;
const HALF_L = FIELD_L / 2;
const BALL_TRAIL_COUNT = 5;

/**
 * Mickey Mouse Clubhouse Island — Clubhouse Roadster Soccer!
 * Steer Mickey's red polka-dot Roadster around a sunny striped 3D turf stadium,
 * dodge Toodles the Goalie Bot, and rocket goals into the Clubhouse Goal Net!
 */
export class MickeyRoadsterSoccerGame extends MiniGame {
  static meta = {
    id: 'mickey-roadster-soccer',
    title: 'Clubhouse Roadster Soccer',
    subtitle: 'Drive the Clubhouse Roadster and rocket the glowing ball past Toodles Goalie!',
    category: 'action',
    skills: ['driving', 'aiming', 'physics', 'coordination'],
    themes: ['mickey', 'clubhouse'],
    icon: '⚽',
    color: '#dc2626',
    rounds: 5,
    sticker: {
      id: 'sticker-roadster-soccer',
      name: 'Clubhouse Soccer MVP',
      emoji: '⚽'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 13.5, 13.4),
      lookAt: new THREE.Vector3(0, 0.2, -0.5)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0369a1,
      skyHorizon: 0x7dd3fc,
      fogColor: 0x38bdf8,
      weather: 'bubbles'
    };
  }

  onSetup() {
    this.carPos = new THREE.Vector2(0, 4.6);
    this.carVel = new THREE.Vector2(0, 0);
    this.carYaw = Math.PI;
    this.ballPos = new THREE.Vector2(0, 1.5);
    this.ballVel = new THREE.Vector2(0, 0);
    this.goalieX = 0;
    this.pointerTarget = null;
    this.kickTurboTimer = 0;
    this.dribbleGrace = 0;
    this.cornerFlags = [];
    this.ballHistory = [];

    // Clubhouse Grass Pitch base + alternating two-tone mowed turf stripes!
    const pitch = new THREE.Mesh(
      new THREE.BoxGeometry(FIELD_W + 0.9, 0.4, FIELD_L + 0.9),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 })
    );
    pitch.position.y = -0.2;
    pitch.receiveShadow = true;
    this.group.add(pitch);

    const lightGrassMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 });
    const stripeCount = 6;
    const stripeL = FIELD_L / stripeCount;
    for (let i = 0; i < stripeCount; i += 2) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(FIELD_W, stripeL), lightGrassMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(0, 0.008, -HALF_L + stripeL * (i + 0.5));
      stripe.receiveShadow = true;
      this.group.add(stripe);
    }

    // White pitch markings: perimeter lines, halfway line, center circle, penalty box
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const addLine = (x, z, w, d) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.02, z);
      this.group.add(m);
    };
    addLine(0, 0, FIELD_W, 0.14);
    addLine(-HALF_W + 0.07, 0, 0.14, FIELD_L);
    addLine(HALF_W - 0.07, 0, 0.14, FIELD_L);
    addLine(0, -HALF_L + 0.07, FIELD_W, 0.14);
    addLine(0, HALF_L - 0.07, FIELD_W, 0.14);
    // Penalty box lines
    addLine(0, -HALF_L + 2.6, 5.6, 0.12);
    addLine(-2.8, -HALF_L + 1.3, 0.12, 2.6);
    addLine(2.8, -HALF_L + 1.3, 0.12, 2.6);

    const centerRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.54, 28), lineMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.02;
    this.group.add(centerRing);

    // 4 Stadium Corner Flags waving in the breeze
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const flagColors = [0xef4444, 0xfacc15, 0x3b82f6, 0xef4444];
    let fi = 0;
    for (const fx of [-HALF_W, HALF_W]) {
      for (const fz of [-HALF_L, HALF_L]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.25, 8), poleMat);
        pole.position.set(fx, 0.62, fz);
        const pennant = new THREE.Mesh(
          new THREE.PlaneGeometry(0.55, 0.32),
          new THREE.MeshBasicMaterial({ color: flagColors[fi++ % flagColors.length], side: THREE.DoubleSide })
        );
        pennant.position.set(0.28, 0.45, 0);
        pole.add(pennant);
        this.group.add(pole);
        this.cornerFlags.push(pennant);
      }
    }

    // Clubhouse Goal Frame + White Criss-Cross Goal Net behind (-HALF_L)
    const postMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25 });
    for (const gx of [-2.3, 2.3]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.85, 12), postMat);
      post.position.set(gx, 0.92, -HALF_L);
      this.group.add(post);

      const backSupport = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.85, 8), postMat);
      backSupport.position.set(gx, 0.92, -HALF_L - 1.1);
      this.group.add(backSupport);
    }
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 0.22), postMat);
    crossbar.position.set(0, 1.84, -HALF_L);
    this.group.add(crossbar);

    const netMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      wireframe: true
    });
    const backNet = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.8, 10, 5), netMat);
    backNet.position.set(0, 0.92, -HALF_L - 1.1);
    this.group.add(backNet);
    const roofNet = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.1, 10, 3), netMat);
    roofNet.rotation.x = Math.PI / 2;
    roofNet.position.set(0, 1.82, -HALF_L - 0.55);
    this.group.add(roofNet);

    // Roadster Car Mesh (Red with Yellow trim, Mickey ears, & twin turbo exhaust!)
    this.roadster = this._buildRoadster();
    this.group.add(this.roadster);

    // Toodles Goalie Bot
    this.goalie = MeshFactory.createToodles({ scale: 0.85 });
    this.goalie.position.set(0, 0.85, -HALF_L + 0.9);
    this.group.add(this.goalie);

    // Polka-Dot Soccer Ball + Speed Trail Orbs
    this.ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfde047, emissiveIntensity: 0.25, roughness: 0.3 })
    );
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
    for (const [dx, dy, dz] of [[0, 0.5, 0], [0.5, 0, 0], [-0.5, 0, 0], [0, 0, 0.5], [0, 0, -0.5]]) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), dotMat);
      d.position.set(dx, dy, dz);
      this.ballMesh.add(d);
    }
    this.group.add(this.ballMesh);

    const trailGeo = new THREE.SphereGeometry(0.32, 10, 8);
    trailGeo.userData.__shared = true;
    this.ballTrail = [];
    for (let i = 0; i < BALL_TRAIL_COUNT; i++) {
      const m = new THREE.Mesh(
        trailGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.4 * (1 - i / BALL_TRAIL_COUNT),
          depthWrite: false
        })
      );
      m.visible = false;
      this.group.add(m);
      this.ballTrail.push(m);
    }

    const groundHit = new THREE.Mesh(
      new THREE.PlaneGeometry(FIELD_W, FIELD_L),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    groundHit.rotation.x = -Math.PI / 2;
    groundHit.position.y = 0.04;
    this.group.add(groundHit);
    this.makeClickable(
      groundHit,
      (hit) => {
        if (!hit?.point) return;
        this.pointerTarget = { x: hit.point.x, z: hit.point.z };
      },
      { persistent: true, hoverScale: 1.0 }
    );
    this.makeClickable(this.ballMesh, () => this._dashKick(), { persistent: true, hoverScale: 1.08 });
  }

  _buildRoadster() {
    const g = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
    const yelMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 });
    const blkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.45, 1.75), redMat);
    body.position.y = 0.38;
    body.castShadow = true;
    g.add(body);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.3, 0.2), yelMat);
    grille.position.set(0, 0.36, 0.85);
    g.add(grille);

    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.28), yelMat);
    spoiler.position.set(0, 0.72, -0.78);
    g.add(spoiler);

    for (const ex of [-0.36, 0.36]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 14), blkMat);
      ear.rotation.x = Math.PI / 2;
      ear.position.set(ex, 0.85, -0.35);
      g.add(ear);
    }

    for (const [wx, wz] of [[-0.64, 0.56], [0.64, 0.56], [-0.64, -0.56], [0.64, -0.56]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 12), blkMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.24, wz);
      g.add(w);
    }

    // Twin yellow-orange Turbo Exhaust Flames on rear (-Z in local car frame)
    this.turboFlames = [];
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 });
    for (const fx of [-0.3, 0.3]) {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 8), flameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(fx, 0.3, -1.16);
      flame.visible = false;
      g.add(flame);
      this.turboFlames.push(flame);
    }
    return g;
  }

  onRoundStart(roundIndex, _level) {
    this.carPos.set(0, 4.6);
    this.carVel.set(0, 0);
    this.carYaw = Math.PI;
    this.ballPos.set((Math.random() - 0.5) * 2.5, 1.4);
    this.ballVel.set(0, 0);
    this.ballHistory = [];
    this.pointerTarget = null;
    this.kickTurboTimer = 0;

    this.ctx.hud.setPrompt({
      display: `⚽ Match ${roundIndex + 1}/5! Dribble & Rocket-Kick past Toodles Goalie! (WASD + Space)`,
      spoken: roundIndex === 0 ? 'Hot Dog Roadster Soccer! Drive into the ball and press Space for a Rocket Kick!' : `Kickoff match ${roundIndex + 1}! Score that goal!`
    });

    this.ctx.hud.setChoices([
      {
        label: '⬅️ Steer Left',
        color: '#2563eb',
        onClick: () => {
          this.carPos.x = Math.max(-HALF_W + 0.9, this.carPos.x - 1.6);
        }
      },
      {
        label: '⚽ Rocket Kick!',
        color: '#dc2626',
        onClick: () => this._dashKick()
      },
      {
        label: '➡️ Steer Right',
        color: '#2563eb',
        onClick: () => {
          this.carPos.x = Math.min(HALF_W - 0.9, this.carPos.x + 1.6);
        }
      }
    ]);
  }

  _dashKick() {
    if (this.locked) return;
    // Predict where Toodles Goalie will be ~0.48s ahead & rocket into the open corner!
    const goalieSpd = 1.6 + this.getLevel() * 0.45 + this.roundIndex * 0.25;
    const futureGoalieX = Math.sin((this.ctx.engine.elapsed + 0.48) * goalieSpd) * 1.95;
    const aimX = futureGoalieX >= 0 ? -1.65 : 1.65;
    const dx = aimX - this.ballPos.x;
    const dz = -HALF_L - 0.6 - this.ballPos.y;
    const L = Math.hypot(dx, dz) || 1;
    const ux = dx / L;
    const uz = dz / L;
    // Place Roadster cleanly behind the kick vector so dribble collision doesn't override the shot!
    this.carPos.set(
      THREE.MathUtils.clamp(this.ballPos.x - ux * 1.5, -HALF_W + 0.85, HALF_W - 0.85),
      THREE.MathUtils.clamp(this.ballPos.y - uz * 1.5, -HALF_L + 1.4, HALF_L - 0.85)
    );
    this.carYaw = Math.atan2(ux, uz);
    this.ballVel.set(ux * 17.5, uz * 17.5);
    this.kickTurboTimer = 0.45;
    this.dribbleGrace = 0.2;
    this.ctx.audio.playBoing();
    this.ctx.engine.shake(0.24, 0.18);
    this.ctx.fx.burstStars(new THREE.Vector3(this.ballPos.x, 0.7, this.ballPos.y), 16);
  }

  onKeyDown(code) {
    if (code === 'Space') this._dashKick();
  }

  onUpdate(dt, elapsed) {
    // Animate stadium corner flags gently waving
    this.cornerFlags.forEach((f, idx) => {
      f.rotation.y = Math.sin(elapsed * 5 + idx * 1.3) * 0.35;
    });

    if (this.locked) return;
    if (this.kickTurboTimer > 0) this.kickTurboTimer = Math.max(0, this.kickTurboTimer - dt);
    if (this.dribbleGrace > 0) this.dribbleGrace = Math.max(0, this.dribbleGrace - dt);

    // Patrolling Toodles Goalie Bot
    const goalieSpd = 1.6 + this.getLevel() * 0.45 + this.roundIndex * 0.25;
    this.goalieX = Math.sin(elapsed * goalieSpd) * 1.95;
    this.goalie.position.set(this.goalieX, 0.85 + Math.sin(elapsed * 4) * 0.08, -HALF_L + 0.95);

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
      this.pointerTarget = null;
      const L = Math.hypot(ix, iz) || 1;
      this.carVel.set((ix / L) * 9.8, (iz / L) * 9.8);
    } else if (this.pointerTarget) {
      const dx = this.pointerTarget.x - this.carPos.x;
      const dz = this.pointerTarget.z - this.carPos.y;
      const d = Math.hypot(dx, dz);
      if (d > 0.3) {
        this.carVel.set((dx / d) * 9.8, (dz / d) * 9.8);
      } else {
        this.carVel.multiplyScalar(0.8);
      }
    } else {
      this.carVel.multiplyScalar(Math.exp(-7 * dt));
    }

    this.carPos.x = THREE.MathUtils.clamp(this.carPos.x + this.carVel.x * dt, -HALF_W + 0.85, HALF_W - 0.85);
    this.carPos.y = THREE.MathUtils.clamp(this.carPos.y + this.carVel.y * dt, -HALF_L + 1.4, HALF_L - 0.85);
    if (this.carVel.lengthSq() > 0.25) {
      this.carYaw = Math.atan2(this.carVel.x, this.carVel.y);
    }
    this.roadster.position.set(this.carPos.x, 0, this.carPos.y);
    this.roadster.rotation.y = this.carYaw;

    // Twin Roadster Turbo Exhaust Flames when driving fast or kicking
    const showTurbo = this.carVel.lengthSq() > 16 || this.kickTurboTimer > 0;
    for (const fl of this.turboFlames) {
      fl.visible = showTurbo;
      if (showTurbo) {
        const sc = (this.kickTurboTimer > 0 ? 1.55 : 0.85) + Math.sin(elapsed * 32) * 0.25;
        fl.scale.set(1, sc, 1);
      }
    }

    // Car -> Ball dribble collision (skip briefly right after a Rocket Kick)
    const cdx = this.ballPos.x - this.carPos.x;
    const cdz = this.ballPos.y - this.carPos.y;
    const cdist = Math.hypot(cdx, cdz);
    if (this.dribbleGrace <= 0 && cdist < 1.38 && cdist > 0.001) {
      const nx = cdx / cdist;
      const nz = cdz / cdist;
      this.ballPos.x = this.carPos.x + nx * 1.42;
      this.ballPos.y = this.carPos.y + nz * 1.42;
      this.ballVel.x = nx * 10.5 + this.carVel.x * 0.45;
      this.ballVel.y = nz * 10.5 + this.carVel.y * 0.45;
      this.ctx.audio.playBoing();
      this.ctx.fx.burstStars(new THREE.Vector3(this.ballPos.x, 0.55, this.ballPos.y), 6);
    }

    // Ball integration & friction
    this.ballPos.x += this.ballVel.x * dt;
    this.ballPos.y += this.ballVel.y * dt;
    this.ballVel.multiplyScalar(Math.exp(-1.2 * dt));
    this.ballMesh.rotation.x -= this.ballVel.y * dt * 1.4;
    this.ballMesh.rotation.z -= this.ballVel.x * dt * 1.4;

    // Rocket Ball Glow Trail when moving fast!
    const ballSpeed = this.ballVel.length();
    this.ballHistory.unshift({ x: this.ballPos.x, z: this.ballPos.y });
    if (this.ballHistory.length > BALL_TRAIL_COUNT * 2) this.ballHistory.pop();
    for (let i = 0; i < BALL_TRAIL_COUNT; i++) {
      const tm = this.ballTrail[i];
      const show = ballSpeed > 6.0 && this.ballHistory.length > i * 2 + 1;
      tm.visible = show;
      if (show) {
        const pt = this.ballHistory[i * 2 + 1];
        tm.position.set(pt.x, 0.5, pt.z);
        const s = Math.max(0.3, 1.0 - i * 0.16);
        tm.scale.setScalar(s);
      }
    }

    // Goalie save check
    const gdx = this.ballPos.x - this.goalieX;
    const gdz = this.ballPos.y - (-HALF_L + 0.95);
    const gd = Math.hypot(gdx, gdz);
    if (gd < 1.15 && gd > 0.001) {
      this.ballPos.x = this.goalieX + (gdx / gd) * 1.2;
      this.ballPos.y = (-HALF_L + 0.95) + (gdz / gd) * 1.2;
      this.ballVel.x = (gdx / gd) * 7.5;
      this.ballVel.y = Math.abs(gdz / gd) * 8.5 + 3.5;
      this.ctx.audio.playMetalBend();
      this.ctx.engine.shake(0.2, 0.16);
      this.ctx.fx.burstStars(new THREE.Vector3(this.goalieX, 0.9, -HALF_L + 0.95), 10);
    }

    // Pitch wall bounces + Goal check!
    if (this.ballPos.x < -HALF_W + 0.58) {
      this.ballPos.x = -HALF_W + 0.58;
      this.ballVel.x = Math.abs(this.ballVel.x) * 0.85;
    } else if (this.ballPos.x > HALF_W - 0.58) {
      this.ballPos.x = HALF_W - 0.58;
      this.ballVel.x = -Math.abs(this.ballVel.x) * 0.85;
    }

    if (this.ballPos.y > HALF_L - 0.58) {
      this.ballPos.y = HALF_L - 0.58;
      this.ballVel.y = -Math.abs(this.ballVel.y) * 0.85;
    } else if (this.ballPos.y < -HALF_L + 0.35) {
      if (Math.abs(this.ballPos.x) < 2.2) {
        this.ctx.audio.playVictory();
        this.ctx.engine.shake(0.38, 0.26);
        this.winRound({
          spokenPraise: 'Hot dog! GOOOAL!',
          bannerText: '⚽ CLUBHOUSE GOOOAL!',
          burstPos: new THREE.Vector3(this.ballPos.x, 1.0, -HALF_L)
        });
        return;
      }
      this.ballPos.y = -HALF_L + 0.35;
      this.ballVel.y = Math.abs(this.ballVel.y) * 0.85;
    }

    this.ballMesh.position.set(this.ballPos.x, 0.56, this.ballPos.y);
  }
}
