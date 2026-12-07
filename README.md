# Dolyniuktopia 👻🚓🌀🎄

A modular **Three.js 3D educational game arcade** teaching **Math, Counting, Reading, Building, and Shapes & Physics Puzzles** across **37 minigames**, themed around **Minecraft Town, Physics & Shapes Workshop, Hanukkah Snow Globe Isle, Christmas Snow Globe Isle, Curious George, Numberblocks & Alphablocks, Halloween, Skeletons, Goosebumps, Police, and Republic City (Avatar / Korra)**.

Includes **4 difficulty levels** (`Lv 1 Easy`, `Lv 2 Smart` [default], `Lv 3 Master`, `Lv 4 Genius`), **2-Player 3D Split-Screen** games (`WASD` + `Arrow Keys`), a **Procedural Web Audio Ambient Music Engine** with 8 theme-matched soundscapes (auto-following islands/games or user-selectable, with automatic voice ducking), and hands-free **Voice Commands** (`🎤 Voice`) powered by native `SpeechRecognition` in Chrome/Edge and local browser Voice AI (`moonshine-tiny` WebAssembly via [Transformers.js](https://huggingface.co/docs/transformers.js)) in **Firefox**!

## How to Play

```bash
cd /home/admin/spooky-bend-academy
./play.sh
```

Or manually:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` (or deep-link straight into any minigame, e.g. `http://localhost:8080/?game=split-math-race`).

---

## Included Minigames (37)

### Minecraft Town Building Puzzles
- **Voxel Blueprint Builder** (`minecraft-voxel-builder`) — Pick matching Minecraft blocks (wood, planks, stone, brick, glass, leaves, gold, emerald) and build 3D trees, bridges, cottages, watchtowers, and castle gates!
- **Minecraft Shape Craft** (`minecraft-block-puzzle`) — Rotate and fit 3D Minecraft polyomino voxel pieces to complete every crafting board blueprint!

### Hanukkah Snow Globe Isle
- **Menorah Light-Up** (`hanukkah-menorah-math`) — Light the glowing golden Menorah candles for each night of Hanukkah with counting and early addition.
- **Dreidel Gelt Spin** (`hanukkah-dreidel-spin`) — Spin the 3D Dreidel (נ, ג, ה, ש) and count/add golden Hanukkah gelt coins.

### Shapes & Physics Puzzles (like Q & Angry Birds!)
- **Draw & Drop Physics** (`physics-draw-q`) — Freehand shape-drawing physics riddles inspired by *Q*: draw ramps, hooks, bridges, levers, or heavy boulders that drop with real rigid-body gravity & torque!
- **Slingshot Shape Smash** (`physics-slingshot-birds`) — 3D slingshot physics fortress smasher inspired by *Angry Birds*, featuring parabolic aiming, special mid-air shape-bird powers (Dash, Split, Bomb), and destructible ice, wood, stone & TNT towers!
- **Shape Stack & Balance** (`physics-shape-balance`) — Rotate and drop 3D cubes, planks, triangles, circles, L-shapes, and T-shapes onto platforms and tilting seesaws without toppling!
- **Marble Ramp Machine** (`physics-marble-ramps`) — Drag and tilt ramps, bouncy trampolines, and wedges to engineer a kinetic marble-run contraption!

### Curious George Practical Math & Problem Solving
- **Banana Fair Share** (`george-banana-share`) — Visual fair sharing & early division (`8 ÷ 4`).
- **George Banana Market** (`george-banana-shop`) — Counting coins (1¢, 5¢, 10¢) and making change.
- **George's Clock Time** (`george-clock-time`) — Reading analog clocks (`:00`, `:30`, `:15`, `:45`, and 1 hour later).
- **George Practical Puzzles** (`george-jungle-puzzles`) — Banana measurement, basket capacity, and everyday problem solving.

### Numberblocks & Alphablocks
- **Numberblocks Count** (`numberblocks-counting`) — Cube-stack counting 1–20 & Numberling matching.
- **Numberblocks Add!** (`numberblocks-addition`) — Visual floating Numberblock addition up to 20.
- **Numberblocks Patterns** (`numberblocks-patterns`) — Step Squad, Even/Odd, Skip-Counting, and Square patterns.
- **Alphablocks Spell** (`alphablocks-spell`) — Phonics holding-hands spelling.
- **Alphablocks Reading Mix** (`alphablocks-reading`) — Word-family & digraph (`SH`, `ST`, `CH`) onset swapping.

### 2-Player Split-Screen (WASD + Arrow Keys)
- **Split-Screen Math Chase** (`split-math-race`) — Steer cruisers with `WASD` vs `Arrow Keys` through the right addition/subtraction/multiplication highway gate.
- **Split-Screen Count Arena** (`split-count-collect`) — Roam side-by-side 3D arenas with `WASD` vs `Arrow Keys` to collect exact counts (up to 18) or additive number blocks, then enter the green portal.

### Math, Counting, Patterns & Geometry
- **Skip-Count Bridge** (`skip-count-bridge`) — Number-line missing stones, backwards counting, and skip-counting by 2s, 3s, 4s, 5s, and 10s.
- **Monster Equation Lab** (`monster-equation-lab`) — Missing addends (`8 + ? = 15`), comparison symbols (`<`, `>`, `=`), and visual multiplication (`3 × 4`).
- **Hot Cocoa Count 20** (`hot-cocoa-count-20`) — Count marshmallows up to 25 using ten-frame rows.
- **Gingerbread Shapes** (`gingerbread-geometry`) — 2D shapes and 3D geometry solids (`Cube`, `Sphere`, `Cone`, `Cylinder`, `Pyramid`).
- **Christmas Color Lights** (`christmas-color-lights`) — Color recognition and primary/secondary color mixing.
- **Gingerbread Patterns** (`gingerbread-patterns`) — ABAB, AABB, AAB, and ABC pattern sequencing.
- **Skeleton Count** (`skeleton-count`) — Counting glowing pumpkins up to 24 with dancing xylophone skeletons.
- **Metalbender Vault** (`metalbender-vault`) — Addition up to 44 to unlock the Republic City Metalbending Police Vault.
- **My Cabbages!** (`cabbage-subtraction`) — Visual subtraction up to 20 with cabbage-snatching ghosts.
- **Haunted Balance Scale** (`haunted-balance`) — Comparing quantities (`MORE` / `FEWER`).

### Reading, Phonics Rules, Sentences & Spelling
- **Story Sentence Builder** (`sentence-builder-train`) — Unscramble sentence trains & independent reading comprehension.
- **Word Forge & Blends** (`compound-blends-forge`) — Compound words (`SNOWMAN`, `CUPCAKE`, `RAINBOW`) & consonant blends (`ST`, `TR`, `FR`, `BL`, `SP`).
- **Snowman Snowball Fight** (`snowman-hangman`) — Hangman-style winter word snowball battle.
- **Magic-E & Sound Rules** (`magic-e-phonics`) — Silent Magic E (`CAP → CAPE`, `KIT → KITE`) & English digraphs/vowel teams (`SH`, `CH`, `TH`, `OO`, `EE`, `AR`, `CK`).
- **Police Phonics Patrol** (`police-phonics-patrol`) — Letter recognition & beginning sounds.
- **Goosebumps Slime Words** (`goosebumps-slime-words`) — Multi-letter phonics spelling into a bubbling cauldron.
- **Elements Rhyme Dojo** (`element-rhyme-dojo`) — Rhyming word families bent into the Spirit Portal.
- **Space-Rock Letters** (`meteor-letter-hunt`) — Uppercase ↔ lowercase matching with Toph's meteorites.

---

## How to Keep Adding Minigames Forever

1. Copy [`src/games/_template.js`](./src/games/_template.js) to `src/games/MyNewGame.js`.
2. Update `static meta` and implement `onSetup` / `onRoundStart` (plus optional `onKeyDown` / `isKeyDown` / `engine.setSplitScreen(...)`).
3. Import and add your class to `BUILTIN_GAMES` in [`src/games/index.js`](./src/games/index.js).
