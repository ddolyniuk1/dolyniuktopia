import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

const TOOL_PUZZLES = [
  {
    prompt: 'Raindrops are falling on Pluto! Which Mouseketool keeps us dry?',
    spoken: 'Oh Toodles! Raindrops are falling on Pluto! Which Mouseketool keeps us dry?',
    answer: 'Umbrella',
    kind: 'umbrella',
    decoys: [
      { label: 'Key', kind: 'key' },
      { label: 'Ladder', kind: 'ladder' },
      { label: 'Magnifier', kind: 'magnifying' }
    ]
  },
  {
    prompt: 'Donald needs to reach the high Clubhouse shelf! Pick the right tool!',
    spoken: 'Oh Toodles! Donald needs to reach the high Clubhouse shelf! Which Mouseketool helps us climb up?',
    answer: 'Ladder',
    kind: 'ladder',
    decoys: [
      { label: 'Umbrella', kind: 'umbrella' },
      { label: 'Key', kind: 'key' },
      { label: 'Magnifier', kind: 'magnifying' }
    ]
  },
  {
    prompt: 'The Clubhouse Treasure Chest is locked! Which Mouseketool opens it?',
    spoken: 'Oh Toodles! The treasure chest is locked! Which Mouseketool unlocks it?',
    answer: 'Key',
    kind: 'key',
    decoys: [
      { label: 'Umbrella', kind: 'umbrella' },
      { label: 'Ladder', kind: 'ladder' },
      { label: 'Magnifier', kind: 'magnifying' }
    ]
  },
  {
    prompt: 'Mickey wants to see tiny ladybugs up close! Which Mouseketool zooms in?',
    spoken: 'Oh Toodles! Mickey wants to look closely at tiny ladybugs! Which Mouseketool zooms in?',
    answer: 'Magnifier',
    kind: 'magnifying',
    decoys: [
      { label: 'Key', kind: 'key' },
      { label: 'Umbrella', kind: 'umbrella' },
      { label: 'Ladder', kind: 'ladder' }
    ]
  }
];

const SHAPE_PUZZLES = [
  { id: 'circle', label: 'Circle', color: 0xef4444, clue: 'round with zero corners' },
  { id: 'triangle', label: 'Triangle', color: 0xfacc15, clue: 'has 3 pointy sides' },
  { id: 'square', label: 'Square', color: 0x38bdf8, clue: 'has 4 equal sides' },
  { id: 'star', label: 'Star', color: 0xf59e0b, clue: 'has 5 glowing points' },
  { id: 'cube', label: 'Cube', color: 0x22c55e, clue: 'a 3D box with 6 square faces' },
  { id: 'sphere', label: 'Sphere', color: 0xa855f7, clue: 'a 3D ball shape' }
];

/**
 * Mickey Mouse Clubhouse Game 1: Oh Toodles! Mouseketool Match
 * Teaches: Practical logic, 2D/3D shape attributes, and Mystery Mouseketool math!
 */
export class MickeyToodlesToolsGame extends MiniGame {
  static meta = {
    id: 'mickey-toodles-tools',
    title: 'Oh Toodles! Mouseketools',
    subtitle: 'Call Toodles to pick the right tool, shape, or mystery math key!',
    category: 'math',
    skills: ['shapes', 'problem-solving', 'logic', 'addition'],
    themes: ['mickey', 'clubhouse'],
    icon: '🧰',
    color: '#dc2626',
    rounds: 5,
    sticker: {
      id: 'sticker-mickey-toodles',
      name: 'Super Mouseketool Helper',
      emoji: '🧰'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 6.0, 13.5),
      lookAt: new THREE.Vector3(0, 1.5, -0.3)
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
      radius: 9.2,
      topColor: 0x16a34a,
      rimColor: 0xdc2626
    });
    this.group.add(stage);

    const clubhouse = MeshFactory.createClubhouse({ scale: 0.9 });
    clubhouse.position.set(-6.3, 0.08, -2.8);
    clubhouse.rotation.y = 0.45;
    this.group.add(clubhouse);

    this.toodles = MeshFactory.createToodles({ scale: 0.95 });
    this.toodles.position.set(0, 2.7, -2.2);
    this.group.add(this.toodles);
  }

  onRoundStart(roundIndex, level) {
    const mode = roundIndex % 3;
    const optionCount = level === 1 ? 3 : 4;

    if (mode === 0) {
      // Practical Mouseketool Logic
      const puz = TOOL_PUZZLES[Math.floor(Math.random() * TOOL_PUZZLES.length)];
      const opts = shuffle([
        { label: puz.answer, kind: puz.kind, correct: true },
        ...shuffle(puz.decoys).slice(0, optionCount - 1).map((d) => ({ ...d, correct: false }))
      ]);

      this._renderToolChoices(opts, puz.prompt, puz.spoken, 'Great Mouseketool!');
    } else if (mode === 1) {
      // Shape Door Lock Puzzle
      const pool = level === 1 ? SHAPE_PUZZLES.slice(0, 4) : SHAPE_PUZZLES;
      const target = pool[Math.floor(Math.random() * pool.length)];
      const decoys = shuffle(pool.filter((s) => s.id !== target.id)).slice(0, optionCount - 1);
      const opts = shuffle([target, ...decoys]);

      const hudChoices = [];
      opts.forEach((sp, idx) => {
        const x = (idx - (opts.length - 1) / 2) * 2.55;
        const wrap = new THREE.Group();
        wrap.position.set(x, 1.35, 1.8);

        const shapeMesh = MeshFactory.createGeometryShape(sp.id, sp.color, { scale: 1.05 });
        wrap.add(shapeMesh);
        this.roundGroup.add(wrap);

        const onPick = () => {
          if (sp.id === target.id) {
            this.winRound({
              spokenPraise: `Hot dog! ${target.label} unlocks the Clubhouse!`,
              bannerText: `⭐ ${target.label}!`,
              burstPos: wrap.position.clone()
            });
          } else {
            this.nudgeWrong({ hint: `Find the shape that ${target.clue}!`, mesh: wrap });
          }
        };

        this.makeClickable(wrap, onPick);
        hudChoices.push({
          label: sp.label,
          color: `#${new THREE.Color(sp.color).getHexString()}`,
          onClick: onPick
        });
      });

      this.ctx.hud.setPrompt({
        display: `🧰 Oh Toodles! Which shape ${target.clue}?`,
        spoken: `Oh Toodles! Find the Mouseketool shape that ${target.clue}!`
      });
      this.ctx.hud.setChoices(hudChoices);
    } else {
      // Mystery Mouseketool Math Key
      const a = level === 1 ? 2 + Math.floor(Math.random() * 4) : 4 + Math.floor(Math.random() * 7);
      const b = level === 1 ? 1 + Math.floor(Math.random() * 4) : 3 + Math.floor(Math.random() * (level >= 3 ? 8 : 5));
      const ans = level >= 4 ? a * 2 + b : a + b;
      const eqStr = level >= 4 ? `${a} × 2 + ${b} = ?` : `${a} + ${b} = ?`;
      const spokenStr = level >= 4
        ? `Mystery Mouseketool math! What is ${a} times 2 plus ${b}?`
        : `Mystery Mouseketool math! What is ${a} plus ${b}?`;

      const board = MeshFactory.createMickeyBadge(eqStr, {
        color: 0xdc2626,
        bg: '#0f172a',
        border: '#facc15',
        scale: 1.2
      });
      board.position.set(3.8, 2.0, -1.6);
      this.roundGroup.add(board);

      const vals = new Set([ans]);
      while (vals.size < optionCount) {
        const delta = (Math.floor(Math.random() * 7) - 3) || 2;
        vals.add(Math.max(1, ans + delta));
      }
      const choices = shuffle(Array.from(vals));
      const colors = [0xef4444, 0x2563eb, 0xfacc15, 0x22c55e];
      const hudChoices = [];

      choices.forEach((v, idx) => {
        const x = (idx - (choices.length - 1) / 2) * 2.55;
        const badge = MeshFactory.createMickeyBadge(String(v), {
          color: colors[idx % colors.length],
          scale: 0.95
        });
        badge.position.set(x, 1.35, 1.8);
        this.roundGroup.add(badge);

        const onPick = () => {
          if (v === ans) {
            this.winRound({
              spokenPraise: `Mystery Mouseketool solved! The answer is ${ans}!`,
              bannerText: `🧰 ${ans}!`,
              burstPos: badge.position.clone()
            });
          } else {
            this.nudgeWrong({ hint: `Try counting ${eqStr.replace('= ?', '')} again!`, mesh: badge });
          }
        };

        this.makeClickable(badge, onPick);
        hudChoices.push({
          label: String(v),
          color: `#${new THREE.Color(colors[idx % colors.length]).getHexString()}`,
          onClick: onPick
        });
      });

      this.ctx.hud.setPrompt({
        display: `🧰 Mystery Mouseketool: ${eqStr}`,
        spoken: spokenStr
      });
      this.ctx.hud.setChoices(hudChoices);
    }
  }

  _renderToolChoices(opts, display, spoken, praise) {
    const hudChoices = [];
    const colors = ['#ef4444', '#2563eb', '#eab308', '#16a34a'];

    opts.forEach((opt, idx) => {
      const x = (idx - (opts.length - 1) / 2) * 2.6;
      const wrap = new THREE.Group();
      wrap.position.set(x, 1.35, 1.75);

      const prop = MeshFactory.createMouseketoolProp(opt.kind, { scale: 1.05 });
      prop.position.y = 0.25;
      wrap.add(prop);

      const tag = MeshFactory.createBlockTile(opt.label, {
        width: 1.85,
        height: 0.65,
        depth: 0.16,
        color: 0x1e293b,
        bg: '#0f172a',
        border: '#facc15'
      });
      tag.position.y = -0.82;
      wrap.add(tag);
      this.roundGroup.add(wrap);

      const onPick = () => {
        if (opt.correct) {
          this.winRound({
            spokenPraise: `${praise} ${opt.label} saved the day!`,
            bannerText: `🧰 ${opt.label}!`,
            burstPos: wrap.position.clone()
          });
        } else {
          this.nudgeWrong({ hint: `Think about which tool fits that job!`, mesh: wrap });
        }
      };

      this.makeClickable(wrap, onPick);
      hudChoices.push({
        label: opt.label,
        color: colors[idx % colors.length],
        onClick: onPick
      });
    });

    this.ctx.hud.setPrompt({ display, spoken });
    this.ctx.hud.setChoices(hudChoices);
  }

  onUpdate(_dt, elapsed) {
    if (this.toodles) {
      this.toodles.position.y = 2.7 + Math.sin(elapsed * 2.2) * 0.14;
      this.toodles.rotation.y = Math.sin(elapsed * 0.9) * 0.22;
    }
  }
}
