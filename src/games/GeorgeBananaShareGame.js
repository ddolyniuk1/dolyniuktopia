import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

/**
 * Curious George Game 1: Fair Banana Share
 * Teaches: Practical fair sharing, equal groups, and early division!
 */
export class GeorgeBananaShareGame extends MiniGame {
  static meta = {
    id: 'george-banana-share',
    title: 'Banana Fair Share',
    subtitle: 'Share bananas equally so every friend gets the exact same amount!',
    category: 'math',
    skills: ['fair-sharing', 'division', 'equal-groups'],
    themes: ['george', 'bananas'],
    icon: '🍌',
    color: '#eab308',
    rounds: 5,
    sticker: {
      id: 'sticker-george-bananas',
      name: 'Banana Sharer',
      emoji: '🍌'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.6, 12.6),
      lookAt: new THREE.Vector3(0, 1.7, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x102a1b,
      fogColor: 0x102a1b,
      moonColor: 0xfef08a
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.2,
      topColor: 0x166534,
      rimColor: 0xeab308
    });
    this.group.add(stage);

    this.hat = MeshFactory.createYellowHat({ scale: 0.9 });
    this.hat.position.set(-5.2, 0.08, -2.1);
    this.group.add(this.hat);
  }

  onRoundStart(_roundIndex, level) {
    const scenarios = {
      1: [
        { friends: 2, each: 2 },
        { friends: 2, each: 3 },
        { friends: 2, each: 4 },
        { friends: 3, each: 2 }
      ],
      2: [
        { friends: 2, each: 5 },
        { friends: 3, each: 3 },
        { friends: 3, each: 4 },
        { friends: 4, each: 2 }
      ],
      3: [
        { friends: 3, each: 5 },
        { friends: 4, each: 3 },
        { friends: 4, each: 4 },
        { friends: 2, each: 7 }
      ],
      4: [
        { friends: 4, each: 5 },
        { friends: 3, each: 6 },
        { friends: 4, each: 4 },
        { friends: 5, each: 3 }
      ]
    };
    const pool = scenarios[Math.min(4, level)] || scenarios[2];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const total = pick.friends * pick.each;
    this.friends = pick.friends;
    this.each = pick.each;
    this.total = total;

    // Jungle overlook shelf holding waiting friends & bananas cleanly above front choices
    const ledge = new THREE.Mesh(
      new THREE.BoxGeometry(11.0, 0.25, 3.0),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 })
    );
    ledge.position.set(0, 1.9, -1.75);
    this.roundGroup.add(ledge);

    // Show the friends waiting for bananas!
    this.friendPositions = [];
    for (let i = 0; i < pick.friends; i++) {
      const fx = (i - (pick.friends - 1) / 2) * (pick.friends >= 4 ? 2.15 : 2.8);
      let model;
      if (i === 0) model = MeshFactory.createCuriousMonkey({ scale: 0.72 });
      else if (i === 1) model = MeshFactory.createSkyBisonBuddy({ scale: 0.55 });
      else if (i === 2) model = MeshFactory.createSnowman({ scale: 0.58 });
      else model = MeshFactory.createSkeleton({ scale: 0.68 });
      model.position.set(fx, 2.02, -2.35);
      this.roundGroup.add(model);
      this.friendPositions.push(new THREE.Vector3(fx, 3.05, -2.0));
    }

    // Pile of golden bananas clearly visible above foreground tiles
    this.bananaMeshes = [];
    const cols = Math.min(total, 6);
    for (let i = 0; i < total; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const b = MeshFactory.createBanana({ scale: 0.82 });
      b.position.set((col - (cols - 1) / 2) * 0.85, 2.3 + row * 0.42, -0.95 + row * 0.22);
      this.roundGroup.add(b);
      this.bananaMeshes.push(b);
    }

    const optionCount = level === 1 ? 3 : 4;
    const options = new Set([pick.each]);
    while (options.size < optionCount) {
      const delta = Math.floor(Math.random() * 5) - 2;
      const cand = Math.max(1, pick.each + (delta === 0 ? 2 : delta));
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
        color: 0xeab308,
        bg: '#422006',
        fg: '#fef08a',
        border: '#facc15',
        subtext: '🍌 EACH'
      });
      tile.position.set(x, 0.82, 2.95);
      this.roundGroup.add(tile);
      this.choiceTiles.push({ mesh: tile, phase: idx * 0.8 });
      this.makeClickable(tile, () => this._chooseShare(val, tile));
    });

    this.ctx.hud.setPrompt({
      display: `🍌 Share ${total} bananas fairly among ${pick.friends} friends! (${total} ÷ ${pick.friends} = ?)`,
      spoken: `Curious George has ${total} bananas to share equally with ${pick.friends} friends! How many bananas does each friend get?`
    });

    this.ctx.hud.setChoices(
      choices.map((val) => ({
        label: String(val),
        sublabel: '🍌 each',
        color: '#ca8a04',
        onClick: () => this._chooseShare(val, null)
      }))
    );
  }

  _chooseShare(val, mesh) {
    if (val === this.each) {
      this.ctx.audio.playHolidayChime();
      this.bananaMeshes.forEach((b, idx) => {
        const dest = this.friendPositions[idx % this.friends];
        const start = b.position.clone();
        this.ctx.engine.tween({
          duration: 0.45,
          onUpdate: (t) => {
            b.position.lerpVectors(start, dest, t);
            b.position.y += Math.sin(t * Math.PI) * 1.1;
          }
        });
      });

      this.winRound({
        spokenPraise: `Fair share! ${this.total} divided by ${this.friends} is ${this.each} bananas each!`,
        bannerText: `🍌 ${this.total} ÷ ${this.friends} = ${this.each} Bananas Each!`,
        burstPos: new THREE.Vector3(0, 2.3, -1.5),
        burstType: 'confetti'
      });
    } else {
      this.nudgeWrong({
        hint: `Try giving 1 banana at a time to each of the ${this.friends} friends! ${val} times ${this.friends} is ${val * this.friends}, not ${this.total}.`,
        mesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    for (const item of this.choiceTiles || []) {
      item.mesh.position.y = 0.82 + Math.sin(elapsed * 2.2 + item.phase) * 0.08;
    }
  }
}
