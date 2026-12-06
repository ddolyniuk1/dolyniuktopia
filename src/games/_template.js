import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

/**
 * COPY-PASTE MINIGAME TEMPLATE
 * 1. Copy this file to `src/games/MyNewGame.js`
 * 2. Update `static meta` with a unique `id`, `title`, `category` ('math' | 'reading' | 'both'), `themes`, and `sticker`
 * 3. Build persistent stage scenery in `onSetup(ctx)`
 * 4. Build per-round objects in `onRoundStart(roundIndex, level)` and register clicks via `this.makeClickable(...)`
 * 5. Import and add your class to the array in `src/games/index.js`!
 */
export class TemplateMiniGame extends MiniGame {
  static meta = {
    id: 'my-template-game',
    title: 'My New Game',
    subtitle: 'Describe what the child does!',
    category: 'math', // 'math' | 'reading' | 'both'
    skills: ['counting'],
    themes: ['halloween', 'police', 'avatar', 'metalbenders', 'skeletons', 'goosebumps'],
    icon: '⭐',
    color: '#6366f1',
    rounds: 5,
    sticker: {
      id: 'sticker-my-template',
      name: 'New Sticker Name',
      emoji: '⭐'
    }
  };

  onSetup(_ctx) {
    const stage = MeshFactory.createStagePlatform({ radius: 8.5 });
    this.group.add(stage);
  }

  onRoundStart(_roundIndex, _level) {
    const targetAnswer = 3;
    const choices = [2, 3, 4];

    choices.forEach((val, idx) => {
      const tile = MeshFactory.createBlockTile(String(val), {
        width: 1.6,
        height: 1.6
      });
      tile.position.set((idx - 1) * 2.5, 1.3, 1.5);
      this.roundGroup.add(tile);
      this.makeClickable(tile, () => {
        if (val === targetAnswer) {
          this.winRound({
            spokenPraise: 'Awesome job!',
            burstPos: tile.position.clone()
          });
        } else {
          this.nudgeWrong({ hint: `Try finding ${targetAnswer}!`, mesh: tile });
        }
      });
    });

    this.ctx.hud.setPrompt({
      display: `Tap the number ${targetAnswer}!`,
      spoken: `Can you tap the number ${targetAnswer}?`
    });
  }
}
