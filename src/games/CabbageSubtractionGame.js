import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { buildNumericChoices } from '../data/curriculum.js';

/**
 * Minigame 5: My Cabbages! Take-Away
 * Teaches: Subtraction (visual take-away: ghosts float away with K cabbages, how many left?).
 */
export class CabbageSubtractionGame extends MiniGame {
  static meta = {
    id: 'cabbage-subtraction',
    title: 'My Cabbages!',
    subtitle: 'Spooky ghosts took some cabbages—count how many are left!',
    category: 'math',
    skills: ['subtraction', 'take-away', 'counting'],
    themes: ['avatar', 'halloween'],
    icon: '🥬',
    color: '#84cc16',
    rounds: 5,
    sticker: {
      id: 'sticker-cabbage-cart',
      name: 'Cabbage Merchant Hero',
      emoji: '🥬'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.2, 12.2),
      lookAt: new THREE.Vector3(0, 1.5, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x162b26,
      fogColor: 0x162b26,
      moonColor: 0xfef08a
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 8.8,
      topColor: 0x334155,
      rimColor: 0x475569
    });
    this.group.add(stage);

    const cartPedestal = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.15, 3.0),
      new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.85 })
    );
    cartPedestal.position.set(0, 0.58, -1.7);
    this.group.add(cartPedestal);

    this.cart = MeshFactory.createCabbageCart({ scale: 1.0 });
    this.cart.position.set(0, 1.18, -1.7);
    this.group.add(this.cart);
  }

  onRoundStart(_roundIndex, level) {
    const minStart = level === 1 ? 4 : level === 2 ? 7 : level === 3 ? 11 : 14;
    const maxStart = level === 1 ? 7 : level === 2 ? 12 : level === 3 ? 16 : 20;
    const total = minStart + Math.floor(Math.random() * (maxStart - minStart + 1));
    const maxTaken = level === 1 ? 3 : level === 2 ? 6 : 9;
    const taken = 1 + Math.floor(Math.random() * Math.min(maxTaken, total - 1));
    const left = total - taken;
    this.total = total;
    this.taken = taken;
    this.left = left;

    // Place remaining cabbages neatly inside the elevated cart
    this.remainingCabbages = [];
    for (let i = 0; i < left; i++) {
      const cab = MeshFactory.createCabbage({ scale: left > 8 ? 0.65 : 0.85 });
      const col = i % 4;
      const row = Math.floor(i / 4);
      cab.position.set((col - (Math.min(left, 4) - 1) / 2) * 0.72, 2.35 + row * 0.44, -1.7 + (row - 0.3) * 0.32);
      this.roundGroup.add(cab);
      this.remainingCabbages.push(cab);
    }

    // Cheeky ghosts floating high in the sky carrying away `taken` cabbages!
    this.thiefGhosts = [];
    const ghostSpacing = taken > 4 ? 1.35 : 2.1;
    for (let i = 0; i < taken; i++) {
      const pair = new THREE.Group();
      const ghost = MeshFactory.createGhost({ scale: taken > 4 ? 0.6 : 0.78, color: 0xe0f2fe });
      pair.add(ghost);
      const stolenCab = MeshFactory.createCabbage({ scale: taken > 4 ? 0.55 : 0.7 });
      stolenCab.position.set(0, 0.25, 0.55);
      pair.add(stolenCab);

      const x = (i - (taken - 1) / 2) * ghostSpacing;
      pair.position.set(x, 2.5, -1.5);
      this.roundGroup.add(pair);
      this.thiefGhosts.push({ mesh: pair, baseX: x, phase: i * 1.1 });

      // Smoothly lift ghosts upward into the sky right at round start!
      this.ctx.engine.tween({
        duration: 1.0,
        onUpdate: (t) => {
          pair.position.y = 2.5 + t * 1.5;
          pair.position.z = -1.5 - t * 0.6;
        }
      });
    }

    // Answer blocks cleanly below
    const optionCount = level === 1 ? 3 : 4;
    const choices = buildNumericChoices(left, optionCount, 1, 20);

    choices.forEach((val, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.4;
      const tile = MeshFactory.createBlockTile(String(val), {
        width: 1.65,
        height: 1.25,
        depth: 0.36,
        color: 0x65a30d,
        bg: '#1a2e05',
        fg: '#ecfccb',
        border: '#a3e635',
        subtext: '🥬'.repeat(Math.min(val, 5))
      });
      tile.position.set(x, 0.82, 2.95);
      this.roundGroup.add(tile);
      this.makeClickable(tile, () => this._checkAnswer(val, tile));
    });

    this.ctx.hud.setPrompt({
      display: `🥬 ${total} − ${taken} = ?  (How many left in the cart?)`,
      spoken: `My cabbages! We had ${total} cabbages, and ${taken} flew away with ghosts! How many cabbages are left in the cart?`
    });

    this.ctx.hud.setChoices(
      choices.map((val) => ({
        label: String(val),
        sublabel: '🥬'.repeat(Math.min(val, 5)),
        color: '#65a30d',
        onClick: () => this._checkAnswer(val, null)
      }))
    );
  }

  _checkAnswer(val, tileMesh) {
    if (val === this.left) {
      this.ctx.audio.playElementWhoosh('air');
      this.winRound({
        spokenPraise: `Yes! ${this.total} take away ${this.taken} leaves ${this.left} cabbages!`,
        bannerText: `🥬 ${this.total} − ${this.taken} = ${this.left}! Cabbages Saved!`,
        burstPos: new THREE.Vector3(0, 2.2, -1.2),
        burstType: 'confetti'
      });
    } else {
      this.nudgeWrong({
        hint: `Count only the cabbages still inside the cart! ${this.total} minus ${this.taken}.`,
        mesh: tileMesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    for (const g of this.thiefGhosts || []) {
      g.mesh.position.x = g.baseX + Math.sin(elapsed * 2 + g.phase) * 0.28;
    }
  }
}
