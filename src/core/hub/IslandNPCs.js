import * as THREE from 'three';
import { MeshFactory } from '../MeshFactory.js';

/** Spawns friendly wandering & clickable themed NPCs on each hydrated island. */
export function spawnIslandNPCs(hub, island) {
    const specsByIsland = {
      center: [
        {
          name: 'Mayor Star',
          emoji: '🎩',
          voicePersona: 'mayor',
          greeting: 'Welcome to Dolyniuktopia! Walk across any bridge to explore!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0x6d28d9, accentColor: 0xfbbf24, hatType: 'tophat', scale: 0.92 })
        }
      ],
      spooky: [
        {
          name: 'Bony',
          emoji: '💀',
          voicePersona: 'spooky',
          greeting: 'Rattle rattle! Want to count pumpkins with me?',
          build: () => MeshFactory.createSkeleton({ scale: 0.85, hatColor: 0x7c3aed })
        },
        {
          name: 'Boo-Buddy',
          emoji: '👻',
          voicePersona: 'ghost',
          greeting: 'Boo! Just kidding, I am a friendly ghost!',
          floating: true,
          build: () => MeshFactory.createGhost({ scale: 0.85, color: 0xe0f2fe })
        }
      ],
      police: [
        {
          name: 'Officer Badge',
          emoji: '🚓',
          voicePersona: 'officer',
          greeting: 'All clear in Police Station Isle! Ready for phonics patrol?',
          build: () => MeshFactory.createTownNPC({ robeColor: 0x1e3a8a, accentColor: 0xfacc15, hatType: 'cap', scale: 0.92 })
        }
      ],
      avatar: [
        {
          name: 'Airbender Monk',
          emoji: '🌀',
          voicePersona: 'monk',
          greeting: 'Yip yip! Welcome to Republic City! Look up at Appa flying!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0xea580c, accentColor: 0xfacc15, hatType: 'none', scale: 0.9 })
        },
        {
          name: 'Waterbender Pal',
          emoji: '💧',
          voicePersona: 'cheerful',
          greeting: 'Balance the Four Elements in Republic City!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0x0284c7, accentColor: 0xbae6fd, hatType: 'cap', scale: 0.88 })
        }
      ],
      christmas: [
        {
          name: 'Frosty',
          emoji: '⛄',
          voicePersona: 'frosty',
          greeting: 'Brrr! Isn\'t our snow globe cozy inside?',
          build: () => MeshFactory.createSnowman({ scale: 0.78 })
        }
      ],
      hanukkah: [
        {
          name: 'Menorah Guide',
          emoji: '🕎',
          voicePersona: 'guide',
          greeting: 'Happy Hanukkah! Come spin the dreidel and light the Menorah!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0x1d4ed8, accentColor: 0xfacc15, hatType: 'cap', scale: 0.9 })
        }
      ],
      blocks: [
        {
          name: 'Three',
          emoji: '🧱',
          voicePersona: 'british',
          greeting: 'Look at me! One, two, three! Let\'s play with blocks!',
          build: () => MeshFactory.createNumberblock(3, { scale: 0.78, showNumberling: true })
        }
      ],
      george: [
        {
          name: 'Yellow Hat Friend',
          emoji: '👒',
          voicePersona: 'georgeGuide',
          greeting: 'George loves counting bananas and telling time!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0xeab308, accentColor: 0x92400e, hatType: 'cone', scale: 0.9 })
        }
      ],
      physics: [
        {
          name: 'Tinker Bot',
          emoji: '🤖',
          voicePersona: 'robot',
          greeting: 'Beep boop! Let\'s draw shapes and launch the slingshot!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0x0ea5e9, accentColor: 0xfacc15, hatType: 'cone', isRobot: true, scale: 0.92 })
        }
      ],
      minecraft: [
        {
          name: 'Blocky Villager',
          emoji: '⛏️',
          voicePersona: 'villager',
          greeting: 'Hmm! Welcome to Minecraft Town! Try our Redstone Lab and voxel puzzles!',
          build: () => MeshFactory.createVoxelVillager({ scale: 0.92, robeColor: 0x15803d })
        },
        {
          name: 'Fluffy Sheep',
          emoji: '🐑',
          voicePersona: 'sheep',
          greeting: 'Baa! Come craft blocky shapes and light Redstone lamps!',
          build: () => MeshFactory.createVoxelSheep({ scale: 0.88, woolColor: 0xf8fafc })
        }
      ],
      circuit: [
        {
          name: 'Chippy Bot',
          emoji: '🤖',
          voicePersona: 'robot',
          greeting: 'Beep boop! Welcome to Circuit & Code Isle! Let\'s wire LEDs and code robots!',
          build: () => MeshFactory.createCodeBot({ scale: 0.9, accentColor: 0x34d399 })
        },
        {
          name: 'Ada the Coder',
          emoji: '💻',
          voicePersona: 'cheerful',
          greeting: 'Every big program starts with one tiny command! Try Code-Bot Programmer!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0x0f766e, accentColor: 0xfbbf24, hatType: 'cap', scale: 0.9 })
        }
      ],
      legoland: [
        {
          name: 'Master Builder Max',
          emoji: '🧱',
          voicePersona: 'hero',
          greeting: 'Everything is awesome! Grab some bricks in LEGO Brick World!',
          build: () => MeshFactory.createLegoMinifigure({ shirtColor: 0xef4444, pantsColor: 0x2563eb, hatColor: 0xfacc15, scale: 0.94 })
        }
      ],
      mickey: [
        {
          name: 'Clubhouse Pal',
          emoji: '🐭',
          voicePersona: 'mickey',
          greeting: 'Oh boy! Say Oh Toodles to pick a Mouseketool and count with us!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0xdc2626, accentColor: 0xfacc15, hatType: 'cap', scale: 0.92 })
        }
      ],
      arcade: [
        {
          name: 'Pixel Champ',
          emoji: '🕹️',
          voicePersona: 'arcade',
          greeting: 'Insert learning coin! Try Pac-Math, Invaders, Frogger, Tetris, or Snake!',
          build: () => MeshFactory.createTownNPC({ robeColor: 0x4c1d95, accentColor: 0x22d3ee, hatType: 'cap', isRobot: true, scale: 0.92 })
        }
      ]
    };

    const list = specsByIsland[island.id] || [];
    const roamR = Math.max(2.2, island.radius - 4.6);

    list.forEach((spec, idx) => {
      const angle = (idx / Math.max(1, list.length)) * Math.PI * 2 + 0.85;
      const startR = Math.min(roamR, 2.8 + idx * 1.1);
      const wx = island.x + Math.cos(angle) * startR;
      const wz = island.z + Math.sin(angle) * startR;

      const mesh = spec.build();
      mesh.position.set(wx, spec.floating ? 0.45 : 0.08, wz);

      // Zero-draw-call generous click cylinder so kids can tap NPCs effortlessly
      const hit = new THREE.Mesh(hub._sharedGeos.npcHit, hub._invisibleHitMat);
      hit.position.y = 1.1;
      mesh.add(hit);

      hub.worldContentGroup.add(mesh);

      const npc = {
        ...spec,
        islandId: island.id,
        homeX: island.x,
        homeZ: island.z,
        roamR,
        x: wx,
        z: wz,
        targetX: wx,
        targetZ: wz,
        facing: angle + Math.PI,
        waitTimer: 0.6 + Math.random() * 1.8,
        walkTime: Math.random() * 6,
        hopY: 0,
        hopVel: 0,
        mesh
      };
      hub._npcs.push(npc);
    });
}
