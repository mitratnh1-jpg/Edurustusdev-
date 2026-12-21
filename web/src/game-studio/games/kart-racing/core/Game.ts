import * as Phaser from 'phaser';
import type { KartClass } from '../config/vehicles';
import { InputState, attachKeyboard } from '../controls/inputState';
import { RaceScene } from '../scenes/RaceScene';
import type { TrackDefinition } from '../track/trackPath';
import type { KartDifficulty } from '../config/difficulty';
import type { ChallengeOutcome, KartGameBridge, KartGameCallbacks, RaceMode } from './GameEvents';

export interface KartGameOptions {
  parent: HTMLElement;
  track: TrackDefinition;
  kartClass: KartClass;
  input: InputState;
  callbacks: KartGameCallbacks;
  reducedMotion: boolean;
  mode: RaceMode;
  difficulty: KartDifficulty;
}

export function createKartGame(opts: KartGameOptions): KartGameBridge {
  const scene = new RaceScene();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: opts.parent,
    backgroundColor: '#7cc36a',
    scale: { mode: Phaser.Scale.RESIZE, width: opts.parent.clientWidth || 800, height: opts.parent.clientHeight || 600 },
    audio: { noAudio: true },
    disableContextMenu: true,
    banner: false,
    scene: [],
  });
  const detach = attachKeyboard(opts.input);
  game.scene.add('RaceScene', scene, true, { track: opts.track, kartClass: opts.kartClass, input: opts.input, callbacks: opts.callbacks, reducedMotion: opts.reducedMotion, mode: opts.mode, difficulty: opts.difficulty });
  if (import.meta.env.DEV) Object.assign(window, { __kartScene: scene });
  let destroyed = false;
  return {
    start: () => scene.resetRace(),
    pause: () => {
      scene.setPaused(true);
      opts.callbacks.onEvent({ type: 'race:paused' });
    },
    resume: () => {
      scene.setPaused(false);
      opts.callbacks.onEvent({ type: 'race:resumed' });
    },
    restart: () => scene.resetRace(),
    resolveChallenge: (o: ChallengeOutcome) => scene.resolveChallenge(o),
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      detach();
      opts.input.releaseAll();
      game.destroy(true);
    },
  };
}
