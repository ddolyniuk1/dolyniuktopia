import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

const DANCE_COLORS = [
  { name: 'RED', hex: 0xef4444, css: '#ef4444', emoji: '🔴' },
  { name: 'YELLOW', hex: 0xfacc15, css: '#eab308', emoji: '🟡' },
  { name: 'BLUE', hex: 0x2563eb, css: '#2563eb', emoji: '🔵' },
  { name: 'GREEN', hex: 0x22c55e, css: '#16a34a', emoji: '🟢' }
];

/**
 * Mickey Mouse Clubhouse Game 2: Hot Dog! Count & Patterns
 * Teaches: Skip-counting (2s, 5s, 10s), color dance patterns (ABAB, AABB, ABC), and Clubhouse addition!
 */
export class MickeyHotDogDanceCountGame extends MiniGame {
  static meta = {
    id: 'mickey-hotdog-math',
    title: 'Hot Dog! Count & Patterns',
    subtitle: 'Solve skip-counting sequences and dance-floor color patterns!',
    category: 'math',
    skills: ['skip-counting', 'patterns', 'addition', 'sequencing'],
    themes: ['mickey', 'clubhouse'],
    icon: '🌭',
    color: '#eab308',
    rounds: 5,
    sticker: {
      id: 'sticker-mickey-hotdog',
      name: 'Hot Dog Dance Pro',
      emoji: '🌭'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.7, 12.6),
      lookAt: new THREE.Vector3(0, 1.55, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0369a1,
      skyHorizon: 0x7dd3fc,
      fogColor: 0x38bdf8,
      moonColor: 0xfde047
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.0,
      topColor: 0x1e293b,
      rimColor: 0xfacc15
    });
    this.group.add(stage);

    this.floorPads = [];
    DANCE_COLORS.forEach((c, idx) => {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.05, 0.16, 20),
        new THREE.MeshStandardMaterial({ color: c.hex, emissive: c.hex, emissiveIntensity: 0.35 })
      );
      pad.position.set((idx - 1.5) * 2.8, 0.12, -3.2);
      this.group.add(pad);
      this.floorPads.push(pad);
    });
  }

  onRoundStart(roundIndex, level) {
    if (roundIndex % 2 === 0) {
      // Skip-counting / number sequence on Mickey Badges!
      const step = level === 1 ? 1 : level === 2 ? 2 : level === 3 ? (Math.random() < 0.5 ? 2 : 5) : (Math.random() < 0.5 ? 5 : 10);
      const start = step === 1 ? 1 + Math.floor(Math.random() * 5) : step * (1 + Math.floor(Math.random() * 3));
      const seq = [start, start + step, start + step * 2, start + step * 3];
      const missingIdx = level === 1 ? 3 : 1 + Math.floor(Math.random() * 3);
      const answer = seq[missingIdx];

      seq.forEach((val, idx) => {
        const x = (idx - 1.5) * 2.2;
        const isMissing = idx === missingIdx;
        const badge = MeshFactory.createMickeyBadge(isMissing ? '?' : String(val), {
          color: isMissing ? 0xfacc15 : 0xdc2626,
          bg: isMissing ? '#422006' : '#0f172a',
          border: isMissing ? '#fef08a' : '#f87171',
          scale: 0.92
        });
        badge.position.set(x, 2.35, -1.6);
        this.roundGroup.add(badge);
      });

      const optCount = level === 1 ? 3 : 4;
      const opts = new Set([answer]);
      while (opts.size < optCount) {
        const delta = (Math.floor(Math.random() * 5) - 2) * step || step;
        opts.add(Math.max(1, answer + delta));
      }
      const shuffled = shuffle(Array.from(opts));
      const hudChoices = [];

      shuffled.forEach((val, idx) => {
        const x = (idx - (shuffled.length - 1) / 2) * 2.5;
        const col = DANCE_COLORS[idx % DANCE_COLORS.length];
        const btn = MeshFactory.createMickeyBadge(String(val), {
          color: col.hex,
          scale: 0.88
        });
        btn.position.set(x, 1.0, 2.1);
        this.roundGroup.add(btn);

        const onPick = () => {
          if (val === answer) {
            this.winRound({
              spokenPraise: `Hot dog! ${answer} completes the count!`,
              bannerText: `🌭 ${answer}!`,
              burstPos: btn.position.clone()
            });
          } else {
            this.nudgeWrong({ hint: `Count by ${step}s to find the missing number!`, mesh: btn });
          }
        };
        this.makeClickable(btn, onPick);
        hudChoices.push({ label: String(val), color: col.css, onClick: onPick });
      });

      const shown = seq.map((v, i) => (i === missingIdx ? '?' : v)).join(', ');
      this.ctx.hud.setPrompt({
        display: `🌭 Hot Dog Count! Fill the missing number: ${shown}`,
        spoken: `Hot dog! Count along to find the missing number! ${seq.map((v, i) => (i === missingIdx ? 'what' : v)).join(', ')}!`
      });
      this.ctx.hud.setChoices(hudChoices);
    } else {
      // Clubhouse Dance-Floor Pattern!
      const [cA, cB, cC] = shuffle([...DANCE_COLORS]);
      const pattern = level <= 2
        ? [cA, cB, cA, cB, cA]
        : level === 3
        ? [cA, cA, cB, cA, cA]
        : [cA, cB, cC, cA, cB];
      const answer = level <= 2 ? cB : level === 3 ? cB : cC;

      pattern.forEach((c, idx) => {
        const x = (idx - 2.5) * 1.65;
        const badge = MeshFactory.createMickeyBadge(c.emoji, {
          color: c.hex,
          scale: 0.72
        });
        badge.position.set(x, 2.35, -1.5);
        this.roundGroup.add(badge);
      });

      const qBadge = MeshFactory.createMickeyBadge('?', {
        color: 0x475569,
        bg: '#0f172a',
        border: '#fde047',
        scale: 0.76
      });
      qBadge.position.set(2.5 * 1.65, 2.35, -1.5);
      this.roundGroup.add(qBadge);

      const optPool = level === 1 ? [cA, cB, cC] : DANCE_COLORS;
      const shuffled = shuffle([...optPool]);
      const hudChoices = [];

      shuffled.forEach((col, idx) => {
        const x = (idx - (shuffled.length - 1) / 2) * 2.45;
        const btn = MeshFactory.createMickeyBadge(col.name, {
          color: col.hex,
          scale: 0.85
        });
        btn.position.set(x, 1.0, 2.1);
        this.roundGroup.add(btn);

        const onPick = () => {
          if (col.name === answer.name) {
            this.winRound({
              spokenPraise: `Hot dog dance! ${answer.name} comes next!`,
              bannerText: `${answer.emoji} ${answer.name}!`,
              burstPos: btn.position.clone()
            });
          } else {
            this.nudgeWrong({ hint: `Look at how the colors repeat in order!`, mesh: btn });
          }
        };
        this.makeClickable(btn, onPick);
        hudChoices.push({ label: col.name, sublabel: col.emoji, color: col.css, onClick: onPick });
      });

      this.ctx.hud.setPrompt({
        display: `🌭 Hot Dog Dance Pattern! Which color comes next?`,
        spoken: `Hot dog dance! Watch the pattern and tap the color that comes next!`
      });
      this.ctx.hud.setChoices(hudChoices);
    }
  }

  onUpdate(_dt, elapsed) {
    this.floorPads.forEach((pad, idx) => {
      pad.material.emissiveIntensity = 0.35 + Math.max(0, Math.sin(elapsed * 4 + idx * 1.4)) * 0.65;
    });
  }
}
