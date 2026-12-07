import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

/**
 * Hanukkah Island Minigame 1: Menorah Light-Up!
 * Teaches: Counting 1–8 and early addition (lighting candles for each night of Hanukkah).
 */
export class HanukkahMenorahGame extends MiniGame {
  static meta = {
    id: 'hanukkah-menorah-math',
    title: 'Menorah Light-Up',
    subtitle: 'Light the glowing golden Menorah candles for each night of Hanukkah!',
    category: 'math',
    skills: ['counting', 'addition', 'number-sense'],
    themes: ['hanukkah', 'menorah'],
    icon: '🕎',
    color: '#2563eb',
    rounds: 5,
    sticker: {
      id: 'sticker-hanukkah-menorah',
      name: 'Festival of Lights',
      emoji: '🕎'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 4.6, 11.4),
      lookAt: new THREE.Vector3(0, 2.3, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0b1f4b,
      skyHorizon: 0x1d4ed8,
      fogColor: 0x172554,
      moonColor: 0xfef08a,
      weather: 'snow',
      weatherIntensity: 0.35
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 8.6,
      topColor: 0xe0f2fe,
      rimColor: 0x1d4ed8
    });
    this.group.add(stage);

    // Warm golden ambient star behind the Menorah
    const star = MeshFactory.createStarOfDavid({ scale: 1.4, color: 0xfde047 });
    star.position.set(0, 5.2, -3.5);
    this.group.add(star);
    this.bgStar = star;

    // Decorative dreidels flanking the stage
    for (const dx of [-4.8, 4.8]) {
      const dr = MeshFactory.createDreidel({ scale: 0.85, color: 0x1d4ed8 });
      dr.position.set(dx, 0.1, -1.6);
      this.group.add(dr);
    }
  }

  onRoundStart(roundIndex, level) {
    this.litNow = 0;
    this.startLit = 0;
    this.addMore = 0;

    if (level <= 1) {
      this.targetLit = 2 + (roundIndex % 6); // 2..7 candles
      this.startLit = 0;
      this.litNow = 0;
    } else {
      const target = Math.min(8, 3 + roundIndex + (level >= 3 ? 1 : 0));
      const start = Math.max(1, Math.min(target - 1, 1 + Math.floor(Math.random() * Math.min(4, target - 1))));
      this.targetLit = target;
      this.startLit = start;
      this.addMore = target - start;
      this.litNow = start;
    }

    this.menorah = MeshFactory.createMenorah({ scale: 1.65, litCount: this.litNow, includeShamash: true });
    this.menorah.position.set(0, 0.1, -0.4);
    this.roundGroup.add(this.menorah);

    // Make each main candle clickable directly in 3D!
    const mainCandles = this.menorah.userData.candles.filter((c) => !c.isShamash);
    mainCandles.forEach((c) => {
      const hit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 1.35, 8),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.position.set(c.x, 2.35, 0);
      this.menorah.add(hit);
      this.makeClickable(hit, () => this._lightNextCandle());
    });

    this._syncPromptAndChoices();
  }

  _syncPromptAndChoices() {
    let display;
    let spoken;
    if (this.startLit === 0) {
      display = `🕎 Night ${this.targetLit}: Light ${this.targetLit} candles! (${this.litNow}/${this.targetLit} lit)`;
      spoken = this.litNow === 0 ? `Happy Hanukkah! Tap to light ${this.targetLit} glowing candles on the Menorah!` : null;
    } else {
      display = `🕎 ${this.startLit} + ${this.addMore} = ${this.targetLit}! Light candles to reach ${this.targetLit} (${this.litNow} lit)`;
      spoken =
        this.litNow === this.startLit
          ? `${this.startLit} candles are shining! Light ${this.addMore} more so ${this.targetLit} candles shine!`
          : null;
    }
    this.ctx.hud.setPrompt({ display, spoken });

    this.ctx.hud.setChoices([
      {
        label: '🕯️ Light +1 Candle',
        sublabel: `${this.litNow} of ${this.targetLit} lit`,
        color: '#2563eb',
        onClick: () => this._lightNextCandle()
      },
      {
        label: '✨ Check Menorah!',
        sublabel: 'Done lighting',
        color: '#16a34a',
        onClick: () => this._checkMenorah()
      },
      {
        label: '💨 Blow Out 1',
        sublabel: 'Undo candle',
        color: '#475569',
        onClick: () => this._unlightOneCandle()
      }
    ]);
  }

  _updateFlamesVisibility() {
    if (!this.menorah?.userData?.flames) return;
    this.menorah.userData.flames.forEach((fl, i) => {
      fl.visible = i < this.litNow;
    });
  }

  _lightNextCandle() {
    if (this.locked) return;
    if (this.litNow >= 8) {
      this.nudgeWrong({ hint: 'All 8 candles are already lit! Tap Blow Out 1 if you have too many!' });
      return;
    }
    this.litNow += 1;
    this._updateFlamesVisibility();
    this.ctx.audio.playXylophone(this.litNow - 1);

    const flame = this.menorah.userData.flames[this.litNow - 1];
    if (flame) {
      const worldPos = new THREE.Vector3();
      flame.getWorldPosition(worldPos);
      this.ctx.fx.burstStars(worldPos, 8);
    }

    this._syncPromptAndChoices();

    // Auto-celebrate cleanly when the child reaches the exact target on Lv 1-2!
    if (this.litNow === this.targetLit && this.getLevel() <= 2) {
      this._checkMenorah();
    }
  }

  _unlightOneCandle() {
    if (this.locked || this.litNow <= 0) return;
    this.ctx.audio.playClick();
    this.litNow -= 1;
    this._updateFlamesVisibility();
    this._syncPromptAndChoices();
  }

  _checkMenorah() {
    if (this.locked) return;
    if (this.litNow === this.targetLit) {
      this.ctx.audio.playHolidayChime();
      this.winRound({
        spokenPraise: `Beautiful! ${this.targetLit} glowing candles shine brightly on the Menorah!`,
        bannerText: `🕎✨ ${this.targetLit} Candles Shining!`,
        burstPos: new THREE.Vector3(0, 3.8, 0),
        burstType: 'stars'
      });
    } else if (this.litNow < this.targetLit) {
      const need = this.targetLit - this.litNow;
      this.nudgeWrong({
        hint: `We have ${this.litNow} lit. Light ${need} more candle${need === 1 ? '' : 's'} to make ${this.targetLit}!`
      });
    } else {
      const extra = this.litNow - this.targetLit;
      this.nudgeWrong({
        hint: `Whoa, ${this.litNow} is too many! Blow out ${extra} candle${extra === 1 ? '' : 's'} to make ${this.targetLit}!`
      });
    }
  }

  onUpdate(_dt, elapsed) {
    if (this.bgStar) {
      this.bgStar.rotation.z = Math.sin(elapsed * 0.7) * 0.14;
    }
    if (this.menorah?.userData?.candles) {
      this.menorah.userData.candles.forEach((c, idx) => {
        if (c.flame.visible) {
          const flick = 1 + Math.sin(elapsed * 9 + idx * 1.3) * 0.12;
          c.flame.scale.set(1, flick, 1);
        }
      });
    }
  }
}
