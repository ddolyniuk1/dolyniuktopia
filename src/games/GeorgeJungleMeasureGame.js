import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

const TOOL_PUZZLES = [
  {
    prompt: "George's Yellow Hat is stuck 9 feet up! George is 3 feet tall. Which ladder reaches 9 feet?",
    shortPrompt: '👒 Hat is 9 ft high, George is 3 ft tall. Which tool reaches?',
    answer: '6 ft Ladder',
    choices: [
      { label: '6 ft Ladder', emoji: '🪜' },
      { label: '2 ft Stool', emoji: '🪑' },
      { label: '1 ft Box', emoji: '📦' }
    ],
    explain: '3 feet plus a 6-foot ladder equals 9 feet!'
  },
  {
    prompt: '1 big Watermelon weighs as much as 4 Bananas! How many Bananas balance 2 Watermelons?',
    shortPrompt: '🍉 1 Watermelon = 4 Bananas. How many for 2 Watermelons?',
    answer: '8 Bananas',
    choices: [
      { label: '8 Bananas', emoji: '🍌' },
      { label: '5 Bananas', emoji: '🍌' },
      { label: '2 Bananas', emoji: '🍌' }
    ],
    explain: '4 bananas plus 4 bananas equals 8 bananas!'
  },
  {
    prompt: 'George needs to carry 12 heavy bananas across a river in a boat that holds 4 per trip. How many trips?',
    shortPrompt: '⛵ Boat holds 4 bananas per trip. How many trips for 12?',
    answer: '3 Trips',
    choices: [
      { label: '3 Trips', emoji: '⛵' },
      { label: '1 Trip', emoji: '⛵' },
      { label: '8 Trips', emoji: '⛵' }
    ],
    explain: '4 plus 4 plus 4 equals 12, so 3 trips!'
  },
  {
    prompt: 'A banana smoothie recipe uses 2 bananas per cup. How many bananas for 4 cups?',
    shortPrompt: '🥤 2 bananas per cup! How many bananas for 4 cups?',
    answer: '8 Bananas',
    choices: [
      { label: '8 Bananas', emoji: '🥤' },
      { label: '4 Bananas', emoji: '🥤' },
      { label: '6 Bananas', emoji: '🥤' }
    ],
    explain: '4 cups times 2 bananas each is 8 bananas!'
  }
];

/**
 * Curious George Game 4: Practical Jungle Puzzles & Measurement
 * Teaches: Measuring length with bananas, picnic capacity, weight equivalence, and real-world problem solving!
 */
export class GeorgeJungleMeasureGame extends MiniGame {
  static meta = {
    id: 'george-jungle-puzzles',
    title: 'George Practical Puzzles',
    subtitle: 'Measure bridges in bananas, pack baskets, and solve real puzzles!',
    category: 'both',
    skills: ['measurement', 'word-problems', 'capacity', 'practical-logic'],
    themes: ['george', 'bananas'],
    icon: '👒',
    color: '#16a34a',
    rounds: 5,
    sticker: {
      id: 'sticker-yellow-hat',
      name: 'Yellow Hat Problem Solver',
      emoji: '👒'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.6, 12.6),
      lookAt: new THREE.Vector3(0, 1.6, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x122b1a,
      fogColor: 0x122b1a,
      moonColor: 0xfde047
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.2,
      topColor: 0x15803d,
      rimColor: 0xeab308
    });
    this.group.add(stage);

    this.george = MeshFactory.createCuriousMonkey({ scale: 0.85, wearingHat: true });
    this.george.position.set(-5.4, 1.35, -1.9);
    this.george.lookAt(0, 1.4, 3);
    this.group.add(this.george);
  }

  onRoundStart(roundIndex, level) {
    const mode = roundIndex % 3;
    if (mode === 0) {
      this._buildMeasureBridgeRound(level);
    } else if (mode === 1) {
      this._buildBasketCapacityRound(level);
    } else {
      this._buildPracticalStoryRound(roundIndex);
    }
  }

  _buildMeasureBridgeRound(level) {
    const count = level === 1 ? 3 + Math.floor(Math.random() * 3) : 5 + Math.floor(Math.random() * 5);
    this.answerStr = String(count);

    // Wooden jungle plank floating clearly above foreground choices
    const plankLen = count * 0.95 + 0.35;
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(plankLen, 0.25, 1.35),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 })
    );
    plank.position.set(0, 2.35, -1.8);
    plank.castShadow = true;
    this.roundGroup.add(plank);

    for (let i = 0; i < count; i++) {
      const bx = (i - (count - 1) / 2) * 0.92;
      const b = MeshFactory.createBanana({ scale: 0.95 });
      b.position.set(bx, 2.68, -1.8);
      this.roundGroup.add(b);
    }

    const optionCount = level === 1 ? 3 : 4;
    const options = new Set([count]);
    while (options.size < optionCount) {
      const d = Math.floor(Math.random() * 5) - 2;
      options.add(Math.max(2, count + (d === 0 ? 2 : d)));
    }
    const choices = shuffle(Array.from(options)).map((n) => ({
      value: String(n),
      sub: '🍌 Bananas Long'
    }));
    this._spawnChoices(choices);

    this.ctx.hud.setPrompt({
      display: `🍌 Measure! How many bananas long is the wooden bridge plank?`,
      spoken: `Let us measure! Count the bananas lined up end to end! How many bananas long is the bridge plank?`
    });
  }

  _buildBasketCapacityRound(level) {
    const cap = level === 1 ? 8 : level === 2 ? 10 : 15;
    const packed = 2 + Math.floor(Math.random() * (cap - 4));
    const roomLeft = cap - packed;
    this.answerStr = String(roomLeft);

    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.5, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 })
    );
    crate.position.set(0, 2.25, -1.8);
    this.roundGroup.add(crate);

    for (let i = 0; i < packed; i++) {
      const b = MeshFactory.createBanana({ scale: 0.72 });
      const col = i % 5;
      const row = Math.floor(i / 5);
      b.position.set((col - 2) * 0.75, 2.68 + row * 0.35, -1.8 + (row - 0.5) * 0.45);
      this.roundGroup.add(b);
    }

    const optionCount = level === 1 ? 3 : 4;
    const options = new Set([roomLeft]);
    while (options.size < optionCount) {
      const d = Math.floor(Math.random() * 5) - 2;
      options.add(Math.max(1, roomLeft + (d === 0 ? 2 : d)));
    }
    const choices = shuffle(Array.from(options)).map((n) => ({
      value: String(n),
      sub: '🍌 More Fit'
    }));
    this._spawnChoices(choices);

    this.ctx.hud.setPrompt({
      display: `🧺 Basket holds ${cap} bananas. ${packed} packed inside. How many MORE fit?`,
      spoken: `George's picnic basket holds ${cap} bananas. He already packed ${packed} bananas inside. How many more bananas can fit?`
    });
  }

  _buildPracticalStoryRound(roundIndex) {
    const puzzle = TOOL_PUZZLES[(roundIndex + Math.floor(Math.random() * 2)) % TOOL_PUZZLES.length];
    this.answerStr = puzzle.answer;
    this.explain = puzzle.explain;

    const storyBoard = MeshFactory.createBlockTile(puzzle.shortPrompt, {
      width: 6.8,
      height: 1.75,
      depth: 0.32,
      color: 0x15803d,
      bg: '#052e16',
      fg: '#fef08a',
      border: '#facc15'
    });
    storyBoard.position.set(0, 2.9, -1.85);
    this.roundGroup.add(storyBoard);

    const choices = shuffle(puzzle.choices).map((c) => ({
      value: c.label,
      sub: c.emoji
    }));
    this._spawnChoices(choices);

    this.ctx.hud.setPrompt({
      display: `👒 ${puzzle.shortPrompt}`,
      spoken: puzzle.prompt
    });
  }

  _spawnChoices(choices) {
    this.tiles = [];
    choices.forEach((c, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.55;
      const tile = MeshFactory.createBlockTile(c.value, {
        width: 1.95,
        height: 1.25,
        depth: 0.36,
        color: 0x16a34a,
        bg: '#052e16',
        fg: '#ffffff',
        border: '#facc15',
        subtext: c.sub
      });
      tile.position.set(x, 0.82, 2.95);
      this.roundGroup.add(tile);
      this.tiles.push({ mesh: tile, phase: idx * 0.8 });
      this.makeClickable(tile, () => this._submit(c.value, tile));
    });

    this.ctx.hud.setChoices(
      choices.map((c) => ({
        label: c.value,
        sublabel: c.sub,
        color: '#15803d',
        onClick: () => this._submit(c.value, null)
      }))
    );
  }

  _submit(val, mesh) {
    if (val === this.answerStr) {
      this.ctx.audio.playHolidayChime();
      this.winRound({
        spokenPraise: this.explain || `Great problem solving! The answer is ${this.answerStr}!`,
        bannerText: `👒 ${this.answerStr}! Problem Solved!`,
        burstPos: new THREE.Vector3(0, 2.3, 0),
        burstType: 'confetti'
      });
    } else {
      this.nudgeWrong({
        hint: `Think through the problem step by step! Try another answer.`,
        mesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    for (const t of this.tiles || []) {
      t.mesh.position.y = 0.82 + Math.sin(elapsed * 2.2 + t.phase) * 0.08;
    }
  }
}
