import { AMBIENT_TRACKS } from '../core/AmbientMusic.js';
import { inferAtmosphereId } from '../core/Atmospheres.js';

/**
 * Hub UI Overlay:
 * - Top Academy header + Sticker Book + Grown-Up Settings
 * - Category & Theme filter tabs (scales cleanly to dozens/hundreds of minigames!)
 * - Scrollable / expandable game card launcher synced with Registry
 */
export class HubOverlay {
  constructor({ registry, progress, audio, engine = null, hubWorld = null, stickerBook, onLaunchGame, onFilterChange }) {
    this.registry = registry;
    this.progress = progress;
    this.audio = audio;
    this.engine = engine;
    this.hubWorld = hubWorld;
    this.stickerBook = stickerBook;
    this.onLaunchGame = onLaunchGame;
    this.onFilterChange = onFilterChange;

    this.activeCategory = 'all';
    this.activeTheme = 'all';
    this.dockVisible = false;
    this.drawerExpanded = false;

    this.root = document.createElement('div');
    this.root.className = 'hub-overlay';
    this.root.innerHTML = `
      <header class="hub-top">
        <button class="academy-logo-btn" type="button">
          <span class="logo-icons">👻🚓🌀</span>
          <span class="logo-text">Dolyniuktopia</span>
        </button>
        <div class="hub-actions">
          <div class="star-counter-pill" title="Total Stars Earned">⭐ <span class="total-stars-num">0</span></div>
          <button class="big-pill-btn char-cycle-btn" type="button" title="Switch Character (Explorer / Minnie)">🧢 <span class="btn-label">Explorer</span></button>
          <div class="music-pill-group">
            <button class="big-pill-btn hub-music-btn" type="button" title="Toggle Ambient Music">🎶 <span class="btn-label">Music</span></button>
            <button class="big-pill-btn hub-music-next-btn" type="button" title="Switch Ambient Soundscape">⏭️</button>
          </div>
          <button class="big-pill-btn hub-mic-btn" type="button" title="Play using your voice!">🎤 <span class="btn-label">Voice</span></button>
          <button class="big-pill-btn level-cycle-btn" type="button" title="Tap to change difficulty">🚀 Lv 2: Smart</button>
          <button class="big-pill-btn sticker-open-btn" type="button">🎨 <span class="btn-label">Stickers</span> <span class="sticker-count">0/0</span></button>
          <button class="big-pill-btn parent-open-btn" type="button">⚙️ <span class="btn-label">Grown-Ups</span></button>
        </div>
      </header>

      <div class="voice-feedback-pill hub-voice-pill hidden"></div>

      <div class="mobile-controls">
        <div class="virtual-joystick" aria-label="Walk Joystick">
          <div class="joystick-knob"></div>
        </div>
        <button class="mobile-jump-btn" type="button" aria-label="Jump">⬆️ Jump</button>
      </div>

      <div class="hub-bottom-area">
        <div class="nearby-prompt-pill hidden"></div>

        <div class="hub-dock-controls">
          <button class="dock-toggle-btn" type="button" aria-expanded="false">🕹️ Games ▲</button>
        </div>

        <section class="hub-dock hidden">
          <div class="hub-tip-pill">🕹️ Walk: Hold Click / WASD / Arrows • Space: Jump • 🎀 Tap Character to Switch!</div>
          <div class="hub-filters-row">
            <div class="filter-group category-filters">
              <button class="filter-chip active" data-cat="all" type="button">🌟 All</button>
              <button class="filter-chip" data-cat="action" type="button">🚀 Action & Arcade</button>
              <button class="filter-chip" data-cat="physics" type="button">🧩 Physics & Shapes</button>
              <button class="filter-chip" data-cat="math" type="button">🔢 Math</button>
              <button class="filter-chip" data-cat="reading" type="button">📖 Reading</button>
              <button class="filter-chip" data-cat="split-screen" type="button">🎮 2P Split-Screen</button>
            </div>
            <div class="filter-group theme-filters">
              <button class="filter-chip active" data-theme="all" type="button">✨ Every Theme</button>
              <button class="filter-chip" data-theme="physics" type="button">🧩 Puzzles</button>
              <button class="filter-chip" data-theme="halloween" type="button">🎃 Spooky</button>
              <button class="filter-chip" data-theme="police" type="button">🚓 Police</button>
              <button class="filter-chip" data-theme="avatar" type="button">🌀 Avatar</button>
              <button class="filter-chip" data-theme="christmas" type="button">🎄 Christmas</button>
              <button class="filter-chip" data-theme="hanukkah" type="button">🕎 Hanukkah</button>
              <button class="filter-chip" data-theme="minecraft" type="button">⛏️ Minecraft</button>
              <button class="filter-chip" data-theme="circuit" type="button">🔌 Circuit & Code</button>
              <button class="filter-chip" data-theme="blocks" type="button">🧱 Blocks</button>
              <button class="filter-chip" data-theme="george" type="button">🍌 George</button>
              <button class="filter-chip" data-theme="lego" type="button">🟨 LEGOLAND</button>
              <button class="filter-chip" data-theme="mickey" type="button">🐭 Clubhouse</button>
              <button class="filter-chip" data-theme="arcade" type="button">🕹️ Arcade</button>
            </div>
            <div class="filter-group right-controls">
              <button class="filter-chip expand-btn" type="button">⬆️ More View</button>
            </div>
          </div>
          <div class="hub-cards-track"></div>
        </section>
      </div>
    `;

    // Parent / Grown-Ups Settings Modal
    this.settingsModal = document.createElement('div');
    this.settingsModal.className = 'modal-backdrop hidden';
    this.settingsModal.innerHTML = `
      <div class="modal-card settings-modal">
        <div class="modal-header">
          <h2>⚙️ Grown-Up Controls</h2>
          <button class="big-pill-btn close-settings-btn" type="button">✖ Close</button>
        </div>
        <div class="settings-section">
          <label class="settings-label">Choose Character</label>
          <div class="difficulty-pills character-pills">
            <button class="diff-btn char-btn" data-char="explorer" type="button">🧢 Explorer Buddy</button>
            <button class="diff-btn char-btn" data-char="minnie" type="button">🎀 Polka Mouse</button>
          </div>
        </div>
        <div class="settings-section">
          <label class="settings-label">Learning Difficulty</label>
          <div class="difficulty-pills">
            <button class="diff-btn" data-diff="1" type="button">🌱 Lv 1: Easy</button>
            <button class="diff-btn" data-diff="2" type="button">🚀 Lv 2: Smart</button>
            <button class="diff-btn" data-diff="3" type="button">🔥 Lv 3: Master</button>
            <button class="diff-btn" data-diff="4" type="button">🧠 Lv 4: Genius</button>
          </div>
        </div>
        <div class="settings-section row-switches">
          <button class="toggle-btn voice-toggle" type="button">🔊 Voice Prompts: ON</button>
          <button class="toggle-btn sfx-toggle" type="button">🎵 Sound Effects: ON</button>
          <button class="toggle-btn music-toggle" type="button">🎶 Ambient Music: ON</button>
          <button class="toggle-btn curve-toggle" type="button">🌍 World Curve: ON</button>
        </div>
        <div class="settings-section">
          <label class="settings-label">Ambient Music Soundscape</label>
          <div class="music-track-pills">
            ${AMBIENT_TRACKS.map(
              (t) => `<button class="diff-btn track-btn" data-track="${t.id}" type="button">${t.emoji} ${t.name}</button>`
            ).join('')}
          </div>
        </div>
        <div class="settings-section">
          <label class="settings-label">Graphics & Performance</label>
          <div class="difficulty-pills quality-pills">
            <button class="diff-btn quality-btn" data-quality="auto" type="button">⚡ Auto</button>
            <button class="diff-btn quality-btn" data-quality="high" type="button">✨ High</button>
            <button class="diff-btn quality-btn" data-quality="balanced" type="button">⚖️ Balanced</button>
            <button class="diff-btn quality-btn" data-quality="lite" type="button">🚀 Lite (Fast)</button>
          </div>
        </div>
        <div class="settings-section">
          <p class="dev-tip">💡 Want to add more minigames? Drop a new file in <code>src/games/</code> from <code>_template.js</code> and add 1 line to <code>src/games/index.js</code>!</p>
          <button class="danger-pill-btn reset-progress-btn" type="button">🗑️ Reset Stars & Stickers</button>
        </div>
      </div>
    `;

    document.body.appendChild(this.root);
    document.body.appendChild(this.settingsModal);

    this.cardsTrack = this.root.querySelector('.hub-cards-track');
    this.totalStarsEl = this.root.querySelector('.total-stars-num');
    this.stickerCountEl = this.root.querySelector('.sticker-count');
    this.dockEl = this.root.querySelector('.hub-dock');
    this.dockToggleBtn = this.root.querySelector('.dock-toggle-btn');
    this.expandBtn = this.root.querySelector('.expand-btn');
    this.charCycleBtn = this.root.querySelector('.char-cycle-btn');
    this.levelCycleBtn = this.root.querySelector('.level-cycle-btn');
    this.hubMusicBtn = this.root.querySelector('.hub-music-btn');
    this.hubMusicNextBtn = this.root.querySelector('.hub-music-next-btn');
    this.hubMicBtn = this.root.querySelector('.hub-mic-btn');
    this.mobileControlsEl = this.root.querySelector('.mobile-controls');
    this.joystickEl = this.root.querySelector('.virtual-joystick');
    this.joystickKnob = this.root.querySelector('.joystick-knob');
    this.mobileJumpBtn = this.root.querySelector('.mobile-jump-btn');
    this.voicePill = this.root.querySelector('.hub-voice-pill');
    this.voice = null;
    this.nearbyPill = this.root.querySelector('.nearby-prompt-pill');
    this.nearbyGameId = null;
    this.nearbyPill.addEventListener('click', () => {
      if (this.nearbyGameId) {
        this.audio.playClick();
        this.onLaunchGame(this.nearbyGameId);
      }
    });

    this._bindEvents();
    this._bindMobileControls();
    this.progress.subscribe(() => this.refreshStats());
    this.renderCards();
    this.refreshStats();
  }

  _bindEvents() {
    this.root.querySelector('.academy-logo-btn').addEventListener('click', () => {
      this.audio.playClick();
      this.audio.speak('Welcome to Dolyniuktopia! Tap a game to play and learn!', { interrupt: true });
    });

    this.charCycleBtn.addEventListener('click', () => {
      this.charCycleBtn.blur();
      const cur = this.progress.get('character', 'explorer');
      const next = cur === 'minnie' ? 'explorer' : 'minnie';
      if (this.hubWorld && this.hubWorld.setCharacter) {
        this.hubWorld.setCharacter(next);
      } else {
        this.progress.set('character', next);
      }
      this.audio.playHolidayChime();
      this.audio.speak(next === 'minnie' ? 'Polka Mouse!' : 'Explorer Buddy!', { interrupt: true });
      this._syncSettingsUI();
    });

    this.levelCycleBtn.addEventListener('click', () => {
      this.audio.playClick();
      const cur = this.progress.get('difficulty', 2);
      const next = cur >= 4 ? 1 : cur + 1;
      this.progress.set('difficulty', next);
      const names = { 1: 'Level 1 Easy', 2: 'Level 2 Smart', 3: 'Level 3 Master', 4: 'Level 4 Genius' };
      this.audio.speak(`${names[next]}!`, { interrupt: true });
      this._syncSettingsUI();
    });

    this.root.querySelector('.sticker-open-btn').addEventListener('click', () => {
      this.audio.playClick();
      this.stickerBook.open();
    });

    this.root.querySelector('.parent-open-btn').addEventListener('click', () => {
      this.audio.playClick();
      this._syncSettingsUI();
      this.settingsModal.classList.remove('hidden');
    });

    this.settingsModal.querySelector('.close-settings-btn').addEventListener('click', () => {
      this.audio.playClick();
      this.settingsModal.classList.add('hidden');
    });
    this.settingsModal.addEventListener('click', (e) => {
      if (e.target === this.settingsModal) this.settingsModal.classList.add('hidden');
    });

    this.root.querySelectorAll('.category-filters .filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.blur();
        this.audio.playClick();
        this.activeCategory = btn.dataset.cat;
        this.root.querySelectorAll('.category-filters .filter-chip').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderCards();
      });
    });

    this.root.querySelectorAll('.theme-filters .filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.blur();
        this.audio.playClick();
        this.activeTheme = btn.dataset.theme;
        this.root.querySelectorAll('.theme-filters .filter-chip').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderCards();
      });
    });

    this.hubMusicBtn.addEventListener('click', () => {
      this.hubMusicBtn.blur();
      const next = !this.audio.musicEnabled;
      this.audio.setMusicEnabled(next);
      this.audio.playClick();
      this._syncSettingsUI();
    });

    this.hubMusicNextBtn.addEventListener('click', () => {
      this.hubMusicNextBtn.blur();
      const nextTrack = this.audio.cycleMusicTrack();
      this.audio.playClick();
      this._syncSettingsUI();
      this.voicePill.textContent = `🎶 Ambient: ${nextTrack.emoji} ${nextTrack.name}`;
      this.voicePill.classList.remove('hidden');
      if (this._musicToastTimer) window.clearTimeout(this._musicToastTimer);
      this._musicToastTimer = window.setTimeout(() => {
        if (this.voicePill.textContent.startsWith('🎶 Ambient:')) {
          this.voicePill.classList.add('hidden');
        }
      }, 2200);
    });

    this.hubMicBtn.addEventListener('click', () => {
      this.hubMicBtn.blur();
      this.audio.playClick();
      if (this.voice) this.voice.toggle();
    });

    this.dockToggleBtn.addEventListener('click', () => {
      this.dockToggleBtn.blur();
      this.audio.playClick();
      this.setDockVisible(!this.dockVisible);
    });

    this.expandBtn.addEventListener('click', () => {
      this.expandBtn.blur();
      this.audio.playClick();
      this.drawerExpanded = !this.drawerExpanded;
      this.dockEl.classList.toggle('expanded', this.drawerExpanded);
      this.expandBtn.textContent = this.drawerExpanded ? '⬇️ Compact' : '⬆️ All Grid';
    });

    this.settingsModal.querySelectorAll('.char-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.char;
        if (this.hubWorld && this.hubWorld.setCharacter) {
          this.hubWorld.setCharacter(next);
        } else {
          this.progress.set('character', next);
        }
        this.audio.playHolidayChime();
        this._syncSettingsUI();
      });
    });

    this.settingsModal.querySelectorAll('.diff-btn[data-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.progress.set('difficulty', Number(btn.dataset.diff));
        this._syncSettingsUI();
      });
    });

    this.settingsModal.querySelector('.voice-toggle').addEventListener('click', () => {
      const next = !this.progress.get('voiceEnabled', true);
      this.progress.set('voiceEnabled', next);
      this._syncSettingsUI();
      if (next) this.audio.speak('Voice prompts are now on!');
    });

    this.settingsModal.querySelector('.sfx-toggle').addEventListener('click', () => {
      const next = !this.progress.get('sfxEnabled', true);
      this.progress.set('sfxEnabled', next);
      this._syncSettingsUI();
      if (next) this.audio.playSuccess();
    });

    this.settingsModal.querySelector('.music-toggle').addEventListener('click', () => {
      const next = !this.audio.musicEnabled;
      this.audio.setMusicEnabled(next);
      this.audio.playClick();
      this._syncSettingsUI();
    });

    this.settingsModal.querySelector('.curve-toggle').addEventListener('click', () => {
      const next = !this.progress.get('worldCurveEnabled', true);
      if (this.engine && this.engine.setWorldCurveEnabled) {
        this.engine.setWorldCurveEnabled(next);
      } else {
        this.progress.set('worldCurveEnabled', next);
      }
      this.audio.playClick();
      this._syncSettingsUI();
    });

    this.settingsModal.querySelectorAll('.track-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.audio.setMusicTrack(btn.dataset.track);
        if (!this.audio.musicEnabled) this.audio.setMusicEnabled(true);
        this._syncSettingsUI();
      });
    });

    this.settingsModal.querySelectorAll('.quality-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        const mode = btn.dataset.quality;
        if (this.engine && this.engine.setQualityMode) {
          this.engine.setQualityMode(mode);
        } else {
          this.progress.set('graphicsQuality', mode);
        }
        this._syncSettingsUI();
      });
    });

    this.settingsModal.querySelector('.reset-progress-btn').addEventListener('click', () => {
      this.progress.resetAll();
      this.refreshStats();
      this.renderCards();
      this._syncSettingsUI();
    });
  }

  _syncSettingsUI() {
    const diff = this.progress.get('difficulty', 1);
    const charId = this.progress.get('character', 'explorer');
    this.settingsModal.querySelectorAll('.diff-btn[data-diff]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.diff) === diff);
    });
    this.settingsModal.querySelectorAll('.char-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.char === charId);
    });
    this._syncCharBtn();
    const voice = this.progress.get('voiceEnabled', true);
    const sfx = this.progress.get('sfxEnabled', true);
    const music = this.audio.musicEnabled;
    const track = this.audio.musicTrack;
    const curve = this.progress.get('worldCurveEnabled', true);
    const quality = this.progress.get('graphicsQuality', 'auto');
    this.settingsModal.querySelector('.voice-toggle').textContent = `🔊 Voice Prompts: ${voice ? 'ON' : 'OFF'}`;
    this.settingsModal.querySelector('.sfx-toggle').textContent = `🎵 Sound Effects: ${sfx ? 'ON' : 'OFF'}`;
    this.settingsModal.querySelector('.music-toggle').textContent = `🎶 Ambient Music: ${music ? 'ON' : 'OFF'}`;
    this.settingsModal.querySelector('.curve-toggle').textContent = `🌍 World Curve: ${curve ? 'ON' : 'OFF'}`;
    this.settingsModal.querySelectorAll('.track-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.track === track);
    });
    this.settingsModal.querySelectorAll('.quality-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.quality === quality);
    });
    this._syncMusicBtn();
  }

  _syncCharBtn() {
    if (!this.charCycleBtn) return;
    const isMinnie = this.progress.get('character', 'explorer') === 'minnie';
    this.charCycleBtn.classList.toggle('minnie-active', isMinnie);
    this.charCycleBtn.innerHTML = isMinnie
      ? '🎀 <span class="btn-label">Minnie</span>'
      : '🧢 <span class="btn-label">Explorer</span>';
  }

  _bindMobileControls() {
    if (!this.joystickEl || !this.joystickKnob) return;
    let activePointerId = null;
    const maxRadius = 36;

    const resetStick = () => {
      activePointerId = null;
      this.joystickKnob.style.transform = 'translate(0px, 0px)';
      this.joystickEl.classList.remove('active');
      if (this.engine) this.engine.setVirtualStick(0, 0);
    };

    const updateStick = (clientX, clientY) => {
      const rect = this.joystickEl.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      this.joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      if (this.engine) {
        this.engine.setVirtualStick(dx / maxRadius, dy / maxRadius);
      }
    };

    this.joystickEl.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      activePointerId = ev.pointerId;
      this.joystickEl.setPointerCapture(ev.pointerId);
      this.joystickEl.classList.add('active');
      updateStick(ev.clientX, ev.clientY);
    });

    this.joystickEl.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== activePointerId) return;
      ev.stopPropagation();
      ev.preventDefault();
      updateStick(ev.clientX, ev.clientY);
    });

    this.joystickEl.addEventListener('pointerup', (ev) => {
      if (ev.pointerId !== activePointerId) return;
      resetStick();
    });
    this.joystickEl.addEventListener('pointercancel', resetStick);

    if (this.mobileJumpBtn) {
      this.mobileJumpBtn.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
        if (this.hubWorld) this.hubWorld.jump();
      });
    }
  }

  _syncMusicBtn() {
    if (!this.hubMusicBtn) return;
    const on = this.audio.musicEnabled;
    const trackObj = AMBIENT_TRACKS.find((t) => t.id === this.audio.musicTrack) || AMBIENT_TRACKS[0];
    this.hubMusicBtn.classList.toggle('music-off', !on);
    this.hubMusicBtn.innerHTML = on
      ? this.audio.musicTrack === 'auto'
        ? '🎶 <span class="btn-label">Music</span>'
        : `🎶 ${trackObj.emoji}`
      : '🔇 <span class="btn-label">Music</span>';
  }

  refreshStats() {
    this.totalStarsEl.textContent = String(this.progress.get('totalStars', 0));
    const totalStickers = this.registry.getAllStickers().length;
    const unlockedCount = this.progress.get('stickers', []).length;
    this.stickerCountEl.textContent = `${unlockedCount}/${totalStickers}`;
    const diff = this.progress.get('difficulty', 2);
    const diffNames = {
      1: '🌱 Lv 1: Easy',
      2: '🚀 Lv 2: Smart',
      3: '🔥 Lv 3: Master',
      4: '🧠 Lv 4: Genius'
    };
    this.levelCycleBtn.textContent = diffNames[diff] || diffNames[2];
    this._syncCharBtn();
    this._syncMusicBtn();
    this.renderCards();
  }

  setNearbyGame(meta) {
    if (!meta) {
      this.nearbyGameId = null;
      this.nearbyPill.classList.add('hidden');
      this.nearbyPill.textContent = '';
      return;
    }
    this.nearbyGameId = meta.id;
    this.nearbyPill.textContent = `🎮 Press E or Enter to play ${meta.icon} ${meta.title}!`;
    this.nearbyPill.classList.remove('hidden');
  }

  showNpcGreeting({ name, emoji, greeting }) {
    if (!this.voicePill) return;
    this.voicePill.textContent = `${emoji || '💬'} ${name}: "${greeting}"`;
    this.voicePill.classList.remove('hidden');
    if (this._npcToastTimer) window.clearTimeout(this._npcToastTimer);
    this._npcToastTimer = window.setTimeout(() => {
      if (this.voicePill.textContent.includes(`${name}:`)) {
        this.voicePill.classList.add('hidden');
      }
    }, 3600);
  }

  renderCards() {
    const matched = this.registry.filter({
      category: this.activeCategory,
      theme: this.activeTheme
    });
    const matchedIds = new Set(matched.map((m) => m.id));

    if (this.onFilterChange) {
      this.onFilterChange(matchedIds);
    }

    const allGames = this.registry.getAllMetas();
    // Place matched games first, followed by desaturated & darkened filtered-out games
    const sorted = [
      ...allGames.filter((m) => matchedIds.has(m.id)),
      ...allGames.filter((m) => !matchedIds.has(m.id))
    ];

    this.cardsTrack.innerHTML = '';

    for (const meta of sorted) {
      const isMatched = matchedIds.has(meta.id);
      const stars = this.progress.getGameStars(meta.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `game-card ${isMatched ? '' : 'filtered-out'}`;
      card.dataset.theme = inferAtmosphereId(meta.themes);
      card.style.setProperty('--card-color', meta.color || '#6366f1');
      card.innerHTML = `
        <div class="game-card-top">
          <span class="game-card-icon">${meta.icon}</span>
          <span class="game-card-cat ${meta.category}">${meta.splitScreen ? '2P SPLIT' : meta.category.toUpperCase()}</span>
        </div>
        <div class="game-card-title">${meta.title}</div>
        <div class="game-card-sub">${meta.subtitle}</div>
        <div class="game-card-footer">
          <span class="game-card-stars">${stars > 0 ? `⭐ ${stars}` : '✨ Play!'}</span>
        </div>
      `;
      card.addEventListener('pointerenter', () => {
        this.registry.prefetch(meta.id);
      });
      card.addEventListener('click', () => {
        card.blur();
        this.audio.playClick();
        this.onLaunchGame(meta.id);
      });
      this.cardsTrack.appendChild(card);
    }
  }

  setDockVisible(visible) {
    this.dockVisible = Boolean(visible);
    this.dockEl.classList.toggle('hidden', !this.dockVisible);
    this.dockToggleBtn.classList.toggle('open', this.dockVisible);
    this.dockToggleBtn.setAttribute('aria-expanded', String(this.dockVisible));
    this.dockToggleBtn.textContent = this.dockVisible ? '✖ Hide Games ▼' : '🕹️ Games ▲';
    if (this.mobileControlsEl) {
      this.mobileControlsEl.classList.toggle('dock-open', this.dockVisible);
    }
  }

  setVoiceController(voice) {
    this.voice = voice;
    voice.subscribe((state) => {
      this.hubMicBtn.classList.toggle('listening', state.enabled);
      this.hubMicBtn.textContent = state.enabled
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

  show() {
    this.root.classList.remove('hidden');
    this.refreshStats();
  }

  hide() {
    this.root.classList.add('hidden');
    if (this.engine) this.engine.setVirtualStick(0, 0);
  }
}
