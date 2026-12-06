import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { PHONICS_LETTERS, pickRandom, shuffle } from '../data/curriculum.js';

/**
 * Minigame 3: Police Phonics Patrol
 * Teaches: Letter recognition & beginning phonics sounds with flashing Police Cruiser spotlight!
 */
export class PolicePhonicsPatrolGame extends MiniGame {
  static meta = {
    id: 'police-phonics-patrol',
    title: 'Police Phonics Patrol',
    subtitle: 'Aim the police spotlight at the matching letter!',
    category: 'reading',
    skills: ['letter-recognition', 'phonics'],
    themes: ['police', 'halloween'],
    icon: '🚓',
    color: '#2563eb',
    rounds: 5,
    sticker: {
      id: 'sticker-police-cruiser',
      name: 'Phonics Patrol Badge',
      emoji: '🚓'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.4, 12.6),
      lookAt: new THREE.Vector3(0, 1.4, -0.4)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0f172a,
      fogColor: 0x172554,
      moonColor: 0xbae6fd
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.0,
      topColor: 0x1e293b,
      rimColor: 0x1d4ed8
    });
    this.group.add(stage);

    this.cruiser = MeshFactory.createPoliceCruiser({ scale: 0.92 });
    this.cruiser.position.set(-3.2, 0.08, 2.4);
    this.cruiser.rotation.y = Math.PI / 3;
    this.group.add(this.cruiser);

    // Police spotlight cone
    const coneGeo = new THREE.ConeGeometry(1.4, 5.8, 20, 1, true);
    coneGeo.translate(0, -2.9, 0);
    coneGeo.rotateX(Math.PI / 2);
    this.spotlightCone = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.spotlightCone.position.set(-2.5, 1.2, 1.8);
    this.group.add(this.spotlightCone);
  }

  onRoundStart(_roundIndex, level) {
    const count = level === 1 ? 3 : 4;
    const pool = shuffle(PHONICS_LETTERS).slice(0, count);
    const target = pickRandom(pool);
    this.target = target;

    this.suspects = [];
    pool.forEach((entry, idx) => {
      const x = (idx - (pool.length - 1) / 2) * 2.85;
      const station = new THREE.Group();
      station.position.set(x, 0.08, -1.4);

      const tile = MeshFactory.createBlockTile(entry.letter, {
        width: 1.85,
        height: 1.85,
        depth: 0.42,
        color: 0x1d4ed8,
        bg: '#0f172a',
        fg: '#ffffff',
        border: '#60a5fa',
        emoji: entry.emoji,
        subtext: level === 1 ? entry.word : ''
      });
      tile.position.set(0, 1.15, 0.3);
      station.add(tile);

      // Spooky suspect perched joyfully above each crate so it's never hidden!
      const prop =
        idx % 3 === 0
          ? MeshFactory.createGhost({ scale: 0.68 })
          : idx % 3 === 1
          ? MeshFactory.createPumpkin({ scale: 0.66 })
          : MeshFactory.createSkeleton({ scale: 0.68, hatColor: 0x1d4ed8 });
      prop.position.set(0, 2.15, 0.25);
      station.add(prop);

      this.roundGroup.add(station);
      this.suspects.push({ station, entry });
      this.makeClickable(station, () => this._catchSuspect(entry, station));
    });

    this.spotlightCone.lookAt(0, 1.3, -1.6);

    const promptSpoken = `Police dispatch! Find the letter ${target.letter}! ${target.hint}`;
    this.ctx.hud.setPrompt({
      display: `🚓 Find Letter "${target.letter}" (${target.emoji} ${target.word})`,
      spoken: promptSpoken
    });

    this.ctx.hud.setChoices(
      pool.map((entry) => ({
        label: entry.letter,
        sublabel: level === 1 ? `${entry.emoji} ${entry.word}` : entry.emoji,
        color: '#2563eb',
        onClick: () => this._catchSuspect(entry, null)
      }))
    );
  }

  _catchSuspect(entry, stationMesh) {
    if (entry.letter === this.target.letter) {
      this.ctx.audio.playSirenChirp();
      if (stationMesh) {
        this.spotlightCone.lookAt(stationMesh.position.x, 1.3, stationMesh.position.z);
      }
      this.winRound({
        spokenPraise: `Got it! ${entry.letter} is for ${entry.word}!`,
        bannerText: `🚨 ${entry.letter} — ${entry.emoji} ${entry.word}!`,
        burstPos: stationMesh ? stationMesh.position.clone().add(new THREE.Vector3(0, 1.8, 0)) : new THREE.Vector3(0, 2, -1),
        burstType: 'stars'
      });
    } else {
      const hint = `That is ${entry.letter} for ${entry.word}. Listen for ${this.target.letter}! ${this.target.hint}`;
      this.nudgeWrong({ hint, mesh: stationMesh });
    }
  }

  onUpdate(_dt, elapsed) {
    const redOn = Math.sin(elapsed * 12) > 0;
    if (this.cruiser.userData.redLight && this.cruiser.userData.blueLight) {
      this.cruiser.userData.redLight.emissiveIntensity = redOn ? 2.4 : 0.2;
      this.cruiser.userData.blueLight.emissiveIntensity = redOn ? 0.2 : 2.4;
    }
    this.cruiser.position.y = 0.08 + Math.sin(elapsed * 6) * 0.025;
  }
}
