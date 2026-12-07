import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

const DREIDEL_FACES = [
  { letter: 'נ', name: 'Nun', bonus: 0, msg: 'Nun! Count the gold gelt coins on the table!' },
  { letter: 'ג', name: 'Gimel', bonus: 3, msg: 'Gimel! Yay! 3 extra gold gelt coins appear!' },
  { letter: 'ה', name: 'Hey', bonus: 2, msg: 'Hey! 2 shiny bonus gelt coins appear!' },
  { letter: 'ש', name: 'Shin', bonus: 1, msg: 'Shin! 1 lucky bonus gelt coin appears!' }
];

/**
 * Hanukkah Island Minigame 2: Dreidel Spin & Gelt Count!
 * Spin the glowing 3D Dreidel, watch bonus golden gelt coins appear, and count or add the total!
 */
export class HanukkahDreidelGame extends MiniGame {
  static meta = {
    id: 'hanukkah-dreidel-spin',
    title: 'Dreidel Gelt Spin',
    subtitle: 'Spin the 3D Dreidel and count the shiny golden Hanukkah gelt coins!',
    category: 'math',
    skills: ['counting', 'addition', 'number-sense'],
    themes: ['hanukkah', 'dreidel'],
    icon: '🪙',
    color: '#0284c7',
    rounds: 5,
    sticker: {
      id: 'sticker-hanukkah-dreidel',
      name: 'Golden Dreidel Spinner',
      emoji: '🪙'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.4, 12.2),
      lookAt: new THREE.Vector3(0, 1.5, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0b1f4b,
      skyHorizon: 0x2563eb,
      fogColor: 0x1e3a8a,
      moonColor: 0xfef08a,
      weather: 'snow',
      weatherIntensity: 0.32
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 8.8,
      topColor: 0xe0f2fe,
      rimColor: 0x1d4ed8
    });
    this.group.add(stage);

    const menorah = MeshFactory.createMenorah({ scale: 0.9, litCount: 8 });
    menorah.position.set(0, 0.1, -4.6);
    this.group.add(menorah);
  }

  onRoundStart(_roundIndex, level) {
    this.spinning = false;
    this.spunOnce = false;
    this.spinVel = 0;
    this.coins = [];

    const maxBase = level === 1 ? 5 : level === 2 ? 8 : 11;
    this.baseCount = 2 + Math.floor(Math.random() * maxBase);
    this.face = DREIDEL_FACES[Math.floor(Math.random() * DREIDEL_FACES.length)];
    this.bonusCount = level === 1 ? 0 : this.face.bonus;
    this.answer = this.baseCount + this.bonusCount;

    // Giant clickable 3D Dreidel in the center!
    this.dreidel = MeshFactory.createDreidel({ scale: 1.25, color: 0x2563eb });
    this.dreidel.position.set(0, 0.15, -1.35);
    this.roundGroup.add(this.dreidel);
    this.makeClickable(this.dreidel, () => this._spinDreidel());

    this._spawnCoins(this.baseCount, false);

    if (level === 1) {
      // Lv 1: Ready to count immediately (or tap Dreidel for fun!)
      this.spunOnce = true;
      this._showAnswerChoices();
    } else {
      this.ctx.hud.setPrompt({
        display: `🌀 Tap the Dreidel to spin! (${this.baseCount} gold gelt coins ready)`,
        spoken: `We have ${this.baseCount} gold gelt coins! Tap the Dreidel to spin!`
      });
      this.ctx.hud.setChoices([
        {
          label: '🌀 Spin Dreidel!',
          sublabel: 'See what lands!',
          color: '#2563eb',
          onClick: () => this._spinDreidel()
        }
      ]);
    }
  }

  _spawnCoins(count, isBonus = false) {
    const startIdx = this.coins.length;
    for (let i = 0; i < count; i++) {
      const idx = startIdx + i;
      const coin = MeshFactory.createGeltCoin({ scale: 0.78 });
      const row = Math.floor(idx / 7);
      const col = idx % 7;
      const x = (col - 3) * 1.15;
      const z = 0.8 + row * 1.15;
      coin.position.set(x, 0.65, z);
      this.roundGroup.add(coin);
      this.coins.push({ mesh: coin, phase: idx * 0.5 });

      if (isBonus) {
        this.ctx.fx.burstStars(new THREE.Vector3(x, 1.1, z), 6);
      }
    }
  }

  _spinDreidel() {
    if (this.locked || this.spinning) return;
    this.spinning = true;
    this.spinVel = 22;
    this.ctx.audio.playLaunchWhoosh();

    this.wait(950, () => {
      this.spinning = false;
      if (!this.spunOnce) {
        this.spunOnce = true;
        if (this.bonusCount > 0) {
          this._spawnCoins(this.bonusCount, true);
          this.ctx.audio.playHolidayChime();
        }
        this._showAnswerChoices();
      }
    });
  }

  _showAnswerChoices() {
    const opts = new Set([this.answer]);
    const offsets = shuffle([-2, -1, 1, 2, 3]);
    for (const d of offsets) {
      if (opts.size >= 4) break;
      const cand = this.answer + d;
      if (cand >= 1 && cand <= 20) opts.add(cand);
    }
    const choices = shuffle(Array.from(opts));

    const promptText =
      this.bonusCount > 0
        ? `🪙 ${this.face.name} (${this.face.letter})! ${this.baseCount} + ${this.bonusCount} = ? How many gold coins?`
        : `🪙 Count all the golden gelt coins! How many are there?`;
    const spokenText =
      this.bonusCount > 0
        ? `${this.face.msg} What is ${this.baseCount} plus ${this.bonusCount}?`
        : 'Count all the shiny golden gelt coins! How many do you see?';

    this.ctx.hud.setPrompt({ display: promptText, spoken: spokenText });

    // Place 3D clickable answer tiles along the front row too
    this.answerTiles = [];
    choices.forEach((val, idx) => {
      const tile = MeshFactory.createBlockTile(String(val), {
        width: 1.5,
        height: 1.35,
        color: 0x1d4ed8,
        bg: '#1e3a8a',
        fg: '#fef08a',
        border: '#facc15',
        themeStyle: 'hanukkah'
      });
      tile.position.set((idx - (choices.length - 1) / 2) * 2.25, 1.1, 3.6);
      this.roundGroup.add(tile);
      this.answerTiles.push(tile);
      this.makeClickable(tile, () => this._pickAnswer(val, tile));
    });

    this.ctx.hud.setChoices(
      choices.map((val) => ({
        label: String(val),
        sublabel: '🪙 gelt',
        color: '#1d4ed8',
        onClick: () => this._pickAnswer(val, null)
      }))
    );
  }

  _pickAnswer(val, mesh) {
    if (val === this.answer) {
      this.ctx.audio.playHolidayChime();
      this.winRound({
        spokenPraise: `Mazel tov! There are ${this.answer} golden gelt coins!`,
        bannerText: `🪙✨ ${this.answer} Gold Gelt Coins!`,
        burstPos: mesh ? mesh.position.clone() : new THREE.Vector3(0, 2.2, 1.5),
        burstType: 'confetti'
      });
    } else {
      this.nudgeWrong({
        hint: `Count each golden coin carefully! ${this.bonusCount > 0 ? `${this.baseCount} plus ${this.bonusCount}!` : ''}`,
        mesh
      });
    }
  }

  onUpdate(dt, elapsed) {
    if (this.dreidel) {
      if (this.spinning) {
        this.dreidel.rotation.y += this.spinVel * dt;
        this.spinVel = Math.max(4, this.spinVel * (1 - dt * 1.1));
        this.dreidel.rotation.z = Math.sin(elapsed * 18) * 0.14;
      } else {
        this.dreidel.rotation.y += dt * 0.7;
        this.dreidel.rotation.z *= 0.9;
      }
    }
    for (const c of this.coins || []) {
      c.mesh.rotation.y = elapsed * 1.4 + c.phase;
      c.mesh.position.y = 0.65 + Math.sin(elapsed * 2.4 + c.phase) * 0.08;
    }
  }
}
