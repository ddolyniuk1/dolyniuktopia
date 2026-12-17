import * as THREE from 'three';
import { PRAISE_PHRASES, pickRandom } from '../data/curriculum.js';
import { ISLAND_ATMOSPHERES, inferAtmosphereId } from './Atmospheres.js';

/**
 * Recursively disposes geometries, materials, and canvas textures inside an Object3D.
 */
export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry && !obj.geometry.userData?.__shared) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (mat.map && !mat.map.userData?.__shared) mat.map.dispose();
        if (mat.emissiveMap && !mat.emissiveMap.userData?.__shared) mat.emissiveMap.dispose();
        mat.dispose();
      }
    }
  });
}

/**
 * Base class / contract for every educational minigame.
 * To create a new minigame, extend MiniGame, define `static meta`, and implement:
 *   - onSetup(ctx)            (optional persistent stage props for the whole game)
 *   - onRoundStart(round, lv) (build round objects & call this.hud.setPrompt(...))
 *   - onUpdate(dt, elapsed)   (optional frame animation)
 */
export class MiniGame {
  static meta = {
    id: 'base-game',
    title: 'Base Game',
    subtitle: 'Learn and play!',
    category: 'math', // 'math' | 'reading' | 'both'
    skills: [],
    themes: [],
    icon: '🎮',
    color: '#6366f1',
    rounds: 5,
    sticker: {
      id: 'base-sticker',
      name: 'Academy Star',
      emoji: '⭐'
    }
  };

  constructor() {
    this.meta = this.constructor.meta;
    this.group = new THREE.Group();
    this.group.name = `Game_${this.meta.id}`;
    this.roundGroup = new THREE.Group();
    this.roundGroup.name = `Round_${this.meta.id}`;
    this.group.add(this.roundGroup);

    this.ctx = null;
    this.roundIndex = 0;
    this.totalRounds = this.meta.rounds || 5;
    this.locked = false;
    this.mistakesThisRound = 0;
    this._roundClickables = [];
    this._persistentClickables = [];
    this._timers = new Set();
    this._unsubKeyDown = null;
    this._disposed = false;
  }

  /** Override to customize camera position & lookAt for this minigame. */
  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.8, 12.6),
      lookAt: new THREE.Vector3(0, 1.85, 0)
    };
  }

  /** Override to tint sky, fog, and ground accent for this minigame. */
  getEnvironmentTheme() {
    return {
      skyTop: 0x1e1b4b,
      skyBottom: 0x312e81,
      fogColor: 0x1e1b4b,
      moonColor: 0xfef3c7
    };
  }

  getLevel() {
    return this.ctx?.progress?.get('difficulty', 1) || 1;
  }

  enter(ctx) {
    this.ctx = ctx;
    this._disposed = false;
    this.roundIndex = 0;
    this.totalRounds = this.meta.rounds || 5;
    this.locked = false;
    this.mistakesThisRound = 0;

    ctx.scene.add(this.group);
    const cam = this.getCameraView();
    ctx.engine.setCameraView(cam.position, cam.lookAt, true);
    const atmoId = inferAtmosphereId(this.meta.themes);
    const baseAtmo = ISLAND_ATMOSPHERES[atmoId] || ISLAND_ATMOSPHERES.center;
    const customEnv = this.getEnvironmentTheme() || {};
    ctx.engine.setEnvironmentTheme({
      ...baseAtmo,
      ...customEnv,
      skyHorizon: customEnv.skyHorizon ?? customEnv.fogColor ?? baseAtmo.skyHorizon
    });
    const wxType = customEnv.weather ?? baseAtmo.weather;
    const wxIntensity = wxType === 'none' ? 0 : (customEnv.weatherIntensity ?? 0.38);
    ctx.engine.setWeather(wxType, wxIntensity);
    ctx.audio.setAmbientTheme(atmoId);
    const themePersonaMap = {
      blocks: 'british',
      police: 'officer',
      spooky: 'spooky',
      george: 'georgeGuide',
      mickey: 'cheerful'
    };
    if (ctx.audio.setDefaultPersona) {
      ctx.audio.setDefaultPersona(themePersonaMap[atmoId] || 'narrator');
    }

    ctx.hud.showGameHUD(this.meta, this.totalRounds, this.getLevel());
    this._unsubKeyDown = ctx.engine.onKeyDown((code, ev) => {
      if (!this._disposed && this.onKeyDown) {
        this.onKeyDown(code, ev);
      }
    });
    this.onSetup(ctx);
    this._startCurrentRound();
  }

  _startCurrentRound() {
    if (this._disposed) return;
    this.clearRound();
    this.locked = false;
    this.mistakesThisRound = 0;
    this.ctx.hud.setRoundProgress(this.roundIndex, this.totalRounds);
    this.ctx.hud.setChoices([]);
    this.onRoundStart(this.roundIndex, this.getLevel());
  }

  /** Override to build persistent 3D scenery (floor, stage, props) added to `this.group`. */
  onSetup(_ctx) {}

  /** Override to spawn round targets & set prompt. */
  onRoundStart(_roundIndex, _level) {}

  /** Override for per-frame animations. */
  onUpdate(_dt, _elapsed) {}

  /** Override to handle single key press events (`ArrowLeft`, `KeyW`, etc.). */
  onKeyDown(_code, _event) {}

  /** Convenience helper for continuous WASD / Arrow movement inside `onUpdate`. */
  isKeyDown(code) {
    return this.ctx?.engine?.isKeyDown(code) || false;
  }

  /** Override for custom exit cleanup beyond automatic scene/timer/clickable disposal. */
  onExit() {}

  /** Register a 3D object as clickable. Cleared automatically on round reset if `persistent` is false. */
  makeClickable(object3d, onClick, { persistent = false, hoverScale = 1.08, cursor = 'pointer' } = {}) {
    const entry = this.ctx.engine.registerInteractive(object3d, {
      onClick: (hit) => {
        if (this.locked || this._disposed) return;
        onClick(hit, object3d);
      },
      hoverScale,
      cursor
    });
    if (persistent) {
      this._persistentClickables.push(entry);
    } else {
      this._roundClickables.push(entry);
    }
    return entry;
  }

  /** Safe timeout tied to minigame lifecycle (auto-cancelled if child taps Home). */
  wait(ms, fn) {
    const id = window.setTimeout(() => {
      this._timers.delete(id);
      if (!this._disposed) fn();
    }, ms);
    this._timers.add(id);
    return id;
  }

  /**
   * Call when the child gets the round right!
   * Plays celebration effects, speaks praise, advances round or completes game.
   */
  winRound({
    spokenPraise = null,
    bannerText = null,
    burstPos = new THREE.Vector3(0, 2.2, 0),
    burstType = 'confetti',
    delayMs = 1350
  } = {}) {
    if (this.locked || this._disposed) return;
    this.locked = true;

    const praise = spokenPraise || pickRandom(PRAISE_PHRASES);
    this.ctx.audio.playSuccess();
    this.ctx.audio.speak(praise, { interrupt: true, persona: 'praise' });
    this.ctx.hud.flashBanner(bannerText || `⭐ ${praise}`, 'success');

    if (burstType === 'slime') {
      this.ctx.fx.burstSlime(burstPos, 24);
    } else if (burstType === 'stars') {
      this.ctx.fx.burstStars(burstPos, 18);
    } else if (burstType === 'metal') {
      this.ctx.fx.burstSeismicRing(new THREE.Vector3(burstPos.x, 0.1, burstPos.z), 0x34d399, 7);
      this.ctx.fx.burstStars(burstPos, 16);
    } else {
      this.ctx.fx.burstConfetti(burstPos, null, 28);
    }

    this.roundIndex += 1;
    this.ctx.hud.setRoundProgress(this.roundIndex, this.totalRounds);

    if (this.roundIndex >= this.totalRounds) {
      this.wait(delayMs, () => this._finishGame());
    } else {
      this.wait(delayMs, () => this._startCurrentRound());
    }
  }

  /**
   * Call when the child taps a wrong choice.
   * No penalties—gives a gentle wobble, soft boing, and helpful spoken hint!
   */
  nudgeWrong({ hint = 'Try another one!', mesh = null, bannerText = null } = {}) {
    if (this.locked || this._disposed) return;
    this.mistakesThisRound += 1;
    this.ctx.audio.playWrong();
    this.ctx.audio.speak(hint, { interrupt: true, persona: 'hint' });
    this.ctx.hud.flashBanner(bannerText || `💡 ${hint}`, 'hint');

    if (mesh) {
      const originRotZ = mesh.rotation.z;
      const originPosX = mesh.position.x;
      this.ctx.engine.tween({
        duration: 0.42,
        onUpdate: (t) => {
          const wobble = Math.sin(t * Math.PI * 4) * (1 - t);
          mesh.rotation.z = originRotZ + wobble * 0.22;
          mesh.position.x = originPosX + wobble * 0.16;
        },
        onComplete: () => {
          mesh.rotation.z = originRotZ;
          mesh.position.x = originPosX;
        }
      });
    }
  }

  _finishGame() {
    if (this._disposed) return;
    const stickerId = this.meta.sticker?.id || null;
    const { newlyUnlockedSticker } = this.ctx.progress.recordGameWin(this.meta.id, 1, stickerId);

    this.ctx.audio.playVictory();
    this.ctx.fx.burstConfetti(new THREE.Vector3(0, 3, 0), null, 50);
    this.ctx.fx.burstStars(new THREE.Vector3(-2, 2.5, 0), 14);
    this.ctx.fx.burstStars(new THREE.Vector3(2, 2.5, 0), 14);

    const stickerText = newlyUnlockedSticker && this.meta.sticker
      ? ` You unlocked the ${this.meta.sticker.name} sticker!`
      : '';
    this.ctx.audio.speak(`Hooray! You finished ${this.meta.title}!${stickerText}`, {
      interrupt: true,
      persona: 'praise'
    });

    this.ctx.hud.showVictoryModal({
      gameMeta: this.meta,
      newlyUnlockedSticker,
      onPlayAgain: () => {
        this.roundIndex = 0;
        this._startCurrentRound();
      },
      onGoHome: () => {
        this.ctx.goHome();
      }
    });
  }

  clearRound() {
    for (const entry of this._roundClickables) {
      this.ctx.engine.unregisterInteractive(entry);
    }
    this._roundClickables = [];

    while (this.roundGroup.children.length > 0) {
      const child = this.roundGroup.children[0];
      this.roundGroup.remove(child);
      disposeObject3D(child);
    }
  }

  update(dt, elapsed) {
    if (!this._disposed) {
      this.onUpdate(dt, elapsed);
    }
  }

  exit() {
    this._disposed = true;
    for (const id of this._timers) {
      window.clearTimeout(id);
    }
    this._timers.clear();

    this.clearRound();
    for (const entry of this._persistentClickables) {
      this.ctx.engine.unregisterInteractive(entry);
    }
    this._persistentClickables = [];

    this.onExit();
    if (this._unsubKeyDown) {
      this._unsubKeyDown();
      this._unsubKeyDown = null;
    }
    this.ctx.engine.clearSplitScreen();
    this.ctx.engine.setWeather('none', 0);
    if (this.ctx.audio.setDefaultPersona) {
      this.ctx.audio.setDefaultPersona('narrator');
    }
    this.ctx.hud.hideSplitScreenOverlay();
    this.ctx.scene.remove(this.group);
    disposeObject3D(this.group);
    this.ctx.engine.clearTweens();
    this.ctx.fx.clear();
  }
}
