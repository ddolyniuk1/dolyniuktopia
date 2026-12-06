import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import {
  ENGLISH_SOUND_RULES,
  MAGIC_E_PAIRS,
  pickRandom,
  shuffle
} from '../data/curriculum.js';

/**
 * Minigame 11: Magic-E & Sound Rules Workshop
 * Teaches: Silent/Magic E (CAP -> CAPE, KIT -> KITE) AND English digraphs/vowel teams (SH, CH, TH, OO, EE, AR, CK).
 */
export class MagicEPhonicsGame extends MiniGame {
  static meta = {
    id: 'magic-e-phonics',
    title: 'Magic-E & Sound Rules',
    subtitle: 'Learn Magic E and English sound teams like SH, CH, EE, and OO!',
    category: 'reading',
    skills: ['magic-e', 'digraphs', 'vowel-teams', 'phonics-rules'],
    themes: ['christmas', 'avatar'],
    icon: '✨',
    color: '#ec4899',
    rounds: 5,
    sticker: {
      id: 'sticker-magic-e-wand',
      name: 'Magic-E Wizard',
      emoji: '✨'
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
      skyTop: 0x2a1238,
      fogColor: 0x2a1238,
      moonColor: 0xfbcfe8
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 8.8,
      topColor: 0x3b1750,
      rimColor: 0xdb2777
    });
    this.group.add(stage);

    const tree = MeshFactory.createChristmasTree({ scale: 0.88 });
    tree.position.set(-4.8, 0.08, -2.0);
    this.group.add(tree);

    const house = MeshFactory.createGingerbreadHouse({ scale: 0.72 });
    house.position.set(4.8, 0.08, -2.0);
    house.rotation.y = -0.35;
    this.group.add(house);
  }

  onRoundStart(roundIndex, _level) {
    // Alternate between Magic-E transformations and Digraph/Vowel-Team sound rules!
    const useMagicE = roundIndex % 2 === 0;
    if (useMagicE) {
      this._startMagicERound();
    } else {
      this._startSoundRuleRound();
    }
  }

  _startMagicERound() {
    const pair = pickRandom(MAGIC_E_PAIRS);
    this.mode = 'magic-e';
    this.correctLabel = pair.magic;
    this.ruleText = pair.rule;

    // Show base word + "+ E ✨" on the workshop bench
    const baseTile = MeshFactory.createBlockTile(pair.base, {
      width: 1.9,
      height: 1.6,
      color: 0x6366f1,
      bg: '#1e1b4b',
      fg: '#ffffff',
      border: '#a5b4fc',
      emoji: pair.baseEmoji
    });
    baseTile.position.set(-1.5, 2.9, -1.85);
    this.roundGroup.add(baseTile);

    const eTile = MeshFactory.createBlockTile('+ E', {
      width: 1.45,
      height: 1.45,
      color: 0xf59e0b,
      bg: '#451a03',
      fg: '#fef08a',
      border: '#fde047',
      emoji: '✨'
    });
    eTile.position.set(1.35, 2.9, -1.85);
    this.roundGroup.add(eTile);
    this.magicETile = eTile;

    // Build 3 choices: target magic word, base word, and another random magic word
    const other = pickRandom(MAGIC_E_PAIRS.filter((p) => p.magic !== pair.magic));
    const options = shuffle([
      { word: pair.magic, emoji: pair.magicEmoji },
      { word: pair.base, emoji: pair.baseEmoji },
      { word: other.magic, emoji: other.magicEmoji }
    ]);

    this.answerTiles = [];
    options.forEach((opt, idx) => {
      const tile = MeshFactory.createBlockTile(opt.word, {
        width: 1.85,
        height: 1.32,
        color: 0xdb2777,
        bg: '#500724',
        fg: '#ffffff',
        border: '#f472b6',
        emoji: opt.emoji
      });
      tile.position.set((idx - 1) * 2.7, 0.82, 2.9);
      this.roundGroup.add(tile);
      this.answerTiles.push({ mesh: tile, phase: idx * 0.9 });
      this.makeClickable(tile, () => this._submitMagicE(opt.word, tile));
    });

    this.ctx.hud.setPrompt({
      display: `✨ ${pair.base} + E = ? (Magic E makes ${pair.vowel} say its name!)`,
      spoken: `Magic E time! When we put silent E at the end of ${pair.base}, it makes ${pair.vowel} say its name! Tap the new word!`
    });

    this.ctx.hud.setChoices(
      options.map((opt) => ({
        label: opt.word,
        sublabel: `${opt.emoji} Magic E`,
        color: '#db2777',
        onClick: () => this._submitMagicE(opt.word, null)
      }))
    );
  }

  _startSoundRuleRound() {
    const rule = pickRandom(ENGLISH_SOUND_RULES);
    this.mode = 'sound-rule';
    this.correctLabel = rule.team;
    this.ruleObj = rule;

    const wordCard = MeshFactory.createBlockTile(rule.blank, {
      width: 2.8,
      height: 1.9,
      color: 0x7c3aed,
      bg: '#2e1065',
      fg: '#ffffff',
      border: '#fde047',
      emoji: rule.emoji
    });
    wordCard.position.set(0, 2.95, -1.85);
    this.roundGroup.add(wordCard);

    const options = shuffle([rule.team, ...rule.decoys.slice(0, 2)]);
    this.answerTiles = [];
    options.forEach((team, idx) => {
      const tile = MeshFactory.createBlockTile(team, {
        width: 1.75,
        height: 1.28,
        color: 0x059669,
        bg: '#064e3b',
        fg: '#ffffff',
        border: '#6ee7b7'
      });
      tile.position.set((idx - 1) * 2.6, 0.82, 2.9);
      this.roundGroup.add(tile);
      this.answerTiles.push({ mesh: tile, phase: idx * 0.9 });
      this.makeClickable(tile, () => this._submitSoundRule(team, tile));
    });

    this.ctx.hud.setPrompt({
      display: `${rule.emoji} Sound Rule: ${rule.blank} (${rule.word})`,
      spoken: `${rule.spokenRule} Which sound team spells ${rule.word}?`
    });

    this.ctx.hud.setChoices(
      options.map((team) => ({
        label: team,
        sublabel: '🔤 Sound Team',
        color: '#059669',
        onClick: () => this._submitSoundRule(team, null)
      }))
    );
  }

  _submitMagicE(word, tileMesh) {
    if (word === this.correctLabel) {
      this.ctx.audio.playHolidayChime();
      this.winRound({
        spokenPraise: this.ruleText,
        bannerText: `✨ ${this.ruleText}`,
        burstPos: new THREE.Vector3(0, 2.2, 0),
        burstType: 'stars'
      });
    } else {
      this.nudgeWrong({
        hint: `Remember Magic E adds an E at the end! Listen for ${this.correctLabel}.`,
        mesh: tileMesh
      });
    }
  }

  _submitSoundRule(team, tileMesh) {
    if (team === this.correctLabel) {
      this.ctx.audio.playHolidayChime();
      this.winRound({
        spokenPraise: `Yes! ${this.ruleObj.spokenRule} ${this.ruleObj.word}!`,
        bannerText: `✨ ${this.ruleObj.emoji} ${this.ruleObj.word}!`,
        burstPos: new THREE.Vector3(0, 2.2, 0),
        burstType: 'stars'
      });
    } else {
      this.nudgeWrong({
        hint: `${this.ruleObj.spokenRule} Look for ${this.ruleObj.team} to make ${this.ruleObj.word}!`,
        mesh: tileMesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    if (this.magicETile) {
      this.magicETile.rotation.y = Math.sin(elapsed * 2.2) * 0.25;
    }
    for (const item of this.answerTiles || []) {
      item.mesh.position.y = 0.82 + Math.sin(elapsed * 2.3 + item.phase) * 0.08;
    }
  }
}
