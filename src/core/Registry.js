/**
 * Central Minigame Plugin Registry.
 * Validates metadata, maintains registration order, and powers Hub filtering & dynamic additions.
 */
export class GameRegistry {
  constructor() {
    this._games = new Map();
  }

  register(GameClass) {
    const meta = GameClass?.meta;
    if (!meta || !meta.id || !meta.title) {
      throw new Error('Minigame must define static meta with at least `id` and `title`.');
    }
    if (this._games.has(meta.id)) {
      console.warn(`Replacing existing minigame registration for "${meta.id}".`);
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
        id: `sticker-${meta.id}`,
        name: `${meta.title} Star`,
        emoji: meta.icon || '⭐'
      },
      ...meta
    };
    GameClass.meta = normalizedMeta;
    this._games.set(meta.id, GameClass);
    return this;
  }

  registerMany(gameClasses) {
    for (const cls of gameClasses) {
      this.register(cls);
    }
    return this;
  }

  getAll() {
    return Array.from(this._games.values());
  }

  getAllMetas() {
    return this.getAll().map((G) => G.meta);
  }

  getById(id) {
    return this._games.get(id) || null;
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
    return this.getAllMetas()
      .map((meta) => ({
        ...meta.sticker,
        gameId: meta.id,
        gameTitle: meta.title,
        color: meta.color
      }));
  }
}
