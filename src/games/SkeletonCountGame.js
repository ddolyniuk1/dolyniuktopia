import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

/**
 * Minigame 1: Skeleton Xylophone Count
 * Teaches: Counting 1–12 & number recognition.
 * Kid-friendly touch: Tapping any pumpkin counts it out loud with a xylophone note!
 */
export class SkeletonCountGame extends MiniGame {
  static meta = {
    id: 'skeleton-count',
    title: 'Skeleton Count',
    subtitle: 'Count the glowing pumpkins & tap the number!',
    category: 'math',
    skills: ['counting', 'number-recognition'],
    themes: ['halloween', 'skeletons'],
    icon: '💀',
    color: '#f97316',
    rounds: 5,
    sticker: {
      id: 'sticker-skeleton-dj',
      name: 'Xylophone Skeleton',
      emoji: '💀'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 6.8, 12.6),
      lookAt: new THREE.Vector3(0, 1.1, 0.2)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x1b1136,
      fogColor: 0x1b1136,
      moonColor: 0xfde047
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 8.5,
      topColor: 0x2b1e4a,
      rimColor: 0x581c87
    });
    this.group.add(stage);

    // Raised haunted stage riser so every pumpkin sits cleanly above front tablets
    const riser = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 1.65, 3.8),
      new THREE.MeshStandardMaterial({ color: 0x3b1f6e, roughness: 0.75 })
    );
    riser.position.set(0, 0.88, -1.8);
    riser.receiveShadow = true;
    this.group.add(riser);

    this.skeletons = [];
    for (const sx of [-5.4, 5.4]) {
      const sk = MeshFactory.createSkeleton({ scale: 1.0 });
      sk.position.set(sx, 1.25, -1.9);
      sk.lookAt(0, 1.5, 4);
      this.group.add(sk);
      this.skeletons.push(sk);
    }

    this.pumpkins = [];
    this.countedSet = new Set();
    this.danceBoost = 0;
  }

  onRoundStart(roundIndex, level) {
    this.pumpkins = [];
    this.countedSet = new Set();
    this.danceBoost = 0;

    const minCount = level === 1 ? 3 : level === 2 ? 6 : level === 3 ? 10 : 14;
    const maxCount = level === 1 ? 7 : level === 2 ? 13 : level === 3 ? 18 : 24;
    const target = minCount + Math.floor(Math.random() * (maxCount - minCount + 1));
    this.target = target;

    // Arrange glowing pumpkins in clean readable rows (up to 6 per row for bigger counts)
    const cols = target <= 5 ? target : target <= 12 ? Math.ceil(target / 2) : 6;
    const rows = Math.ceil(target / cols);
    const spacingX = target > 12 ? 1.28 : 1.65;
    const spacingZ = rows > 2 ? 1.1 : 1.5;
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      const inThisRow = Math.min(cols, target - idx);
      for (let c = 0; c < inThisRow; c++) {
        const pumpkin = MeshFactory.createPumpkin({ scale: target > 14 ? 0.7 : 0.92, glowing: true });
        const x = (c - (inThisRow - 1) / 2) * spacingX;
        const z = (r - (rows - 1) / 2) * spacingZ - 1.8;
        pumpkin.position.set(x, 1.72, z);
        this.roundGroup.add(pumpkin);

        const pIndex = idx;
        this.pumpkins.push({ mesh: pumpkin, baseY: 1.72, phase: pIndex * 0.6 });
        this.makeClickable(pumpkin, () => this._tapPumpkin(pIndex, pumpkin), { hoverScale: 1.15 });
        idx += 1;
      }
    }

    // Build 3-4 floating bone-number tablets cleanly in front foreground
    const optionCount = level === 1 ? 3 : 4;
    const options = new Set([target]);
    while (options.size < optionCount) {
      const delta = Math.floor(Math.random() * 5) - 2;
      const cand = Math.max(1, Math.min(30, target + (delta === 0 ? 3 : delta)));
      options.add(cand);
    }
    const choices = shuffle(Array.from(options));

    choices.forEach((num, i) => {
      const x = (i - (choices.length - 1) / 2) * 2.4;
      const tile = MeshFactory.createBlockTile(String(num), {
        width: 1.65,
        height: 1.25,
        depth: 0.36,
        color: 0xf97316,
        bg: '#271740',
        fg: '#fef3c7',
        border: '#fb923c',
        subtext: level === 1 ? '●'.repeat(Math.min(num, 6)) : ''
      });
      tile.position.set(x, 0.82, 2.95);
      this.roundGroup.add(tile);
      this.makeClickable(tile, () => this._checkAnswer(num, tile));
    });

    const promptText = `Count the glowing pumpkins! How many pumpkins do you see?`;
    this.ctx.hud.setPrompt({
      display: `🎃 How many pumpkins?`,
      spoken: roundIndex === 0 ? `${promptText} You can tap each pumpkin to count!` : promptText
    });

    this.ctx.hud.setChoices(
      choices.map((num) => ({
        label: String(num),
        sublabel: '🎃'.repeat(Math.min(num, 5)) + (num > 5 ? '…' : ''),
        color: '#ea580c',
        onClick: () => this._checkAnswer(num, null)
      }))
    );
  }

  _tapPumpkin(index, mesh) {
    this.countedSet.add(index);
    const countNow = this.countedSet.size;
    this.ctx.audio.playXylophone(countNow - 1);
    this.ctx.audio.speak(String(countNow), { interrupt: true, pitch: 1.2 });
    this.ctx.fx.burstStars(mesh.position.clone().add(new THREE.Vector3(0, 0.9, 0)), 6);
    this.ctx.engine.tween({
      duration: 0.35,
      onUpdate: (t) => {
        mesh.position.y = 1.72 + Math.sin(t * Math.PI) * 0.75;
      },
      onComplete: () => {
        mesh.position.y = 1.72;
      }
    });
  }

  _checkAnswer(num, tileMesh) {
    if (num === this.target) {
      this.danceBoost = 2.5;
      this.ctx.audio.playXylophone(7);
      this.winRound({
        spokenPraise: `Yes! ${this.target} glowing pumpkins!`,
        bannerText: `💀 ${this.target} Pumpkins! Skeleton Dance!`,
        burstPos: new THREE.Vector3(0, 2.4, 0),
        burstType: 'confetti'
      });
    } else {
      const hint =
        num < this.target
          ? `That is ${num}. Count carefully—there are more pumpkins!`
          : `That is ${num}. Try a smaller number!`;
      this.nudgeWrong({ hint, mesh: tileMesh });
    }
  }

  onUpdate(dt, elapsed) {
    if (this.danceBoost > 0) this.danceBoost = Math.max(0, this.danceBoost - dt);
    const speed = this.danceBoost > 0 ? 11 : 4.2;
    const amp = this.danceBoost > 0 ? 0.85 : 0.36;

    this.skeletons.forEach((sk, idx) => {
      const phase = elapsed * speed + idx * Math.PI;
      if (sk.userData.leftArm && sk.userData.rightArm) {
        sk.userData.leftArm.rotation.z = 0.55 + Math.sin(phase) * amp;
        sk.userData.rightArm.rotation.z = -0.55 - Math.sin(phase) * amp;
      }
      sk.position.y = 1.25 + (this.danceBoost > 0 ? Math.abs(Math.sin(phase)) * 0.45 : 0);
    });

    for (const p of this.pumpkins) {
      p.mesh.rotation.y = Math.sin(elapsed * 1.8 + p.phase) * 0.25;
    }
  }
}
