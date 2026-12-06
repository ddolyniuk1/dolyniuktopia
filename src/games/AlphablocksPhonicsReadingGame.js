import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { ALPHABLOCKS_SWAP_FAMILIES, pickRandom, shuffle } from '../data/curriculum.js';

/**
 * Alphablocks Game 2: Alphablocks Word Mixer & Onset-Rime Reading
 * Teaches: Word families (-AT, -OG, -UN, -IG, -IP, -OP), digraphs (SH, ST), and reading by swapping first Alphablocks!
 */
export class AlphablocksPhonicsReadingGame extends MiniGame {
  static meta = {
    id: 'alphablocks-reading',
    title: 'Alphablocks Reading Mix',
    subtitle: 'Snap the starting Alphablock onto the word family to read it!',
    category: 'reading',
    skills: ['word-families', 'onset-rime', 'digraphs', 'reading'],
    themes: ['blocks', 'alphablocks'],
    icon: '🅱️',
    color: '#10b981',
    rounds: 5,
    sticker: {
      id: 'sticker-alphablocks-reader',
      name: 'Alphablocks Word Mixer',
      emoji: '🅱️'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.4, 12.6),
      lookAt: new THREE.Vector3(0, 1.7, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0f2936,
      fogColor: 0x0f2936,
      moonColor: 0x99f6e4
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.2,
      topColor: 0x164e63,
      rimColor: 0x10b981
    });
    this.group.add(stage);
  }

  onRoundStart(_roundIndex, level) {
    const fam = pickRandom(ALPHABLOCKS_SWAP_FAMILIES);
    const targetItem = pickRandom(fam.items.filter((it) => !it.extra));
    this.fam = fam;
    this.targetItem = targetItem;

    // Target picture clue floating high above
    const clue = MeshFactory.createBlockTile(level === 1 ? targetItem.word : '?', {
      width: 2.1,
      height: 1.45,
      color: 0x059669,
      bg: '#064e3b',
      fg: '#ffffff',
      border: '#6ee7b7',
      emoji: targetItem.emoji
    });
    clue.position.set(-4.35, 2.9, -2.0);
    this.roundGroup.add(clue);

    // Floating sky word shelf so [?] + RIME is never obscured by foreground blocks
    const skyBeam = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.16, 1.4),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x047857,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.85
      })
    );
    skyBeam.position.set(0.65, 2.45, -1.9);
    this.roundGroup.add(skyBeam);

    // Mystery slot + Rime Alphablocks elevated cleanly in the sky
    const qTile = MeshFactory.createBlockTile('?', {
      width: 1.1,
      height: 1.1,
      color: 0xf59e0b,
      bg: '#451a03',
      fg: '#fef08a',
      border: '#fde047'
    });
    qTile.position.set(-0.8, 3.08, -1.9);
    this.roundGroup.add(qTile);
    this.qTile = qTile;

    fam.rime.split('').forEach((ch, idx) => {
      const ab = MeshFactory.createAlphablock(ch, { scale: 0.86 });
      ab.position.set(0.65 + idx * 1.25, 2.54, -1.9);
      this.roundGroup.add(ab);
    });

    // Build 3-4 candidate starting Alphablocks in lower play row
    const extraOnsets = ['B', 'C', 'D', 'F', 'H', 'L', 'M', 'P', 'R', 'S', 'SH', 'ST', 'CH', 'T', 'W'];
    const pool = [targetItem.onset];
    const targetCount = level === 1 ? 3 : 4;
    for (const cand of shuffle(extraOnsets)) {
      if (pool.length >= targetCount) break;
      if (!pool.includes(cand)) pool.push(cand);
    }
    const choices = shuffle(pool);
    this.onsetBlocks = [];

    choices.forEach((onset, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.5;
      let model;
      if (onset.length === 1) {
        model = MeshFactory.createAlphablock(onset, { scale: 0.86 });
      } else {
        model = new THREE.Group();
        const a1 = MeshFactory.createAlphablock(onset[0], { scale: 0.72 });
        a1.position.x = -0.42;
        model.add(a1);
        const a2 = MeshFactory.createAlphablock(onset[1], { scale: 0.72 });
        a2.position.x = 0.42;
        model.add(a2);
      }
      model.position.set(x, 0.08, 2.8);
      this.roundGroup.add(model);
      this.onsetBlocks.push({ onset, mesh: model, phase: idx * 0.8 });
      this.makeClickable(model, () => this._snapOnset(onset, model));
    });

    this.ctx.hud.setPrompt({
      display: `${targetItem.emoji} Make "${targetItem.word}": [ ? ] + ${fam.rime}`,
      spoken: `Let us read with Alphablocks! Snap the right starting block onto ${fam.rime} to spell ${targetItem.word}!`
    });

    this.ctx.hud.setChoices(
      choices.map((onset) => ({
        label: onset,
        sublabel: `+ ${fam.rime}`,
        color: '#059669',
        onClick: () => this._snapOnset(onset, null)
      }))
    );
  }

  _snapOnset(onset, mesh) {
    if (onset === this.targetItem.onset) {
      this.ctx.audio.playSuccess();
      if (mesh) {
        this.ctx.engine.tween({
          duration: 0.35,
          onUpdate: (t) => {
            mesh.position.lerp(new THREE.Vector3(-0.8, 2.55, -1.9), t * 0.35);
          }
        });
      }
      this.winRound({
        spokenPraise: `${onset} plus ${this.fam.rime} makes ${this.targetItem.word}!`,
        bannerText: `🅱️ ${onset} + ${this.fam.rime} = ${this.targetItem.emoji} ${this.targetItem.word}!`,
        burstPos: new THREE.Vector3(0, 2.8, -1.9),
        burstType: 'stars'
      });
    } else {
      this.nudgeWrong({
        hint: `${onset} plus ${this.fam.rime} makes ${onset}${this.fam.rime}, not ${this.targetItem.word}! Try another Alphablock!`,
        mesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    if (this.qTile) {
      this.qTile.rotation.y = Math.sin(elapsed * 2.5) * 0.25;
    }
    for (const b of this.onsetBlocks || []) {
      b.mesh.position.y = 0.1 + Math.abs(Math.sin(elapsed * 2.3 + b.phase)) * 0.15;
    }
  }
}
