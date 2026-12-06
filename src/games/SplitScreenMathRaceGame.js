import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

/**
 * Split-Screen Game 1: Police & Metalbender Math Chase
 * True dual-camera 3D split-screen!
 * Player 1 (Left): WASD drives the Blue Police Cruiser
 * Player 2 (Right): Arrow Keys drives the Crimson Cruiser
 */
export class SplitScreenMathRaceGame extends MiniGame {
  static meta = {
    id: 'split-math-race',
    title: 'Split-Screen Math Chase',
    subtitle: 'WASD vs Arrow Keys! Drive through the right math gate first!',
    category: 'math',
    splitScreen: true,
    skills: ['addition', 'subtraction', 'multiplication', 'mental-math'],
    themes: ['split-screen', 'police', 'avatar', 'metalbenders'],
    icon: '🏎️',
    color: '#2563eb',
    rounds: 5,
    sticker: {
      id: 'sticker-split-racer',
      name: 'Twin Turbo Math Racer',
      emoji: '🏎️'
    }
  };

  getEnvironmentTheme() {
    return {
      skyTop: 0x0f172a,
      fogColor: 0x0f172a,
      moonColor: 0x93c5fd
    };
  }

  onSetup(ctx) {
    this.leftCamera = new THREE.PerspectiveCamera(52, 1, 0.1, 140);
    this.rightCamera = new THREE.PerspectiveCamera(52, 1, 0.1, 140);

    // P1 track centered at x = -24, P2 track centered at x = +24
    this.tracks = [
      {
        id: 'p1',
        offsetX: -24,
        score: 0,
        car: null,
        pos: new THREE.Vector3(-24, 0.08, 2),
        velZ: 0,
        bounceTimer: 0
      },
      {
        id: 'p2',
        offsetX: 24,
        score: 0,
        car: null,
        pos: new THREE.Vector3(24, 0.08, 2),
        velZ: 0,
        bounceTimer: 0
      }
    ];

    this.tracks.forEach((tr, idx) => {
      // Highway road deck
      const road = new THREE.Mesh(
        new THREE.BoxGeometry(11.5, 0.3, 44),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 })
      );
      road.position.set(tr.offsetX, -0.1, -14);
      road.receiveShadow = true;
      this.group.add(road);

      // Glowing side curb rails
      const railColor = idx === 0 ? 0x3b82f6 : 0xef4444;
      const railMat = new THREE.MeshStandardMaterial({
        color: railColor,
        emissive: railColor,
        emissiveIntensity: 0.45
      });
      for (const sx of [-5.8, 5.8]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.65, 44), railMat);
        rail.position.set(tr.offsetX + sx, 0.3, -14);
        this.group.add(rail);
      }

      // Dashed lane dividers
      const dashMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      for (const lx of [-1.85, 1.85]) {
        for (let z = 6; z >= -32; z -= 4) {
          const dash = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 1.8), dashMat);
          dash.position.set(tr.offsetX + lx, 0.07, z);
          this.group.add(dash);
        }
      }

      // Build cruiser facing -Z (forward down track)
      const cruiser = MeshFactory.createPoliceCruiser({
        scale: 0.9,
        bodyColor: idx === 0 ? 0x1e3a8a : 0x991b1b
      });
      cruiser.rotation.y = Math.PI / 2;
      cruiser.position.copy(tr.pos);
      this.group.add(cruiser);
      tr.car = cruiser;
    });

    ctx.engine.setSplitScreen(this.leftCamera, this.rightCamera);
    ctx.hud.showSplitScreenOverlay({
      leftName: '🟦 P1 Cruiser',
      rightName: '🟥 P2 Cruiser',
      leftScore: '⭐ 0',
      rightScore: '⭐ 0',
      leftSub: 'Drive with W A S D',
      rightSub: 'Drive with Arrows'
    });
  }

  _buildMathChallenge(level) {
    if (level === 1) {
      const a = 2 + Math.floor(Math.random() * 5);
      const b = 1 + Math.floor(Math.random() * 5);
      return { text: `${a} + ${b} = ?`, spoken: `What is ${a} plus ${b}?`, answer: a + b };
    }
    if (level === 2) {
      if (Math.random() < 0.6) {
        const a = 4 + Math.floor(Math.random() * 9);
        const b = 3 + Math.floor(Math.random() * 8);
        return { text: `${a} + ${b} = ?`, spoken: `What is ${a} plus ${b}?`, answer: a + b };
      }
      const a = 9 + Math.floor(Math.random() * 8);
      const b = 2 + Math.floor(Math.random() * 6);
      return { text: `${a} − ${b} = ?`, spoken: `What is ${a} minus ${b}?`, answer: a - b };
    }
    if (level === 3) {
      const mode = Math.floor(Math.random() * 3);
      if (mode === 0) {
        const a = 5 + Math.floor(Math.random() * 8);
        const ans = 3 + Math.floor(Math.random() * 9);
        return {
          text: `${a} + ? = ${a + ans}`,
          spoken: `${a} plus what makes ${a + ans}?`,
          answer: ans
        };
      }
      if (mode === 1) {
        const a = 12 + Math.floor(Math.random() * 12);
        const b = 4 + Math.floor(Math.random() * 8);
        return { text: `${a} − ${b} = ?`, spoken: `What is ${a} minus ${b}?`, answer: a - b };
      }
      const a = 2 + Math.floor(Math.random() * 4);
      const b = 2 + Math.floor(Math.random() * 5);
      return { text: `${a} × ${b} = ?`, spoken: `What is ${a} times ${b}?`, answer: a * b };
    }
    // Level 4: Genius!
    const mode = Math.floor(Math.random() * 3);
    if (mode === 0) {
      const a = 3 + Math.floor(Math.random() * 6);
      const b = 3 + Math.floor(Math.random() * 7);
      return { text: `${a} × ${b} = ?`, spoken: `What is ${a} times ${b}?`, answer: a * b };
    }
    if (mode === 1) {
      const a = 14 + Math.floor(Math.random() * 15);
      const b = 7 + Math.floor(Math.random() * 12);
      return { text: `${a} + ${b} = ?`, spoken: `What is ${a} plus ${b}?`, answer: a + b };
    }
    const a = 4 + Math.floor(Math.random() * 6);
    const b = 3 + Math.floor(Math.random() * 6);
    const c = 2 + Math.floor(Math.random() * 5);
    return {
      text: `${a} + ${b} + ${c} = ?`,
      spoken: `What is ${a} plus ${b} plus ${c}?`,
      answer: a + b + c
    };
  }

  onRoundStart(_roundIndex, level) {
    const ch = this._buildMathChallenge(level);
    this.challenge = ch;

    // Reset both cars to start line
    this.tracks.forEach((tr) => {
      tr.pos.set(tr.offsetX, 0.08, 3);
      tr.velZ = 0;
      tr.bounceTimer = 0;
      tr.car.position.copy(tr.pos);
    });

    // Generate 3 highway gate choices
    const options = new Set([ch.answer]);
    while (options.size < 3) {
      const delta = Math.floor(Math.random() * 7) - 3;
      const cand = Math.max(1, ch.answer + (delta === 0 ? 2 : delta));
      options.add(cand);
    }
    const choices = shuffle(Array.from(options));
    const laneXs = [-3.5, 0, 3.5];

    this.gateSets = [];
    this.tracks.forEach((tr) => {
      const gates = [];
      choices.forEach((val, idx) => {
        const gx = tr.offsetX + laneXs[idx];
        const gz = -18;
        const gateGroup = new THREE.Group();
        gateGroup.position.set(gx, 0, gz);

        const pillarMat = new THREE.MeshStandardMaterial({
          color: 0x34d399,
          emissive: 0x10b981,
          emissiveIntensity: 0.4
        });
        for (const px of [-1.25, 1.25]) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 3.2, 10), pillarMat);
          p.position.set(px, 1.6, 0);
          gateGroup.add(p);
        }

        const sign = MeshFactory.createBlockTile(String(val), {
          width: 2.3,
          height: 1.5,
          depth: 0.35,
          color: 0x1d4ed8,
          bg: '#0f172a',
          fg: '#ffffff',
          border: '#fbbf24'
        });
        sign.position.set(0, 2.75, 0);
        gateGroup.add(sign);

        this.roundGroup.add(gateGroup);
        gates.push({ value: val, x: gx, z: gz, mesh: gateGroup });
      });
      this.gateSets.push({ track: tr, gates });
    });

    this.ctx.hud.setPrompt({
      display: `🏎️ Drive through: ${ch.text}`,
      spoken: ch.spoken
    });

    // Keep clickable HUD buttons hidden in split-screen so keyboard WASD vs Arrows shines,
    // OR provide no bottom buttons (pure driving!)
    this.ctx.hud.setChoices([]);
  }

  onUpdate(dt, elapsed) {
    // Player 1: WASD | Player 2: Arrow keys
    const controls = [
      {
        track: this.tracks[0],
        up: this.isKeyDown('KeyW'),
        down: this.isKeyDown('KeyS'),
        left: this.isKeyDown('KeyA'),
        right: this.isKeyDown('KeyD'),
        cam: this.leftCamera
      },
      {
        track: this.tracks[1],
        up: this.isKeyDown('ArrowUp'),
        down: this.isKeyDown('ArrowDown'),
        left: this.isKeyDown('ArrowLeft'),
        right: this.isKeyDown('ArrowRight'),
        cam: this.rightCamera
      }
    ];

    for (const ctrl of controls) {
      const tr = ctrl.track;
      if (tr.bounceTimer > 0) tr.bounceTimer = Math.max(0, tr.bounceTimer - dt);

      // Flash cruiser lights
      const redOn = Math.sin(elapsed * 12) > 0;
      if (tr.car.userData.redLight && tr.car.userData.blueLight) {
        tr.car.userData.redLight.emissiveIntensity = redOn ? 2.2 : 0.2;
        tr.car.userData.blueLight.emissiveIntensity = redOn ? 0.2 : 2.2;
      }

      if (!this.locked && tr.bounceTimer <= 0) {
        const moveX = (ctrl.right ? 1 : 0) - (ctrl.left ? 1 : 0);
        const moveZ = (ctrl.down ? 1 : 0) - (ctrl.up ? 1 : 0);
        tr.pos.x += moveX * 9.5 * dt;
        tr.pos.z += moveZ * 13.5 * dt;
        tr.pos.x = Math.max(tr.offsetX - 4.4, Math.min(tr.offsetX + 4.4, tr.pos.x));
        tr.pos.z = Math.max(-23, Math.min(6, tr.pos.z));
        tr.car.rotation.y = Math.PI / 2 - moveX * 0.22;
      }
      tr.car.position.copy(tr.pos);

      // Update split-screen follow camera smoothly behind each car
      const desiredCam = new THREE.Vector3(tr.pos.x, 4.4, tr.pos.z + 8.6);
      ctrl.cam.position.lerp(desiredCam, Math.min(1, dt * 8));
      ctrl.cam.lookAt(tr.pos.x, 1.5, tr.pos.z - 10);
    }

    // Check gate crossings
    if (!this.locked && this.gateSets) {
      for (const set of this.gateSets) {
        const tr = set.track;
        if (tr.bounceTimer > 0) continue;
        for (const gate of set.gates) {
          if (Math.abs(tr.pos.z - gate.z) < 1.35 && Math.abs(tr.pos.x - gate.x) < 1.5) {
            if (gate.value === this.challenge.answer) {
              tr.score += 1;
              this.ctx.audio.playSirenChirp();
              this.ctx.hud.updateSplitScreenOverlay({
                leftScore: `⭐ ${this.tracks[0].score}`,
                rightScore: `⭐ ${this.tracks[1].score}`
              });
              const winnerLabel = tr.id === 'p1' ? '🟦 Player 1' : '🟥 Player 2';
              const isFinal = this.roundIndex + 1 >= this.totalRounds;
              let praise = `${winnerLabel} got ${this.challenge.answer}!`;
              if (isFinal) {
                const s1 = this.tracks[0].score;
                const s2 = this.tracks[1].score;
                praise =
                  s1 > s2
                    ? `Player 1 wins ${s1} to ${s2}!`
                    : s2 > s1
                    ? `Player 2 wins ${s2} to ${s1}!`
                    : `It is a ${s1} to ${s2} tie!`;
              }
              this.winRound({
                spokenPraise: praise,
                bannerText: `🏎️ ${winnerLabel}: ${this.challenge.text.replace('?', String(this.challenge.answer))}`,
                burstPos: new THREE.Vector3(gate.x, 2.2, gate.z),
                burstType: 'stars'
              });
              return;
            } else {
              // Bounce back gently on wrong gate
              tr.bounceTimer = 0.65;
              tr.pos.z = gate.z + 4.2;
              this.nudgeWrong({
                hint: `Oops, ${gate.value} is wrong! Solve ${this.challenge.text}`,
                mesh: gate.mesh
              });
            }
          }
        }
      }
    }
  }
}
