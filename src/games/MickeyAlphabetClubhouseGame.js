import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { PHONICS_LETTERS, shuffle } from '../data/curriculum.js';

const CLUBHOUSE_WORDS = {
  1: [
    { clue: 'M _ _ S E', blank: 'MOUSE', display: '_ O U S E', ans: 'M', emoji: '🐭', spoken: 'Mouse starts with which letter?' },
    { clue: 'D _ G', blank: 'DOG', display: '_ O G', ans: 'D', emoji: '🐶', spoken: 'Pluto is a dog! Dog starts with which letter?' },
    { clue: 'B _ W', blank: 'BOW', display: '_ O W', ans: 'B', emoji: '🎀', spoken: 'Minnie wears a pink bow! Bow starts with which letter?' },
    { clue: 'H _ T', blank: 'HAT', display: '_ A T', ans: 'H', emoji: '🎩', spoken: 'Goofy wears a tall hat! Hat starts with which letter?' },
    { clue: 'S _ N', blank: 'SUN', display: '_ U N', ans: 'S', emoji: '☀️', spoken: 'Shining sun! Sun starts with which letter?' }
  ],
  2: [
    { blank: 'PLAY', display: 'Let us ___ at the Clubhouse!', ans: 'PLAY', decoys: ['STOP', 'BLUE', 'FISH'], emoji: '🎮', spoken: 'Which word fits? Let us ___ at the Clubhouse!' },
    { blank: 'LOOK', display: '___ up at Toodles!', ans: 'LOOK', decoys: ['JUMP', 'CAKE', 'BOOK'], emoji: '👀', spoken: 'Which word fits? ___ up at Toodles!' },
    { blank: 'COME', display: '___ inside the Clubhouse!', ans: 'COME', decoys: ['COLD', 'DOOR', 'TREE'], emoji: '🏠', spoken: 'Which word fits? ___ inside the Clubhouse!' },
    { blank: 'STAR', display: 'Mickey won a gold ___!', ans: 'STAR', decoys: ['CAR', 'FROG', 'MOON'], emoji: '⭐', spoken: 'Which word fits? Mickey won a gold ___!' },
    { blank: 'HELP', display: 'Toodles came to ___ us!', ans: 'HELP', decoys: ['SLEEP', 'BOAT', 'RAIN'], emoji: '🧰', spoken: 'Which word fits? Toodles came to ___ us!' }
  ],
  3: [
    { blank: 'FRIEND', display: 'Donald is Mickey’s best ___!', ans: 'FRIEND', decoys: ['CLOUD', 'APPLE', 'TRAIN'], emoji: '🤝', spoken: 'Which word fits? Donald is Mickeys best ___!' },
    { blank: 'HAPPY', display: 'Everyone did a ___ dance!', ans: 'HAPPY', decoys: ['HEAVY', 'ROCKY', 'SLEEPY'], emoji: '😄', spoken: 'Which word fits? Everyone did a ___ dance!' },
    { blank: 'BRIGHT', display: 'The yellow sun is so ___!', ans: 'BRIGHT', decoys: ['NIGHT', 'SMALL', 'QUIET'], emoji: '☀️', spoken: 'Which word fits? The yellow sun is so ___!' },
    { blank: 'MAGIC', display: 'Meeska Mooska ___ words!', ans: 'MAGIC', decoys: ['MUDDY', 'STONE', 'EMPTY'], emoji: '✨', spoken: 'Which word fits? Meeska Mooska ___ words!' },
    { blank: 'TOGETHER', display: 'We solve puzzles ___!', ans: 'TOGETHER', decoys: ['YESTERDAY', 'OUTSIDE', 'NOTHING'], emoji: '🧩', spoken: 'Which word fits? We solve puzzles ___!' }
  ]
};

/**
 * Mickey Mouse Clubhouse Game 3: Clubhouse Word Hunt
 * Teaches: Beginning phonics letters (Lv 1) and sight-word / sentence reading (Lv 2–4)!
 */
export class MickeyAlphabetClubhouseGame extends MiniGame {
  static meta = {
    id: 'mickey-alphabet-clubhouse',
    title: 'Clubhouse Word Hunt',
    subtitle: 'Find the matching starting letter or Clubhouse sight word!',
    category: 'reading',
    skills: ['letter-sounds', 'sight-words', 'reading-comprehension'],
    themes: ['mickey', 'clubhouse'],
    icon: '📖',
    color: '#2563eb',
    rounds: 5,
    sticker: {
      id: 'sticker-mickey-reader',
      name: 'Clubhouse Word Star',
      emoji: '📖'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.5, 12.4),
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
      topColor: 0x15803d,
      rimColor: 0x2563eb
    });
    this.group.add(stage);

    this.toodles = MeshFactory.createToodles({ scale: 0.95 });
    this.toodles.position.set(-5.2, 2.2, -2.0);
    this.group.add(this.toodles);
  }

  onRoundStart(_roundIndex, level) {
    const tier = level === 1 ? 1 : level === 2 ? 2 : 3;
    const bank = CLUBHOUSE_WORDS[tier];
    const item = bank[Math.floor(Math.random() * bank.length)];

    const screenCard = MeshFactory.createBlockTile(item.display, {
      width: 5.8,
      height: 1.45,
      color: 0x1e1b4b,
      bg: '#0f172a',
      fg: '#ffffff',
      border: '#facc15',
      emoji: item.emoji
    });
    screenCard.position.set(0.6, 2.7, -1.6);
    this.roundGroup.add(screenCard);

    let options;
    if (tier === 1) {
      const decoys = shuffle(PHONICS_LETTERS.filter((p) => p.letter !== item.ans))
        .slice(0, 3)
        .map((p) => p.letter);
      options = shuffle([item.ans, ...decoys]);
    } else {
      const maxOpts = level >= 4 ? 4 : 3;
      options = shuffle([item.ans, ...item.decoys.slice(0, maxOpts - 1)]);
    }

    const colors = [0xef4444, 0x2563eb, 0xfacc15, 0x22c55e];
    const hudChoices = [];

    options.forEach((opt, idx) => {
      const x = (idx - (options.length - 1) / 2) * 2.55;
      const badge = MeshFactory.createMickeyBadge(opt, {
        color: colors[idx % colors.length],
        scale: 0.95
      });
      badge.position.set(x, 1.05, 1.85);
      this.roundGroup.add(badge);

      const onPick = () => {
        if (opt === item.ans) {
          this.winRound({
            spokenPraise: `Hot dog! ${item.blank}!`,
            bannerText: `${item.emoji} ${item.blank}!`,
            burstPos: badge.position.clone()
          });
        } else {
          this.nudgeWrong({ hint: `Listen closely and read the clue again!`, mesh: badge });
        }
      };

      this.makeClickable(badge, onPick);
      hudChoices.push({
        label: opt,
        color: `#${new THREE.Color(colors[idx % colors.length]).getHexString()}`,
        onClick: onPick
      });
    });

    this.ctx.hud.setPrompt({
      display: `${item.emoji} ${item.display}`,
      spoken: item.spoken
    });
    this.ctx.hud.setChoices(hudChoices);
  }

  onUpdate(_dt, elapsed) {
    if (this.toodles) {
      this.toodles.position.y = 2.2 + Math.sin(elapsed * 2.1) * 0.16;
    }
  }
}
