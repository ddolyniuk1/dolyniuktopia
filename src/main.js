import { Engine } from './core/Engine.js';
import { AudioManager } from './core/AudioManager.js';
import { ProgressStore } from './core/ProgressStore.js';
import { Effects } from './core/Effects.js';
import { GameRegistry } from './core/Registry.js';
import { HubWorld } from './core/HubWorld.js';
import { HubOverlay } from './ui/HubOverlay.js';
import { GameHUD } from './ui/GameHUD.js';
import { StickerBook } from './ui/StickerBook.js';
import { VoiceController } from './core/VoiceController.js';
import { BUILTIN_GAMES } from './games/index.js';

function bootstrap() {
  const mount = document.getElementById('canvas-container');
  const progress = new ProgressStore();
  const audio = new AudioManager(progress);
  const registry = new GameRegistry().registerMany(BUILTIN_GAMES);

  let engine;
  try {
    engine = new Engine(mount, { progress });
  } catch (err) {
    mount.innerHTML = `<div class="webgl-fallback"><h2>Oops! 3D WebGL could not start</h2><p>${err.message}</p></div>`;
    return;
  }

  const fx = new Effects(engine.scene);

  // Unlock browser Web Audio on first tap
  const unlockOnce = () => {
    audio.unlock();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce);
  window.addEventListener('keydown', unlockOnce);

  let activeGame = null;
  let hubWorld = null;
  let hubOverlay = null;
  let launchSeq = 0;

  const goHome = () => {
    launchSeq += 1;
    if (activeGame) {
      activeGame.exit();
      activeGame = null;
    }
    hud.hideGameHUD();
    hubWorld.enter();
    hubOverlay.show();
  };

  const launchGame = async (gameId) => {
    if (!registry.has(gameId)) {
      console.warn(`Unknown minigame "${gameId}"`);
      return;
    }
    const seq = ++launchSeq;
    let GameClass;
    try {
      GameClass = await registry.loadById(gameId);
    } catch (err) {
      console.error(`Failed to load minigame "${gameId}":`, err);
      return;
    }
    if (!GameClass || seq !== launchSeq) return;

    if (activeGame) {
      activeGame.exit();
      activeGame = null;
    }
    hubWorld.exit();
    hubOverlay.hide();

    activeGame = new GameClass();
    activeGame.enter({
      scene: engine.scene,
      camera: engine.camera,
      engine,
      audio,
      fx,
      hud,
      progress,
      goHome
    });
  };

  const hud = new GameHUD({ audio, engine, onGoHome: goHome });
  const stickerBook = new StickerBook({ registry, progress, audio });
  hubWorld = new HubWorld({
    engine,
    registry,
    audio,
    progress,
    onLaunchGame: launchGame,
    onNearbyChange: (meta) => {
      if (meta) registry.prefetch(meta.id);
      if (hubOverlay) hubOverlay.setNearbyGame(meta);
    },
    onNpcGreet: (info) => {
      if (hubOverlay) hubOverlay.showNpcGreeting(info);
    }
  });
  hubOverlay = new HubOverlay({
    registry,
    progress,
    audio,
    engine,
    hubWorld,
    stickerBook,
    onLaunchGame: launchGame,
    onFilterChange: (matchedIds) => {
      hubWorld.applyFilter(matchedIds);
    }
  });

  const voice = new VoiceController({
    audio,
    registry,
    hubWorld,
    hubOverlay,
    hud,
    getActiveGame: () => activeGame,
    launchGame,
    goHome
  });
  hud.setVoiceController(voice);
  hubOverlay.setVoiceController(voice);

  engine.onUpdate((dt, elapsed) => {
    fx.update(dt);
    hubWorld.update(dt, elapsed);
    if (activeGame) {
      activeGame.update(dt, elapsed);
    }
  });

  engine.start();

  // Support deep linking via ?game=skeleton-count
  const params = new URLSearchParams(window.location.search);
  const startGameId = params.get('game');
  if (startGameId && registry.has(startGameId)) {
    launchGame(startGameId);
  } else {
    goHome();
  }

  // Global hook for easy testing or registering external minigames at runtime
  window.Dolyniuktopia = window.SpookyAcademy = {
    registry,
    hubWorld,
    voice,
    launchGame,
    goHome,
    getPerfStats() {
      return {
        render: { ...engine.renderer.info.render },
        memory: { ...engine.renderer.info.memory },
        programs: engine.renderer.info.programs ? engine.renderer.info.programs.length : 0,
        culling: hubWorld.getCullingStats(),
        loadedGames: registry.getLoadedCount(),
        totalGames: registry.getAllMetas().length,
        hydration: hubWorld.getHydrationStats ? hubWorld.getHydrationStats() : null
      };
    },
    registerGame(GameClass) {
      registry.register(GameClass);
      hubWorld.rebuildPortals();
      hubOverlay.refreshStats();
    }
  };
}

bootstrap();
