import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { RHYME_FAMILIES, shuffle } from '../data/curriculum.js';

// 11 cols x 9 rows maze (1 = wall, 0 = corridor)
const MAZE_MAP = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  [1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1],
  [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  [1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1],
  [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  [1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
];

const CELL = 1.45;
const COLS = MAZE_MAP[0].length;
const ROWS = MAZE_MAP.length;

function gridToWorld(c, r) {
  return {
    x: (c - (COLS - 1) / 2) * CELL,
    z: (r - (ROWS - 1) / 2) * CELL
  };
}

function isWallAtWorld(wx, wz, radius = 0.44) {
  for (const dx of [-radius, radius]) {
    for (const dz of [-radius, radius]) {
      const c = Math.round((wx + dx) / CELL + (COLS - 1) / 2);
      const r = Math.round((wz + dz) / CELL + (ROWS - 1) / 2);
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS || MAZE_MAP[r][c] === 1) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Retro Arcade Game 1: Pac-Math Maze (Pac-Man Learning Spin!)
 * Steer Pac-Hero through a neon 3D maze, munch arcade pellets, dodge patrolling ghosts,
 * and chomp the gem with the matching math answer or rhyming word!
 */
export class ArcadePacMathGame extends MiniGame {
  static meta = {
    id: 'arcade-pac-math',
    title: 'Pac-Math Maze',
    subtitle: 'Chomp through the neon maze to eat the matching math or word gem!',
    category: 'both',
    skills: ['addition', 'subtraction', 'multiplication', 'rhyming'],
    themes: ['arcade', 'retro'],
    icon: '👾',
    color: '#eab308',
    rounds: 5,
    sticker: {
      id: 'sticker-arcade-pac',
      name: 'Pac-Math Champion',
      emoji: '👾'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 15.6, 11.4),
      lookAt: new THREE.Vector3(0, -0.4, -0.9)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0c0324,
      skyHorizon: 0x581c87,
      fogColor: 0x2e1065,
      moonColor: 0xf472b6
    };
  }

  onSetup() {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(COLS * CELL + 1.2, 0.4, ROWS * CELL + 1.2),
      new THREE.MeshStandardMaterial({ color: 0x090420, roughness: 0.7 })
    );
    floor.position.y = -0.2;
    floor.receiveShadow = true;
    this.group.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.28,
      roughness: 0.3
    });
    const wallGeo = new THREE.BoxGeometry(CELL * 0.92, 0.9, CELL * 0.92);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (MAZE_MAP[r][c] !== 1) continue;
        const { x, z } = gridToWorld(c, r);
        const wall = new THREE.Mesh(wallGeo, wallMat);
        wall.position.set(x, 0.45, z);
        wall.castShadow = true;
        this.group.add(wall);
      }
    }

    this.makeClickable(floor, (hit) => {
      if (hit?.point) {
        this.walkTarget = { x: hit.point.x, z: hit.point.z };
      }
    }, { persistent: true, hoverScale: 1.0, cursor: 'pointer' });

    this.pac = MeshFactory.createPacHero({ scale: 0.72 });
    this.group.add(this.pac);
  }

  _buildChallenge(roundIndex, level) {
    if (roundIndex % 3 === 2) {
      // Reading / Rhyme spin!
      const fam = RHYME_FAMILIES[Math.floor(Math.random() * RHYME_FAMILIES.length)];
      const [promptWord, ansWord] = shuffle([...fam.words]);
      const otherWords = RHYME_FAMILIES.filter((f) => f.family !== fam.family)
        .flatMap((f) => f.words.map((w) => w.word));
      const decoys = shuffle(otherWords).slice(0, 3);
      return {
        display: `👾 Pac-Word: Eat the word that rhymes with ${promptWord.word}!`,
        spoken: `Pac-Word maze! Chomp the gem that rhymes with ${promptWord.word}!`,
        answer: ansWord.word,
        options: shuffle([ansWord.word, ...decoys])
      };
    }

    let a, b, ans, eqText, eqSpoken;
    if (level === 1) {
      a = 1 + Math.floor(Math.random() * 5);
      b = 1 + Math.floor(Math.random() * 4);
      ans = a + b;
      eqText = `${a} + ${b} = ?`;
      eqSpoken = `Chomp the answer to ${a} plus ${b}!`;
    } else if (level === 2) {
      a = 4 + Math.floor(Math.random() * 8);
      b = 2 + Math.floor(Math.random() * 7);
      ans = a + b;
      eqText = `${a} + ${b} = ?`;
      eqSpoken = `Chomp the answer to ${a} plus ${b}!`;
    } else if (level === 3) {
      if (Math.random() < 0.5) {
        a = 10 + Math.floor(Math.random() * 9);
        b = 3 + Math.floor(Math.random() * 6);
        ans = a - b;
        eqText = `${a} − ${b} = ?`;
        eqSpoken = `Chomp the answer to ${a} minus ${b}!`;
      } else {
        a = 2 + Math.floor(Math.random() * 4);
        b = 3 + Math.floor(Math.random() * 5);
        ans = a * b;
        eqText = `${a} × ${b} = ?`;
        eqSpoken = `Chomp the answer to ${a} times ${b}!`;
      }
    } else {
      a = 3 + Math.floor(Math.random() * 6);
      b = 3 + Math.floor(Math.random() * 6);
      ans = a * b;
      eqText = `${a} × ${b} = ?`;
      eqSpoken = `Chomp the answer to ${a} times ${b}!`;
    }

    const opts = new Set([ans]);
    while (opts.size < 4) {
      const d = (Math.floor(Math.random() * 7) - 3) || 2;
      opts.add(Math.max(1, ans + d));
    }

    return {
      display: `👾 Pac-Math: ${eqText} (WASD / Arrows or Tap Gem!)`,
      spoken: eqSpoken,
      answer: String(ans),
      options: shuffle(Array.from(opts).map(String))
    };
  }

  onRoundStart(roundIndex, level) {
    const ch = this._buildChallenge(roundIndex, level);
    this.challenge = ch;
    this.walkTarget = null;
    this.ghostCooldown = 0;
    this.gemCooldown = 0;

    const startPos = gridToWorld(5, 7);
    this.pacPos = new THREE.Vector3(startPos.x, 0.5, startPos.z);
    this.pacFacing = Math.PI;
    this.pac.position.copy(this.pacPos);

    // Spawn small edible pellets in open cells
    this.pellets = [];
    const pelletGeo = new THREE.SphereGeometry(0.14, 8, 8);
    const pelletMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let r = 1; r < ROWS - 1; r++) {
      for (let c = 1; c < COLS - 1; c++) {
        if (MAZE_MAP[r][c] !== 0) continue;
        if ((c === 1 || c === 9) && (r === 1 || r === 7)) continue;
        if (c === 5 && r === 7) continue;
        const { x, z } = gridToWorld(c, r);
        const p = new THREE.Mesh(pelletGeo, pelletMat);
        p.position.set(x, 0.35, z);
        this.roundGroup.add(p);
        this.pellets.push({ mesh: p, x, z, eaten: false });
      }
    }

    // Spawn 4 corner Answer Gems
    const corners = shuffle([[1, 1], [9, 1], [1, 7], [9, 7]]);
    const gemColors = [0x22d3ee, 0xec4899, 0x22c55e, 0xf97316];
    this.gems = [];
    const hudChoices = [];

    ch.options.forEach((opt, idx) => {
      const [c, r] = corners[idx];
      const { x, z } = gridToWorld(c, r);
      const col = gemColors[idx % gemColors.length];
      const tile = MeshFactory.createBlockTile(opt, {
        width: 1.25,
        height: 1.05,
        depth: 0.35,
        color: col,
        bg: '#090420',
        fg: '#ffffff',
        border: '#fde047'
      });
      tile.position.set(x, 0.8, z);
      tile.rotation.x = -0.35;
      this.roundGroup.add(tile);

      const gem = { mesh: tile, label: opt, x, z };
      this.gems.push(gem);

      const onTarget = () => {
        // Direct click or voice choice guides Pac-Hero or snaps when close!
        if (Math.hypot(this.pacPos.x - x, this.pacPos.z - z) < 2.2) {
          this._hitGem(gem);
        } else {
          this.walkTarget = { x, z, autoGem: gem };
        }
      };

      this.makeClickable(tile, onTarget, { hoverScale: 1.12 });
      hudChoices.push({
        label: opt,
        color: `#${new THREE.Color(col).getHexString()}`,
        onClick: () => this._hitGem(gem)
      });
    });

    // Spawn 2 patrolling Neon Ghosts along rows 3 and 5
    const ghostColors = [0xec4899, 0x22d3ee];
    this.ghosts = [3, 5].map((row, idx) => {
      const start = gridToWorld(idx === 0 ? 2 : 8, row);
      const mesh = MeshFactory.createArcadeGhost({ color: ghostColors[idx], scale: 0.72 });
      mesh.position.set(start.x, 0.12, start.z);
      this.roundGroup.add(mesh);
      return {
        mesh,
        row,
        x: start.x,
        z: start.z,
        dir: idx === 0 ? 1 : -1,
        speed: level === 1 ? 2.1 : level === 2 ? 2.7 : 3.2
      };
    });

    this.ctx.hud.setPrompt({ display: ch.display, spoken: ch.spoken });
    this.ctx.hud.setChoices(hudChoices);
  }

  _hitGem(gem) {
    if (this.locked) return;
    if (gem.label === this.challenge.answer) {
      this.ctx.audio.playArcadeChomp();
      this.winRound({
        spokenPraise: `Power pellet chomp! ${this.challenge.answer}!`,
        bannerText: `👾 ${this.challenge.answer}!`,
        burstPos: gem.mesh.position.clone()
      });
    } else if (this.gemCooldown <= 0) {
      this.gemCooldown = 0.75;
      this.nudgeWrong({ hint: `Not ${gem.label}! Try solving ${this.challenge.display.replace('👾 Pac-Math: ', '')}`, mesh: gem.mesh });
    }
  }

  onUpdate(dt, elapsed) {
    if (this.ghostCooldown > 0) this.ghostCooldown = Math.max(0, this.ghostCooldown - dt);
    if (this.gemCooldown > 0) this.gemCooldown = Math.max(0, this.gemCooldown - dt);

    const up = this.isKeyDown('KeyW') || this.isKeyDown('ArrowUp');
    const down = this.isKeyDown('KeyS') || this.isKeyDown('ArrowDown');
    const left = this.isKeyDown('KeyA') || this.isKeyDown('ArrowLeft');
    const right = this.isKeyDown('KeyD') || this.isKeyDown('ArrowRight');

    let mx = (right ? 1 : 0) - (left ? 1 : 0);
    let mz = (down ? 1 : 0) - (up ? 1 : 0);
    let speed = 6.2;

    if (mx !== 0 || mz !== 0) {
      this.walkTarget = null;
      const len = Math.hypot(mx, mz);
      mx /= len;
      mz /= len;
    } else if (this.walkTarget) {
      const dx = this.walkTarget.x - this.pacPos.x;
      const dz = this.walkTarget.z - this.pacPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.35) {
        const autoGem = this.walkTarget.autoGem;
        this.walkTarget = null;
        if (autoGem) this._hitGem(autoGem);
      } else {
        mx = dx / dist;
        mz = dz / dist;
        speed = 7.4;
      }
    }

    if (!this.locked && (mx !== 0 || mz !== 0)) {
      const nx = this.pacPos.x + mx * speed * dt;
      const nz = this.pacPos.z + mz * speed * dt;
      if (!isWallAtWorld(nx, nz)) {
        this.pacPos.x = nx;
        this.pacPos.z = nz;
      } else if (!isWallAtWorld(nx, this.pacPos.z)) {
        this.pacPos.x = nx;
      } else if (!isWallAtWorld(this.pacPos.x, nz)) {
        this.pacPos.z = nz;
      }
      this.pacFacing = Math.atan2(mx, mz);
    }

    this.pac.position.copy(this.pacPos);
    this.pac.rotation.y = this.pacFacing;
    const chomp = Math.abs(Math.sin(elapsed * 12)) * 0.45;
    if (this.pac.userData.topJaw && this.pac.userData.botJaw) {
      this.pac.userData.topJaw.rotation.x = -chomp;
      this.pac.userData.botJaw.rotation.x = chomp;
    }

    // Eat small pellets
    for (const p of this.pellets) {
      if (!p.eaten && Math.hypot(this.pacPos.x - p.x, this.pacPos.z - p.z) < 0.72) {
        p.eaten = true;
        p.mesh.visible = false;
        this.ctx.audio.playArcadeChomp();
      }
    }

    // Check gem pickup
    for (const g of this.gems) {
      g.mesh.position.y = 0.8 + Math.sin(elapsed * 3.2 + g.x) * 0.14;
      if (!this.locked && Math.hypot(this.pacPos.x - g.x, this.pacPos.z - g.z) < 0.95) {
        this._hitGem(g);
      }
    }

    // Patrol ghosts horizontally in open lanes
    const minX = gridToWorld(1, 3).x;
    const maxX = gridToWorld(9, 3).x;
    for (const gh of this.ghosts) {
      gh.x += gh.dir * gh.speed * dt;
      if (gh.x > maxX) {
        gh.x = maxX;
        gh.dir = -1;
      } else if (gh.x < minX) {
        gh.x = minX;
        gh.dir = 1;
      }
      gh.mesh.position.set(gh.x, 0.12 + Math.sin(elapsed * 5 + gh.row) * 0.08, gh.z);
      if (!this.locked && this.ghostCooldown <= 0 && Math.hypot(this.pacPos.x - gh.x, this.pacPos.z - gh.z) < 0.92) {
        this.ghostCooldown = 1.4;
        const reset = gridToWorld(5, 7);
        this.pacPos.set(reset.x, 0.5, reset.z);
        this.walkTarget = null;
        this.nudgeWrong({ hint: 'Watch out for the neon ghost! Try again!', mesh: this.pac });
      }
    }
  }
}
