import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { buildNumericChoices } from '../data/curriculum.js';

/**
 * Numberblocks Game 1: Numberblocks Counting & Numberling Match
 * Teaches: Counting 1–20, subitizing tens & ones, and square block shapes!
 */
export class NumberblocksCountingGame extends MiniGame {
  static meta = {
    id: 'numberblocks-counting',
    title: 'Numberblocks Count',
    subtitle: 'Count the cubes on the Numberblock and find its Numberling!',
    category: 'math',
    skills: ['counting-to-20', 'place-value', 'subitizing'],
    themes: ['blocks', 'numberblocks'],
    icon: '🟥',
    color: '#ef4444',
    rounds: 5,
    sticker: {
      id: 'sticker-numberblock-10',
      name: 'Ten-Block Counter',
      emoji: '🔟'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.4, 12.6),
      lookAt: new THREE.Vector3(0, 1.8, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x172554,
      fogColor: 0x172554,
      moonColor: 0xfef08a
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.0,
      topColor: 0x1e3a8a,
      rimColor: 0xfacc15
    });
    this.group.add(stage);

    // Mini Step Squad 1, 2, 3 cheering on the elevated side cloud
    [1, 2, 3].forEach((n, idx) => {
      const nb = MeshFactory.createNumberblock(n, { scale: 0.65 });
      nb.position.set(-5.6 + idx * 0.85, 1.85, -2.0);
      this.group.add(nb);
    });
  }

  onRoundStart(roundIndex, level) {
    const minN = level === 1 ? 3 : level === 2 ? 6 : level === 3 ? 10 : 12;
    const maxN = level === 1 ? 10 : level === 2 ? 15 : level === 3 ? 20 : 20;
    const target = minN + Math.floor(Math.random() * (maxN - minN + 1));
    this.target = target;
    this.countIndex = 0;

    // Elevated glowing counting cloud so every cube floats cleanly above front Numberling tiles!
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 2.0, 0.28, 24),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35
      })
    );
    ped.position.set(0, 2.05, -2.0);
    this.roundGroup.add(ped);

    // Build center Numberblock WITHOUT its Numberling so the child counts & matches it!
    const cubeScale = target > 12 ? 0.27 : target >= 7 ? 0.33 : 0.42;
    this.hero = MeshFactory.createNumberblock(target, {
      scale: 0.9,
      showNumberling: false,
      cubeSize: cubeScale
    });
    this.hero.position.set(0, 2.2, -2.0);
    this.roundGroup.add(this.hero);

    this.makeClickable(
      this.hero,
      () => {
        this.countIndex = (this.countIndex % this.target) + 1;
        this.ctx.audio.playXylophone((this.countIndex - 1) % 8);
        this.ctx.audio.speak(String(this.countIndex), { interrupt: true, pitch: 1.18 });
        this.ctx.fx.burstStars(new THREE.Vector3(0, 3.0, -2.0), 5);
      },
      { hoverScale: 1.06 }
    );

    // Compact Numberling badges cleanly separated in foreground
    const optionCount = level === 1 ? 3 : 4;
    const choices = buildNumericChoices(target, optionCount, 1, 20);
    this.choiceTiles = [];

    choices.forEach((num, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.4;
      const tile = MeshFactory.createBlockTile(String(num), {
        width: 1.65,
        height: 1.28,
        depth: 0.36,
        color: 0xef4444,
        bg: '#0f172a',
        fg: '#ffffff',
        border: '#facc15',
        subtext: num > 10 && level <= 2 ? `10 + ${num - 10}` : 'Numberling'
      });
      tile.position.set(x, 0.82, 2.95);
      this.roundGroup.add(tile);
      this.choiceTiles.push({ mesh: tile, phase: idx * 0.8 });
      this.makeClickable(tile, () => this._chooseNumberling(num, tile));
    });

    const tensHint = target > 10 ? ` Look! One white Ten-block and ${target - 10} more!` : '';
    const spoken =
      roundIndex === 0
        ? `Count the blocks on this Numberblock! You can tap the blocks to count along! Which Numberling belongs on top?`
        : `Which Numberblock am I? Count my blocks!${tensHint}`;

    this.ctx.hud.setPrompt({
      display: `🟥 Which Numberblock am I? (Count the cubes!)`,
      spoken
    });

    this.ctx.hud.setChoices(
      choices.map((num) => ({
        label: String(num),
        sublabel: '🔢 Numberling',
        color: '#ef4444',
        onClick: () => this._chooseNumberling(num, null)
      }))
    );
  }

  _chooseNumberling(num, tileMesh) {
    if (num === this.target) {
      this.ctx.audio.playHolidayChime();
      const badge = MeshFactory.createBlockTile(String(this.target), {
        width: 1.0,
        height: 0.85,
        depth: 0.2,
        color: 0x0f172a,
        bg: '#0f172a',
        fg: '#fef08a',
        border: '#facc15'
      });
      badge.position.set(0, 2.2 + (this.hero.userData.topY || 2.0) * 0.9 + 0.45, -2.0);
      this.roundGroup.add(badge);

      this.winRound({
        spokenPraise: `I am ${this.target}!`,
        bannerText: `🟥 I am Numberblock ${this.target}!`,
        burstPos: new THREE.Vector3(0, 3.2, -2.0),
        burstType: 'confetti'
      });
    } else {
      const hint =
        num < this.target
          ? `Not ${num}! Count higher—tap the Numberblock to count every cube!`
          : `Not ${num}! Try counting carefully—it has fewer blocks.`;
      this.nudgeWrong({ hint, mesh: tileMesh });
    }
  }

  onUpdate(_dt, elapsed) {
    if (this.hero) {
      this.hero.rotation.y = Math.sin(elapsed * 1.4) * 0.16;
    }
    for (const item of this.choiceTiles || []) {
      item.mesh.position.y = 0.82 + Math.sin(elapsed * 2.3 + item.phase) * 0.1;
    }
  }
}
