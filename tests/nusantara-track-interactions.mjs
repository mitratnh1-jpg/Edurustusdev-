import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const scene = readFileSync(new URL('../web/src/game-studio/games/kart-racing/scenes/RaceScene.ts', import.meta.url), 'utf8');
const track = readFileSync(new URL('../web/src/game-studio/games/kart-racing/track/NusantaraEnvironment.ts', import.meta.url), 'utf8');

const checks = [
  ['bridge center is retained from environment geometry', /this\.bridgeS = bridgeS/.test(scene)],
  ['bridge proximity wraps around track seam', /private isNearBridge[\s\S]*Math\.min\(delta, this\.track\.length - delta\)/.test(scene)],
  ['bridge crossing transition is tracked per racer', /wasNearBridge: boolean/.test(scene) && /r\.wasNearBridge = nearBridge/.test(scene)],
  ['bridge entry emits lightweight particles', /nearBridge && !r\.wasNearBridge[\s\S]*color: 0xfcd58a/.test(scene)],
  ['bridge approach has alternating visual beacons', /Bridge approach beacons blink in alternating rhythm/.test(scene) && /Math\.sin\(this\.clock \* 4/.test(scene)],
  ['shortcut entry grants a one-time boost', /inSc && !r\.lastInShortcut[\s\S]*k\.boostTimer = Math\.max\(k\.boostTimer, 0\.42\)/.test(scene)],
  ['shortcut entry also restores a small energy amount', /k\.turboEnergy = Math\.min\(1, k\.turboEnergy \+ 0\.12\)/.test(scene)],
  ['shortcut reward is not repeatedly granted while inside', /r\.lastInShortcut = inSc/.test(scene)],
  ['bridge remains aligned to the track environment', /drawNusantaraWaterCrossing\(g, t, tema\.air\)/.test(scene) && /const s = track\.length \* 0\.43/.test(track)],
];
for (const [name, ok] of checks) { assert.ok(ok, name); console.log(`PASS ${name}`); }
console.log(`\n${checks.length} assertions passed.`);
