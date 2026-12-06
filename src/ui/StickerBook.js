/**
 * Collectible Sticker Book modal: every minigame grants a themed sticker when completed!
 * Automatically expands as new minigames are registered.
 */
export class StickerBook {
  constructor({ registry, progress, audio }) {
    this.registry = registry;
    this.progress = progress;
    this.audio = audio;

    this.el = document.createElement('div');
    this.el.className = 'modal-backdrop hidden';
    this.el.innerHTML = `
      <div class="modal-card sticker-modal">
        <div class="modal-header">
          <h2>🎨 My Sticker Book</h2>
          <button class="big-pill-btn close-btn" type="button">✖ Close</button>
        </div>
        <p class="modal-subtitle">Finish any minigame to unlock its special sticker! Tap unlocked stickers to hear their name!</p>
        <div class="sticker-grid"></div>
      </div>
    `;

    this.grid = this.el.querySelector('.sticker-grid');
    this.el.querySelector('.close-btn').addEventListener('click', () => {
      this.audio.playClick();
      this.hide();
    });
    this.el.addEventListener('click', (e) => {
      if (e.target === this.el) this.hide();
    });

    document.body.appendChild(this.el);
  }

  open() {
    this.render();
    this.el.classList.remove('hidden');
    this.audio.speak('Look at your sticker book!', { interrupt: true });
  }

  hide() {
    this.el.classList.add('hidden');
  }

  render() {
    const stickers = this.registry.getAllStickers();
    const unlocked = new Set(this.progress.get('stickers', []));
    this.grid.innerHTML = '';

    for (const st of stickers) {
      const has = unlocked.has(st.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `sticker-card ${has ? 'unlocked' : 'locked'}`;
      card.style.setProperty('--accent', st.color || '#6366f1');
      card.innerHTML = `
        <div class="sticker-emoji">${has ? st.emoji : '🔒'}</div>
        <div class="sticker-name">${has ? st.name : 'Play to Unlock!'}</div>
        <div class="sticker-game">${st.gameTitle}</div>
      `;
      card.addEventListener('click', () => {
        if (has) {
          this.audio.playSuccess();
          this.audio.speak(`${st.name}!`, { interrupt: true });
        } else {
          this.audio.playClick();
          this.audio.speak(`Play ${st.gameTitle} to unlock this sticker!`, { interrupt: true });
        }
      });
      this.grid.appendChild(card);
    }
  }
}
