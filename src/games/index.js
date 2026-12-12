/**
 * Lazy Minigame Manifest for Dolyniuktopia!
 * Stores lightweight metadata synchronously for the Hub, Sticker Book, and Filter Tabs,
 * and dynamically imports each minigame JS module on demand (saving 40 HTTP requests & ~468 KB on boot).
 */
export const BUILTIN_GAMES = [
  {
    meta: {"id":"center-neon-hockey","title":"Neon Air Hockey","subtitle":"Smash the glowing puck into the goal! Play Solo vs Bot, Mouse/Touch, or 2P WASD vs Arrows!","category":"action","splitScreen":true,"skills":["reflexes","angles","physics","timing"],"themes":["center","arcade","split-screen"],"icon":"🏒","color":"#06b6d4","rounds":5,"sticker":{"id":"sticker-neon-hockey","name":"Neon Rink Striker","emoji":"🏒"}},
    load: () => import('./CenterNeonHockeyGame.js').then((m) => m.CenterNeonHockeyGame)
  },
  {
    meta: {"id":"police-highway-pursuit","title":"Turbo Police Interceptor","subtitle":"Swerve lanes, grab Nitro pads, dodge traffic cones, and catch the getaway van!","category":"action","skills":["reflexes","spatial-awareness","timing","driving"],"themes":["police"],"icon":"🚨","color":"#2563eb","rounds":5,"sticker":{"id":"sticker-police-interceptor","name":"Turbo Pursuit Ace","emoji":"🚨"}},
    load: () => import('./PoliceHighwayPursuitGame.js').then((m) => m.PoliceHighwayPursuitGame)
  },
  {
    meta: {"id":"spooky-skeleton-rhythm","title":"Skeleton Concert Hero","subtitle":"Tap the glowing xylophone bones on the beat to rock the haunted concert!","category":"action","skills":["rhythm","music","timing","coordination"],"themes":["halloween","skeletons","goosebumps"],"icon":"🎸","color":"#a855f7","rounds":5,"sticker":{"id":"sticker-skeleton-concert","name":"Graveyard Rock Star","emoji":"🎸"}},
    load: () => import('./SpookySkeletonRhythmGame.js').then((m) => m.SpookySkeletonRhythmGame)
  },
  {
    meta: {"id":"hanukkah-dreidel-arena","title":"Dreidel Stadium Brawl","subtitle":"Spin into rival dreidels inside the glowing bowl & knock them out of the ring!","category":"action","skills":["physics","momentum","timing","spatial-strategy"],"themes":["hanukkah","dreidel"],"icon":"🌀","color":"#2563eb","rounds":5,"sticker":{"id":"sticker-dreidel-champ","name":"Stadium Spin Champion","emoji":"🌀"}},
    load: () => import('./HanukkahDreidelArenaGame.js').then((m) => m.HanukkahDreidelArenaGame)
  },
  {
    meta: {"id":"avatar-bison-flight","title":"Appa Sky-Bison Flight","subtitle":"Soar through golden Spirit Rings and bend elemental blasts to shatter sky boulders!","category":"action","skills":["flight-control","aiming","timing","coordination"],"themes":["avatar","korra","metalbenders"],"icon":"🦬","color":"#0d9488","rounds":5,"sticker":{"id":"sticker-bison-ace","name":"Sky-Bison Ace Flyer","emoji":"🦬"}},
    load: () => import('./AvatarBisonFlightGame.js').then((m) => m.AvatarBisonFlightGame)
  },
  {
    meta: {"id":"christmas-sleigh-drops","title":"Santa's Sleigh Gift Drop","subtitle":"Fly over snowy rooftops and drop presents cleanly into steaming chimneys!","category":"action","skills":["timing","gravity-trajectory","coordination"],"themes":["christmas","hot-chocolate"],"icon":"🛷","color":"#dc2626","rounds":5,"sticker":{"id":"sticker-sleigh-pilot","name":"Super Sleigh Pilot","emoji":"🛷"}},
    load: () => import('./ChristmasSleighFlightGame.js').then((m) => m.ChristmasSleighFlightGame)
  },
  {
    meta: {"id":"george-vine-runner","title":"Jungle Vine Banana Dash","subtitle":"Sprint across treetop boardwalks, leap over barrels, & grab hanging bananas!","category":"action","skills":["reflexes","jumping-timing","coordination"],"themes":["george","bananas"],"icon":"🌴","color":"#16a34a","rounds":5,"sticker":{"id":"sticker-jungle-dash","name":"Jungle Vine Swinger","emoji":"🌴"}},
    load: () => import('./GeorgeVineRunnerGame.js').then((m) => m.GeorgeVineRunnerGame)
  },
  {
    meta: {"id":"blocks-claw-arcade","title":"Arcade Toy Claw Catcher","subtitle":"Aim the 3D gantry claw spotlight over the glowing target toy & drop to grab!","category":"action","skills":["spatial-alignment","timing","coordination"],"themes":["blocks","numberblocks","alphablocks"],"icon":"🕹️","color":"#eab308","rounds":5,"sticker":{"id":"sticker-claw-master","name":"Toy Claw Champion","emoji":"🕹️"}},
    load: () => import('./BlocksClawCraneGame.js').then((m) => m.BlocksClawCraneGame)
  },
  {
    meta: {"id":"lego-grand-prix","title":"LEGO Grand Prix","subtitle":"Snap upgrades onto your LEGO racer & blast over nitro pads to win the Grand Prix!","category":"action","skills":["racing","timing","steering","building"],"themes":["legoland","lego"],"icon":"🏎️","color":"#ef4444","rounds":5,"sticker":{"id":"sticker-lego-racer","name":"Brick Grand Prix Champion","emoji":"🏎️"}},
    load: () => import('./LegoGrandPrixGame.js').then((m) => m.LegoGrandPrixGame)
  },
  {
    meta: {"id":"mickey-roadster-soccer","title":"Clubhouse Roadster Soccer","subtitle":"Drive the Clubhouse Roadster and rocket the glowing ball past Toodles Goalie!","category":"action","skills":["driving","aiming","physics","coordination"],"themes":["mickey","clubhouse"],"icon":"⚽","color":"#dc2626","rounds":5,"sticker":{"id":"sticker-roadster-soccer","name":"Clubhouse Soccer MVP","emoji":"⚽"}},
    load: () => import('./MickeyRoadsterSoccerGame.js').then((m) => m.MickeyRoadsterSoccerGame)
  },
  {
    meta: {"id":"minecraft-dungeon-quest","title":"Minecraft Emerald Dungeon","subtitle":"Battle voxel Slimes & Creepers in a torchlit dungeon chamber to rescue the Emerald!","category":"action","skills":["movement","aiming","dodging","timing"],"themes":["minecraft","voxel"],"icon":"⚔️","color":"#16a34a","rounds":5,"sticker":{"id":"sticker-emerald-hero","name":"Emerald Dungeon Hero","emoji":"⚔️"}},
    load: () => import('./MinecraftDungeonQuestGame.js').then((m) => m.MinecraftDungeonQuestGame)
  },
  {
    meta: {"id":"circuit-laser-optics","title":"Laser Prism Mirror Lab","subtitle":"Rotate 3D mirrors & crystal prisms to bounce live laser beams into every core!","category":"physics","skills":["optics","angles","spatial-logic","problem-solving"],"themes":["circuit","physics"],"icon":"🔦","color":"#10b981","rounds":5,"sticker":{"id":"sticker-laser-optics","name":"Optics Laser Scientist","emoji":"🔦"}},
    load: () => import('./CircuitLaserOpticsGame.js').then((m) => m.CircuitLaserOpticsGame)
  },
  {
    meta: {"id":"arcade-pinball-wizard","title":"Neon 3D Pinball Wizard","subtitle":"Fire the pinball & smack pop-bumpers with dual active flippers to win!","category":"action","skills":["reflexes","timing","angles","physics"],"themes":["arcade","retro"],"icon":"🪙","color":"#ec4899","rounds":5,"sticker":{"id":"sticker-pinball-wizard","name":"Neon Pinball Wizard","emoji":"🪙"}},
    load: () => import('./ArcadePinballWizardGame.js').then((m) => m.ArcadePinballWizardGame)
  },
  {
    meta: {"id":"physics-draw-q","title":"Draw & Drop Physics","subtitle":"Draw shapes with your mouse or finger — gravity brings them to life like Q!","category":"physics","skills":["physics","problem-solving","shapes","creativity"],"themes":["physics","puzzles"],"icon":"✏️","color":"#06b6d4","rounds":5,"sticker":{"id":"sticker-draw-physics","name":"Master Physics Sketcher","emoji":"✏️"}},
    load: () => import('./PhysicsDrawQGame.js').then((m) => m.PhysicsDrawQGame)
  },
  {
    meta: {"id":"physics-slingshot-birds","title":"Slingshot Shape Smash","subtitle":"Pull back the 3D slingshot and knock down physics forts like Angry Birds!","category":"physics","skills":["physics","angles","trajectory","problem-solving"],"themes":["physics","puzzles"],"icon":"🐦","color":"#ef4444","rounds":5,"sticker":{"id":"sticker-slingshot-ace","name":"Slingshot Champion","emoji":"🐦"}},
    load: () => import('./PhysicsSlingshotGame.js').then((m) => m.PhysicsSlingshotGame)
  },
  {
    meta: {"id":"physics-shape-balance","title":"Shape Stack & Balance","subtitle":"Drop and rotate 3D geometric shapes so your tower stays balanced!","category":"physics","skills":["shapes","balance","physics","spatial-reasoning"],"themes":["physics","puzzles","blocks"],"icon":"🔺","color":"#8b5cf6","rounds":5,"sticker":{"id":"sticker-shape-balancer","name":"Gravity Architect","emoji":"🔺"}},
    load: () => import('./PhysicsShapeBalanceGame.js').then((m) => m.PhysicsShapeBalanceGame)
  },
  {
    meta: {"id":"physics-marble-ramps","title":"Marble Ramp Machine","subtitle":"Place & rotate ramps and trampolines to guide the marble to the star!","category":"physics","skills":["physics","angles","engineering","shapes"],"themes":["physics","puzzles"],"icon":"🎢","color":"#10b981","rounds":5,"sticker":{"id":"sticker-marble-engineer","name":"Marble Run Engineer","emoji":"🎢"}},
    load: () => import('./PhysicsMarbleRampGame.js').then((m) => m.PhysicsMarbleRampGame)
  },
  {
    meta: {"id":"hanukkah-menorah-math","title":"Menorah Light-Up","subtitle":"Light the glowing golden Menorah candles for each night of Hanukkah!","category":"math","skills":["counting","addition","number-sense"],"themes":["hanukkah","menorah"],"icon":"🕎","color":"#2563eb","rounds":5,"sticker":{"id":"sticker-hanukkah-menorah","name":"Festival of Lights","emoji":"🕎"}},
    load: () => import('./HanukkahMenorahGame.js').then((m) => m.HanukkahMenorahGame)
  },
  {
    meta: {"id":"hanukkah-dreidel-spin","title":"Dreidel Gelt Spin","subtitle":"Spin the 3D Dreidel and count the shiny golden Hanukkah gelt coins!","category":"math","skills":["counting","addition","number-sense"],"themes":["hanukkah","dreidel"],"icon":"🪙","color":"#0284c7","rounds":5,"sticker":{"id":"sticker-hanukkah-dreidel","name":"Golden Dreidel Spinner","emoji":"🪙"}},
    load: () => import('./HanukkahDreidelGame.js').then((m) => m.HanukkahDreidelGame)
  },
  {
    meta: {"id":"minecraft-voxel-builder","title":"Voxel Blueprint Builder","subtitle":"Pick matching Minecraft blocks and build 3D houses, bridges, and towers!","category":"physics","skills":["building","shapes","spatial-reasoning","matching"],"themes":["minecraft","voxel","building"],"icon":"⛏️","color":"#16a34a","rounds":5,"sticker":{"id":"sticker-minecraft-builder","name":"Master Voxel Architect","emoji":"⛏️"}},
    load: () => import('./MinecraftVoxelBuilderGame.js').then((m) => m.MinecraftVoxelBuilderGame)
  },
  {
    meta: {"id":"minecraft-block-puzzle","title":"Minecraft Shape Craft","subtitle":"Rotate & fit 3D Minecraft voxel block shapes to fill the crafting board!","category":"physics","skills":["shapes","spatial-reasoning","geometry","building"],"themes":["minecraft","voxel","building"],"icon":"🧱","color":"#d97706","rounds":5,"sticker":{"id":"sticker-minecraft-crafter","name":"Master Shape Crafter","emoji":"🧱"}},
    load: () => import('./MinecraftBlockPuzzleGame.js').then((m) => m.MinecraftBlockPuzzleGame)
  },
  {
    meta: {"id":"minecraft-redstone-lab","title":"Minecraft Redstone Lab","subtitle":"Flip levers, lay glowing Redstone dust, place repeaters & light the Redstone Lamps!","category":"physics","skills":["circuits","logic","engineering","building"],"themes":["minecraft","voxel","redstone","circuit"],"icon":"🔴","color":"#dc2626","rounds":5,"sticker":{"id":"sticker-redstone-master","name":"Redstone Engineer","emoji":"🔴"}},
    load: () => import('./MinecraftRedstoneGame.js').then((m) => m.MinecraftRedstoneGame)
  },
  {
    meta: {"id":"minecraft-world-builder","title":"Minecraft World Builder","subtitle":"Build anything with blocks & working Redstone on a massive curved world — save, export & import!","category":"physics","skills":["building","creativity","circuits","spatial-reasoning"],"themes":["minecraft","voxel","building","redstone"],"icon":"🌍","color":"#16a34a","rounds":1,"sticker":{"id":"sticker-world-architect","name":"World Builder Architect","emoji":"🌍"}},
    load: () => import('./MinecraftWorldBuilderGame.js').then((m) => m.MinecraftWorldBuilderGame)
  },
  {
    meta: {"id":"circuit-wire-builder","title":"Circuit Board Lab","subtitle":"Rotate golden copper traces & flip switches on a 3D PCB to light the LEDs!","category":"physics","skills":["circuits","logic","spatial-reasoning","engineering"],"themes":["circuit","coding","puzzles"],"icon":"⚡","color":"#10b981","rounds":5,"sticker":{"id":"sticker-circuit-engineer","name":"Circuit Board Engineer","emoji":"⚡"}},
    load: () => import('./CircuitWireBuilderGame.js').then((m) => m.CircuitWireBuilderGame)
  },
  {
    meta: {"id":"circuit-code-bot","title":"Code-Bot Programmer","subtitle":"Write step-by-step code commands & loops to guide Code-Bot to the goal!","category":"physics","skills":["coding","sequencing","loops","logic"],"themes":["circuit","coding","programming"],"icon":"🤖","color":"#06b6d4","rounds":5,"sticker":{"id":"sticker-code-programmer","name":"Junior Code Programmer","emoji":"🤖"}},
    load: () => import('./CodeBotLabGame.js').then((m) => m.CodeBotLabGame)
  },
  {
    meta: {"id":"circuit-tron-cycles","title":"Tron Number Cycles","subtitle":"Grab powerups to grow your number — bigger numbers smash smaller trails & defeat AI cycles!","category":"math","skills":["number-comparison","addition","strategy","logic"],"themes":["circuit","coding","math"],"icon":"🏍️","color":"#0ea5e9","rounds":3,"sticker":{"id":"sticker-tron-champion","name":"Neon Grid Champion","emoji":"🏍️"}},
    load: () => import('./CircuitTronGame.js').then((m) => m.CircuitTronGame)
  },
  {
    meta: {"id":"lego-open-world","title":"LEGO Brick World","subtitle":"Minecraft-style LEGO open world! Roam, jump, mine & snap bricks!","category":"both","skills":["counting","addition","multiplication","spelling","spatial-building"],"themes":["legoland","lego"],"icon":"🧱","color":"#ef4444","rounds":5,"sticker":{"id":"sticker-lego-open-world","name":"LEGO Open-World Master","emoji":"🧱"}},
    load: () => import('./LegoOpenWorldGame.js').then((m) => m.LegoOpenWorldGame)
  },
  {
    meta: {"id":"lego-brick-math","title":"LEGO Stud & Tower Math","subtitle":"Count studs, add brick lengths, and solve stud-grid arrays!","category":"math","skills":["counting","addition","arrays","multiplication"],"themes":["legoland","lego"],"icon":"📐","color":"#eab308","rounds":5,"sticker":{"id":"sticker-lego-math","name":"Master Brick Counter","emoji":"📐"}},
    load: () => import('./LegoBridgeMathGame.js').then((m) => m.LegoBridgeMathGame)
  },
  {
    meta: {"id":"lego-word-builder","title":"LEGO Brick Spelling","subtitle":"Snap lettered LEGO bricks onto the baseplate to build each word!","category":"reading","skills":["spelling","phonics","letter-order"],"themes":["legoland","lego"],"icon":"🔤","color":"#2563eb","rounds":5,"sticker":{"id":"sticker-lego-speller","name":"Master Word Builder","emoji":"🔤"}},
    load: () => import('./LegoWordBuilderGame.js').then((m) => m.LegoWordBuilderGame)
  },
  {
    meta: {"id":"mickey-toodles-tools","title":"Oh Toodles! Mouseketools","subtitle":"Call Toodles to pick the right tool, shape, or mystery math key!","category":"math","skills":["shapes","problem-solving","logic","addition"],"themes":["mickey","clubhouse"],"icon":"🧰","color":"#dc2626","rounds":5,"sticker":{"id":"sticker-mickey-toodles","name":"Super Mouseketool Helper","emoji":"🧰"}},
    load: () => import('./MickeyToodlesToolsGame.js').then((m) => m.MickeyToodlesToolsGame)
  },
  {
    meta: {"id":"mickey-hotdog-math","title":"Hot Dog! Count & Patterns","subtitle":"Solve skip-counting sequences and dance-floor color patterns!","category":"math","skills":["skip-counting","patterns","addition","sequencing"],"themes":["mickey","clubhouse"],"icon":"🌭","color":"#eab308","rounds":5,"sticker":{"id":"sticker-mickey-hotdog","name":"Hot Dog Dance Pro","emoji":"🌭"}},
    load: () => import('./MickeyHotDogDanceCountGame.js').then((m) => m.MickeyHotDogDanceCountGame)
  },
  {
    meta: {"id":"mickey-alphabet-clubhouse","title":"Clubhouse Word Hunt","subtitle":"Find the matching starting letter or Clubhouse sight word!","category":"reading","skills":["letter-sounds","sight-words","reading-comprehension"],"themes":["mickey","clubhouse"],"icon":"📖","color":"#2563eb","rounds":5,"sticker":{"id":"sticker-mickey-reader","name":"Clubhouse Word Star","emoji":"📖"}},
    load: () => import('./MickeyAlphabetClubhouseGame.js').then((m) => m.MickeyAlphabetClubhouseGame)
  },
  {
    meta: {"id":"arcade-pac-math","title":"Pac-Math Maze","subtitle":"Chomp through the neon maze to eat the matching math or word gem!","category":"both","skills":["addition","subtraction","multiplication","rhyming"],"themes":["arcade","retro"],"icon":"👾","color":"#eab308","rounds":5,"sticker":{"id":"sticker-arcade-pac","name":"Pac-Math Champion","emoji":"👾"}},
    load: () => import('./ArcadePacMathGame.js').then((m) => m.ArcadePacMathGame)
  },
  {
    meta: {"id":"arcade-space-invaders","title":"Space Invaders Blaster","subtitle":"Pilot your starfighter & zap the alien with the right phonics or math answer!","category":"both","skills":["letter-matching","digraphs","rhyming","addition","multiplication"],"themes":["arcade","retro"],"icon":"🛸","color":"#22d3ee","rounds":5,"sticker":{"id":"sticker-arcade-invaders","name":"Galactic Phonics Ace","emoji":"🛸"}},
    load: () => import('./ArcadeSpaceInvadersPhonicsGame.js').then((m) => m.ArcadeSpaceInvadersPhonicsGame)
  },
  {
    meta: {"id":"arcade-breakout-math","title":"Brick Breaker Brainiac","subtitle":"Bounce the retro ball to smash the brick matching the target rule!","category":"both","skills":["addition","subtraction","multiplication","spelling","sight-words"],"themes":["arcade","retro"],"icon":"🧱","color":"#ec4899","rounds":5,"sticker":{"id":"sticker-arcade-breakout","name":"Neon Brick Breaker","emoji":"⚡"}},
    load: () => import('./ArcadeBreakoutBricksGame.js').then((m) => m.ArcadeBreakoutBricksGame)
  },
  {
    meta: {"id":"arcade-frogger-leap","title":"Frog Hopper Crossing","subtitle":"Leap across cyber lanes & logs onto the right math or word lilypad!","category":"both","skills":["skip-counting","addition","multiplication","sight-words"],"themes":["arcade","retro"],"icon":"🐸","color":"#22c55e","rounds":5,"sticker":{"id":"sticker-arcade-frogger","name":"Cyber Frog Hopper","emoji":"🐸"}},
    load: () => import('./ArcadeFroggerJumpGame.js').then((m) => m.ArcadeFroggerJumpGame)
  },
  {
    meta: {"id":"arcade-tetris-math","title":"Block Stack Tetris","subtitle":"Rotate & drop falling tetrominoes to clear math lines and word bins!","category":"both","skills":["subtraction","area-arrays","addition","rhyming","spatial-rotation"],"themes":["arcade","retro"],"icon":"🟦","color":"#38bdf8","rounds":5,"sticker":{"id":"sticker-arcade-tetris","name":"Tetris Line Wizard","emoji":"🟦"}},
    load: () => import('./ArcadeTetrisMathGame.js').then((m) => m.ArcadeTetrisMathGame)
  },
  {
    meta: {"id":"arcade-snake-math","title":"Cyber Snake Byte","subtitle":"Guide the glowing neon snake to eat number sequences, letters, & math apples!","category":"both","skills":["skip-counting","spelling","addition","multiplication"],"themes":["arcade","retro"],"icon":"🐍","color":"#22c55e","rounds":5,"sticker":{"id":"sticker-arcade-snake","name":"Cyber Snake Ace","emoji":"🐍"}},
    load: () => import('./ArcadeSnakeLearningGame.js').then((m) => m.ArcadeSnakeLearningGame)
  },
  {
    meta: {"id":"george-banana-share","title":"Banana Fair Share","subtitle":"Share bananas equally so every friend gets the exact same amount!","category":"math","skills":["fair-sharing","division","equal-groups"],"themes":["george","bananas"],"icon":"🍌","color":"#eab308","rounds":5,"sticker":{"id":"sticker-george-bananas","name":"Banana Sharer","emoji":"🍌"}},
    load: () => import('./GeorgeBananaShareGame.js').then((m) => m.GeorgeBananaShareGame)
  },
  {
    meta: {"id":"george-banana-shop","title":"George Banana Market","subtitle":"Count pennies, nickels, and dimes to buy bananas and make change!","category":"math","skills":["money","coins","making-change","addition"],"themes":["george","bananas"],"icon":"🪙","color":"#ca8a04","rounds":5,"sticker":{"id":"sticker-banana-shop","name":"Market Money Pro","emoji":"🪙"}},
    load: () => import('./GeorgeBananaShopGame.js').then((m) => m.GeorgeBananaShopGame)
  },
  {
    meta: {"id":"george-clock-time","title":"George's Clock Time","subtitle":"Read the big jungle clock to help Curious George stay on time!","category":"math","skills":["telling-time","analog-clocks","elapsed-time"],"themes":["george","bananas"],"icon":"🕒","color":"#0284c7","rounds":5,"sticker":{"id":"sticker-george-clock","name":"Jungle Timekeeper","emoji":"🕒"}},
    load: () => import('./GeorgeClockTimeGame.js').then((m) => m.GeorgeClockTimeGame)
  },
  {
    meta: {"id":"george-jungle-puzzles","title":"George Practical Puzzles","subtitle":"Measure bridges in bananas, pack baskets, and solve real puzzles!","category":"both","skills":["measurement","word-problems","capacity","practical-logic"],"themes":["george","bananas"],"icon":"👒","color":"#16a34a","rounds":5,"sticker":{"id":"sticker-yellow-hat","name":"Yellow Hat Problem Solver","emoji":"👒"}},
    load: () => import('./GeorgeJungleMeasureGame.js').then((m) => m.GeorgeJungleMeasureGame)
  },
  {
    meta: {"id":"numberblocks-counting","title":"Numberblocks Count","subtitle":"Count the cubes on the Numberblock and find its Numberling!","category":"math","skills":["counting-to-20","place-value","subitizing"],"themes":["blocks","numberblocks"],"icon":"🟥","color":"#ef4444","rounds":5,"sticker":{"id":"sticker-numberblock-10","name":"Ten-Block Counter","emoji":"🔟"}},
    load: () => import('./NumberblocksCountingGame.js').then((m) => m.NumberblocksCountingGame)
  },
  {
    meta: {"id":"numberblocks-addition","title":"Numberblocks Add!","subtitle":"Combine two Numberblocks together to make a new Numberblock!","category":"math","skills":["addition","number-bonds","block-math"],"themes":["blocks","numberblocks"],"icon":"🟧","color":"#f97316","rounds":5,"sticker":{"id":"sticker-numberblock-plus","name":"Block Combiner","emoji":"🟧"}},
    load: () => import('./NumberblocksAdditionGame.js').then((m) => m.NumberblocksAdditionGame)
  },
  {
    meta: {"id":"numberblocks-patterns","title":"Numberblocks Patterns","subtitle":"Find the Numberblock that finishes the Step Squad or block pattern!","category":"math","skills":["patterns","step-squads","square-numbers","skip-counting"],"themes":["blocks","numberblocks"],"icon":"🌈","color":"#7c3aed","rounds":5,"sticker":{"id":"sticker-step-squad","name":"Step Squad Captain","emoji":"🌈"}},
    load: () => import('./NumberblocksPatternGame.js').then((m) => m.NumberblocksPatternGame)
  },
  {
    meta: {"id":"alphablocks-spell","title":"Alphablocks Spell","subtitle":"Line up the Alphablocks to hold hands and sound out the word!","category":"reading","skills":["spelling","phonics-blending","phonemic-awareness"],"themes":["blocks","alphablocks"],"icon":"🅰️","color":"#3b82f6","rounds":5,"sticker":{"id":"sticker-alphablocks-a","name":"Alphablocks Speller","emoji":"🅰️"}},
    load: () => import('./AlphablocksWordHoldGame.js').then((m) => m.AlphablocksWordHoldGame)
  },
  {
    meta: {"id":"alphablocks-reading","title":"Alphablocks Reading Mix","subtitle":"Snap the starting Alphablock onto the word family to read it!","category":"reading","skills":["word-families","onset-rime","digraphs","reading"],"themes":["blocks","alphablocks"],"icon":"🅱️","color":"#10b981","rounds":5,"sticker":{"id":"sticker-alphablocks-reader","name":"Alphablocks Word Mixer","emoji":"🅱️"}},
    load: () => import('./AlphablocksPhonicsReadingGame.js').then((m) => m.AlphablocksPhonicsReadingGame)
  },
  {
    meta: {"id":"split-math-race","title":"Split-Screen Math Chase","subtitle":"WASD vs Arrow Keys! Drive through the right math gate first!","category":"math","splitScreen":true,"skills":["addition","subtraction","multiplication","mental-math"],"themes":["split-screen","police","avatar","metalbenders"],"icon":"🏎️","color":"#2563eb","rounds":5,"sticker":{"id":"sticker-split-racer","name":"Twin Turbo Math Racer","emoji":"🏎️"}},
    load: () => import('./SplitScreenMathRaceGame.js').then((m) => m.SplitScreenMathRaceGame)
  },
  {
    meta: {"id":"split-count-collect","title":"Split-Screen Count Arena","subtitle":"WASD vs Arrows! Roam the 3D arena to collect the exact target!","category":"math","splitScreen":true,"skills":["counting","counting-to-20","number-sense","addition"],"themes":["split-screen","avatar","christmas","halloween"],"icon":"🦬","color":"#10b981","rounds":5,"sticker":{"id":"sticker-split-arena","name":"Twin Element Collectors","emoji":"🦬"}},
    load: () => import('./SplitScreenCountCollectGame.js').then((m) => m.SplitScreenCountCollectGame)
  },
  {
    meta: {"id":"skip-count-bridge","title":"Skip-Count Bridge","subtitle":"Fill the missing stone to skip-count across the canyon!","category":"math","skills":["skip-counting","number-sequences","counting-to-50"],"themes":["avatar","halloween"],"icon":"🌉","color":"#8b5cf6","rounds":5,"sticker":{"id":"sticker-skip-bridge","name":"Sky Bridge Skipper","emoji":"🌉"}},
    load: () => import('./SkipCountRocketGame.js').then((m) => m.SkipCountRocketGame)
  },
  {
    meta: {"id":"monster-equation-lab","title":"Monster Equation Lab","subtitle":"Solve missing numbers, < > = signs, and multiplication crates!","category":"math","skills":["missing-addend","inequalities","multiplication","algebra-thinking"],"themes":["goosebumps","skeletons","metalbenders"],"icon":"🧮","color":"#e11d48","rounds":5,"sticker":{"id":"sticker-equation-lab","name":"Math Monster Scientist","emoji":"🧮"}},
    load: () => import('./MonsterMathEquationGame.js').then((m) => m.MonsterMathEquationGame)
  },
  {
    meta: {"id":"sentence-builder-train","title":"Story Sentence Builder","subtitle":"Build full sentences & match stories you read yourself!","category":"reading","skills":["sentences","sight-words","reading-comprehension"],"themes":["police","christmas","halloween"],"icon":"🚂","color":"#0284c7","rounds":5,"sticker":{"id":"sticker-story-train","name":"Story Reader Express","emoji":"🚂"}},
    load: () => import('./SentenceBuilderTrainGame.js').then((m) => m.SentenceBuilderTrainGame)
  },
  {
    meta: {"id":"compound-blends-forge","title":"Word Forge & Blends","subtitle":"Forge compound words and master consonant blends like ST, TR, FR!","category":"reading","skills":["compound-words","consonant-blends","word-building"],"themes":["avatar","metalbenders","goosebumps"],"icon":"⚒️","color":"#f59e0b","rounds":5,"sticker":{"id":"sticker-word-forge","name":"Master Word Smith","emoji":"⚒️"}},
    load: () => import('./SightWordSlicerGame.js').then((m) => m.SightWordSlicerGame)
  },
  {
    meta: {"id":"hot-cocoa-count-20","title":"Hot Cocoa Count 20","subtitle":"Count the marshmallows up to 20 in the hot chocolate!","category":"math","skills":["counting-to-20","ten-frames","number-recognition"],"themes":["christmas","hot-chocolate"],"icon":"☕","color":"#ef4444","rounds":5,"sticker":{"id":"sticker-hot-cocoa","name":"Marshmallow Master","emoji":"☕"}},
    load: () => import('./HotCocoaCount20Game.js').then((m) => m.HotCocoaCount20Game)
  },
  {
    meta: {"id":"snowman-hangman","title":"Snowman Snowball Fight","subtitle":"Throw letter snowballs to spell the secret winter word!","category":"reading","skills":["spelling","letter-guessing","hangman"],"themes":["christmas","halloween"],"icon":"⛄","color":"#38bdf8","rounds":5,"sticker":{"id":"sticker-snowman-champ","name":"Snowball Champion","emoji":"⛄"}},
    load: () => import('./SnowmanHangmanGame.js').then((m) => m.SnowmanHangmanGame)
  },
  {
    meta: {"id":"magic-e-phonics","title":"Magic-E & Sound Rules","subtitle":"Learn Magic E and English sound teams like SH, CH, EE, and OO!","category":"reading","skills":["magic-e","digraphs","vowel-teams","phonics-rules"],"themes":["christmas","avatar"],"icon":"✨","color":"#ec4899","rounds":5,"sticker":{"id":"sticker-magic-e-wand","name":"Magic-E Wizard","emoji":"✨"}},
    load: () => import('./MagicEPhonicsGame.js').then((m) => m.MagicEPhonicsGame)
  },
  {
    meta: {"id":"gingerbread-geometry","title":"Gingerbread Shapes","subtitle":"Find the matching 2D or 3D shape to decorate the Gingerbread House!","category":"math","skills":["shapes","geometry","3d-solids"],"themes":["christmas","gingerbread"],"icon":"🏠","color":"#d97706","rounds":5,"sticker":{"id":"sticker-gingerbread-architect","name":"Gingerbread Architect","emoji":"🏠"}},
    load: () => import('./GingerbreadGeometryGame.js').then((m) => m.GingerbreadGeometryGame)
  },
  {
    meta: {"id":"christmas-color-lights","title":"Christmas Color Lights","subtitle":"Match colors and mix paints to light up the Christmas Tree!","category":"math","skills":["colors","color-mixing","sorting"],"themes":["christmas","hot-chocolate"],"icon":"🎄","color":"#16a34a","rounds":5,"sticker":{"id":"sticker-christmas-tree","name":"Rainbow Tree Lighter","emoji":"🎄"}},
    load: () => import('./ChristmasColorLightsGame.js').then((m) => m.ChristmasColorLightsGame)
  },
  {
    meta: {"id":"gingerbread-patterns","title":"Gingerbread Patterns","subtitle":"What treat comes next in the Gingerbread pattern?","category":"math","skills":["patterns","logic","sequencing"],"themes":["christmas","gingerbread","hot-chocolate"],"icon":"🍬","color":"#f43f5e","rounds":5,"sticker":{"id":"sticker-candy-pattern","name":"Pattern Baker","emoji":"🍬"}},
    load: () => import('./GingerbreadPatternGame.js').then((m) => m.GingerbreadPatternGame)
  },
  {
    meta: {"id":"skeleton-count","title":"Skeleton Count","subtitle":"Count the glowing pumpkins & tap the number!","category":"math","skills":["counting","number-recognition"],"themes":["halloween","skeletons"],"icon":"💀","color":"#f97316","rounds":5,"sticker":{"id":"sticker-skeleton-dj","name":"Xylophone Skeleton","emoji":"💀"}},
    load: () => import('./SkeletonCountGame.js').then((m) => m.SkeletonCountGame)
  },
  {
    meta: {"id":"metalbender-vault","title":"Metalbender Vault","subtitle":"Bend the right metal plates to open the Police Vault!","category":"math","skills":["addition","number-bonds"],"themes":["avatar","metalbenders","police"],"icon":"⚙️","color":"#10b981","rounds":5,"sticker":{"id":"sticker-metal-chief","name":"Chief Metalbender","emoji":"🛡️"}},
    load: () => import('./MetalbenderVaultGame.js').then((m) => m.MetalbenderVaultGame)
  },
  {
    meta: {"id":"police-phonics-patrol","title":"Police Phonics Patrol","subtitle":"Aim the police spotlight at the matching letter!","category":"reading","skills":["letter-recognition","phonics"],"themes":["police","halloween"],"icon":"🚓","color":"#2563eb","rounds":5,"sticker":{"id":"sticker-police-cruiser","name":"Phonics Patrol Badge","emoji":"🚓"}},
    load: () => import('./PolicePhonicsPatrolGame.js').then((m) => m.PolicePhonicsPatrolGame)
  },
  {
    meta: {"id":"goosebumps-slime-words","title":"Goosebumps Slime Words","subtitle":"Tap the glowing slime letters in order to spell the word!","category":"reading","skills":["spelling","phonics-blending","sight-words"],"themes":["goosebumps","halloween"],"icon":"🧪","color":"#22c55e","rounds":5,"sticker":{"id":"sticker-slime-book","name":"Monster Slime Spellbook","emoji":"🧪"}},
    load: () => import('./GoosebumpsSpellSlimeGame.js').then((m) => m.GoosebumpsSpellSlimeGame)
  },
  {
    meta: {"id":"cabbage-subtraction","title":"My Cabbages!","subtitle":"Spooky ghosts took some cabbages—count how many are left!","category":"math","skills":["subtraction","take-away","counting"],"themes":["avatar","halloween"],"icon":"🥬","color":"#84cc16","rounds":5,"sticker":{"id":"sticker-cabbage-cart","name":"Cabbage Merchant Hero","emoji":"🥬"}},
    load: () => import('./CabbageSubtractionGame.js').then((m) => m.CabbageSubtractionGame)
  },
  {
    meta: {"id":"element-rhyme-dojo","title":"Elements Rhyme Dojo","subtitle":"Bend the element word that rhymes with the portal word!","category":"reading","skills":["rhyming","phonemic-awareness","word-families"],"themes":["avatar","korra"],"icon":"🌊","color":"#0ea5e9","rounds":5,"sticker":{"id":"sticker-avatar-portal","name":"Spirit Portal Master","emoji":"🌀"}},
    load: () => import('./ElementRhymeDojoGame.js').then((m) => m.ElementRhymeDojoGame)
  },
  {
    meta: {"id":"haunted-balance","title":"Haunted Balance Scale","subtitle":"Tap the side of the scale that has MORE or FEWER!","category":"math","skills":["comparison","more-less","counting"],"themes":["halloween","police"],"icon":"⚖️","color":"#a855f7","rounds":5,"sticker":{"id":"sticker-evidence-scale","name":"Spooky Balance Detective","emoji":"⚖️"}},
    load: () => import('./HauntedBalanceGame.js').then((m) => m.HauntedBalanceGame)
  },
  {
    meta: {"id":"meteor-letter-hunt","title":"Space-Rock Letters","subtitle":"Crack the space meteorite with the matching lowercase letter!","category":"reading","skills":["uppercase-lowercase","letter-recognition"],"themes":["avatar","metalbenders"],"icon":"☄️","color":"#14b8a6","rounds":5,"sticker":{"id":"sticker-space-rock","name":"Space-Rock Metalbender","emoji":"☄️"}},
    load: () => import('./MeteorLetterHuntGame.js').then((m) => m.MeteorLetterHuntGame)
  }
];
