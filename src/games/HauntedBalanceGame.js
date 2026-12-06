import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';

/**
 * Minigame 7: Haunted Evidence Scale
 * Teaches: Comparing quantities (More vs. Fewer) with a tilting 3D Police/Halloween Balance Scale.
 */
export class HauntedBalanceGame extends MiniGame {
  static meta = {
    id: 'haunted-balance',
    title: 'Haunted Balance Scale',
    subtitle: 'Tap the side of the scale that has MORE or FEWER!',
    category: 'math',
    skills: ['comparison', 'more-less', 'counting'],
    themes: ['halloween', 'police'],
    icon: '⚖️',
    color: '#a855f7',
    rounds: 5,
    sticker: {
      id: 'sticker-evidence-scale',
      name: 'Spooky Balance Detective',
      emoji: '⚖️'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.2, 12.2),
      lookAt: new THREE.Vector3(0, 1.9, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x22143a,
      fogColor: 0x22143a,
      moonColor: 0xe9d5ff
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 8.6,
      topColor: 0x2e1f4d,
      rimColor: 0x6b21a8
    });
    this.group.add(stage);

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.72,
      roughness: 0.25
    });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.65, 4.1, 16), brassMat);
    stand.position.set(0, 2.1, -0.4);
    stand.castShadow = true;
    this.group.add(stand);

    this.beamGroup = new THREE.Group();
    this.beamGroup.position.set(0, 4.05, -0.4);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 0.26), brassMat);
    beam.castShadow = true;
    this.beamGroup.add(beam);
    this.group.add(this.beamGroup);

    this.targetTilt = 0;
    this.currentTilt = 0;
  }

  onRoundStart(_roundIndex, level) {
    const maxItems = level === 1 ? 5 : level === 2 ? 7 : 9;
    const leftCount = 1 + Math.floor(Math.random() * maxItems);
    let rightCount = 1 + Math.floor(Math.random() * maxItems);
    while (rightCount === leftCount) {
      rightCount = 1 + Math.floor(Math.random() * maxItems);
    }

    this.leftCount = leftCount;
    this.rightCount = rightCount;

    // Level 1 focuses mostly on MORE; Level 2/3 alternates MORE and FEWER
    this.askMode = level === 1 ? 'more' : Math.random() < 0.5 ? 'more' : 'fewer';
    this.correctSide =
      this.askMode === 'more'
        ? leftCount > rightCount
          ? 'left'
          : 'right'
        : leftCount < rightCount
        ? 'left'
        : 'right';

    // Tilt beam naturally toward the heavier side!
    const diff = rightCount - leftCount;
    this.targetTilt = Math.max(-0.24, Math.min(0.24, -diff * 0.055));

    const traySpecs = [
      { side: 'left', count: leftCount, x: -3.2, color: 0xf97316, label: 'LEFT' },
      { side: 'right', count: rightCount, x: 3.2, color: 0x3b82f6, label: 'RIGHT' }
    ];

    traySpecs.forEach((spec) => {
      const tray = new THREE.Group();
      const yOffset = spec.side === 'left' ? -this.targetTilt * 3.1 : this.targetTilt * 3.1;
      tray.position.set(spec.x, 2.05 + yOffset, 0.4);

      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(1.85, 1.45, 0.25, 24),
        new THREE.MeshStandardMaterial({
          color: spec.color,
          emissive: spec.color,
          emissiveIntensity: 0.18,
          roughness: 0.4
        })
      );
      plate.receiveShadow = true;
      tray.add(plate);

      // Stack pumpkins / badges visibly on the tray
      for (let i = 0; i < spec.count; i++) {
        const item =
          i % 2 === 0
            ? MeshFactory.createPumpkin({ scale: 0.56 })
            : MeshFactory.createGhost({ scale: 0.52, color: 0xe0f2fe });
        const angle = (i / Math.max(1, spec.count)) * Math.PI * 2;
        const rad = spec.count === 1 ? 0 : 0.78;
        const layer = Math.floor(i / 6);
        item.position.set(Math.cos(angle) * rad, 0.16 + layer * 0.72, Math.sin(angle) * rad);
        tray.add(item);
      }

      // Clickable sign under tray
      const sign = MeshFactory.createBlockTile(spec.label, {
        width: 1.5,
        height: 0.8,
        depth: 0.25,
        color: spec.color,
        bg: '#1e1b4b',
        fg: '#ffffff',
        border: '#fbbf24'
      });
      sign.position.set(0, -0.75, 1.0);
      tray.add(sign);

      this.roundGroup.add(tray);
      this.makeClickable(tray, () => this._chooseSide(spec.side, tray));
    });

    const keyword = this.askMode === 'more' ? 'MORE' : 'FEWER';
    this.ctx.hud.setPrompt({
      display: `⚖️ Which side has ${keyword}?`,
      spoken: `Look at the spooky scale! Which side has ${keyword}?`
    });

    this.ctx.hud.setChoices([
      {
        label: `⬅️ Left (${leftCount})`,
        sublabel: '🎃'.repeat(Math.min(leftCount, 5)),
        color: '#ea580c',
        onClick: () => this._chooseSide('left', null)
      },
      {
        label: `Right (${rightCount}) ➡️`,
        sublabel: '👻'.repeat(Math.min(rightCount, 5)),
        color: '#2563eb',
        onClick: () => this._chooseSide('right', null)
      }
    ]);
  }

  _chooseSide(side, trayMesh) {
    if (side === this.correctSide) {
      const winnerCount = side === 'left' ? this.leftCount : this.rightCount;
      const otherCount = side === 'left' ? this.rightCount : this.leftCount;
      this.winRound({
        spokenPraise: `Great detective work! ${winnerCount} is ${this.askMode === 'more' ? 'more' : 'fewer'} than ${otherCount}!`,
        bannerText: `⚖️ Yes! ${winnerCount} is ${this.askMode === 'more' ? 'MORE' : 'FEWER'} than ${otherCount}!`,
        burstPos: new THREE.Vector3(side === 'left' ? -3.2 : 3.2, 2.4, 0.4),
        burstType: 'confetti'
      });
    } else {
      const want = this.askMode === 'more' ? 'more' : 'fewer';
      this.nudgeWrong({
        hint: `Count both sides carefully! Look for the side with ${want} spooky friends.`,
        mesh: trayMesh
      });
    }
  }

  onUpdate(dt) {
    this.currentTilt += (this.targetTilt - this.currentTilt) * Math.min(1, dt * 6);
    this.beamGroup.rotation.z = this.currentTilt;
  }
}
