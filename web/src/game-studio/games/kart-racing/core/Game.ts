import * as Phaser from 'phaser';
import type { KarakterId } from '../config/karakter';
import { InputState, attachKeyboard } from '../controls/inputState';
import { RaceScene } from '../scenes/RaceScene';
import type { TrackDefinition } from '../track/trackPath';
import { temaLintasan } from '../track/tema';
import type { TampilanGarasi } from '../learning/Garasi';
import type { KartDifficulty } from '../config/difficulty';
import type { ChallengeOutcome, KartGameBridge, KartGameCallbacks, RaceMode } from './GameEvents';

export interface KartGameOptions {
  parent: HTMLElement;
  track: TrackDefinition;
  karakter: KarakterId;
  input: InputState;
  callbacks: KartGameCallbacks;
  reducedMotion: boolean;
  mode: RaceMode;
  difficulty: KartDifficulty;
  garasi?: TampilanGarasi;
}

export function createKartGame(opts: KartGameOptions): KartGameBridge {
  const scene = new RaceScene();
  // Kanvas digambar pada resolusi perangkat (maks. 2x) lalu diperkecil lewat CSS agar tajam di tablet dan ponsel.
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  const cssW = () => opts.parent.clientWidth || 800;
  const cssH = () => opts.parent.clientHeight || 600;
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: opts.parent,
    backgroundColor: temaLintasan(opts.track.id).latar,
    scale: { mode: Phaser.Scale.NONE, width: Math.round(cssW() * dpr), height: Math.round(cssH() * dpr) },
    audio: { noAudio: true },
    disableContextMenu: true,
    banner: false,
    scene: [],
  });
  const fit = () => {
    if (destroyed) return;
    const cv = game.canvas;
    if (cv) {
      cv.style.width = '100%';
      cv.style.height = '100%';
    }
    game.scale.resize(Math.round(cssW() * dpr), Math.round(cssH() * dpr));
  };
  let destroyed = false;
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
  ro?.observe(opts.parent);
  window.addEventListener('orientationchange', fit);
  queueMicrotask(fit);
  const detach = attachKeyboard(opts.input);
  game.scene.add('RaceScene', scene, true, { dpr, track: opts.track, karakter: opts.karakter, input: opts.input, callbacks: opts.callbacks, reducedMotion: opts.reducedMotion, mode: opts.mode, difficulty: opts.difficulty, garasi: opts.garasi });
  if (import.meta.env.DEV) Object.assign(window, { __kartScene: scene });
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
      ro?.disconnect();
      window.removeEventListener('orientationchange', fit);
      detach();
      opts.input.releaseAll();
      game.destroy(true);
    },
  };
}
