import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

/**
 * Minigame 17: Skip-Count Stone Bridge
 * Teaches: Number-line sequencing, counting backwards, and skip-counting by 2s, 3s, 4s, 5s, and 10s!
 */
export class SkipCountRocketGame extends MiniGame {
  static meta = {
    id: 'skip-count-bridge',
    title: 'Skip-Count Bridge',
    subtitle: 'Fill the missing stone to skip-count across the canyon!',
    category: 'math',
    skills: ['skip-counting', 'number-sequences', 'counting-to-50'],
    themes: ['avatar', 'halloween'],
    icon: '🌉',
    color: '#8b5cf6',
    rounds: 5,
    sticker: {
      id: 'sticker-skip-bridge',
      name: 'Sky Bridge Skipper',
      emoji: '🌉'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.6, 12.6),
      lookAt: new THREE.Vector3(0, 1.5, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x1e1640,
      fogColor: 0x1e1640,
      moonColor: 0xddd6fe
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.2,
      topColor: 0x2a1f52,
      rimColor: 0x6d28d9
    });
    this.group.add(stage);

    this.bison = MeshFactory.createSkyBisonBuddy({ scale: 0.72 });
    this.bison.position.set(-5.2, 2.5, -1.6);
    this.group.add(this.bison);
  }

  _makeSequence(level) {
    let step = 1;
    let start = 1;
    if (level === 1) {
      step = Math.random() < 0.65 ? 1 : 2;
      start = step === 1 ? 5 + Math.floor(Math.random() * 10) : 2 * (1 + Math.floor(Math.random() * 4));
    } else if (level === 2) {
      step = Math.random() < 0.5 ? 2 : 5;
      start = step === 2 ? 2 * (1 + Math.floor(Math.random() * 6)) : 5 * (1 + Math.floor(Math.random() * 4));
    } else if (level === 3) {
      const steps = [2, 3, 5, 10, -2];
      step = steps[Math.floor(Math.random() * steps.length)];
      start =
        step < 0
          ? 14 + Math.floor(Math.random() * 8)
          : step === 10
          ? 10 * (1 + Math.floor(Math.random() * 4))
          : step * (1 + Math.floor(Math.random() * 4));
    } else {
      const steps = [3, 4, 5, 6, 10, -5];
      step = steps[Math.floor(Math.random() * steps.length)];
      start =
        step < 0
          ? 25 + 5 * Math.floor(Math.random() * 4)
          : step * (1 + Math.floor(Math.random() * 5));
    }

    const seq = Array.from({ length: 5 }, (_, i) => start + i * step);
    const missingIdx = 1 + Math.floor(Math.random() * 3); // index 1, 2, or 3
    return { seq, missingIdx, step, answer: seq[missingIdx] };
  }

  onRoundStart(_roundIndex, level) {
    const data = this._makeSequence(level);
    this.data = data;
    this.bison.position.set(-5.4, 3.25, -1.9);

    // 5 elevated floating stone bridge pillars across the upper sky
    data.seq.forEach((val, idx) => {
      const isMissing = idx === data.missingIdx;
      const x = (idx - 2) * 2.15;

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.88, 2.2, 14),
        new THREE.MeshStandardMaterial({
          color: isMissing ? 0xf59e0b : 0x475569,
          emissive: isMissing ? 0xd97706 : 0x000000,
          emissiveIntensity: isMissing ? 0.35 : 0
        })
      );
      pillar.position.set(x, 1.15, -1.9);
      this.roundGroup.add(pillar);

      const tile = MeshFactory.createBlockTile(isMissing ? '?' : String(val), {
        width: 1.5,
        height: 1.4,
        depth: 0.34,
        color: isMissing ? 0xd97706 : 0x6d28d9,
        bg: isMissing ? '#451a03' : '#1e1b4b',
        fg: isMissing ? '#fef08a' : '#ffffff',
        border: isMissing ? '#fde047' : '#a78bfa'
      });
      tile.position.set(x, 2.9, -1.9);
      this.roundGroup.add(tile);
      if (isMissing) this.missingTile = tile;
    });

    // Choices cleanly down in foreground
    const optionCount = level === 1 ? 3 : 4;
    const options = new Set([data.answer]);
    while (options.size < optionCount) {
      const delta = (Math.floor(Math.random() * 5) - 2) * Math.max(1, Math.abs(data.step));
      const cand = Math.max(0, data.answer + (delta === 0 ? Math.abs(data.step) + 1 : delta));
      options.add(cand);
    }
    const choices = shuffle(Array.from(options));
    this.choiceTiles = [];

    choices.forEach((val, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.4;
      const tile = MeshFactory.createBlockTile(String(val), {
        width: 1.65,
        height: 1.25,
        depth: 0.36,
        color: 0x7c3aed,
        bg: '#2e1065',
        fg: '#ffffff',
        border: '#c4b5fd'
      });
      tile.position.set(x, 0.82, 2.95);
      this.roundGroup.add(tile);
      this.choiceTiles.push({ mesh: tile, phase: idx * 0.8 });
      this.makeClickable(tile, () => this._pickNumber(val, tile));
    });

    const seqDisplay = data.seq.map((v, i) => (i === data.missingIdx ? '?' : v)).join(', ');
    const ruleLabel =
      data.step === 1
        ? 'Count by 1s'
        : data.step < 0
        ? `Count down by ${Math.abs(data.step)}s`
        : `Skip count by ${data.step}s`;

    this.ctx.hud.setPrompt({
      display: `🌉 ${ruleLabel}:  ${seqDisplay}`,
      spoken: `${ruleLabel}! ${data.seq.map((v, i) => (i === data.missingIdx ? 'blank' : v)).join(', ')}. What number goes in the blank?`
    });

    this.ctx.hud.setChoices(
      choices.map((val) => ({
        label: String(val),
        sublabel: '🌉 Bridge Stone',
        color: '#7c3aed',
        onClick: () => this._pickNumber(val, null)
      }))
    );
  }

  _pickNumber(val, tileMesh) {
    if (val === this.data.answer) {
      this.ctx.audio.playElementWhoosh('air');
      this.ctx.engine.tween({
        duration: 0.6,
        onUpdate: (t) => {
          this.bison.position.x = -5.2 + t * 10.4;
          this.bison.position.y = 2.5 + Math.sin(t * Math.PI * 3) * 0.7;
        }
      });
      this.winRound({
        spokenPraise: `Awesome! ${this.data.seq.join(', ')}!`,
        bannerText: `🌉 ${this.data.seq.join(' → ')}!`,
        burstPos: new THREE.Vector3(0, 2.4, -1.6),
        burstType: 'stars'
      });
    } else {
      const hint =
        this.data.step > 1
          ? `We are counting by ${this.data.step}s! Look at the numbers before and after the question mark.`
          : `Check the pattern step! Try another stone.`;
      this.nudgeWrong({ hint, mesh: tileMesh });
    }
  }

  onUpdate(_dt, elapsed) {
    if (this.missingTile) {
      this.missingTile.rotation.y = Math.sin(elapsed * 2.6) * 0.22;
    }
    for (const item of this.choiceTiles || []) {
      item.mesh.position.y = 0.82 + Math.sin(elapsed * 2.2 + item.phase) * 0.08;
    }
  }
}
