import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { PHONICS_LETTERS, pickRandom, shuffle } from '../data/curriculum.js';

/**
 * Minigame 8: Space-Rock Letter Match
 * Teaches: Matching uppercase letters to lowercase letters by cracking Toph's space meteorites!
 */
export class MeteorLetterHuntGame extends MiniGame {
  static meta = {
    id: 'meteor-letter-hunt',
    title: 'Space-Rock Letters',
    subtitle: 'Crack the space meteorite with the matching lowercase letter!',
    category: 'reading',
    skills: ['uppercase-lowercase', 'letter-recognition'],
    themes: ['avatar', 'metalbenders'],
    icon: '☄️',
    color: '#14b8a6',
    rounds: 5,
    sticker: {
      id: 'sticker-space-rock',
      name: 'Space-Rock Metalbender',
      emoji: '☄️'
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
      skyTop: 0x0b1f2a,
      fogColor: 0x0b1f2a,
      moonColor: 0x5eead4
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 8.8,
      topColor: 0x1e293b,
      rimColor: 0x0f766e
    });
    this.group.add(stage);

    // Earthbending Stone Pedestal
    const ped = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 2.0, 1.6),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })
    );
    ped.position.set(0, 1.0, -2.0);
    ped.castShadow = true;
    this.group.add(ped);
  }

  onRoundStart(_roundIndex, level) {
    const count = level === 1 ? 3 : 4;
    // Choose distinct-looking letters in Level 1; allow look-alikes like b/d/p/q in Level 3!
    const pool = shuffle(PHONICS_LETTERS).slice(0, count);
    const target = pickRandom(pool);
    this.target = target;

    // Giant Uppercase letter high on the Earthbending monolith
    const monoTile = MeshFactory.createBlockTile(target.letter, {
      width: 2.1,
      height: 2.0,
      depth: 0.45,
      color: 0x0f766e,
      bg: '#042f2e',
      fg: '#ffffff',
      border: '#5eead4',
      subtext: `${target.emoji} ${target.word}`
    });
    monoTile.position.set(0, 2.95, -2.0);
    this.roundGroup.add(monoTile);

    // Floating meteorites with lowercase letters in lower foreground
    this.meteorites = [];
    pool.forEach((entry, idx) => {
      const met = MeshFactory.createMeteorite(entry.lower, { scale: 0.92 });
      const x = (idx - (pool.length - 1) / 2) * 2.65;
      met.position.set(x, 0.9, 2.8);
      this.roundGroup.add(met);
      this.meteorites.push({ mesh: met, entry, phase: idx * 0.95 });
      this.makeClickable(met, () => this._crackMeteor(entry, met));
    });

    this.ctx.hud.setPrompt({
      display: `☄️ Find little "${target.lower}" for big "${target.letter}"!`,
      spoken: `Space rock metalbending! Find the little letter ${target.lower} that matches big ${target.letter}!`
    });

    this.ctx.hud.setChoices(
      pool.map((entry) => ({
        label: entry.lower,
        sublabel: '☄️ Space Rock',
        color: '#0d9488',
        onClick: () => this._crackMeteor(entry, null)
      }))
    );
  }

  _crackMeteor(entry, meteorMesh) {
    if (entry.letter === this.target.letter) {
      this.ctx.audio.playMetalBend();
      this.winRound({
        spokenPraise: `Cracked it! Big ${entry.letter} and little ${entry.lower} match!`,
        bannerText: `☄️ ${entry.letter} & ${entry.lower} — Metalbent!`,
        burstPos: meteorMesh ? meteorMesh.position.clone() : new THREE.Vector3(0, 2, 1.8),
        burstType: 'metal'
      });
    } else {
      this.nudgeWrong({
        hint: `That rock has little ${entry.lower}. Look for little ${this.target.lower} for ${this.target.letter}!`,
        mesh: meteorMesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    for (const m of this.meteorites || []) {
      m.mesh.position.y = 0.9 + Math.sin(elapsed * 2.3 + m.phase) * 0.14;
      m.mesh.rotation.y = Math.sin(elapsed * 1.1 + m.phase) * 0.25;
    }
  }
}
