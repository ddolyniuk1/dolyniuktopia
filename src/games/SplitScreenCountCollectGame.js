import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

/**
 * Split-Screen Game 2: Avatar Count & Collect Arena
 * True dual-camera 3D split-screen!
 * Player 1 (Left): WASD moves Sky Bison Buddy
 * Player 2 (Right): Arrow Keys moves Snowman / Pumpkin Buddy
 * Teaches: Exact counting up to 20, skip-counting, and additive sum collection!
 */
export class SplitScreenCountCollectGame extends MiniGame {
  static meta = {
    id: 'split-count-collect',
    title: 'Split-Screen Count Arena',
    subtitle: 'WASD vs Arrows! Roam the 3D arena to collect the exact target!',
    category: 'math',
    splitScreen: true,
    skills: ['counting', 'counting-to-20', 'number-sense', 'addition'],
    themes: ['split-screen', 'avatar', 'christmas', 'halloween'],
    icon: '🦬',
    color: '#10b981',
    rounds: 5,
    sticker: {
      id: 'sticker-split-arena',
      name: 'Twin Element Collectors',
      emoji: '🦬'
    }
  };

  getEnvironmentTheme() {
    return {
      skyTop: 0x16243d,
      fogColor: 0x16243d,
      moonColor: 0x6ee7b7
    };
  }

  onSetup(ctx) {
    this.leftCamera = new THREE.PerspectiveCamera(50, 1, 0.1, 140);
    this.rightCamera = new THREE.PerspectiveCamera(50, 1, 0.1, 140);

    this.players = [
      {
        id: 'p1',
        offsetX: -24,
        score: 0,
        collected: 0,
        pos: new THREE.Vector3(-24, 0.2, 5),
        avatar: null,
        items: [],
        portal: null,
        resetPad: null
      },
      {
        id: 'p2',
        offsetX: 24,
        score: 0,
        collected: 0,
        pos: new THREE.Vector3(24, 0.2, 5),
        avatar: null,
        items: [],
        portal: null,
        resetPad: null
      }
    ];

    this.players.forEach((p, idx) => {
      // Arena floor
      const floor = MeshFactory.createStagePlatform({
        radius: 10.5,
        topColor: idx === 0 ? 0x1e3a5f : 0x3b1f4b,
        rimColor: idx === 0 ? 0x0ea5e9 : 0xec4899
      });
      floor.position.set(p.offsetX, 0, 0);
      this.group.add(floor);

      // Avatar character
      const avatar =
        idx === 0
          ? MeshFactory.createSkyBisonBuddy({ scale: 0.68 })
          : MeshFactory.createSnowman({ scale: 0.78 });
      avatar.position.copy(p.pos);
      this.group.add(avatar);
      p.avatar = avatar;

      // Green Goal Portal at back-center of arena
      const portal = new THREE.Group();
      portal.position.set(p.offsetX, 0.12, -7.2);
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.5, 0.2, 24),
        new THREE.MeshStandardMaterial({
          color: 0x22c55e,
          emissive: 0x16a34a,
          emissiveIntensity: 0.7
        })
      );
      portal.add(pad);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.3, 0.14, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0x86efac })
      );
      ring.position.y = 1.45;
      portal.add(ring);
      this.group.add(portal);
      p.portal = portal;

      // Red Drop-1 Pad in back-left corner in case player grabs too many
      const resetPad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.0, 1.0, 0.18, 16),
        new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xdc2626,
          emissiveIntensity: 0.4
        })
      );
      resetPad.position.set(p.offsetX - 6.2, 0.12, -6.2);
      this.group.add(resetPad);
      p.resetPad = resetPad;
      p.resetCooldown = 0;
    });

    ctx.engine.setSplitScreen(this.leftCamera, this.rightCamera);
    ctx.hud.showSplitScreenOverlay({
      leftName: '🦬 P1 Bison',
      rightName: '⛄ P2 Snowman',
      leftScore: '⭐ 0',
      rightScore: '⭐ 0',
      leftSub: 'Count: 0',
      rightSub: 'Count: 0'
    });
  }

  onRoundStart(roundIndex, level) {
    // Alternate between Exact Count Collect (pumpkins/cabbages) and Additive Value Tokens!
    const isSumMode = roundIndex % 2 === 1 && level >= 2;
    this.isSumMode = isSumMode;

    let targetValue;
    if (isSumMode) {
      targetValue = level === 2 ? 7 + Math.floor(Math.random() * 6) : 11 + Math.floor(Math.random() * 9);
    } else {
      const minC = level === 1 ? 3 : level === 2 ? 6 : level === 3 ? 9 : 12;
      const maxC = level === 1 ? 6 : level === 2 ? 11 : level === 3 ? 15 : 18;
      targetValue = minC + Math.floor(Math.random() * (maxC - minC + 1));
    }
    this.targetValue = targetValue;

    const totalItems = isSumMode ? 8 : targetValue + 4;
    const itemOffsets = [];
    for (let i = 0; i < totalItems; i++) {
      const angle = (i / totalItems) * Math.PI * 2 + 0.3;
      const rad = 2.8 + (i % 3) * 2.2;
      const val = isSumMode ? 1 + (i % (level >= 3 ? 6 : 4)) : 1;
      itemOffsets.push({
        dx: Math.cos(angle) * rad,
        dz: Math.sin(angle) * rad * 0.75 + 0.5,
        val
      });
    }

    this.players.forEach((p, pIdx) => {
      p.collected = 0;
      p.pos.set(p.offsetX, 0.2, 5.5);
      p.avatar.position.copy(p.pos);
      p.items = [];

      itemOffsets.forEach((spec, idx) => {
        let model;
        if (isSumMode) {
          model = MeshFactory.createBlockTile(`+${spec.val}`, {
            width: 1.05,
            height: 1.05,
            depth: 0.35,
            color: 0xf59e0b,
            bg: '#451a03',
            fg: '#fef08a',
            border: '#fde047'
          });
        } else {
          model =
            (pIdx + idx) % 2 === 0
              ? MeshFactory.createPumpkin({ scale: 0.75 })
              : MeshFactory.createCabbage({ scale: 0.78 });
        }
        model.position.set(p.offsetX + spec.dx, 0.55, spec.dz);
        this.roundGroup.add(model);
        p.items.push({ mesh: model, val: spec.val, grabbed: false, phase: idx * 0.6 });
      });
    });

    this._syncSubs();

    const promptDisplay = isSumMode
      ? `🦬 Collect number blocks adding up to ${targetValue}, then enter the Green Portal!`
      : `🦬 Collect EXACTLY ${targetValue} treats, then enter the Green Portal!`;
    const promptSpoken = isSumMode
      ? `Collect number blocks that add up to ${targetValue}, then step into the green portal!`
      : `Collect exactly ${targetValue} treats, then step into the green portal!`;

    this.ctx.hud.setPrompt({ display: promptDisplay, spoken: promptSpoken });
    this.ctx.hud.setChoices([]);
  }

  _syncSubs() {
    const unit = this.isSumMode ? 'Sum' : 'Count';
    this.ctx.hud.updateSplitScreenOverlay({
      leftScore: `⭐ ${this.players[0].score}`,
      rightScore: `⭐ ${this.players[1].score}`,
      leftSub: `${unit}: ${this.players[0].collected} / ${this.targetValue}`,
      rightSub: `${unit}: ${this.players[1].collected} / ${this.targetValue}`
    });
  }

  onUpdate(dt, elapsed) {
    const inputs = [
      {
        p: this.players[0],
        up: this.isKeyDown('KeyW'),
        down: this.isKeyDown('KeyS'),
        left: this.isKeyDown('KeyA'),
        right: this.isKeyDown('KeyD'),
        cam: this.leftCamera
      },
      {
        p: this.players[1],
        up: this.isKeyDown('ArrowUp'),
        down: this.isKeyDown('ArrowDown'),
        left: this.isKeyDown('ArrowLeft'),
        right: this.isKeyDown('ArrowRight'),
        cam: this.rightCamera
      }
    ];

    for (const inp of inputs) {
      const p = inp.p;
      if (p.resetCooldown > 0) p.resetCooldown = Math.max(0, p.resetCooldown - dt);

      const mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      const mz = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
      if (!this.locked && (mx !== 0 || mz !== 0)) {
        const len = Math.hypot(mx, mz);
        p.pos.x += (mx / len) * 7.8 * dt;
        p.pos.z += (mz / len) * 7.8 * dt;

        // Clamp within arena circle
        const relX = p.pos.x - p.offsetX;
        const dist = Math.hypot(relX, p.pos.z);
        if (dist > 8.8) {
          p.pos.x = p.offsetX + (relX / dist) * 8.8;
          p.pos.z = (p.pos.z / dist) * 8.8;
        }
        p.avatar.rotation.y = Math.atan2(mx, mz) - (p.id === 'p1' ? Math.PI / 2 : 0);
      }
      p.avatar.position.copy(p.pos);

      // Smooth follow cam
      const desired = new THREE.Vector3(p.pos.x, 7.2, p.pos.z + 10.5);
      inp.cam.position.lerp(desired, Math.min(1, dt * 7));
      inp.cam.lookAt(p.pos.x, 0.8, p.pos.z - 2.0);

      // Animate ungrabbed items & check pickup
      for (const item of p.items) {
        if (item.grabbed) continue;
        item.mesh.position.y = 0.55 + Math.sin(elapsed * 2.5 + item.phase) * 0.14;
        item.mesh.rotation.y = elapsed * 1.1;

        if (!this.locked && Math.hypot(p.pos.x - item.mesh.position.x, p.pos.z - item.mesh.position.z) < 1.35) {
          item.grabbed = true;
          item.mesh.visible = false;
          p.collected += item.val;
          this.ctx.audio.playXylophone(Math.min(7, p.collected - 1));
          this.ctx.fx.burstStars(item.mesh.position.clone(), 6);
          this._syncSubs();

          if (p.collected === this.targetValue) {
            this.ctx.audio.speak(`${p.id === 'p1' ? 'Player 1' : 'Player 2'} reached ${this.targetValue}! Enter the green portal!`, {
              interrupt: true
            });
          } else if (p.collected > this.targetValue) {
            this.ctx.audio.speak(`Too high! Step on the red pad to drop back!`, { interrupt: true });
          }
        }
      }

      // Red pad drops 1 or resets if over
      if (
        !this.locked &&
        p.resetCooldown <= 0 &&
        p.collected > 0 &&
        Math.hypot(p.pos.x - p.resetPad.position.x, p.pos.z - p.resetPad.position.z) < 1.45
      ) {
        p.resetCooldown = 0.7;
        p.collected = 0;
        p.items.forEach((it) => {
          it.grabbed = false;
          it.mesh.visible = true;
        });
        this.ctx.audio.playWrong();
        this._syncSubs();
      }

      // Check Green Portal win
      if (
        !this.locked &&
        Math.hypot(p.pos.x - p.portal.position.x, p.pos.z - p.portal.position.z) < 1.65
      ) {
        if (p.collected === this.targetValue) {
          p.score += 1;
          this._syncSubs();
          const label = p.id === 'p1' ? '🟦 Player 1' : '🟥 Player 2';
          this.winRound({
            spokenPraise: `${label} got exactly ${this.targetValue}!`,
            bannerText: `🦬 ${label} Collected ${this.targetValue}!`,
            burstPos: p.portal.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
            burstType: 'confetti'
          });
          return;
        }
      }
    }
  }
}
