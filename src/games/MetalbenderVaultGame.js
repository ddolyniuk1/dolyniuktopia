import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

/**
 * Minigame 2: Metalbender Police Vault
 * Teaches: Visual Addition (combining metal bolt stacks / plates to unlock Chief Beifong's Vault).
 */
export class MetalbenderVaultGame extends MiniGame {
  static meta = {
    id: 'metalbender-vault',
    title: 'Metalbender Vault',
    subtitle: 'Bend the right metal plates to open the Police Vault!',
    category: 'math',
    skills: ['addition', 'number-bonds'],
    themes: ['avatar', 'metalbenders', 'police'],
    icon: '⚙️',
    color: '#10b981',
    rounds: 5,
    sticker: {
      id: 'sticker-metal-chief',
      name: 'Chief Metalbender',
      emoji: '🛡️'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.0, 12.2),
      lookAt: new THREE.Vector3(0, 1.8, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0f172a,
      fogColor: 0x0f172a,
      moonColor: 0x6ee7b7
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 8.8,
      topColor: 0x1e293b,
      rimColor: 0x334155
    });
    this.group.add(stage);

    // Republic City Police Vault Frame
    const vaultMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x1e293b,
      emissiveIntensity: 0.32,
      metalness: 0.72,
      roughness: 0.28
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.65
    });

    const arch = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.1, 0.7), vaultMat);
    arch.position.set(0, 2.05, -2.5);
    arch.castShadow = true;
    this.group.add(arch);

    this.vaultDoor = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 0.85, 24), vaultMat);
    this.vaultDoor.rotation.x = Math.PI / 2;
    this.vaultDoor.position.set(0, 2.1, -2.35);
    this.group.add(this.vaultDoor);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.12, 10, 32), trimMat);
    ring.position.set(0, 2.1, -1.92);
    this.group.add(ring);

    this.badges = [];
    for (const bx of [-3.9, 3.9]) {
      const b = MeshFactory.createPoliceBadge({ scale: 0.95 });
      b.position.set(bx, 2.5, -2.1);
      this.group.add(b);
      this.badges.push(b);
    }
  }

  onRoundStart(_roundIndex, level) {
    this.vaultDoor.rotation.y = 0;

    // Generate A + B = Sum scaled by difficulty (1..4)
    const minVal = level === 1 ? 1 : level === 2 ? 3 : level === 3 ? 6 : 10;
    const maxVal = level === 1 ? 4 : level === 2 ? 9 : level === 3 ? 14 : 22;
    const a = minVal + Math.floor(Math.random() * (maxVal - minVal + 1));
    const b = minVal + Math.floor(Math.random() * (maxVal - minVal + 1));
    const sum = a + b;
    this.targetSum = sum;
    this.a = a;
    this.b = b;

    // Left stack & Right stack visual metal plates on the vault
    const leftPlate = MeshFactory.createMetalPlate(String(a), {
      width: 1.65,
      height: 1.45,
      dotCount: level <= 2 && a <= 8 ? a : 0
    });
    leftPlate.position.set(-2.2, 2.75, -1.85);
    this.roundGroup.add(leftPlate);

    const plusTile = MeshFactory.createBlockTile('+', {
      width: 0.85,
      height: 0.85,
      depth: 0.25,
      color: 0x059669,
      bg: '#064e3b',
      fg: '#34d399',
      border: '#6ee7b7'
    });
    plusTile.position.set(-1.05, 2.75, -1.8);
    this.roundGroup.add(plusTile);

    const rightPlate = MeshFactory.createMetalPlate(String(b), {
      width: 1.65,
      height: 1.45,
      dotCount: level <= 2 && b <= 8 ? b : 0
    });
    rightPlate.position.set(0.1, 2.75, -1.85);
    this.roundGroup.add(rightPlate);

    const eqTile = MeshFactory.createBlockTile('= ?', {
      width: 1.1,
      height: 0.95,
      depth: 0.25,
      color: 0xf59e0b,
      bg: '#1e293b',
      fg: '#fde047',
      border: '#fbbf24'
    });
    eqTile.position.set(1.6, 2.75, -1.8);
    this.roundGroup.add(eqTile);

    // Floating bendable answer steel plates cleanly below
    const optionCount = level === 1 ? 3 : 4;
    const options = new Set([sum]);
    while (options.size < optionCount) {
      const offset = Math.floor(Math.random() * 5) - 2;
      const cand = Math.max(2, sum + (offset === 0 ? 2 : offset));
      options.add(cand);
    }
    const choices = shuffle(Array.from(options));
    this.floatingPlates = [];

    choices.forEach((val, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.4;
      const plate = MeshFactory.createMetalPlate(String(val), {
        width: 1.65,
        height: 1.22,
        dotCount: level === 1 && val <= 8 ? val : 0
      });
      plate.position.set(x, 0.82, 2.9);
      this.roundGroup.add(plate);
      this.floatingPlates.push({ mesh: plate, phase: idx * 0.9 });
      this.makeClickable(plate, () => this._bendPlate(val, plate));
    });

    this.ctx.hud.setPrompt({
      display: `⚙️ ${a} + ${b} = ?`,
      spoken: `Metalbend the vault! What is ${a} plus ${b}?`
    });

    this.ctx.hud.setChoices(
      choices.map((val) => ({
        label: String(val),
        sublabel: '⚙️ Metal Plate',
        color: '#059669',
        onClick: () => this._bendPlate(val, null)
      }))
    );
  }

  _bendPlate(val, plateMesh) {
    if (val === this.targetSum) {
      this.ctx.audio.playMetalBend();
      if (plateMesh) {
        this.ctx.engine.tween({
          duration: 0.45,
          onUpdate: (t) => {
            plateMesh.position.lerp(new THREE.Vector3(2.5, 2.2, -1.4), t * 0.25);
            plateMesh.rotation.z = t * Math.PI * 2;
          }
        });
      }
      this.winRound({
        spokenPraise: `Metalbent! ${this.a} plus ${this.b} equals ${this.targetSum}!`,
        bannerText: `⚙️ ${this.a} + ${this.b} = ${this.targetSum}! Vault Unlocked!`,
        burstPos: new THREE.Vector3(0, 2.2, -1.2),
        burstType: 'metal'
      });
    } else {
      const hint = `Count both plates together! ${this.a} plus ${this.b}. Try another metal plate!`;
      this.nudgeWrong({ hint, mesh: plateMesh });
    }
  }

  onUpdate(_dt, elapsed) {
    for (const b of this.badges || []) {
      b.rotation.y = Math.sin(elapsed * 1.4) * 0.35;
    }
    for (const item of this.floatingPlates || []) {
      item.mesh.position.y = 0.82 + Math.sin(elapsed * 2.4 + item.phase) * 0.08;
    }
  }
}
