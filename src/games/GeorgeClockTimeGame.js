import * as THREE from 'three';
import { MiniGame } from '../core/MiniGame.js';
import { MeshFactory } from '../core/MeshFactory.js';
import { shuffle } from '../data/curriculum.js';

const ROUTINES = [
  { label: 'Banana Breakfast', emoji: '🥞' },
  { label: 'Jungle Swing Time', emoji: '🌴' },
  { label: 'Snack Bunch Break', emoji: '🍌' },
  { label: 'Yellow Hat Walk', emoji: '👒' },
  { label: 'Bedtime Story', emoji: '🌙' }
];

function fmtTime(h, m) {
  return `${h}:${String(m).padStart(2, '0')}`;
}

/**
 * Curious George Game 3: George's Daily Clock
 * Teaches: Practical analog clock reading (o'clock, half-past, quarter-hours) and daily schedule reasoning!
 */
export class GeorgeClockTimeGame extends MiniGame {
  static meta = {
    id: 'george-clock-time',
    title: "George's Clock Time",
    subtitle: 'Read the big jungle clock to help Curious George stay on time!',
    category: 'math',
    skills: ['telling-time', 'analog-clocks', 'elapsed-time'],
    themes: ['george', 'bananas'],
    icon: '🕒',
    color: '#0284c7',
    rounds: 5,
    sticker: {
      id: 'sticker-george-clock',
      name: 'Jungle Timekeeper',
      emoji: '🕒'
    }
  };

  getCameraView() {
    return {
      position: new THREE.Vector3(0, 5.4, 12.4),
      lookAt: new THREE.Vector3(0, 1.7, 0)
    };
  }

  getEnvironmentTheme() {
    return {
      skyTop: 0x0f2537,
      fogColor: 0x0f2537,
      moonColor: 0xfef08a
    };
  }

  onSetup() {
    const stage = MeshFactory.createStagePlatform({
      radius: 9.0,
      topColor: 0x1e3a5f,
      rimColor: 0xeab308
    });
    this.group.add(stage);

    this.george = MeshFactory.createCuriousMonkey({ scale: 0.9, wearingHat: true });
    this.george.position.set(-5.3, 1.35, -1.9);
    this.george.lookAt(0, 1.5, 3);
    this.group.add(this.george);

    const bunch = MeshFactory.createBananaBunch({ scale: 1.15 });
    bunch.position.set(5.3, 1.5, -1.9);
    this.group.add(bunch);
  }

  onRoundStart(roundIndex, level) {
    const minutePool = level === 1 ? [0] : level === 2 ? [0, 30] : [0, 15, 30, 45];
    const hour = 1 + Math.floor(Math.random() * 12);
    const minute = minutePool[Math.floor(Math.random() * minutePool.length)];
    const routine = ROUTINES[roundIndex % ROUTINES.length];

    // Level 4 adds practical "1 hour later" elapsed-time questions!
    const isLater = level >= 4 && roundIndex % 2 === 1;
    const targetHour = isLater ? ((hour % 12) + 1) : hour;
    const targetStr = fmtTime(targetHour, minute);
    this.targetStr = targetStr;

    const clock = MeshFactory.createAnalogClock(hour, minute, { scale: 1.4 });
    clock.position.set(0, 2.52, -1.85);
    this.roundGroup.add(clock);

    // Generate distinct wrong times
    const optionCount = level === 1 ? 3 : 4;
    const options = new Set([targetStr]);
    while (options.size < optionCount) {
      const dh = 1 + Math.floor(Math.random() * 12);
      const dm = minutePool[Math.floor(Math.random() * minutePool.length)];
      options.add(fmtTime(dh, dm));
    }
    const choices = shuffle(Array.from(options));
    this.timeTiles = [];

    choices.forEach((timeLabel, idx) => {
      const x = (idx - (choices.length - 1) / 2) * 2.45;
      const tile = MeshFactory.createBlockTile(timeLabel, {
        width: 1.75,
        height: 1.25,
        depth: 0.36,
        color: 0x0284c7,
        bg: '#0c4a6e',
        fg: '#ffffff',
        border: '#fde047'
      });
      tile.position.set(x, 0.82, 2.95);
      this.roundGroup.add(tile);
      this.timeTiles.push({ mesh: tile, phase: idx * 0.8 });
      this.makeClickable(tile, () => this._pickTime(timeLabel, tile));
    });

    if (isLater) {
      this.ctx.hud.setPrompt({
        display: `${routine.emoji} Clock says ${fmtTime(hour, minute)}. What time is 1 HOUR LATER?`,
        spoken: `The clock shows ${fmtTime(hour, minute)}. ${routine.label} is 1 hour later! What time will it be?`
      });
    } else {
      this.ctx.hud.setPrompt({
        display: `${routine.emoji} ${routine.label}! What time does George's clock show?`,
        spoken: `It is time for ${routine.label}! Remember, the short red hand points to the hour. What time does the clock show?`
      });
    }

    this.ctx.hud.setChoices(
      choices.map((timeLabel) => ({
        label: timeLabel,
        sublabel: '🕒 Clock Time',
        color: '#0284c7',
        onClick: () => this._pickTime(timeLabel, null)
      }))
    );
  }

  _pickTime(timeLabel, mesh) {
    if (timeLabel === this.targetStr) {
      this.ctx.audio.playHolidayChime();
      this.winRound({
        spokenPraise: `Right on time! ${this.targetStr}!`,
        bannerText: `🕒 ${this.targetStr}! Right on Schedule!`,
        burstPos: new THREE.Vector3(0, 2.4, -1.2),
        burstType: 'stars'
      });
    } else {
      this.nudgeWrong({
        hint: `Look closely at the short red hour hand and the long blue minute hand! Try finding ${this.targetStr}.`,
        mesh
      });
    }
  }

  onUpdate(_dt, elapsed) {
    for (const t of this.timeTiles || []) {
      t.mesh.position.y = 0.82 + Math.sin(elapsed * 2.2 + t.phase) * 0.08;
    }
  }
}
