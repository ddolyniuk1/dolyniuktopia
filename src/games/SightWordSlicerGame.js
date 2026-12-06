import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { COMPOUND_WORDS, CONSONANT_BLENDS, pickRandom, shuffle } from '../data/curriculum.js';

/**
 * Minigame 20: Compound Words & Blends Forge
 * Teaches: Compound words (SNOW + MAN = SNOWMAN) & Consonant Blends (ST, TR, FR, BL, SP, SK, GR)!
 */
export class SightWordSlicerGame extends MiniGame {
  static meta = {
    id: 'compound-blends-forge',
    title: 'Word Forge & Blends',
    subtitle: 'Forge compound words and master consonant blends like ST, TR, FR!',
    category: 'reading',
    skills: ['compound-words', 'consonant-blends', 'word-building'],
    themes: ['avatar', 'metalbenders', 'goosebumps'],
    icon: '⚒️',
    color: '#f59e0b',
    rounds: 5,
    sticker: {
      id: 'sticker-word-forge',
      name: 'Master Word Smith',
      emoji: '⚒️'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.2, 12.2),
      lookAt: new THREE.Vector3(0, 1.6, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x172030,
      fogColor: 0x172030,
      moonColor: 0xfde68a
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 8.8,
      topColor: 0x263244,
      rimColor: 0xb45309
    });
    this.group.add(stage);

    const cauldron = MeshFactory.createCauldron({ scale: 0.9 });
    cauldron.position.set(-4.6, 0.08, -1.8);
    this.group.add(cauldron);

    const met = MeshFactory.createMeteorite('⚡', { scale: 0.9 });
    met.position.set(4.6, 1.15, -1.8);
    this.group.add(met);
    this.decorMet = met;
  }

  onRoundStart(roundIndex, level) {
    if (roundIndex % 2 === 0) {
      this._startCompoundRound(level);
    } else {
      this._startBlendRound(level);
    }
  }

  _startCompoundRound(level) {
    const target = pickRandom(COMPOUND_WORDS);
    this.target = target;
    this.correctChoice = target.b;

    const leftPlate = MeshFactory.createMetalPlate(target.a, { width: 2.1, height: 1.45 });
    leftPlate.position.set(-1.75, 2.85, -1.85);
    this.roundGroup.add(leftPlate);

    const plus = MeshFactory.createBlockTile('+', {
      width: 0.85,
      height: 0.85,
      color: 0xd97706,
      bg: '#451a03',
      fg: '#fef08a',
      border: '#fbbf24'
    });
    plus.position.set(-0.15, 2.85, -1.85);
    this.roundGroup.add(plus);

    const qPlate = MeshFactory.createBlockTile(`${target.emoji} ?`, {
      width: 1.8,
      height: 1.45,
      color: 0x0f766e,
      bg: '#042f2e',
      fg: '#ffffff',
      border: '#5eead4'
    });
    qPlate.position.set(1.55, 2.85, -1.85);
    this.roundGroup.add(qPlate);

    const decoys = shuffle(COMPOUND_WORDS.filter((w) => w.b !== target.b))
      .slice(0, level === 1 ? 2 : 3)
      .map((w) => w.b);
    const options = shuffle([target.b, ...decoys]);
    this.plates = [];

    options.forEach((word, idx) => {
      const x = (idx - (options.length - 1) / 2) * 2.5;
      const plate = MeshFactory.createMetalPlate(word, { width: 1.85, height: 1.25 });
      plate.position.set(x, 0.82, 2.9);
      this.roundGroup.add(plate);
      this.plates.push({ mesh: plate, phase: idx * 0.85 });
      this.makeClickable(plate, () => this._pickCompound(word, plate));
    });

    this.ctx.hud.setPrompt({
      display: `⚒️ Compound Word: ${target.a} + ? = ${target.emoji}`,
      spoken: `Forge a compound word! ${target.a} plus what makes ${target.full}? ${target.clue}`
    });

    this.ctx.hud.setChoices(
      options.map((word) => ({
        label: word,
        sublabel: '⚒️ Weld Word',
        color: '#d97706',
        onClick: () => this._pickCompound(word, null)
      }))
    );
  }

  _startBlendRound(level) {
    const item = pickRandom(CONSONANT_BLENDS);
    this.blendItem = item;

    const blendBoard = MeshFactory.createBlockTile(item.blend, {
      width: 2.3,
      height: 1.75,
      color: 0x0284c7,
      bg: '#0c4a6e',
      fg: '#fef08a',
      border: '#38bdf8',
      subtext: 'BLEND'
    });
    blendBoard.position.set(0, 2.9, -1.85);
    this.roundGroup.add(blendBoard);

    const options = shuffle([
      { word: item.word, emoji: item.emoji, correct: true },
      ...item.decoys.slice(0, level === 1 ? 2 : 3).map((w) => ({ word: w, emoji: '🔤', correct: false }))
    ]);
    this.plates = [];

    options.forEach((opt, idx) => {
      const x = (idx - (options.length - 1) / 2) * 2.5;
      const plate = MeshFactory.createBlockTile(opt.word, {
        width: 1.85,
        height: 1.25,
        color: 0x7c3aed,
        bg: '#2e1065',
        fg: '#ffffff',
        border: '#c4b5fd',
        emoji: opt.correct && level === 1 ? opt.emoji : ''
      });
      plate.position.set(x, 0.82, 2.9);
      this.roundGroup.add(plate);
      this.plates.push({ mesh: plate, phase: idx * 0.85 });
      this.makeClickable(plate, () => this._pickBlend(opt, plate));
    });

    this.ctx.hud.setPrompt({
      display: `⚒️ Which word starts with "${item.blend}"?`,
      spoken: `Find the word that starts with the ${item.blend} blend! Like ${item.word}!`
    });

    this.ctx.hud.setChoices(
      options.map((opt) => ({
        label: opt.word,
        sublabel: '🔤 Blend Word',
        color: '#7c3aed',
        onClick: () => this._pickBlend(opt, null)
      }))
    );
  }

  _pickCompound(word, plateMesh) {
    if (word === this.correctChoice) {
      this.ctx.audio.playMetalBend();
      this.winRound({
        spokenPraise: `Forged! ${this.target.a} plus ${this.target.b} makes ${this.target.full}!`,
        bannerText: `⚒️ ${this.target.a} + ${this.target.b} = ${this.target.emoji} ${this.target.full}!`,
        burstPos: new THREE.Vector3(0, 2.2, 0),
        burstType: 'metal'
      });
    } else {
      this.nudgeWrong({
        hint: `Try putting ${this.target.a} together with another word to make ${this.target.full}!`,
        mesh: plateMesh
      });
    }
  }

  _pickBlend(opt, plateMesh) {
    if (opt.correct) {
      this.ctx.audio.playMetalBend();
      this.winRound({
        spokenPraise: `Yes! ${opt.word} starts with ${this.blendItem.blend}!`,
        bannerText: `⚒️ ${this.blendItem.emoji} ${opt.word} starts with ${this.blendItem.blend}!`,
        burstPos: new THREE.Vector3(0, 2.2, 0),
        burstType: 'stars'
      });
    } else {
      this.nudgeWrong({
        hint: `${opt.word} does not start with ${this.blendItem.blend}! Look for the letters ${this.blendItem.blend} at the beginning.`,
        mesh: plateMesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    this.decorMet.rotation.y = elapsed * 0.8;
    for (const item of this.plates || []) {
      item.mesh.position.y = 0.82 + Math.sin(elapsed * 2.2 + item.phase) * 0.08;
    }
  }
}
