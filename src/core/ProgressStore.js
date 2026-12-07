/**
 * Persistent kid-friendly progress & preferences in localStorage.
 * Safely falls back to in-memory storage when localStorage is unavailable.
 */
const STORAGE_KEY = 'spooky_bend_academy_v2';
const LEGACY_KEY = 'spooky_bend_academy_v1';

const DEFAULT_STATE = {
  difficulty: 2, // 1 = Easy (3-4), 2 = Smart (4-5), 3 = Master (5-6), 4 = Genius (6+)
  voiceEnabled: true,
  sfxEnabled: true,
  musicEnabled: true,
  musicTrack: 'auto',
  graphicsQuality: 'auto', // 'auto' | 'high' | 'balanced' | 'lite'
  worldCurveEnabled: true,
  character: 'explorer', // 'explorer' | 'minnie'
  starsByGame: {},
  playsByGame: {},
  stickers: [],
  totalStars: 0
};

export class ProgressStore {
  constructor() {
    this.memoryFallback = null;
    this.state = this._load();
    this.listeners = new Set();
  }

  _load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...structuredClone(DEFAULT_STATE),
          ...parsed,
          starsByGame: { ...(parsed.starsByGame || {}) },
          playsByGame: { ...(parsed.playsByGame || {}) },
          stickers: Array.isArray(parsed.stickers) ? [...parsed.stickers] : []
        };
      }
      // Migrate existing stars & stickers from v1 while upgrading default difficulty to Smart (2)
      const legacyRaw = window.localStorage.getItem(LEGACY_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw);
        return {
          ...structuredClone(DEFAULT_STATE),
          voiceEnabled: legacy.voiceEnabled ?? true,
          sfxEnabled: legacy.sfxEnabled ?? true,
          starsByGame: { ...(legacy.starsByGame || {}) },
          playsByGame: { ...(legacy.playsByGame || {}) },
          stickers: Array.isArray(legacy.stickers) ? [...legacy.stickers] : [],
          totalStars: legacy.totalStars || 0,
          difficulty: Math.max(2, legacy.difficulty || 2)
        };
      }
      return structuredClone(DEFAULT_STATE);
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  _save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      this.memoryFallback = JSON.stringify(this.state);
    }
    this.listeners.forEach((cb) => cb(this.state));
  }

  subscribe(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  get(key, fallback = undefined) {
    return key in this.state ? this.state[key] : fallback;
  }

  set(key, value) {
    this.state[key] = value;
    this._save();
  }

  getGameStars(gameId) {
    return this.state.starsByGame[gameId] || 0;
  }

  recordGameWin(gameId, starsEarned = 1, stickerId = null) {
    const prev = this.state.starsByGame[gameId] || 0;
    this.state.starsByGame[gameId] = prev + starsEarned;
    this.state.playsByGame[gameId] = (this.state.playsByGame[gameId] || 0) + 1;
    this.state.totalStars = (this.state.totalStars || 0) + starsEarned;

    let newlyUnlockedSticker = false;
    if (stickerId && !this.state.stickers.includes(stickerId)) {
      this.state.stickers.push(stickerId);
      newlyUnlockedSticker = true;
    }
    this._save();
    return { newlyUnlockedSticker };
  }

  resetAll() {
    this.state = structuredClone(DEFAULT_STATE);
    this._save();
  }
}
