/**
 * Central Minigame Plugin Registry with Lazy Dynamic Import Support.
 * - Accepts either eager GameClass constructors or lazy `{ meta, load }` descriptors
 * - Keeps metadata synchronous for Hub islands, Filter Tabs, Voice Control, & Sticker Book
 * - Loads & caches minigame JS modules on demand via `loadById(id)` + background `prefetch(id)`
 */
export class GameRegistry {
  constructor() {
    // Map<id, { meta, GameClass, load, loadPromise }>
    this._entries = new Map();
  }

  register(item) {
    const isLazyDescriptor = item && typeof item === 'object' && typeof item.load === 'function';
    const rawMeta = isLazyDescriptor ? item.meta : item?.meta;
    if (!rawMeta || !rawMeta.id || !rawMeta.title) {
      throw new Error('Minigame must define static meta with at least `id` and `title`.');
    }
    if (this._entries.has(rawMeta.id)) {
      console.warn(`Replacing existing minigame registration for "${rawMeta.id}".`);
    }
    const normalizedMeta = {
      subtitle: 'Play and learn!',
      category: 'math',
      skills: [],
      themes: [],
      icon: '🎮',
      color: '#6366f1',
      rounds: 5,
      sticker: {
        id: `sticker-${rawMeta.id}`,
        name: `${rawMeta.title} Star`,
        emoji: rawMeta.icon || '⭐'
      },
      ...rawMeta
    };
    if (!isLazyDescriptor) {
      item.meta = normalizedMeta;
    }
    this._entries.set(normalizedMeta.id, {
      meta: normalizedMeta,
      GameClass: isLazyDescriptor ? null : item,
      load: isLazyDescriptor ? item.load : null,
      loadPromise: null
    });
    return this;
  }

  registerMany(items) {
    for (const item of items) {
      this.register(item);
    }
    return this;
  }

  has(id) {
    return this._entries.has(id);
  }

  getMetaById(id) {
    return this._entries.get(id)?.meta || null;
  }

  getAllMetas() {
    return Array.from(this._entries.values(), (e) => e.meta);
  }

  /** Returns loaded GameClass if already in memory (null if still deferred). */
  getById(id) {
    return this._entries.get(id)?.GameClass || null;
  }

  /** Lazily imports and caches the GameClass for `id`. Deduplicates concurrent calls. */
  async loadById(id) {
    const entry = this._entries.get(id);
    if (!entry) return null;
    if (entry.GameClass) return entry.GameClass;
    if (!entry.load) return null;

    if (!entry.loadPromise) {
      entry.loadPromise = Promise.resolve()
        .then(() => entry.load())
        .then((GameClass) => {
          if (!GameClass) {
            throw new Error(`Lazy loader for "${id}" did not return a GameClass.`);
          }
          GameClass.meta = { ...entry.meta, ...(GameClass.meta || {}) };
          entry.meta = GameClass.meta;
          entry.GameClass = GameClass;
          return GameClass;
        })
        .catch((err) => {
          entry.loadPromise = null;
          throw err;
        });
    }
    return entry.loadPromise;
  }

  /** Silently prefetches a minigame module in the background (on hover / near station / auto-walk). */
  prefetch(id) {
    const entry = this._entries.get(id);
    if (!entry || entry.GameClass || entry.loadPromise || !entry.load) return;
    this.loadById(id).catch(() => {});
  }

  getLoadedCount() {
    let n = 0;
    for (const e of this._entries.values()) {
      if (e.GameClass) n += 1;
    }
    return n;
  }

  filter({ category = 'all', theme = 'all' } = {}) {
    return this.getAllMetas().filter((meta) => {
      const catOk =
        category === 'all' ||
        meta.category === category ||
        (category === 'split-screen' && (meta.splitScreen || (meta.themes || []).includes('split-screen'))) ||
        (meta.category === 'both' && (category === 'math' || category === 'reading'));
      const themeOk = theme === 'all' || (meta.themes || []).includes(theme);
      return catOk && themeOk;
    });
  }

  getAllStickers() {
    return this.getAllMetas().map((meta) => ({
      ...meta.sticker,
      gameId: meta.id,
      gameTitle: meta.title,
      color: meta.color
    }));
  }
}
