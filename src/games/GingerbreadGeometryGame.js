import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { SHAPE_ITEMS, pickRandom, shuffle } from '../data/curriculum.js';

/**
 * Minigame 12: Gingerbread House Shapes & Geometry
 * Teaches: 2D Shapes (Circle, Triangle, Square, Star, Rectangle, Hexagon) & 3D Solids (Cube, Sphere, Cone, Cylinder, Pyramid).
 */
export class GingerbreadGeometryGame extends MiniGame {
  static meta = {
    id: 'gingerbread-geometry',
    title: 'Gingerbread Shapes',
    subtitle: 'Find the matching 2D or 3D shape to decorate the Gingerbread House!',
    category: 'math',
    skills: ['shapes', 'geometry', '3d-solids'],
    themes: ['christmas', 'gingerbread'],
    icon: '🏠',
    color: '#d97706',
    rounds: 5,
    sticker: {
      id: 'sticker-gingerbread-architect',
      name: 'Gingerbread Architect',
      emoji: '🏠'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.4, 12.4),
      lookAt: new THREE.Vector3(0, 1.5, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x2c1810,
      fogColor: 0x2c1810,
      moonColor: 0xfde68a
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 8.8,
      topColor: 0xe2e8f0,
      rimColor: 0xb45309
    });
    this.group.add(stage);

    this.house = MeshFactory.createGingerbreadHouse({ scale: 1.15 });
    this.house.position.set(0, 0.08, -2.2);
    this.group.add(this.house);

    for (const cx of [-4.6, 4.6]) {
      const cane = MeshFactory.createCandyCane({ scale: 1.4 });
      cane.position.set(cx, 0.08, -1.8);
      this.group.add(cane);
    }

    this.decorations = [];
  }

  onRoundStart(_roundIndex, level) {
    const eligible = SHAPE_ITEMS.filter((s) => s.level <= level);
    const count = level === 1 ? 3 : 4;
    const pool = shuffle(eligible).slice(0, count);
    const target = pickRandom(pool);
    this.target = target;

    const palette = [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15];
    this.shapeMeshes = [];

    pool.forEach((shapeObj, idx) => {
      const holder = new THREE.Group();
      const x = (idx - (pool.length - 1) / 2) * 2.75;
      holder.position.set(x, 1.05, 2.8);

      const geomMesh = MeshFactory.createGeometryShape(shapeObj.id, palette[idx % palette.length], {
        scale: 1.0
      });
      holder.add(geomMesh);

      // Generous invisible click sphere around each geometry solid
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(1.25, 10, 10),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      holder.add(hit);

      this.roundGroup.add(holder);
      this.shapeMeshes.push({ holder, geomMesh, shapeObj, phase: idx * 0.9 });
      this.makeClickable(holder, () => this._pickShape(shapeObj, holder));
    });

    this.ctx.hud.setPrompt({
      display: `${target.emoji} Find the ${target.name}!`,
      spoken: `Decorate the gingerbread house! Find the ${target.name}! ${target.sidesHint}`
    });

    this.ctx.hud.setChoices(
      pool.map((s) => ({
        label: s.emoji,
        sublabel: s.name,
        color: '#b45309',
        onClick: () => this._pickShape(s, null)
      }))
    );
  }

  _pickShape(shapeObj, holderMesh) {
    if (shapeObj.id === this.target.id) {
      this.ctx.audio.playHolidayChime();

      // Add a permanent candy shape ornament onto the Gingerbread House roof/front!
      const trophy = MeshFactory.createGeometryShape(shapeObj.id, 0xfacc15, { scale: 0.35 });
      const slotX = ((this.decorations.length % 5) - 2) * 0.65;
      trophy.position.set(slotX, 2.15 + Math.floor(this.decorations.length / 5) * 0.5, -0.85);
      this.group.add(trophy);
      this.decorations.push(trophy);

      this.winRound({
        spokenPraise: `Awesome geometry! That is the ${shapeObj.name}!`,
        bannerText: `🏠 ${shapeObj.emoji} ${shapeObj.name}!`,
        burstPos: holderMesh ? holderMesh.position.clone() : new THREE.Vector3(0, 2.2, 0),
        burstType: 'confetti'
      });
    } else {
      this.nudgeWrong({
        hint: `That shape is a ${shapeObj.name}. Look for the ${this.target.name}: ${this.target.sidesHint}`,
        mesh: holderMesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    const solids3D = new Set(['cube', 'sphere', 'cone', 'cylinder', 'pyramid']);
    for (const item of this.shapeMeshes || []) {
      if (solids3D.has(item.shapeObj.id)) {
        item.geomMesh.rotation.y = elapsed * 0.9 + item.phase;
      } else {
        item.geomMesh.rotation.y = Math.sin(elapsed * 1.7 + item.phase) * 0.42;
      }
      item.holder.position.y = 1.05 + Math.sin(elapsed * 2.1 + item.phase) * 0.1;
    }
  }
}
