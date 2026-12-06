import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { COLOR_ITEMS, COLOR_MIXES, pickRandom, shuffle } from '../data/curriculum.js';

/**
 * Minigame 13: Christmas Tree Colors & Mixing
 * Teaches: Color recognition (Level 1) & Primary/Secondary Color Mixing (Level 2 & 3)!
 */
export class ChristmasColorLightsGame extends MiniGame {
  static meta = {
    id: 'christmas-color-lights',
    title: 'Christmas Color Lights',
    subtitle: 'Match colors and mix paints to light up the Christmas Tree!',
    category: 'math',
    skills: ['colors', 'color-mixing', 'sorting'],
    themes: ['christmas', 'hot-chocolate'],
    icon: '🎄',
    color: '#16a34a',
    rounds: 5,
    sticker: {
      id: 'sticker-christmas-tree',
      name: 'Rainbow Tree Lighter',
      emoji: '🎄'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.2, 12.2),
      lookAt: new THREE.Vector3(0, 1.7, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0f291e,
      fogColor: 0x0f291e,
      moonColor: 0xfef08a
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 8.8,
      topColor: 0xf1f5f9,
      rimColor: 0x15803d
    });
    this.group.add(stage);

    this.tree = MeshFactory.createChristmasTree({ scale: 1.25 });
    this.tree.position.set(0, 0.08, -2.0);
    this.group.add(this.tree);

    const mug = MeshFactory.createHotChocolateMug({ scale: 0.72, cupColor: 0x1d4ed8 });
    mug.position.set(-4.5, 0.08, -1.2);
    this.group.add(mug);

    this.litOrnaments = [];
  }

  onRoundStart(roundIndex, level) {
    // Level 1: direct color recognition. Level 2/3: alternate direct colors + Color Mixing!
    const isMixRound = level >= 2 && roundIndex % 2 === 1;

    if (isMixRound) {
      const mix = pickRandom(COLOR_MIXES);
      const targetColor = COLOR_ITEMS.find((c) => c.name === mix.result);
      this.target = targetColor;

      const decoys = shuffle(COLOR_ITEMS.filter((c) => c.name !== targetColor.name)).slice(0, 3);
      const choices = shuffle([targetColor, ...decoys]);
      this._spawnOrnaments(choices);

      this.ctx.hud.setPrompt({
        display: `${mix.aEmoji} ${mix.a} + ${mix.bEmoji} ${mix.b} = ?`,
        spoken: `Color mixing! If we mix ${mix.a} and ${mix.b}, what color do we make?`
      });

      this.ctx.hud.setChoices(
        choices.map((c) => ({
          label: `${c.emoji} ${c.name}`,
          sublabel: '🎄 Ornament',
          color: c.css,
          onClick: () => this._chooseColor(c, null)
        }))
      );
    } else {
      const count = level === 1 ? 3 : 4;
      const pool = shuffle(COLOR_ITEMS).slice(0, count);
      const targetColor = pickRandom(pool);
      this.target = targetColor;
      this._spawnOrnaments(pool);

      this.ctx.hud.setPrompt({
        display: `🎄 Light up the ${targetColor.emoji} ${targetColor.name} ornament!`,
        spoken: `Christmas lights! Tap the ${targetColor.name} ornament to put it on the tree!`
      });

      this.ctx.hud.setChoices(
        pool.map((c) => ({
          label: `${c.emoji} ${c.name}`,
          sublabel: '🎄 Ornament',
          color: c.css,
          onClick: () => this._chooseColor(c, null)
        }))
      );
    }
  }

  _spawnOrnaments(choices) {
    this.ornaments = [];
    choices.forEach((colorObj, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.55;
      const orn = MeshFactory.createOrnament(colorObj.hex, { scale: 1.25, glowing: true });
      orn.position.set(x, 0.92, 2.85);
      this.roundGroup.add(orn);
      this.ornaments.push({ mesh: orn, colorObj, phase: idx * 0.8 });
      this.makeClickable(orn, () => this._chooseColor(colorObj, orn));
    });
  }

  _chooseColor(colorObj, ornMesh) {
    if (colorObj.name === this.target.name) {
      this.ctx.audio.playHolidayChime();

      // Hang glowing ornament onto the Christmas Tree!
      const treeOrn = MeshFactory.createOrnament(colorObj.hex, { scale: 0.45, glowing: true });
      const idx = this.litOrnaments.length;
      const angle = (idx * 1.1) - 1.1;
      const y = 1.3 + (idx % 3) * 0.72;
      const rad = 1.4 - (idx % 3) * 0.35;
      treeOrn.position.set(Math.sin(angle) * rad, y, -2.0 + Math.cos(angle) * rad);
      this.group.add(treeOrn);
      this.litOrnaments.push(treeOrn);

      this.winRound({
        spokenPraise: `Bright and merry! That is ${colorObj.name}!`,
        bannerText: `🎄 ${colorObj.emoji} ${colorObj.name} Light On!`,
        burstPos: ornMesh ? ornMesh.position.clone() : new THREE.Vector3(0, 2.2, -1.5),
        burstType: 'confetti'
      });
    } else {
      this.nudgeWrong({
        hint: `That ornament is ${colorObj.name}. Find ${this.target.name}!`,
        mesh: ornMesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    for (const o of this.ornaments || []) {
      o.mesh.position.y = 0.92 + Math.sin(elapsed * 2.4 + o.phase) * 0.1;
      o.mesh.rotation.y = elapsed * 0.7;
    }
  }
}
