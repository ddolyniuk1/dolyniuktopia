import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { RHYME_FAMILIES, pickRandom, shuffle } from '../data/curriculum.js';

/**
 * Minigame 6: Four Elements Rhyme Dojo
 * Teaches: Rhyming words & phonemic sound families in an Avatar Spirit Portal Dojo.
 */
export class ElementRhymeDojoGame extends MiniGame {
  static meta = {
    id: 'element-rhyme-dojo',
    title: 'Elements Rhyme Dojo',
    subtitle: 'Bend the element word that rhymes with the portal word!',
    category: 'reading',
    skills: ['rhyming', 'phonemic-awareness', 'word-families'],
    themes: ['avatar', 'korra'],
    icon: '🌊',
    color: '#0ea5e9',
    rounds: 5,
    sticker: {
      id: 'sticker-avatar-portal',
      name: 'Spirit Portal Master',
      emoji: '🌀'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.2, 12.2),
      lookAt: new THREE.Vector3(0, 1.8, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x162447,
      fogColor: 0x162447,
      moonColor: 0x7dd3fc
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 8.8,
      topColor: 0x1e3a5f,
      rimColor: 0x0284c7
    });
    this.group.add(stage);

    // Spirit Portal arch at back
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.85
    });
    this.portalRing = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.2, 14, 36), ringMat);
    this.portalRing.position.set(0, 2.55, -2.4);
    this.group.add(this.portalRing);

    this.portalCore = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 32),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide
      })
    );
    this.portalCore.position.set(0, 2.55, -2.4);
    this.group.add(this.portalCore);

    this.bison = MeshFactory.createSkyBisonBuddy({ scale: 0.65 });
    this.bison.position.set(-4.6, 2.4, -1.8);
    this.bison.rotation.y = 0.6;
    this.group.add(this.bison);
  }

  onRoundStart(_roundIndex, level) {
    const families = shuffle(RHYME_FAMILIES);
    const targetFam = families[0];
    const [promptWord, rhymeMatch] = shuffle(targetFam.words);
    this.promptWord = promptWord;
    this.rhymeMatch = rhymeMatch;

    // Show target word inside Spirit Portal
    const portalCard = MeshFactory.createBlockTile(promptWord.word, {
      width: 2.2,
      height: 1.6,
      depth: 0.3,
      color: 0x0284c7,
      bg: '#0c4a6e',
      fg: '#ffffff',
      border: '#fde047',
      emoji: promptWord.emoji
    });
    portalCard.position.set(0, 3.05, -2.0);
    this.roundGroup.add(portalCard);

    // Pick 2-3 distractor words from other rhyme families
    const decoyCount = level === 1 ? 2 : 3;
    const decoys = [];
    for (let i = 1; i <= decoyCount; i++) {
      decoys.push(pickRandom(families[i].words));
    }

    const choices = shuffle([rhymeMatch, ...decoys]);
    const elements = ['water', 'earth', 'fire', 'air'];
    this.orbs = [];

    choices.forEach((wordObj, idx) => {
      const el = elements[idx % elements.length];
      const orb = MeshFactory.createElementOrb(el, {
        label: wordObj.word,
        emoji: wordObj.emoji
      });
      const x = (idx - (choices.length - 1) / 2) * 2.8;
      orb.position.set(x, 0.95, 2.85);
      this.roundGroup.add(orb);
      this.orbs.push({ orb, wordObj, element: el, phase: idx * 0.9 });
      this.makeClickable(orb, () => this._chooseOrb(wordObj, el, orb));
    });

    this.ctx.hud.setPrompt({
      display: `🌀 What rhymes with ${promptWord.emoji} ${promptWord.word}?`,
      spoken: `Bend the element that rhymes with ${promptWord.word}! ${promptWord.word}...`
    });

    this.ctx.hud.setChoices(
      choices.map((w, idx) => ({
        label: w.word,
        sublabel: `${w.emoji} ${elements[idx % elements.length].toUpperCase()}`,
        color: '#0284c7',
        onClick: () => this._chooseOrb(w, elements[idx % elements.length], null)
      }))
    );
  }

  _chooseOrb(wordObj, element, orbMesh) {
    if (wordObj.word === this.rhymeMatch.word) {
      this.ctx.audio.playElementWhoosh(element);
      if (orbMesh) {
        this.ctx.engine.tween({
          duration: 0.45,
          onUpdate: (t) => {
            orbMesh.position.lerp(new THREE.Vector3(0, 2.55, -2.0), t * 0.3);
          }
        });
      }
      this.winRound({
        spokenPraise: `Yes! ${this.promptWord.word} and ${wordObj.word} rhyme!`,
        bannerText: `🌀 ${this.promptWord.word} & ${wordObj.word} Rhyme!`,
        burstPos: new THREE.Vector3(0, 2.55, -1.8),
        burstType: 'stars'
      });
    } else {
      this.nudgeWrong({
        hint: `${wordObj.word} does not sound like ${this.promptWord.word}. Listen to the ending sound of ${this.promptWord.word}!`,
        mesh: orbMesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    this.portalRing.rotation.z = elapsed * 0.5;
    this.bison.position.y = 2.4 + Math.sin(elapsed * 1.8) * 0.28;
    for (const item of this.orbs || []) {
      item.orb.position.y = 0.95 + Math.sin(elapsed * 2.2 + item.phase) * 0.1;
      if (item.orb.userData.ring) {
        item.orb.userData.ring.rotation.z = elapsed * 1.4;
      }
    }
  }
}
