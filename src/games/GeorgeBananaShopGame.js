import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

/**
 * Curious George Game 2: Banana Market Coins & Change
 * Teaches: Practical money skills—Penny (1¢), Nickel (5¢), Dime (10¢), totaling coins, and making change!
 */
export class GeorgeBananaShopGame extends MiniGame {
  static meta = {
    id: 'george-banana-shop',
    title: 'George Banana Market',
    subtitle: 'Count pennies, nickels, and dimes to buy bananas and make change!',
    category: 'math',
    skills: ['money', 'coins', 'making-change', 'addition'],
    themes: ['george', 'bananas'],
    icon: '🪙',
    color: '#ca8a04',
    rounds: 5,
    sticker: {
      id: 'sticker-banana-shop',
      name: 'Market Money Pro',
      emoji: '🪙'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.4, 12.4),
      lookAt: new THREE.Vector3(0, 1.6, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x1a2614,
      fogColor: 0x1a2614,
      moonColor: 0xfde047
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.0,
      topColor: 0x15803d,
      rimColor: 0xfacc15
    });
    this.group.add(stage);

    this.george = MeshFactory.createCuriousMonkey({ scale: 0.9, wearingHat: true });
    this.george.position.set(-5.3, 1.35, -1.9);
    this.george.lookAt(0, 1.5, 2);
    this.group.add(this.george);

    const bunch = MeshFactory.createBananaBunch({ scale: 1.2 });
    bunch.position.set(5.3, 1.5, -1.9);
    this.group.add(bunch);
  }

  onRoundStart(roundIndex, level) {
    const isChangeRound = level >= 3 && roundIndex % 2 === 1;

    if (isChangeRound) {
      const paid = level >= 4 ? (Math.random() < 0.5 ? 20 : 15) : 10;
      const cost = 3 + Math.floor(Math.random() * (paid - 4));
      const change = paid - cost;
      this.targetCents = change;

      const priceBoard = MeshFactory.createBlockTile(`Cost: ${cost}¢`, {
        width: 2.3,
        height: 1.4,
        color: 0xca8a04,
        bg: '#422006',
        fg: '#fef08a',
        border: '#facc15',
        emoji: '🍌'
      });
      priceBoard.position.set(-1.6, 2.58, -1.8);
      this.roundGroup.add(priceBoard);

      const payBoard = MeshFactory.createBlockTile(`Paid: ${paid}¢`, {
        width: 2.3,
        height: 1.4,
        color: 0x0284c7,
        bg: '#0c4a6e',
        fg: '#ffffff',
        border: '#7dd3fc',
        emoji: '🪙'
      });
      payBoard.position.set(1.6, 2.58, -1.8);
      this.roundGroup.add(payBoard);

      this._spawnCoinChoices(change, level);

      this.ctx.hud.setPrompt({
        display: `🪙 Bananas cost ${cost}¢. You pay ${paid}¢. How much change?`,
        spoken: `At George's banana stand, bananas cost ${cost} cents. You hand him ${paid} cents! How many cents of change should you get back?`
      });
    } else {
      // Count real 1¢, 5¢, 10¢ coins!
      const coins = [];
      if (level === 1) {
        const nickels = Math.random() < 0.5 ? 1 : 0;
        const pennies = 1 + Math.floor(Math.random() * 4);
        if (nickels) coins.push(5);
        for (let i = 0; i < pennies; i++) coins.push(1);
      } else if (level === 2) {
        const dimes = Math.random() < 0.45 ? 1 : 0;
        const nickels = dimes ? (Math.random() < 0.5 ? 1 : 0) : 1 + Math.floor(Math.random() * 2);
        const pennies = 1 + Math.floor(Math.random() * 3);
        if (dimes) coins.push(10);
        for (let i = 0; i < nickels; i++) coins.push(5);
        for (let i = 0; i < pennies; i++) coins.push(1);
      } else {
        const dimes = 1 + Math.floor(Math.random() * 2);
        const nickels = Math.floor(Math.random() * 2);
        const pennies = 1 + Math.floor(Math.random() * 4);
        for (let i = 0; i < dimes; i++) coins.push(10);
        for (let i = 0; i < nickels; i++) coins.push(5);
        for (let i = 0; i < pennies; i++) coins.push(1);
      }

      const total = coins.reduce((s, c) => s + c, 0);
      this.targetCents = total;

      coins.forEach((cVal, idx) => {
        const x = (idx - (coins.length - 1) / 2) * 1.65;
        const coinMesh = MeshFactory.createCoin(cVal, { scale: 0.92 });
        coinMesh.position.set(x, 2.58, -1.8);
        this.roundGroup.add(coinMesh);
      });

      this._spawnCoinChoices(total, level);

      this.ctx.hud.setPrompt({
        display: `🪙 Count the coins! How many cents (¢) for bananas?`,
        spoken: `Count George's coins! Remember: a dime is 10 cents, a nickel is 5 cents, and a penny is 1 cent! How many cents altogether?`
      });
    }
  }

  _spawnCoinChoices(target, level) {
    const optionCount = level === 1 ? 3 : 4;
    const options = new Set([target]);
    while (options.size < optionCount) {
      const delta = Math.floor(Math.random() * 7) - 3;
      const cand = Math.max(1, target + (delta === 0 ? 5 : delta));
      options.add(cand);
    }
    const choices = shuffle(Array.from(options));
    this.tiles = [];

    choices.forEach((val, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.4;
      const tile = MeshFactory.createBlockTile(`${val}¢`, {
        width: 1.68,
        height: 1.25,
        depth: 0.36,
        color: 0xd97706,
        bg: '#422006',
        fg: '#fef08a',
        border: '#facc15',
        subtext: `${val} CENTS`
      });
      tile.position.set(x, 0.82, 2.95);
      this.roundGroup.add(tile);
      this.tiles.push({ mesh: tile, phase: idx * 0.8 });
      this.makeClickable(tile, () => this._chooseCents(val, tile));
    });

    this.ctx.hud.setChoices(
      choices.map((val) => ({
        label: `${val}¢`,
        sublabel: '🪙 cents',
        color: '#ca8a04',
        onClick: () => this._chooseCents(val, null)
      }))
    );
  }

  _chooseCents(val, mesh) {
    if (val === this.targetCents) {
      this.ctx.audio.playHolidayChime();
      this.winRound({
        spokenPraise: `Cha-ching! ${this.targetCents} cents!`,
        bannerText: `🪙 ${this.targetCents}¢ — Banana Deal!`,
        burstPos: new THREE.Vector3(0, 2.2, 0),
        burstType: 'stars'
      });
    } else {
      this.nudgeWrong({
        hint: `Not ${val} cents! Add the dimes (10), nickels (5), and pennies (1) carefully!`,
        mesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    for (const t of this.tiles || []) {
      t.mesh.position.y = 0.82 + Math.sin(elapsed * 2.3 + t.phase) * 0.08;
    }
  }
}
