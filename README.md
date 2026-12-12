# Dolyniuktopia 👻🚓🌀🎄🧱🐭🕹️

A modular **Three.js 3D educational game arcade** teaching **Math, Counting, Reading, Building, Coding, Action & Arcade, Rhythm Music, Racing, and Shapes & Physics Puzzles** across **67 minigames**, themed around **LEGOLAND Brick Isle, Mickey Mouse Clubhouse Island, Retro Arcade Land, Minecraft Town, Circuit & Code Isle, Physics & Shapes Workshop, Hanukkah Snow Globe Isle, Christmas Snow Globe Isle, Curious George, Numberblocks & Alphablocks, Halloween, Skeletons, Goosebumps, Police, and Republic City (Avatar / Korra)**.

Includes **4 difficulty levels** (`Lv 1 Easy`, `Lv 2 Smart` [default], `Lv 3 Master`, `Lv 4 Genius`), **2-Player 3D Split-Screen** games (`WASD` + `Arrow Keys`), a **Procedural Web Audio Ambient Music Engine** with 14 theme-matched soundscapes (auto-following islands/games or user-selectable, with automatic voice ducking), and hands-free **Voice Commands** (`🎤 Voice`) powered by native `SpeechRecognition` in Chrome/Edge and local browser Voice AI (`moonshine-tiny` WebAssembly via [Transformers.js](https://huggingface.co/docs/transformers.js)) in **Firefox**!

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

## Included Minigames (67)

### Action, Racing, Rhythm & Arcade Signature Games (Every Island!)
- **Neon Air Hockey** (`center-neon-hockey`) — Fast 3D Air Hockey (Solo vs Bot, Mouse/Touch, or 2P `WASD` vs `Arrow Keys`).
- **Turbo Police Interceptor** (`police-highway-pursuit`) — 3-lane scrolling freeway car chase with traffic cones, Nitro boost pads, and getaway van takedowns.
- **Skeleton Concert Hero** (`spooky-skeleton-rhythm`) — 4-lane graveyard xylophone musical rhythm game with dancing skeletons.
- **Dreidel Stadium Brawl** (`hanukkah-dreidel-arena`) — Beyblade-style 3D spinning top physics arena combat inside a bowl stadium.
- **Appa Sky-Bison Flight** (`avatar-bison-flight`) — 3D sky flight steering through golden Spirit Rings and firing four-element blasts.
- **Santa's Sleigh Gift Drop** (`christmas-sleigh-drops`) — Fly over snowy village rooftops and drop parachuting presents into steaming chimneys.
- **Jungle Vine Banana Dash** (`george-vine-runner`) — 3D treetop canopy boardwalk runner with barrel jumping and vine swinging.
- **Arcade Toy Claw Catcher** (`blocks-claw-arcade`) — Motorized 3D gantry claw crane machine over a pit of Numberblocks and Alphablocks toys.
- **LEGO Grand Prix** (`lego-grand-prix`) — Swap custom brick racer paint/wings and race AI opponents over trackside nitro boost pads.
- **Clubhouse Roadster Soccer** (`mickey-roadster-soccer`) — Rocket-League style 3D bumper car soccer against patrolling Toodles Goalie Bot.
- **Minecraft Emerald Dungeon** (`minecraft-dungeon-quest`) — Top-down torchlit cobblestone dungeon action battling hopping voxel Slimes and Creepers.
- **Laser Prism Mirror Lab** (`circuit-laser-optics`) — Real-time raytraced 3D optical bench where mirrors & crystal splitters bounce lasers into LED cores.
- **Neon 3D Pinball Wizard** (`arcade-pinball-wizard`) — Slanted 3D synthwave pinball table with active dual flippers and glowing pop-bumpers.

### LEGOLAND Brick Isle
- **LEGO Brick World** (`lego-open-world`) — Minecraft-style studded LEGO open-world sandbox: roam, jump onto brick hills, cross the river bridge, mine & snap LEGO bricks (`B` build mode, `Mine Mode`, Red/Blue/Yellow/Green palette), and complete Master Builder math, word, & blueprint quests!
- **LEGO Stud & Tower Math** (`lego-brick-math`) — Count brick studs, add brick lengths, and solve stud-grid arrays.
- **LEGO Brick Spelling** (`lego-word-builder`) — Snap lettered LEGO bricks onto the baseplate in order to build each word.

### Mickey Mouse Clubhouse Island
- **Oh Toodles! Mouseketools** (`mickey-toodles-tools`) — Call Toodles to pick the matching Mouseketool, shape, or mystery math key.
- **Hot Dog! Count & Patterns** (`mickey-hotdog-math`) — Solve skip-counting sequences and dance-floor color patterns.
- **Clubhouse Word Hunt** (`mickey-alphabet-clubhouse`) — Find the matching starting letter or Clubhouse sight word.

### Retro Arcade Land
- **Pac-Math Maze** (`arcade-pac-math`) — Chomp through the neon maze to eat the matching math or rhyming word gem while dodging glowing ghosts.
- **Space Invaders Blaster** (`arcade-space-invaders`) — Pilot your starfighter & zap the pixel invader carrying the right phonics, digraph, rhyming, or math answer.
- **Brick Breaker Brainiac** (`arcade-breakout-math`) — Bounce the retro ball with your neon paddle to smash the brick matching the target rule or equation.
- **Frog Hopper Crossing** (`arcade-frogger-leap`) — Leap across cyber lanes & logs onto the right math, sequence, or word lilypad.
- **Block Stack Tetris** (`arcade-tetris-math`) — Rotate & drop falling tetrominoes to clear math lines and rhyme word bins.
- **Cyber Snake Byte** (`arcade-snake-math`) — Guide the glowing neon snake to eat number sequences, letters, and math apples without crashing.

### Circuit & Code Isle
- **Circuit Board Lab** (`circuit-wire-builder`) — Rotate golden copper traces & flip switches on a 3D PCB to light the LEDs!
- **Code-Bot Programmer** (`circuit-code-bot`) — Write step-by-step code commands & loops to guide Code-Bot to the goal!
- **Tron Number Cycles** (`circuit-tron-cycles`) — Grab powerups to grow your number — bigger numbers smash smaller trails & defeat AI cycles!

### Minecraft Town Building Puzzles
- **Voxel Blueprint Builder** (`minecraft-voxel-builder`) — Pick matching Minecraft blocks (wood, planks, stone, brick, glass, leaves, gold, emerald) and build 3D trees, bridges, cottages, watchtowers, and castle gates!
- **Minecraft Shape Craft** (`minecraft-block-puzzle`) — Rotate and fit 3D Minecraft polyomino voxel pieces to complete every crafting board blueprint!
- **Minecraft Redstone Lab** (`minecraft-redstone-lab`) — Flip levers, lay glowing Redstone dust, place repeaters & light the Redstone Lamps!
- **Minecraft World Builder** (`minecraft-world-builder`) — Build anything with blocks & working Redstone on a massive curved world — save, export & import!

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
