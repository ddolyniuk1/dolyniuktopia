import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

const BRICK_COLORS = [0xec4899, 0x22d3ee, 0xfacc15, 0x4ade80];

/**
 * Retro Arcade Game 3: Brick Breaker Brainiac (Breakout / Arkanoid Learning Spin!)
 * Slide the neon paddle with A/D, Arrows, or mouse hover to bounce the glowing ball into
 * target math/word bricks—or click any brick / HUD button to fire a guided power shot!
 */
export class ArcadeBreakoutBricksGame extends MiniGame {
  static meta = {
    id: 'arcade-breakout-math',
    title: 'Brick Breaker Brainiac',
    subtitle: 'Bounce the retro ball to smash the brick matching the target rule!',
    category: 'both',
    skills: ['addition', 'subtraction', 'multiplication', 'spelling', 'sight-words'],
    themes: ['arcade', 'retro'],
    icon: '🧱',
    color: '#ec4899',
    rounds: 5,
    sticker: {
      id: 'sticker-arcade-breakout',
      name: 'Neon Brick Breaker',
      emoji: '⚡'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 11.2, 10.6),
      lookAt: new THREE.Vector3(0, 0.4, 0.2)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0c0324,
      skyHorizon: 0x581c87,
      fogColor: 0x2e1065,
      moonColor: 0xf472b6
    };
  }

  onSetup() {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(15.2, 0.35, 13.5),
      new THREE.MeshStandardMaterial({ color: 0x090420, roughness: 0.72 })
    );
    floor.position.y = -0.18;
    floor.receiveShadow = true;
    this.group.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0xec4899,
      emissiveIntensity: 0.35
    });
    for (const sx of [-7.35, 7.35]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.85, 13.5), wallMat);
      sideWall.position.set(sx, 0.42, 0);
      this.group.add(sideWall);
    }
    const topWall = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.85, 0.45), wallMat);
    topWall.position.set(0, 0.42, -6.5);
    this.group.add(topWall);

    // Sliding Neon Paddle
    this.paddle = new THREE.Mesh(
      new THREE.BoxGeometry(3.1, 0.45, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.5 })
    );
    this.paddleX = 0;
    this.paddle.position.set(0, 0.3, 5.1);
    this.group.add(this.paddle);

    // Glowing Arcade Ball
    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.75 })
    );
    this.group.add(this.ball);
  }

  _makePuzzle(roundIndex, level) {
    if (roundIndex === 2 || roundIndex === 4) {
      // Missing word / pattern word spin
      const pairs = [
        { clue: 'Opposite of HOT', ans: 'COLD', decoys: ['WARM', 'FAST', 'BLUE'] },
        { clue: 'Opposite of BIG', ans: 'SMALL', decoys: ['TALL', 'LOUD', 'DARK'] },
        { clue: 'What shines at NIGHT?', ans: 'MOON', decoys: ['FROG', 'TREE', 'SHOE'] },
        { clue: 'Animal that says MOO', ans: 'COW', decoys: ['CAT', 'BAT', 'PIG'] }
      ];
      const p = pairs[Math.floor(Math.random() * pairs.length)];
      return {
        display: `⚡ Brick Breaker: ${p.clue}! (Steer Paddle or Click Brick!)`,
        spoken: `Smash the brick for: ${p.clue}!`,
        answer: p.ans,
        options: shuffle([p.ans, ...p.decoys])
      };
    }

    const a = level === 1 ? 2 + Math.floor(Math.random() * 5) : 5 + Math.floor(Math.random() * 8);
    const b = level === 1 ? 1 + Math.floor(Math.random() * 4) : 2 + Math.floor(Math.random() * 6);
    const isMul = level >= 3 && roundIndex % 2 === 1;
    const isSub = level >= 2 && !isMul && roundIndex % 2 === 1;
    let displayEq, spokenEq, finalAns;
    if (isMul) {
      finalAns = a * b;
      displayEq = `${a} × ${b} = ?`;
      spokenEq = `Smash the brick equal to ${a} times ${b}!`;
    } else if (isSub) {
      const top = a + b;
      finalAns = a;
      displayEq = `${top} − ${b} = ?`;
      spokenEq = `Smash the brick equal to ${top} minus ${b}!`;
    } else {
      finalAns = a + b;
      displayEq = `${a} + ${b} = ?`;
      spokenEq = `Smash the brick equal to ${a} plus ${b}!`;
    }

    const opts = new Set([finalAns]);
    while (opts.size < 4) {
      const d = (Math.floor(Math.random() * 7) - 3) || 2;
      opts.add(Math.max(1, finalAns + d));
    }

    return {
      display: `⚡ Brick Breaker: ${displayEq} (A/D, Mouse, or Click Brick!)`,
      spoken: spokenEq,
      answer: String(finalAns),
      options: shuffle(Array.from(opts).map(String))
    };
  }

  onRoundStart(roundIndex, level) {
    this.puzzle = this._makePuzzle(roundIndex, level);
    this.paddleX = 0;
    this.paddle.position.x = 0;
    this._resetBallOnPaddle();
    this.brickCooldown = 0;

    // Top decorative bumper bricks + 4 large Target Bricks
    this.decorBricks = [];
    for (let i = -3; i <= 3; i++) {
      const dec = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.55, 0.65),
        new THREE.MeshStandardMaterial({
          color: BRICK_COLORS[Math.abs(i) % BRICK_COLORS.length],
          emissive: BRICK_COLORS[Math.abs(i) % BRICK_COLORS.length],
          emissiveIntensity: 0.22
        })
      );
      dec.position.set(i * 1.95, 0.35, -5.1);
      this.roundGroup.add(dec);
      this.decorBricks.push({ mesh: dec, x: i * 1.95, z: -5.1, alive: true });
    }

    this.targetBricks = [];
    const hudChoices = [];
    this.puzzle.options.forEach((opt, idx) => {
      const x = (idx - 1.5) * 3.35;
      const col = BRICK_COLORS[idx % BRICK_COLORS.length];
      const brick = MeshFactory.createBlockTile(opt, {
        width: 2.35,
        height: 1.05,
        depth: 0.55,
        color: col,
        bg: '#090420',
        fg: '#ffffff',
        border: '#fde047'
      });
      brick.position.set(x, 0.55, -2.5);
      brick.rotation.x = -0.35;
      this.roundGroup.add(brick);

      const obj = { mesh: brick, label: opt, x, z: -2.5, alive: true };
      this.targetBricks.push(obj);

      const aimAtBrick = () => {
        if (this.locked || !obj.alive) return;
        this.paddleX = THREE.MathUtils.clamp(obj.x, -5.2, 5.2);
        this.paddle.position.x = this.paddleX;
        this.ballPos.set(this.paddleX, 0.4, 4.35);
        const dx = obj.x - this.ballPos.x;
        const dz = obj.z - this.ballPos.z;
        const len = Math.hypot(dx, dz) || 1;
        this.ballVel.set((dx / len) * 16.0, 0, (dz / len) * 16.0);
        this.ballLaunched = true;
        this.ctx.audio.playLaserPew();
      };

      this.makeClickable(brick, aimAtBrick, { hoverScale: 1.09 });
      hudChoices.push({
        label: opt,
        color: `#${new THREE.Color(col).getHexString()}`,
        onClick: aimAtBrick
      });
    });

    this.ctx.hud.setPrompt({ display: this.puzzle.display, spoken: this.puzzle.spoken });
    this.ctx.hud.setChoices(hudChoices);
  }

  _resetBallOnPaddle() {
    this.ballLaunched = false;
    this.ballPos = new THREE.Vector3(this.paddleX, 0.4, 4.35);
    this.ballVel = new THREE.Vector3(3.6, 0, -9.0);
    this.ball.position.copy(this.ballPos);
  }

  onKeyDown(code, ev) {
    if (code === 'Space' && !this.ballLaunched && !this.locked) {
      if (ev) ev.preventDefault();
      this.ballLaunched = true;
      this.ctx.audio.playHop();
    }
  }

  onUpdate(dt) {
    if (this.brickCooldown > 0) this.brickCooldown = Math.max(0, this.brickCooldown - dt);

    const left = this.isKeyDown('KeyA') || this.isKeyDown('ArrowLeft');
    const right = this.isKeyDown('KeyD') || this.isKeyDown('ArrowRight');
    const move = (right ? 1 : 0) - (left ? 1 : 0);

    if (move !== 0) {
      this.paddleX = THREE.MathUtils.clamp(this.paddleX + move * 11.0 * dt, -5.2, 5.2);
    } else if (Math.abs(this.ctx.engine.pointer.x) <= 1 && this.ballLaunched) {
      // Gentle pointer assist when moving mouse across arena
      const targetX = THREE.MathUtils.clamp(this.ctx.engine.pointer.x * 6.5, -5.2, 5.2);
      this.paddleX = THREE.MathUtils.lerp(this.paddleX, targetX, Math.min(1, dt * 8));
    }
    this.paddle.position.x = this.paddleX;

    if (!this.ballLaunched) {
      this.ballPos.set(this.paddleX, 0.4, 4.35);
      this.ball.position.copy(this.ballPos);
      return;
    }

    this.ballPos.x += this.ballVel.x * dt;
    this.ballPos.z += this.ballVel.z * dt;

    // Side & top wall bounces
    if (this.ballPos.x < -6.8) {
      this.ballPos.x = -6.8;
      this.ballVel.x = Math.abs(this.ballVel.x);
      this.ctx.audio.playClick();
    } else if (this.ballPos.x > 6.8) {
      this.ballPos.x = 6.8;
      this.ballVel.x = -Math.abs(this.ballVel.x);
      this.ctx.audio.playClick();
    }
    if (this.ballPos.z < -6.0) {
      this.ballPos.z = -6.0;
      this.ballVel.z = Math.abs(this.ballVel.z);
      this.ctx.audio.playClick();
    }

    // Paddle bounce
    if (this.ballVel.z > 0 && this.ballPos.z >= 4.45 && this.ballPos.z <= 5.35) {
      if (Math.abs(this.ballPos.x - this.paddleX) <= 1.85) {
        const offset = (this.ballPos.x - this.paddleX) / 1.85;
        this.ballVel.x = offset * 8.5;
        this.ballVel.z = -Math.max(7.5, Math.abs(this.ballVel.z));
        this.ballPos.z = 4.42;
        this.ctx.audio.playHop();
      }
    }

    // Missed bottom -> gentle reset on paddle
    if (this.ballPos.z > 6.6) {
      this._resetBallOnPaddle();
      return;
    }

    // Decorative top bricks shatter cleanly
    for (const db of this.decorBricks) {
      if (!db.alive) continue;
      if (Math.abs(this.ballPos.x - db.x) < 1.1 && Math.abs(this.ballPos.z - db.z) < 0.65) {
        db.alive = false;
        db.mesh.visible = false;
        this.ballVel.z = -this.ballVel.z;
        this.ctx.audio.playXylophone(Math.abs(Math.round(db.x)));
        this.ctx.fx.burstStars(new THREE.Vector3(db.x, 0.5, db.z), 6);
        break;
      }
    }

    // Target answer bricks
    for (const tb of this.targetBricks) {
      if (!tb.alive) continue;
      if (Math.abs(this.ballPos.x - tb.x) < 1.35 && Math.abs(this.ballPos.z - tb.z) < 0.85) {
        this.ballVel.z = Math.abs(this.ballVel.z);
        if (tb.label === this.puzzle.answer) {
          tb.alive = false;
          tb.mesh.visible = false;
          this.winRound({
            spokenPraise: `Brick smashed! ${this.puzzle.answer}!`,
            bannerText: `⚡ ${this.puzzle.answer}!`,
            burstPos: tb.mesh.position.clone()
          });
        } else if (this.brickCooldown <= 0) {
          this.brickCooldown = 0.8;
          this.nudgeWrong({ hint: `Not ${tb.label}! Aim for the right answer!`, mesh: tb.mesh });
        }
        break;
      }
    }

    this.ball.position.copy(this.ballPos);
  }
}
