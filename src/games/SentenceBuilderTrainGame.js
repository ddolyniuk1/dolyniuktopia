import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { SENTENCE_CHALLENGES, pickRandom, shuffle } from '../data/curriculum.js';

/**
 * Minigame 19: Sentence Builder & Story Match
 * Teaches: Sight words, sentence structure (word order), and independent reading comprehension!
 */
export class SentenceBuilderTrainGame extends MiniGame {
  static meta = {
    id: 'sentence-builder-train',
    title: 'Story Sentence Builder',
    subtitle: 'Build full sentences & match stories you read yourself!',
    category: 'reading',
    skills: ['sentences', 'sight-words', 'reading-comprehension'],
    themes: ['police', 'christmas', 'halloween'],
    icon: '🚂',
    color: '#0284c7',
    rounds: 5,
    sticker: {
      id: 'sticker-story-train',
      name: 'Story Reader Express',
      emoji: '🚂'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.4, 12.6),
      lookAt: new THREE.Vector3(0, 1.6, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x10203a,
      fogColor: 0x10203a,
      moonColor: 0xbae6fd
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.2,
      topColor: 0x1e293b,
      rimColor: 0x0369a1
    });
    this.group.add(stage);

    const cruiser = MeshFactory.createPoliceCruiser({ scale: 0.72 });
    cruiser.position.set(-5.0, 0.08, -2.0);
    cruiser.rotation.y = 0.5;
    this.group.add(cruiser);

    const tree = MeshFactory.createChristmasTree({ scale: 0.85 });
    tree.position.set(5.0, 0.08, -2.0);
    this.group.add(tree);
  }

  onRoundStart(roundIndex, level) {
    const tier = Math.min(3, Math.max(1, level >= 4 ? 3 : level));
    const item = pickRandom(SENTENCE_CHALLENGES[tier]);
    this.item = item;

    if (roundIndex % 2 === 0) {
      this._startSentenceBuildRound(item);
    } else {
      this._startComprehensionRound(item);
    }
  }

  _startSentenceBuildRound(item) {
    this.words = item.words;
    this.nextWordIdx = 0;
    this.slotMeshes = [];
    this._rebuildTrainSlots();

    const scrambled = shuffle(item.words.map((w, idx) => ({ word: w, origIdx: idx })));
    this.wordBlocks = [];

    scrambled.forEach((entry, idx) => {
      const x = (idx - (scrambled.length - 1) / 2) * 2.35;
      const tile = MeshFactory.createBlockTile(entry.word, {
        width: 1.9,
        height: 1.22,
        depth: 0.36,
        color: 0x0284c7,
        bg: '#0c4a6e',
        fg: '#ffffff',
        border: '#7dd3fc'
      });
      tile.position.set(x, 0.82, 2.9);
      this.roundGroup.add(tile);
      const block = { word: entry.word, mesh: tile, used: false, phase: idx * 0.8 };
      this.wordBlocks.push(block);
      this.makeClickable(tile, () => this._tapWordBlock(block));
    });

    const fullSentence = item.words.join(' ');
    this.ctx.hud.setPrompt({
      display: `${item.emoji} Build the sentence in order!`,
      spoken: `Put the words in order to make the sentence: ${fullSentence}!`
    });
    this._syncBuildButtons();
  }

  _rebuildTrainSlots() {
    for (const s of this.slotMeshes) {
      this.roundGroup.remove(s);
    }
    this.slotMeshes = [];

    this.words.forEach((w, i) => {
      const filled = i < this.nextWordIdx;
      const isCur = i === this.nextWordIdx;
      const tile = MeshFactory.createBlockTile(filled ? w : `${i + 1}`, {
        width: 1.9,
        height: 1.35,
        depth: 0.3,
        color: filled ? 0x16a34a : isCur ? 0xf59e0b : 0x334155,
        bg: filled ? '#14532d' : isCur ? '#451a03' : '#0f172a',
        fg: '#ffffff',
        border: isCur ? '#fde047' : '#64748b'
      });
      tile.position.set((i - (this.words.length - 1) / 2) * 2.15, 2.95, -1.8);
      this.roundGroup.add(tile);
      this.slotMeshes.push(tile);
    });
  }

  _syncBuildButtons() {
    this.ctx.hud.setChoices(
      this.wordBlocks
        .filter((b) => !b.used)
        .map((b) => ({
          label: b.word,
          sublabel: '🚂 Word Car',
          color: '#0284c7',
          onClick: () => this._tapWordBlock(b)
        }))
    );
  }

  _tapWordBlock(block) {
    if (block.used || this.locked) return;
    const expected = this.words[this.nextWordIdx];
    if (block.word === expected) {
      block.used = true;
      block.mesh.visible = false;
      this.ctx.audio.playXylophone(this.nextWordIdx);
      this.ctx.audio.speak(block.word, { interrupt: true });
      this.nextWordIdx += 1;
      this._rebuildTrainSlots();

      if (this.nextWordIdx >= this.words.length) {
        const sentence = this.words.join(' ');
        this.ctx.hud.setChoices([]);
        this.winRound({
          spokenPraise: `Awesome reading! ${sentence}!`,
          bannerText: `🚂 ${this.item.emoji} "${sentence}"`,
          burstPos: new THREE.Vector3(0, 2.5, -1.5),
          burstType: 'confetti'
        });
      } else {
        this._syncBuildButtons();
      }
    } else {
      this.nudgeWrong({
        hint: `Not ${block.word} yet! What word comes next in "${this.words.join(' ')}"?`,
        mesh: block.mesh
      });
    }
  }

  _startComprehensionRound(item) {
    const sentence = `${item.words.join(' ')}.`;
    const sign = MeshFactory.createBlockTile(sentence, {
      width: 6.4,
      height: 1.75,
      depth: 0.35,
      color: 0x1e3a8a,
      bg: '#0f172a',
      fg: '#fef08a',
      border: '#38bdf8'
    });
    sign.position.set(0, 3.05, -1.8);
    this.roundGroup.add(sign);

    const choices = shuffle([
      { label: item.sceneLabel, emoji: item.emoji, correct: true },
      ...item.decoys.map((d) => ({ label: d.label, emoji: d.emoji, correct: false }))
    ]);

    this.wordBlocks = [];
    choices.forEach((opt, idx) => {
      const x = (idx - 1) * 2.8;
      const card = MeshFactory.createBlockTile(opt.label, {
        width: 2.1,
        height: 1.32,
        depth: 0.36,
        color: 0x0f766e,
        bg: '#042f2e',
        fg: '#ffffff',
        border: '#5eead4',
        emoji: opt.emoji
      });
      card.position.set(x, 0.82, 2.9);
      this.roundGroup.add(card);
      this.wordBlocks.push({ mesh: card, used: false, phase: idx * 0.9 });
      this.makeClickable(card, () => this._tapScene(opt, card, sentence));
    });

    // Read instructions WITHOUT giving away the sentence first so the child practices reading it!
    this.ctx.hud.setPrompt({
      display: `📖 Read the sign: "${sentence}"`,
      spoken: `Read the big sentence on the screen, then tap the matching picture!`
    });

    this.ctx.hud.setChoices(
      choices.map((opt) => ({
        label: opt.emoji,
        sublabel: opt.label.replace(opt.emoji, '').trim() || 'Scene',
        color: '#0f766e',
        onClick: () => this._tapScene(opt, null, sentence)
      }))
    );
  }

  _tapScene(opt, cardMesh, sentence) {
    if (opt.correct) {
      this.ctx.audio.playHolidayChime();
      this.winRound({
        spokenPraise: `You read it! ${sentence}`,
        bannerText: `📖 ${opt.emoji} ${sentence}`,
        burstPos: cardMesh ? cardMesh.position.clone() : new THREE.Vector3(0, 2, 0),
        burstType: 'stars'
      });
    } else {
      this.nudgeWrong({
        hint: `Sound out the words on the sign: ${sentence}`,
        mesh: cardMesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    for (const item of this.wordBlocks || []) {
      if (!item.used) {
        item.mesh.position.y = 0.82 + Math.sin(elapsed * 2.2 + item.phase) * 0.08;
      }
    }
  }
}
