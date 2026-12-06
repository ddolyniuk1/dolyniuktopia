import { inferAtmosphereId } from '../core/Atmospheres.js';

/**
 * Minimal, huge-target in-game HUD built specifically for a 4-year-old:
 * - Big Home button
 * - Round star meter
 * - Big Hear Again speaker button
 * - High-contrast visual prompt banner
 * - Big tactile quick-choice buttons synced with 3D objects
 * - Victory celebration modal
 */
export class GameHUD {
  constructor({ audio, engine = null, onGoHome }) {
    this.audio = audio;
    this.engine = engine;
    this.onGoHome = onGoHome;
    this._flashTimer = null;

    this.root = document.createElement('div');
    this.root.className = 'game-hud hidden';
    this.root.innerHTML = `
      <div class="split-overlay hidden">
        <div class="split-divider"></div>
        <div class="split-side left">
          <div class="split-player-badge p1">
            <span class="split-name left-name">🟦 Player 1</span>
            <span class="split-keys">W A S D</span>
            <span class="split-score left-score">⭐ 0</span>
          </div>
          <div class="split-sub left-sub"></div>
          <div class="split-touch-pad p1-pad">
            <button class="pad-btn" data-key="KeyW" type="button">▲</button>
            <div class="pad-mid-row">
              <button class="pad-btn" data-key="KeyA" type="button">◄</button>
              <button class="pad-btn" data-key="KeyS" type="button">▼</button>
              <button class="pad-btn" data-key="KeyD" type="button">►</button>
            </div>
          </div>
        </div>
        <div class="split-side right">
          <div class="split-player-badge p2">
            <span class="split-name right-name">🟥 Player 2</span>
            <span class="split-keys">▲ ◄ ▼ ►</span>
            <span class="split-score right-score">⭐ 0</span>
          </div>
          <div class="split-sub right-sub"></div>
          <div class="split-touch-pad p2-pad">
            <button class="pad-btn" data-key="ArrowUp" type="button">▲</button>
            <div class="pad-mid-row">
              <button class="pad-btn" data-key="ArrowLeft" type="button">◄</button>
              <button class="pad-btn" data-key="ArrowDown" type="button">▼</button>
              <button class="pad-btn" data-key="ArrowRight" type="button">►</button>
            </div>
          </div>
        </div>
      </div>
      <div class="hud-top">
        <button class="big-pill-btn home-btn" type="button" aria-label="Back to Hub">🏠 <span class="btn-label">Games</span></button>
        <div class="hud-center-meta">
          <div class="game-badge-title"></div>
          <div class="round-stars" aria-label="Round Progress"></div>
        </div>
        <div class="hud-right-actions">
          <div class="music-pill-group">
            <button class="big-pill-btn hud-music-btn" type="button" aria-label="Toggle Ambient Music" title="Toggle Ambient Music">🎶</button>
            <button class="big-pill-btn hud-music-next-btn" type="button" aria-label="Next Ambient Track" title="Switch Ambient Soundscape">⏭️</button>
          </div>
          <button class="big-pill-btn mic-btn" type="button" aria-label="Toggle Voice Commands">🎤 <span class="btn-label">Voice</span></button>
          <button class="big-pill-btn repeat-btn" type="button" aria-label="Hear Again">🔊 <span class="btn-label">Hear</span></button>
        </div>
      </div>
      <div class="hud-prompt-wrap">
        <div class="hud-prompt-card"></div>
      </div>
      <div class="voice-feedback-pill hud-voice-pill hidden"></div>
      <div class="hud-toast hidden"></div>
      <div class="hud-choices"></div>
    `;

    this.titleEl = this.root.querySelector('.game-badge-title');
    this.starsEl = this.root.querySelector('.round-stars');
    this.promptEl = this.root.querySelector('.hud-prompt-card');
    this.toastEl = this.root.querySelector('.hud-toast');
    this.choicesEl = this.root.querySelector('.hud-choices');
    this.hudMusicBtn = this.root.querySelector('.hud-music-btn');
    this.hudMusicNextBtn = this.root.querySelector('.hud-music-next-btn');
    this.micBtn = this.root.querySelector('.mic-btn');
    this.voicePill = this.root.querySelector('.hud-voice-pill');
    this.currentChoices = [];
    this.voice = null;
    this.splitEl = this.root.querySelector('.split-overlay');
    this.leftNameEl = this.root.querySelector('.left-name');
    this.rightNameEl = this.root.querySelector('.right-name');
    this.leftScoreEl = this.root.querySelector('.left-score');
    this.rightScoreEl = this.root.querySelector('.right-score');
    this.leftSubEl = this.root.querySelector('.left-sub');
    this.rightSubEl = this.root.querySelector('.right-sub');

    this.root.querySelector('.home-btn').addEventListener('click', () => {
      this.audio.playClick();
      this.audio.stopSpeech();
      this.hideVictoryModal();
      this.onGoHome();
    });

    this.root.querySelector('.repeat-btn').addEventListener('click', () => {
      this.audio.playClick();
      this.audio.repeatLast();
    });

    this.hudMusicBtn.addEventListener('click', () => {
      this.hudMusicBtn.blur();
      this.audio.setMusicEnabled(!this.audio.musicEnabled);
      this.audio.playClick();
      this._syncMusicUI();
    });

    this.hudMusicNextBtn.addEventListener('click', () => {
      this.hudMusicNextBtn.blur();
      const next = this.audio.cycleMusicTrack();
      this.audio.playClick();
      this._syncMusicUI();
      this.flashBanner(`🎶 ${next.emoji} ${next.name}`, 'hint');
    });

    this.micBtn.addEventListener('click', () => {
      this.micBtn.blur();
      this.audio.playClick();
      if (this.voice) this.voice.toggle();
    });

    this.promptEl.addEventListener('click', () => {
      this.audio.playClick();
      this.audio.repeatLast();
    });

    // Bind touch split-screen D-pads to Engine virtual keys
    this.root.querySelectorAll('.split-touch-pad .pad-btn').forEach((btn) => {
      const code = btn.dataset.key;
      const press = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        btn.classList.add('pressed');
        if (this.engine) this.engine.setVirtualKey(code, true);
      };
      const release = () => {
        btn.classList.remove('pressed');
        if (this.engine) this.engine.setVirtualKey(code, false);
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);
    });

    // Victory Modal
    this.victoryEl = document.createElement('div');
    this.victoryEl.className = 'modal-backdrop hidden';
    this.victoryEl.innerHTML = `
      <div class="modal-card victory-modal">
        <div class="victory-trophy">🏆</div>
        <h2 class="victory-title">Awesome Job!</h2>
        <div class="victory-sticker-box hidden"></div>
        <div class="victory-actions">
          <button class="huge-action-btn play-again-btn" type="button">🔄 Play Again</button>
          <button class="huge-action-btn more-games-btn" type="button">🏠 More Games</button>
        </div>
      </div>
    `;
    this._onPlayAgain = null;
    this._onVictoryHome = null;

    this.victoryEl.querySelector('.play-again-btn').addEventListener('click', () => {
      this.audio.playClick();
      this.hideVictoryModal();
      if (this._onPlayAgain) this._onPlayAgain();
    });
    this.victoryEl.querySelector('.more-games-btn').addEventListener('click', () => {
      this.audio.playClick();
      this.hideVictoryModal();
      if (this._onVictoryHome) this._onVictoryHome();
    });

    document.body.appendChild(this.root);
    document.body.appendChild(this.victoryEl);
  }

  showGameHUD(meta, totalRounds, level) {
    const labels = { 1: 'Easy', 2: 'Smart', 3: 'Master', 4: 'Genius' };
    const levelLabel = labels[level] || 'Smart';
    const themeId = inferAtmosphereId(meta.themes);
    this.root.dataset.theme = themeId;
    this.victoryEl.dataset.theme = themeId;
    this.titleEl.textContent = `${meta.icon} ${meta.title} • ${levelLabel}`;
    this.setRoundProgress(0, totalRounds);
    this.setChoices([]);
    this.hideSplitScreenOverlay();
    this._syncMusicUI();
    this.toastEl.classList.add('hidden');
    this.root.classList.remove('hidden');
  }

  _syncMusicUI() {
    if (!this.hudMusicBtn) return;
    const on = this.audio.musicEnabled;
    this.hudMusicBtn.classList.toggle('music-off', !on);
    this.hudMusicBtn.textContent = on ? '🎶' : '🔇';
  }

  showSplitScreenOverlay({
    leftName = '🟦 Player 1',
    rightName = '🟥 Player 2',
    leftScore = '⭐ 0',
    rightScore = '⭐ 0',
    leftSub = '',
    rightSub = ''
  } = {}) {
    this.leftNameEl.textContent = leftName;
    this.rightNameEl.textContent = rightName;
    this.updateSplitScreenOverlay({ leftScore, rightScore, leftSub, rightSub });
    this.splitEl.classList.remove('hidden');
  }

  updateSplitScreenOverlay({ leftScore, rightScore, leftSub, rightSub } = {}) {
    if (leftScore !== undefined) this.leftScoreEl.textContent = leftScore;
    if (rightScore !== undefined) this.rightScoreEl.textContent = rightScore;
    if (leftSub !== undefined) this.leftSubEl.textContent = leftSub;
    if (rightSub !== undefined) this.rightSubEl.textContent = rightSub;
  }

  hideSplitScreenOverlay() {
    this.splitEl.classList.add('hidden');
  }

  hideGameHUD() {
    this.hideSplitScreenOverlay();
    this.root.classList.add('hidden');
    this.hideVictoryModal();
  }

  setRoundProgress(doneCount, totalRounds) {
    this.starsEl.innerHTML = '';
    for (let i = 0; i < totalRounds; i++) {
      const span = document.createElement('span');
      span.className = `star-pip ${i < doneCount ? 'earned' : ''}`;
      span.textContent = i < doneCount ? '⭐' : '☆';
      this.starsEl.appendChild(span);
    }
  }

  setPrompt({ display, spoken }) {
    this.promptEl.textContent = display;
    if (spoken) {
      this.audio.speak(spoken, { interrupt: true });
    }
  }

  setChoices(choices = []) {
    this.choicesEl.innerHTML = '';
    this.currentChoices = [];
    if (!choices.length) {
      this.choicesEl.classList.add('empty');
      return;
    }
    this.choicesEl.classList.remove('empty');
    for (const c of choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hud-choice-btn';
      btn.style.setProperty('--choice-color', c.color || '#6366f1');
      btn.innerHTML = `
        <span class="choice-main">${c.label}</span>
        ${c.sublabel ? `<span class="choice-sub">${c.sublabel}</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        c.onClick();
      });
      this.choicesEl.appendChild(btn);
      this.currentChoices.push({
        label: c.label,
        sublabel: c.sublabel || '',
        onClick: c.onClick,
        btn
      });
    }
  }

  getChoices() {
    return this.currentChoices || [];
  }

  highlightChoice(index) {
    const item = this.currentChoices[index];
    if (!item || !item.btn) return;
    item.btn.classList.remove('voice-hit');
    void item.btn.offsetWidth;
    item.btn.classList.add('voice-hit');
  }

  setVoiceController(voice) {
    this.voice = voice;
    voice.subscribe((state) => {
      this.micBtn.classList.toggle('listening', state.enabled);
      this.micBtn.textContent = state.enabled
        ? state.statusText.startsWith('Loading')
          ? `🎤 ${state.statusText}`
          : '🎤 Listening'
        : '🎤 Voice';
      const msg = state.lastActionFeedback || (state.lastTranscript ? `🎤 "${state.lastTranscript}"` : '');
      if (msg) {
        this.voicePill.textContent = msg;
        this.voicePill.classList.remove('hidden');
      } else {
        this.voicePill.classList.add('hidden');
      }
    });
  }

  isVictoryOpen() {
    return !this.victoryEl.classList.contains('hidden');
  }

  triggerPlayAgain() {
    if (!this.isVictoryOpen()) return;
    this.audio.playClick();
    this.hideVictoryModal();
    if (this._onPlayAgain) this._onPlayAgain();
  }

  triggerGoHome() {
    if (!this.isVictoryOpen()) return;
    this.audio.playClick();
    this.hideVictoryModal();
    if (this._onVictoryHome) this._onVictoryHome();
  }

  flashBanner(text, type = 'success') {
    if (this._flashTimer) window.clearTimeout(this._flashTimer);
    this.toastEl.textContent = text;
    this.toastEl.className = `hud-toast ${type}`;
    this._flashTimer = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, 1500);
  }

  showVictoryModal({ gameMeta, newlyUnlockedSticker, onPlayAgain, onGoHome }) {
    this._onPlayAgain = onPlayAgain;
    this._onVictoryHome = onGoHome;

    this.victoryEl.querySelector('.victory-title').textContent = `${gameMeta.icon} You Beat ${gameMeta.title}!`;
    const stickerBox = this.victoryEl.querySelector('.victory-sticker-box');
    if (gameMeta.sticker) {
      stickerBox.classList.remove('hidden');
      stickerBox.innerHTML = `
        <div class="unlocked-emoji">${gameMeta.sticker.emoji}</div>
        <div>${newlyUnlockedSticker ? '🎉 NEW STICKER UNLOCKED!' : '⭐ Sticker Earned:'} <strong>${gameMeta.sticker.name}</strong></div>
      `;
    } else {
      stickerBox.classList.add('hidden');
    }
    this.victoryEl.classList.remove('hidden');
  }

  hideVictoryModal() {
    this.victoryEl.classList.add('hidden');
  }
}
