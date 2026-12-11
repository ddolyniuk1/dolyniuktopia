import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { ENGLISH_SOUND_RULES, PHONICS_LETTERS, RHYME_FAMILIES, shuffle } from '../data/curriculum.js';

const INVADER_COLORS = [0x22d3ee, 0xec4899, 0x4ade80, 0xfacc15];

/**
 * Retro Arcade Game 2: Space Invaders Blaster (Space Invaders Learning Spin!)
 * Steer the starfighter (A/D or Arrows) and press Space to fire neon lasers—or click/tap
 * an alien ship directly—to blast the invader carrying the matching letter, rhyme, or math answer!
 */
export class ArcadeSpaceInvadersPhonicsGame extends MiniGame {
  static meta = {
    id: 'arcade-space-invaders',
    title: 'Space Invaders Blaster',
    subtitle: 'Pilot your starfighter & zap the alien with the right phonics or math answer!',
    category: 'both',
    skills: ['letter-matching', 'digraphs', 'rhyming', 'addition', 'multiplication'],
    themes: ['arcade', 'retro'],
    icon: '🛸',
    color: '#22d3ee',
    rounds: 5,
    sticker: {
      id: 'sticker-arcade-invaders',
      name: 'Galactic Phonics Ace',
      emoji: '🛸'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 6.8, 13.8),
      lookAt: new THREE.Vector3(0, 1.5, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x050214,
      skyHorizon: 0x3b0764,
      fogColor: 0x1e1b4b,
      moonColor: 0x22d3ee
    };
  }

  onSetup() {
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.35, 11),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 })
    );
    deck.position.set(0, -0.18, 0.4);
    deck.receiveShadow = true;
    this.group.add(deck);

    // Glowing arcade rail
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(14.6, 0.14, 0.25),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    rail.position.set(0, 0.08, 4.4);
    this.group.add(rail);

    // Neon Starfighter ship
    this.ship = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xbe185d, emissiveIntensity: 0.4 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 1.15), hullMat);
    body.position.y = 0.35;
    this.ship.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.75, 4), wingMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, 0.38, -0.85);
    this.ship.add(nose);
    for (const wx of [-0.65, 0.65]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.75), wingMat);
      wing.position.set(wx, 0.28, 0.15);
      this.ship.add(wing);
    }
    this.shipX = 0;
    this.ship.position.set(0, 0.1, 4.4);
    this.group.add(this.ship);
  }

  _buildMission(roundIndex, level) {
    const mode = roundIndex % 3;
    if (mode === 0) {
      // Phonics: Uppercase -> Lowercase OR Sound rule
      if (level <= 2) {
        const target = PHONICS_LETTERS[Math.floor(Math.random() * PHONICS_LETTERS.length)];
        const decoys = shuffle(PHONICS_LETTERS.filter((p) => p.letter !== target.letter)).slice(0, 3);
        return {
          display: `🛸 Blast the alien with lowercase "${target.lower}" for big "${target.letter}"!`,
          spoken: `Space mission! Blast the alien carrying the little letter ${target.lower} for big ${target.letter}!`,
          answer: target.lower,
          options: shuffle([target.lower, ...decoys.map((d) => d.lower)])
        };
      }
      const rule = ENGLISH_SOUND_RULES[Math.floor(Math.random() * ENGLISH_SOUND_RULES.length)];
      return {
        display: `🛸 ${rule.emoji} Blast the sound team that completes "${rule.blank}" (${rule.word})!`,
        spoken: `${rule.spokenRule} Blast the sound team that finishes ${rule.word}!`,
        answer: rule.team,
        options: shuffle([rule.team, ...rule.decoys])
      };
    }

    if (mode === 1) {
      // Rhyme Blaster
      const fam = RHYME_FAMILIES[Math.floor(Math.random() * RHYME_FAMILIES.length)];
      const [cue, ans] = shuffle([...fam.words]);
      const others = RHYME_FAMILIES.filter((f) => f.family !== fam.family).flatMap((f) => f.words.map((w) => w.word));
      return {
        display: `🛸 Blast the alien word that rhymes with ${cue.word}!`,
        spoken: `Blast the alien carrying a word that rhymes with ${cue.word}!`,
        answer: ans.word,
        options: shuffle([ans.word, ...shuffle(others).slice(0, 3)])
      };
    }

    // Alien Math Blaster
    const a = level === 1 ? 2 + Math.floor(Math.random() * 5) : 4 + Math.floor(Math.random() * 7);
    const b = level === 1 ? 1 + Math.floor(Math.random() * 4) : 2 + Math.floor(Math.random() * 6);
    const isMul = level >= 3;
    const ans = isMul ? a * b : a + b;
    const eq = isMul ? `${a} × ${b}` : `${a} + ${b}`;
    const opts = new Set([ans]);
    while (opts.size < 4) {
      const d = (Math.floor(Math.random() * 7) - 3) || 2;
      opts.add(Math.max(1, ans + d));
    }
    return {
      display: `🛸 Blast the alien shield equal to ${eq}! (A/D + Space or Click Alien!)`,
      spoken: `Blast the alien carrying the answer to ${isMul ? `${a} times ${b}` : `${a} plus ${b}`}!`,
      answer: String(ans),
      options: shuffle(Array.from(opts).map(String))
    };
  }

  onRoundStart(roundIndex, level) {
    this.mission = this._buildMission(roundIndex, level);
    this.lasers = [];
    this.fireCooldown = 0;
    this.shipX = 0;
    this.ship.position.x = 0;

    this.invaders = [];
    const hudChoices = [];

    this.mission.options.forEach((opt, idx) => {
      const baseX = (idx - 1.5) * 3.1;
      const col = INVADER_COLORS[idx % INVADER_COLORS.length];
      const invMesh = MeshFactory.createPixelInvader({ color: col, label: opt, scale: 1.05 });
      invMesh.position.set(baseX, 1.35, -2.0);
      this.roundGroup.add(invMesh);

      const invObj = { mesh: invMesh, label: opt, baseX, x: baseX, alive: true };
      this.invaders.push(invObj);

      const fireAtInvader = () => {
        if (!invObj.alive || this.locked) return;
        this.shipX = invObj.x;
        this.ship.position.x = this.shipX;
        this._spawnLaser(invObj.x);
      };

      this.makeClickable(invMesh, fireAtInvader, { hoverScale: 1.1 });
      hudChoices.push({
        label: opt,
        color: `#${new THREE.Color(col).getHexString()}`,
        onClick: fireAtInvader
      });
    });

    this.ctx.hud.setPrompt({ display: this.mission.display, spoken: this.mission.spoken });
    this.ctx.hud.setChoices(hudChoices);
  }

  _spawnLaser(xPos = this.shipX) {
    if (this.fireCooldown > 0 || this.locked) return;
    this.fireCooldown = 0.28;
    this.ctx.audio.playLaserPew();
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(xPos, 0.65, 3.6);
    this.roundGroup.add(bolt);
    this.lasers.push({ mesh: bolt, x: xPos, z: 3.6, active: true });
  }

  onKeyDown(code, ev) {
    if (code === 'Space' || code === 'Enter') {
      if (ev) ev.preventDefault();
      this._spawnLaser(this.shipX);
    }
  }

  onUpdate(dt, elapsed) {
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);

    const left = this.isKeyDown('KeyA') || this.isKeyDown('ArrowLeft');
    const right = this.isKeyDown('KeyD') || this.isKeyDown('ArrowRight');
    const move = (right ? 1 : 0) - (left ? 1 : 0);
    if (move !== 0 && !this.locked) {
      this.shipX = THREE.MathUtils.clamp(this.shipX + move * 9.5 * dt, -6.2, 6.2);
      this.ship.position.x = this.shipX;
    }

    // Gentle side-to-side Space Invaders march
    const sway = Math.sin(elapsed * 1.45) * 1.15;
    for (const inv of this.invaders) {
      if (!inv.alive) continue;
      inv.x = inv.baseX + sway;
      inv.mesh.position.set(inv.x, 1.35 + Math.sin(elapsed * 3.5 + inv.baseX) * 0.14, -2.0);
    }

    // Update laser bolts
    for (const b of this.lasers) {
      if (!b.active) continue;
      b.z -= 18 * dt;
      b.mesh.position.z = b.z;

      for (const inv of this.invaders) {
        if (!inv.alive) continue;
        if (Math.abs(b.z - -2.0) < 0.9 && Math.abs(b.x - inv.x) < 1.1) {
          b.active = false;
          b.mesh.visible = false;
          if (inv.label === this.mission.answer) {
            inv.alive = false;
            inv.mesh.visible = false;
            this.winRound({
              spokenPraise: `Direct hit! ${this.mission.answer}!`,
              bannerText: `🛸 Zapped ${this.mission.answer}!`,
              burstPos: inv.mesh.position.clone()
            });
          } else {
            this.nudgeWrong({ hint: `Shield deflected! Look for ${this.mission.answer}!`, mesh: inv.mesh });
          }
          break;
        }
      }

      if (b.z < -4.5) {
        b.active = false;
        b.mesh.visible = false;
      }
    }
  }
}
