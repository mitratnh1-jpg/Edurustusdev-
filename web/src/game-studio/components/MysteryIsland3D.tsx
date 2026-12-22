import { useEffect, useMemo, useRef, useState } from 'react';
import { useHideAssistant } from '../hideAssistant';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Compass,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { sound } from '../audio';
import { flickDir, useControlPrefs } from '../controls';
import { ControlModeSwitch } from './ControlModeSwitch';
import { buildIslandZones } from '../contentAdapter';
import { getDifficultyOption, getDifficultyProfile } from '../difficulty';
import { AVATAR_OPTIONS } from '../templates';
import { getAvatarProfile } from '../avatarProfile';
import { maxScoreOfGame } from '../storage';
import {
  buildIslandTerrain,
  type CheckpointRig,
  createBushInstanced,
  createCheckpointBeacon,
  createCloud,
  createExplorerModel,
  createGrassAndFlowers,
  createLighthouse,
  createPalmTree,
  createPierAndBoat,
  createRock,
  createRuinPillar,
  createSkyDome,
  createKunangKunang,
  createTreasureChest,
  createWaterDepthTexture,
  createZoneGate,
  type GateRig,
  resetPalmGeometryCache,
} from '../engine3d/islandAssets';
import {
  buildIslandLayout,
  groundHeightAt,
  type IslandCheckpoint,
  resolvePlayerMove,
  WATER_LEVEL,
} from '../engine3d/islandWorld';
import type { AnswerFeedback, AvatarId, DifficultyLevel, EngineSnapshot, GameRecord, Mission } from '../types';

interface MysteryIsland3DProps {
  game: GameRecord;
  playerName: string;
  avatarId: AvatarId;
  mode: 'solo' | 'class';
  roomCode?: string;
  difficulty?: DifficultyLevel;
  muted: boolean;
  initialProgress?: { score: number; correctCount: number; wrongCount: number; answeredIds: string[] };
  onToggleMute: () => void;
  onAvatarChange?: (avatar: AvatarId) => void;
  onSubmitAnswer?: (missionId: string, answerIndex: number) => Promise<AnswerFeedback>;
  onProgress?: (snap: EngineSnapshot) => void;
  onComplete: (snap: EngineSnapshot, maxScore: number) => void;
  onExit: () => void;
  holdPause?: boolean;
}

const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2') || cv.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function MysteryIsland3D({
  game,
  playerName,
  avatarId,
  mode,
  roomCode,
  difficulty = 'medium',
  muted,
  initialProgress,
  onToggleMute,
  onAvatarChange,
  onSubmitAnswer,
  onProgress,
  onComplete,
  onExit,
  holdPause = false,
}: MysteryIsland3DProps) {
  useHideAssistant();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const zones = useMemo(() => buildIslandZones(game.config.missions), [game.config.missions]);
  const layout = useMemo(() => buildIslandLayout(zones), [zones]);
  const maxScore = useMemo(() => maxScoreOfGame(game.config), [game.config]);
  const allowRestart = !onSubmitAnswer;
  const diffProfile = getDifficultyProfile(difficulty).island3d;
  const diffOption = getDifficultyOption(difficulty);

  const [quality, setQuality] = useState<'ringan' | 'seimbang'>(game.config.islandQuality || 'seimbang');
  const [solvedMap, setSolvedMap] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const id of initialProgress?.answeredIds || []) map[id] = true;
    return map;
  });
  const [score, setScore] = useState(initialProgress?.score || 0);
  const [correctCount, setCorrectCount] = useState(initialProgress?.correctCount || 0);
  const [wrongCount, setWrongCount] = useState(initialProgress?.wrongCount || 0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ctrl] = useControlPrefs();
  const flick = ctrl.mode === 'flick';
  const [floatJoy, setFloatJoy] = useState<{ x: number; y: number } | null>(null);
  const orbitStartRef = useRef<{ x: number; y: number; t: number } | null>(null);
  useEffect(() => {
    if (holdPause) setPaused(true);
  }, [holdPause]);
  const [finished, setFinished] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [zoneTitle, setZoneTitle] = useState(zones[0]?.zoneTitle || 'Pantai Dermaga');
  const [nearbyCp, setNearbyCp] = useState<IslandCheckpoint | null>(null);
  const [nearChest, setNearChest] = useState(false);
  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitErr, setSubmitErr] = useState('');
  const [retryCounts, setRetryCounts] = useState<Record<string, number>>({});
  const [bannerMsg, setBannerMsg] = useState('');
  const [webglError, setWebglError] = useState('');
  const [restartKey, setRestartKey] = useState(0);

  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyInputRef = useRef({ x: 0, y: 0 });
  const joyPointerId = useRef<number | null>(null);
  const joyCenterRef = useRef({ x: 0, y: 0 });
  const orbitPointerId = useRef<number | null>(null);
  const orbitLastX = useRef(0);
  const yawTargetRef = useRef(0);
  const jumpQueuedRef = useRef(false);

  const keysRef = useRef<Record<string, boolean>>({});
  const solvedRef = useRef(solvedMap);
  const pausedRef = useRef(paused);
  const finishedRef = useRef(finished);
  const modalOpenRef = useRef(false);
  const qualityRef = useRef(quality);
  const avatarRef = useRef(avatarId);
  const diffProfileRef = useRef(diffProfile);
  const completedSentRef = useRef(false);
  const reactionRef = useRef<{ kind: 'celebrate' | 'hurt'; until: number }>({ kind: 'celebrate', until: 0 });
  const elapsedRef = useRef(0);
  const scoreRef = useRef(score);
  const correctRef = useRef(correctCount);
  const wrongRef = useRef(wrongCount);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  const bannerTimerRef = useRef(0);

  solvedRef.current = solvedMap;
  pausedRef.current = paused;
  finishedRef.current = finished;
  modalOpenRef.current = Boolean(activeMission);
  qualityRef.current = quality;
  avatarRef.current = avatarId;
  diffProfileRef.current = diffProfile;
  scoreRef.current = score;
  correctRef.current = correctCount;
  wrongRef.current = wrongCount;
  onProgressRef.current = onProgress;
  onCompleteRef.current = onComplete;

  const missionsTotal = game.config.missions.length;
  const missionsDone = Object.keys(solvedMap).length;
  const allSolved = missionsTotal === 0 || missionsDone >= missionsTotal;

  const unlockedZones = useMemo(() => {
    let unlocked = 1;
    for (let i = 0; i < zones.length - 1; i++) {
      const doneAll = zones[i].missions.every(m => solvedMap[m.id]);
      if (doneAll) unlocked = i + 2;
      else break;
    }
    return unlocked;
  }, [zones, solvedMap]);
  const unlockedZonesRef = useRef(unlockedZones);
  unlockedZonesRef.current = unlockedZones;

  function showBanner(msg: string) {
    setBannerMsg(msg);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setBannerMsg(''), 2800);
  }

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    if (paused || finished || activeMission) return;
    const id = window.setInterval(() => {
      elapsedRef.current += 1;
      setElapsedSec(elapsedRef.current);
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, finished, activeMission]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        if (!activeMission) e.preventDefault();
      }
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (!activeMission && !finished) setPaused(p => !p);
        return;
      }
      if (e.key.toLowerCase() === 'h' && !activeMission) {
        setDockOpen(v => !v);
        return;
      }
      if (e.key === ' ' && !activeMission && !paused && !finished) {
        jumpQueuedRef.current = true;
      }
      if ((e.key.toLowerCase() === 'e' || e.key === 'Enter') && !activeMission && !paused && !finished) {
        if (nearbyCp && !solvedRef.current[nearbyCp.mission.id]) {
          openCheckpoint(nearbyCp.mission);
        } else if (nearChest && allSolved) {
          finishIsland();
        }
      }
      keysRef.current[e.key.toLowerCase()] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [activeMission, paused, finished, nearbyCp, nearChest, allSolved]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    const isSoftwareGl = detectSoftwareGl();

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('Peramban ini belum mendukung tampilan 3D WebGL. Anda tetap bisa memainkan mode 2D.');
      return;
    }

    const applyPixelRatio = () => {
      const cap = isSoftwareGl ? 1 : qualityRef.current === 'ringan' ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(cap);
    };
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl && qualityRef.current === 'seimbang';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    applyPixelRatio();
    renderer.setSize(mount.clientWidth || 800, mount.clientHeight || 500);
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#bfe8f8');
    scene.fog = new THREE.FogExp2('#d3f0fb', 0.0098);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      54,
      Math.max(0.5, (mount.clientWidth || 800) / Math.max(1, mount.clientHeight || 500)),
      0.2,
      190,
    );

    const hemi = new THREE.HemisphereLight('#d6f1ff', '#f0cf9e', 0.95);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ffe8bd', 2.0);
    sun.position.set(22, 34, 24);
    scene.add(createSkyDome(sun.position));
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 6;
    sun.shadow.camera.far = 96;
    sun.shadow.camera.left = -28;
    sun.shadow.camera.right = 28;
    sun.shadow.camera.top = 34;
    sun.shadow.camera.bottom = -34;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);

    const rim = new THREE.DirectionalLight('#9bdcff', 0.5);
    rim.position.set(-18, 12, -26);
    scene.add(rim);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const terrain = buildIslandTerrain(maxAniso);
    scene.add(terrain.mesh);

    const waterGeo = new THREE.PlaneGeometry(240, 240, 40, 40);
    waterGeo.rotateX(-Math.PI / 2);
    const waterDepthTex = createWaterDepthTexture();
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: waterDepthTex,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: 0.93,
      flatShading: false,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.y = WATER_LEVEL;
    water.receiveShadow = true;
    scene.add(water);

    const clouds: THREE.Group[] = [];
    for (let i = 0; i < 7; i++) {
      const cg = createCloud(i * 3 + 1);
      cg.position.set(-40 + i * 13, 15 + (i % 3) * 2.5, -30 + (i % 2) * 26);
      scene.add(cg);
      clouds.push(cg);
    }

    const { pier, boat } = createPierAndBoat();
    scene.add(pier, boat);

    layout.trees.forEach(t => {
      const tree = createPalmTree(t.scale, t.rot);
      tree.position.set(t.x, groundHeightAt(t.x, t.z), t.z);
      scene.add(tree);
    });
    layout.rocks.forEach(rk => {
      const rock = createRock(rk.scale, rk.rot);
      rock.position.set(rk.x, groundHeightAt(rk.x, rk.z) - 0.08, rk.z);
      scene.add(rock);
    });
    layout.pillars.forEach(p => {
      const pillar = createRuinPillar(p.scale, p.rot);
      pillar.position.set(p.x, groundHeightAt(p.x, p.z), p.z);
      scene.add(pillar);
    });
    scene.add(createBushInstanced(layout.bushes));
    scene.add(createGrassAndFlowers(layout.bushes));
    const kunang = createKunangKunang(70);
    scene.add(kunang.points);

    const lighthouse = createLighthouse(layout.lighthousePos.x, layout.lighthousePos.z);
    scene.add(lighthouse.group);

    const chest = createTreasureChest(layout.chestPos.x, layout.chestPos.z);
    scene.add(chest.group);

    const gateRigs: GateRig[] = layout.gates.map(def => {
      const rig = createZoneGate(def);
      scene.add(rig.group);
      return rig;
    });

    const checkpointRigs: CheckpointRig[] = layout.checkpoints.map(cp => {
      const rig = createCheckpointBeacon(cp.mission.id, cp.zoneIndex, cp.x, cp.z, cp.accent);
      scene.add(rig.group);
      return rig;
    });

    const avMeta = AVATAR_OPTIONS.find(a => a.id === avatarRef.current) || AVATAR_OPTIONS[0];
    const avatarProfile = getAvatarProfile();
    const explorer = createExplorerModel(avMeta.coat, avMeta.scarf, avMeta.hat, {
      skinTone: avatarProfile.skinTone, ageGroup: avatarProfile.ageGroup, gender: avatarProfile.gender, karakter: avatarProfile.karakter,
    });
    let px = layout.spawnPos.x;
    let pz = layout.spawnPos.z;
    let py = groundHeightAt(px, pz);
    let vy = 0;
    let grounded = true;
    let facingYaw = Math.PI;
    let walkPhase = 0;
    explorer.group.position.set(px, py, pz);
    explorer.group.rotation.y = facingYaw;
    scene.add(explorer.group);

    let camYaw = 0;
    camera.position.set(px, py + 7.2, pz + 11.2);
    camera.lookAt(px, py + 1.4, pz);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let lastZoneName = '';
    let lastNearId = '';
    let lastNearChest = false;
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const waterBaseY = new Float32Array(waterGeo.attributes.position.count);
    for (let i = 0; i < waterBaseY.length; i++) {
      waterBaseY[i] = waterGeo.attributes.position.getY(i);
    }

    const onResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = Math.max(1, mount.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      applyPixelRatio();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;

      const wantShadow = !isSoftwareGl && qualityRef.current === 'seimbang';
      if (renderer.shadowMap.enabled !== wantShadow) {
        renderer.shadowMap.enabled = wantShadow;
        applyPixelRatio();
        renderer.setSize(mount.clientWidth || 800, mount.clientHeight || 500);
      }

      const curAv = AVATAR_OPTIONS.find(a => a.id === avatarRef.current) || AVATAR_OPTIONS[0];
      explorer.coatMat.color.set(curAv.coat);
      explorer.scarfMat.color.set(curAv.scarf);
      explorer.hatMat.color.set(curAv.hat);

      const canMove = !pausedRef.current && !finishedRef.current && !modalOpenRef.current;
      let moveInputX = joyInputRef.current.x;
      let moveInputZ = joyInputRef.current.y;
      if (keysRef.current['a'] || keysRef.current['arrowleft']) moveInputX -= 1;
      if (keysRef.current['d'] || keysRef.current['arrowright']) moveInputX += 1;
      if (keysRef.current['w'] || keysRef.current['arrowup']) moveInputZ -= 1;
      if (keysRef.current['s'] || keysRef.current['arrowdown']) moveInputZ += 1;

      if (keysRef.current['q']) yawTargetRef.current += dt * 1.6;
      if (keysRef.current['r']) yawTargetRef.current -= dt * 1.6;
      camYaw = THREE.MathUtils.damp(camYaw, yawTargetRef.current, 6, dt);

      let movingSpeed = 0;
      if (canMove) {
        const len = Math.hypot(moveInputX, moveInputZ);
        if (len > 0.08) {
          const mag = Math.min(1, len);
          const nx = moveInputX / len;
          const nz = moveInputZ / len;
          _forward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
          _right.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
          _move.copy(_forward).multiplyScalar(-nz).addScaledVector(_right, nx).normalize();
          const speed = diffProfileRef.current.moveSpeed * mag;
          const resolved = resolvePlayerMove(
            px,
            pz,
            px + _move.x * speed * dt,
            pz + _move.z * speed * dt,
            0.52,
            layout,
            unlockedZonesRef.current,
          );
          px = resolved.x;
          pz = resolved.z;
          movingSpeed = mag;
          const targetYaw = Math.atan2(_move.x, _move.z);
          let diff = targetYaw - facingYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          facingYaw += diff * (1 - Math.exp(-12 * dt));
        }

        if (jumpQueuedRef.current && grounded) {
          vy = diffProfileRef.current.jumpVel;
          grounded = false;
          sound.jump();
        }
        jumpQueuedRef.current = false;
      } else {
        jumpQueuedRef.current = false;
      }

      const groundY = groundHeightAt(px, pz);
      const wasGrounded = grounded;
      if (!grounded) {
        vy -= 19.5 * dt;
        py += vy * dt;
        if (py <= groundY) {
          py = groundY;
          vy = 0;
          grounded = true;
          explorer.bodyGroup.scale.set(1.16, 0.84, 1.16);
        }
      } else {
        py = THREE.MathUtils.damp(py, groundY, 18, dt);
      }

      const nowMs = performance.now();
      const cheering = finishedRef.current || (reactionRef.current.kind === 'celebrate' && reactionRef.current.until > nowMs);
      const hurting = reactionRef.current.kind === 'hurt' && reactionRef.current.until > nowMs;

      if (cheering) {
        const wave = Math.sin(elapsed * 12) * 0.25;
        explorer.leftLeg.rotation.x = THREE.MathUtils.damp(explorer.leftLeg.rotation.x, -0.14, 10, dt);
        explorer.rightLeg.rotation.x = THREE.MathUtils.damp(explorer.rightLeg.rotation.x, 0.14, 10, dt);
        explorer.leftKnee.rotation.x = THREE.MathUtils.damp(explorer.leftKnee.rotation.x, 0.18, 10, dt);
        explorer.rightKnee.rotation.x = THREE.MathUtils.damp(explorer.rightKnee.rotation.x, 0.18, 10, dt);
        explorer.leftArm.rotation.x = THREE.MathUtils.damp(explorer.leftArm.rotation.x, -2.55 + wave, 14, dt);
        explorer.rightArm.rotation.x = THREE.MathUtils.damp(explorer.rightArm.rotation.x, -2.55 - wave, 14, dt);
        explorer.leftArm.rotation.z = THREE.MathUtils.damp(explorer.leftArm.rotation.z, 0.28, 10, dt);
        explorer.rightArm.rotation.z = THREE.MathUtils.damp(explorer.rightArm.rotation.z, -0.28, 10, dt);
        explorer.leftElbow.rotation.x = THREE.MathUtils.damp(explorer.leftElbow.rotation.x, -0.28, 10, dt);
        explorer.rightElbow.rotation.x = THREE.MathUtils.damp(explorer.rightElbow.rotation.x, -0.28, 10, dt);
        explorer.bodyGroup.position.y = Math.abs(Math.sin(elapsed * 9.5)) * 0.22;
        explorer.bodyGroup.rotation.x = THREE.MathUtils.damp(explorer.bodyGroup.rotation.x, -0.06, 8, dt);
        explorer.bodyGroup.rotation.y = Math.sin(elapsed * 4.8) * 0.12;
        explorer.headGroup.rotation.x = THREE.MathUtils.damp(explorer.headGroup.rotation.x, -0.1, 8, dt);
        explorer.headGroup.rotation.y = Math.sin(elapsed * 4.8) * -0.14;
      } else if (hurting) {
        const shake = Math.sin(elapsed * 34) * 0.18;
        explorer.leftArm.rotation.x = THREE.MathUtils.damp(explorer.leftArm.rotation.x, -0.6, 12, dt);
        explorer.rightArm.rotation.x = THREE.MathUtils.damp(explorer.rightArm.rotation.x, -0.6, 12, dt);
        explorer.leftElbow.rotation.x = THREE.MathUtils.damp(explorer.leftElbow.rotation.x, -0.85, 12, dt);
        explorer.rightElbow.rotation.x = THREE.MathUtils.damp(explorer.rightElbow.rotation.x, -0.85, 12, dt);
        explorer.bodyGroup.rotation.x = THREE.MathUtils.damp(explorer.bodyGroup.rotation.x, -0.12, 10, dt);
        explorer.headGroup.rotation.y = shake;
        explorer.headGroup.rotation.x = THREE.MathUtils.damp(explorer.headGroup.rotation.x, 0.1, 10, dt);
      } else if (!grounded) {
        if (wasGrounded) explorer.bodyGroup.scale.set(0.88, 1.16, 0.88);
        const rising = vy > 0;
        explorer.leftLeg.rotation.x = THREE.MathUtils.damp(explorer.leftLeg.rotation.x, rising ? -0.48 : 0.25, 12, dt);
        explorer.rightLeg.rotation.x = THREE.MathUtils.damp(explorer.rightLeg.rotation.x, rising ? 0.36 : -0.22, 12, dt);
        explorer.leftKnee.rotation.x = THREE.MathUtils.damp(explorer.leftKnee.rotation.x, 0.55, 12, dt);
        explorer.rightKnee.rotation.x = THREE.MathUtils.damp(explorer.rightKnee.rotation.x, 0.4, 12, dt);
        explorer.leftArm.rotation.x = THREE.MathUtils.damp(explorer.leftArm.rotation.x, rising ? -2.0 : -1.1, 12, dt);
        explorer.rightArm.rotation.x = THREE.MathUtils.damp(explorer.rightArm.rotation.x, rising ? -1.8 : -0.9, 12, dt);
        explorer.leftArm.rotation.z = THREE.MathUtils.damp(explorer.leftArm.rotation.z, 0.22, 10, dt);
        explorer.rightArm.rotation.z = THREE.MathUtils.damp(explorer.rightArm.rotation.z, -0.22, 10, dt);
        explorer.leftElbow.rotation.x = THREE.MathUtils.damp(explorer.leftElbow.rotation.x, -0.45, 10, dt);
        explorer.rightElbow.rotation.x = THREE.MathUtils.damp(explorer.rightElbow.rotation.x, -0.45, 10, dt);
        explorer.bodyGroup.rotation.x = THREE.MathUtils.damp(explorer.bodyGroup.rotation.x, rising ? 0.1 : -0.06, 8, dt);
        explorer.bodyGroup.rotation.y = THREE.MathUtils.damp(explorer.bodyGroup.rotation.y, 0, 8, dt);
        explorer.headGroup.rotation.x = THREE.MathUtils.damp(explorer.headGroup.rotation.x, rising ? -0.1 : 0.08, 8, dt);
        explorer.headGroup.rotation.y = THREE.MathUtils.damp(explorer.headGroup.rotation.y, 0, 8, dt);
      } else if (movingSpeed > 0.08) {
        walkPhase += dt * (8 + movingSpeed * 5.2);
        const swing = Math.sin(walkPhase) * 0.72 * movingSpeed;
        const liftL = Math.max(0, Math.cos(walkPhase)) * 0.65 * movingSpeed;
        const liftR = Math.max(0, -Math.cos(walkPhase)) * 0.65 * movingSpeed;
        explorer.leftLeg.rotation.x = swing;
        explorer.rightLeg.rotation.x = -swing;
        explorer.leftKnee.rotation.x = liftL;
        explorer.rightKnee.rotation.x = liftR;
        explorer.leftArm.rotation.x = -swing * 0.85;
        explorer.rightArm.rotation.x = swing * 0.85;
        explorer.leftArm.rotation.z = THREE.MathUtils.damp(explorer.leftArm.rotation.z, 0.08, 10, dt);
        explorer.rightArm.rotation.z = THREE.MathUtils.damp(explorer.rightArm.rotation.z, -0.08, 10, dt);
        explorer.leftElbow.rotation.x = -0.35 - Math.max(0, -swing) * 0.45;
        explorer.rightElbow.rotation.x = -0.35 - Math.max(0, swing) * 0.45;
        explorer.bodyGroup.position.y = Math.abs(Math.sin(walkPhase)) * 0.095;
        explorer.bodyGroup.rotation.x = THREE.MathUtils.damp(explorer.bodyGroup.rotation.x, 0.14 * movingSpeed, 10, dt);
        explorer.bodyGroup.rotation.y = Math.sin(walkPhase) * 0.11 * movingSpeed;
        explorer.headGroup.rotation.x = THREE.MathUtils.damp(explorer.headGroup.rotation.x, -0.06, 8, dt);
        explorer.headGroup.rotation.y = -explorer.bodyGroup.rotation.y * 0.55;
      } else {
        explorer.leftLeg.rotation.x = THREE.MathUtils.damp(explorer.leftLeg.rotation.x, 0, 10, dt);
        explorer.rightLeg.rotation.x = THREE.MathUtils.damp(explorer.rightLeg.rotation.x, 0, 10, dt);
        explorer.leftKnee.rotation.x = THREE.MathUtils.damp(explorer.leftKnee.rotation.x, 0, 10, dt);
        explorer.rightKnee.rotation.x = THREE.MathUtils.damp(explorer.rightKnee.rotation.x, 0, 10, dt);
        explorer.leftArm.rotation.x = THREE.MathUtils.damp(explorer.leftArm.rotation.x, Math.sin(elapsed * 2.1) * 0.07, 8, dt);
        explorer.rightArm.rotation.x = THREE.MathUtils.damp(explorer.rightArm.rotation.x, -Math.sin(elapsed * 2.1) * 0.07, 8, dt);
        explorer.leftArm.rotation.z = THREE.MathUtils.damp(explorer.leftArm.rotation.z, 0.06, 8, dt);
        explorer.rightArm.rotation.z = THREE.MathUtils.damp(explorer.rightArm.rotation.z, -0.06, 8, dt);
        explorer.leftElbow.rotation.x = THREE.MathUtils.damp(explorer.leftElbow.rotation.x, -0.18, 8, dt);
        explorer.rightElbow.rotation.x = THREE.MathUtils.damp(explorer.rightElbow.rotation.x, -0.18, 8, dt);
        explorer.bodyGroup.position.y = THREE.MathUtils.damp(explorer.bodyGroup.position.y, Math.sin(elapsed * 2.4) * 0.032, 8, dt);
        explorer.bodyGroup.rotation.x = THREE.MathUtils.damp(explorer.bodyGroup.rotation.x, 0, 8, dt);
        explorer.bodyGroup.rotation.y = THREE.MathUtils.damp(explorer.bodyGroup.rotation.y, Math.sin(elapsed * 0.85) * 0.06, 5, dt);
        explorer.headGroup.rotation.x = THREE.MathUtils.damp(explorer.headGroup.rotation.x, Math.sin(elapsed * 1.3) * 0.04, 5, dt);
        explorer.headGroup.rotation.y = THREE.MathUtils.damp(explorer.headGroup.rotation.y, Math.sin(elapsed * 0.65) * 0.24, 4, dt);
      }

      explorer.bodyGroup.scale.x = THREE.MathUtils.damp(explorer.bodyGroup.scale.x, 1, 11, dt);
      explorer.bodyGroup.scale.y = THREE.MathUtils.damp(explorer.bodyGroup.scale.y, 1, 11, dt);
      explorer.bodyGroup.scale.z = THREE.MathUtils.damp(explorer.bodyGroup.scale.z, 1, 11, dt);

      const blinkMod = elapsed % 4.3;
      const faceExpression = cheering ? 'gembira' : hurting ? 'sedih' : !grounded ? 'surprised' : movingSpeed > 0.2 ? 'focused' : 'happy';
      const blink = blinkMod > 4.14 && faceExpression !== 'gembira';
      const eyeTargetY = blink ? 0.1 : faceExpression === 'surprised' ? 1.15 : faceExpression === 'gembira' ? 0.7 : faceExpression === 'sedih' ? 0.82 : 1;
      const mouthTargetY = faceExpression === 'surprised' ? 1.65 : faceExpression === 'gembira' ? 1.35 : faceExpression === 'sedih' ? -0.8 : faceExpression === 'focused' ? 0.72 : 1;
      const mouthTargetX = faceExpression === 'gembira' ? 1.3 : faceExpression === 'sedih' ? 0.8 : faceExpression === 'surprised' ? 0.95 : 1;
      const mouthLift = faceExpression === 'sedih' ? 0.15 : 0.18;
      const browLift = faceExpression === 'surprised' ? 0.045 : faceExpression === 'gembira' ? 0.025 : faceExpression === 'sedih' ? 0.012 : faceExpression === 'focused' ? -0.012 : 0;
      const browTilt = faceExpression === 'sedih' ? 0.32 : faceExpression === 'focused' ? -0.18 : 0.08;
      const cheekTarget = faceExpression === 'gembira' ? 1.35 : faceExpression === 'sedih' ? 0.8 : 1;
      explorer.eyeGroup.scale.y = THREE.MathUtils.damp(explorer.eyeGroup.scale.y, eyeTargetY, blink ? 26 : 10, dt);
      explorer.mouth.scale.y = THREE.MathUtils.damp(explorer.mouth.scale.y, mouthTargetY, 9, dt);
      explorer.mouth.scale.x = THREE.MathUtils.damp(explorer.mouth.scale.x, mouthTargetX, 9, dt);
      explorer.mouth.position.y = THREE.MathUtils.damp(explorer.mouth.position.y, mouthLift, 10, dt);
      explorer.browL.position.y = THREE.MathUtils.damp(explorer.browL.position.y, 0.375 + browLift, 8, dt);
      explorer.browR.position.y = explorer.browL.position.y;
      explorer.browL.rotation.z = THREE.MathUtils.damp(explorer.browL.rotation.z, -browTilt, 8, dt);
      explorer.browR.rotation.z = -explorer.browL.rotation.z;
      const pipi = THREE.MathUtils.damp(explorer.cheekL.scale.x, cheekTarget, 6, dt);
      explorer.cheekL.scale.setScalar(pipi);
      explorer.cheekR.scale.setScalar(pipi);

      const windSpeed = 4.2 + movingSpeed * 8.5 + (grounded ? 0 : 4);
      explorer.scarfTailPivot.rotation.x = 0.22 + movingSpeed * 0.55 + Math.sin(elapsed * windSpeed) * (0.14 + movingSpeed * 0.18);
      explorer.scarfTailPivot.rotation.z = Math.cos(elapsed * windSpeed * 0.8) * (0.1 + movingSpeed * 0.12);
      explorer.scarfTipPivot.rotation.x = 0.2 + movingSpeed * 0.35 + Math.sin(elapsed * windSpeed - 1.1) * (0.2 + movingSpeed * 0.2);

      explorer.group.position.set(px, py, pz);
      explorer.group.rotation.y = facingYaw;

      const camDist = 11.4;
      const camHeight = 6.9;
      _camDesired.set(
        px + Math.sin(camYaw) * camDist,
        py + camHeight,
        pz + Math.cos(camYaw) * camDist,
      );
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, 5.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, 4.8, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, 5.5, dt);
      _camTarget.set(px, py + 1.45, pz);
      camera.lookAt(_camTarget);

      lighthouse.beamPivot.rotation.y = elapsed * 0.72;
      boat.position.y = -0.12 + Math.sin(elapsed * 1.4) * 0.14;
      boat.rotation.z = Math.sin(elapsed * 1.1) * 0.045;
      clouds.forEach((c, idx) => {
        c.position.x += dt * (0.35 + (idx % 3) * 0.15);
        if (c.position.x > 46) c.position.x = -46;
      });

      kunang.update(dt, elapsed, px, py, pz);

      const wPos = waterGeo.attributes.position;
      for (let i = 0; i < wPos.count; i++) {
        const wx = wPos.getX(i);
        const wz = wPos.getZ(i);
        wPos.setY(i, waterBaseY[i] + Math.sin(wx * 0.12 + elapsed * 1.3) * 0.08 + Math.cos(wz * 0.11 + elapsed * 1.1) * 0.08);
      }
      wPos.needsUpdate = true;

      for (const gate of gateRigs) {
        const shouldOpen = gate.def.zoneIndex < unlockedZonesRef.current;
        const target = shouldOpen ? 1 : 0;
        gate.openProgress = THREE.MathUtils.damp(gate.openProgress, target, 3.2, dt);
        const slide = gate.openProgress * (gate.def.halfWidth + 0.3);
        const doorW = gate.def.halfWidth - 0.1;
        gate.leftDoor.position.x = -doorW / 2 - slide;
        gate.rightDoor.position.x = doorW / 2 + slide;
        gate.runeMat.color.set(shouldOpen ? '#10b981' : '#f59e0b');
        gate.runeMat.emissive.set(shouldOpen ? '#10b981' : '#f59e0b');
      }

      let foundNear: IslandCheckpoint | null = null;
      let bestDist = diffProfileRef.current.interactDist;
      for (let i = 0; i < checkpointRigs.length; i++) {
        const rig = checkpointRigs[i];
        const cp = layout.checkpoints[i];
        const isSolved = Boolean(solvedRef.current[rig.missionId]);
        rig.solved = isSolved;
        rig.gem.rotation.y = elapsed * (isSolved ? 0.6 : 1.6);
        rig.gem.position.y = 1.95 + Math.sin(elapsed * 2.4 + i) * 0.16;
        if (isSolved) {
          rig.gemMat.color.set('#10b981');
          rig.gemMat.emissive.set('#10b981');
          rig.gemMat.emissiveIntensity = 0.45;
          rig.ringMat.color.set('#10b981');
          rig.ringMat.opacity = 0.28;
          rig.glowMat.color.set('#10b981');
          rig.glowMat.opacity = 0.3;
        } else {
          rig.gemMat.color.set(cp.accent);
          rig.gemMat.emissive.set(cp.accent);
          rig.gemMat.emissiveIntensity = 0.8;
          rig.ringMat.opacity = 0.48 + Math.sin(elapsed * 3.1 + i) * 0.18;
          rig.glowMat.color.set(cp.accent);
          rig.glowMat.opacity = 0.5 + Math.sin(elapsed * 2.4 + i) * 0.15;
          const d = Math.hypot(px - cp.x, pz - cp.z);
          if (d < bestDist) {
            bestDist = d;
            foundNear = cp;
          }
        }
      }

      const chestReady = Object.keys(solvedRef.current).length >= game.config.missions.length;
      const chestDist = Math.hypot(px - layout.chestPos.x, pz - layout.chestPos.z);
      chest.openProgress = THREE.MathUtils.damp(chest.openProgress, chestReady && finishedRef.current ? 1 : chestReady ? 0.28 : 0, 4, dt);
      chest.lidPivot.rotation.x = -chest.openProgress * 1.65;
      chest.glowLight.intensity = chestReady ? 3.5 + Math.sin(elapsed * 3.2) * 0.8 : 0;

      const curZone = pz > 11.2
        ? (zones[0]?.zoneTitle || 'Pantai Dermaga')
        : pz > -9.2
          ? (zones[1]?.zoneTitle || 'Hutan Reruntuhan')
          : (zones[2]?.zoneTitle || 'Puncak Mercusuar');
      if (curZone !== lastZoneName) {
        lastZoneName = curZone;
        setZoneTitle(curZone);
      }
      const nId = foundNear ? foundNear.mission.id : '';
      if (nId !== lastNearId) {
        lastNearId = nId;
        setNearbyCp(foundNear);
      }
      const nChest = chestReady && chestDist < 3.6;
      if (nChest !== lastNearChest) {
        lastNearChest = nChest;
        setNearChest(nChest);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      const geos = new Set<THREE.BufferGeometry>();
      const mats = new Set<THREE.Material>();
      const texs = new Set<THREE.Texture>();
      texs.add(terrain.texture);
      texs.add(waterDepthTex);
      scene.traverse(obj => {
        const withGeo = obj as { geometry?: THREE.BufferGeometry; material?: THREE.Material | THREE.Material[] };
        if (withGeo.geometry) geos.add(withGeo.geometry);
        const list = Array.isArray(withGeo.material)
          ? withGeo.material
          : withGeo.material
            ? [withGeo.material]
            : [];
        for (const m of list) {
          mats.add(m);
          const withMap = m as { map?: THREE.Texture | null };
          if (withMap.map) texs.add(withMap.map);
        }
      });
      geos.forEach(g => g.dispose());
      texs.forEach(t => t.dispose());
      mats.forEach(m => m.dispose());
      resetPalmGeometryCache();
      envTarget.dispose();
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, [layout, zones, restartKey, game.config.missions.length]);

  function openCheckpoint(m: Mission) {
    setActiveMission(m);
    setPickedIndex(null);
    setShowHint(false);
    setFeedback(null);
    setSubmitErr('');
    sound.pick();
  }

  function makeSnap(status: EngineSnapshot['status'], nextScore = scoreRef.current, nextCorrect = correctRef.current, nextWrong = wrongRef.current, nextDone = Object.keys(solvedRef.current).length): EngineSnapshot {
    return {
      score: nextScore,
      stars: nextCorrect,
      starsTotal: missionsTotal,
      missionsDone: nextDone,
      missionsTotal,
      correctCount: nextCorrect,
      wrongCount: nextWrong,
      elapsedSec: elapsedRef.current,
      nearbyMissionId: nearbyCp?.mission.id || null,
      status,
    };
  }

  function finishIsland() {
    if (completedSentRef.current) return;
    completedSentRef.current = true;
    setFinished(true);
    setActiveMission(null);
    sound.win();
    onCompleteRef.current(makeSnap('finished'), maxScore);
  }

  async function handleAnswer(idx: number) {
    if (!activeMission || submitting || feedback) return;
    setPickedIndex(idx);
    setSubmitErr('');
    setSubmitting(true);
    try {
      let fb: AnswerFeedback;
      if (onSubmitAnswer) {
        fb = await onSubmitAnswer(activeMission.id, idx);
      } else {
        const correctIdx = activeMission.correctIndex ?? 0;
        const ok = idx === correctIdx;
        const prevTries = retryCounts[activeMission.id] || 0;
        const awarded = ok
          ? prevTries === 0
            ? activeMission.points
            : Math.max(40, Math.round(activeMission.points * diffProfile.retryMultiplier))
          : 0;
        fb = {
          missionId: activeMission.id,
          correct: ok,
          correctIndex: correctIdx,
          explanation: activeMission.explanation || '',
          pointsEarned: awarded,
        };
      }
      setFeedback(fb);

      if (!onSubmitAnswer && !fb.correct) {
        const nextWrong = wrongRef.current + 1;
        setRetryCounts(prev => ({ ...prev, [activeMission.id]: (prev[activeMission.id] || 0) + 1 }));
        setWrongCount(nextWrong);
        reactionRef.current = { kind: 'hurt', until: performance.now() + 900 };
        sound.wrong();
        onProgressRef.current?.(makeSnap('mission', scoreRef.current, correctRef.current, nextWrong, Object.keys(solvedRef.current).length));
        return;
      }

      const nextScore = typeof fb.serverScore === 'number' ? fb.serverScore : scoreRef.current + fb.pointsEarned;
      const nextCorrect = fb.correct ? correctRef.current + 1 : correctRef.current;
      const nextWrong = fb.correct ? wrongRef.current : wrongRef.current + 1;
      const nextSolved = { ...solvedRef.current, [activeMission.id]: true };
      const prevUnlocked = unlockedZones;
      let nextUnlocked = 1;
      for (let i = 0; i < zones.length - 1; i++) {
        if (zones[i].missions.every(m => nextSolved[m.id])) nextUnlocked = i + 2;
        else break;
      }

      setScore(nextScore);
      setCorrectCount(nextCorrect);
      setWrongCount(nextWrong);
      setSolvedMap(nextSolved);
      reactionRef.current = { kind: fb.correct ? 'celebrate' : 'hurt', until: performance.now() + (fb.correct ? 1650 : 900) };
      if (fb.correct) sound.correct();
      else sound.wrong();

      if (nextUnlocked > prevUnlocked) {
        sound.unlock();
        showBanner(`Gerbang menuju ${zones[nextUnlocked - 1]?.zoneTitle || 'zona berikutnya'} terbuka!`);
      }
      onProgressRef.current?.(makeSnap('mission', nextScore, nextCorrect, nextWrong, Object.keys(nextSolved).length));
    } catch (err) {
      setSubmitErr(err instanceof Error ? err.message : 'Gagal memeriksa jawaban.');
      setPickedIndex(null);
    } finally {
      setSubmitting(false);
    }
  }

  function retryMissionLocal() {
    setPickedIndex(null);
    setFeedback(null);
    setSubmitErr('');
  }

  function closeMissionModal() {
    setActiveMission(null);
    setFeedback(null);
    setPickedIndex(null);
    const totalNow = Object.keys(solvedRef.current).length;
    if (missionsTotal > 0 && totalNow >= missionsTotal) {
      showBanner('Semua checkpoint selesai! Buka peti harta di puncak mercusuar.');
    }
  }

  function handleJoystickDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyCenterRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoystick(e.clientX, e.clientY);
  }

  function updateJoystick(clientX: number, clientY: number) {
    const maxR = 38;
    const dx = clientX - joyCenterRef.current.x;
    const dy = clientY - joyCenterRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 0.1 ? Math.cos(ang) * clamped : 0;
    const ky = dist > 0.1 ? Math.sin(ang) * clamped : 0;
    joyInputRef.current = { x: kx / maxR, y: ky / maxR };
    setJoyKnob({ x: kx, y: ky });
  }

  function handleJoystickMove(e: React.PointerEvent<HTMLDivElement>) {
    if (joyPointerId.current !== e.pointerId) return;
    updateJoystick(e.clientX, e.clientY);
  }

  function handleJoystickUp(e: React.PointerEvent<HTMLDivElement>) {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    joyInputRef.current = { x: 0, y: 0 };
    setJoyKnob({ x: 0, y: 0 });
  }

  function handleOrbitDown(e: React.PointerEvent<HTMLDivElement>) {
    if (activeMission || paused || finished) return;
    if (flick) {
      const rect = e.currentTarget.getBoundingClientRect();
      if (e.clientX - rect.left < rect.width / 2 && joyPointerId.current === null) {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        joyPointerId.current = e.pointerId;
        joyCenterRef.current = { x: e.clientX, y: e.clientY };
        setFloatJoy({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        updateJoystick(e.clientX, e.clientY);
        return;
      }
      orbitStartRef.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    }
    orbitPointerId.current = e.pointerId;
    orbitLastX.current = e.clientX;
  }

  function handleOrbitMove(e: React.PointerEvent<HTMLDivElement>) {
    if (flick && joyPointerId.current === e.pointerId) {
      updateJoystick(e.clientX, e.clientY);
      return;
    }
    if (orbitPointerId.current !== e.pointerId) return;
    const dx = e.clientX - orbitLastX.current;
    orbitLastX.current = e.clientX;
    yawTargetRef.current -= dx * 0.008;
  }

  function handleOrbitUp(e: React.PointerEvent<HTMLDivElement>) {
    if (flick && joyPointerId.current === e.pointerId) {
      joyPointerId.current = null;
      joyInputRef.current = { x: 0, y: 0 };
      setJoyKnob({ x: 0, y: 0 });
      setFloatJoy(null);
      return;
    }
    if (orbitPointerId.current === e.pointerId) {
      orbitPointerId.current = null;
      const st = orbitStartRef.current;
      orbitStartRef.current = null;
      if (flick && st) {
        const dx = e.clientX - st.x;
        const dy = e.clientY - st.y;
        if (flickDir(dx, dy, performance.now() - st.t, 36) && dy < 0 && Math.abs(dy) > Math.abs(dx) * 1.4) jumpQueuedRef.current = true;
      }
    }
  }

  function handleRestart() {
    completedSentRef.current = false;
    elapsedRef.current = 0;
    setSolvedMap({});
    setScore(0);
    setCorrectCount(0);
    setWrongCount(0);
    setElapsedSec(0);
    setFinished(false);
    setPaused(false);
    setActiveMission(null);
    setRetryCounts({});
    setBannerMsg('');
    setRestartKey(k => k + 1);
  }

  const totalAttempts = correctCount + wrongCount;
  const accuracy = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 0;

  if (webglError) {
    return (
      <div className="fixed inset-0 bg-[#080b14] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-white/15 bg-[#0f172a] p-6 text-center space-y-4">
          <h2 className="text-lg font-extrabold">Mode 3D Tidak Tersedia</h2>
          <p className="text-sm text-zinc-300">{webglError}</p>
          <button type="button" onClick={onExit} className="gs-btn-primary px-5 py-2.5 text-sm">
            Kembali ke Studio
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#bfe8f8] select-none">
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full touch-none"
        onPointerDown={handleOrbitDown}
        onPointerMove={handleOrbitMove}
        onPointerUp={handleOrbitUp}
        onPointerCancel={handleOrbitUp}
      />

      <div className="absolute top-0 inset-x-0 z-20 p-2.5 sm:p-3.5 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Keluar"
            className="h-11 min-w-[44px] px-3 rounded-xl bg-[#080b14]/82 text-white text-xs font-bold inline-flex items-center justify-center gap-1 border border-white/15 hover:bg-[#080b14] shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
          <div className="h-11 px-3 rounded-xl bg-[#080b14]/82 text-white text-xs font-semibold inline-flex items-center gap-1.5 border border-white/15 min-w-0">
            <Compass className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span className="truncate max-w-[32vw] sm:max-w-none">{zoneTitle}</span>
            {mode === 'class' && roomCode && (
              <span className="text-zinc-300 font-mono hidden sm:inline">· {roomCode}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto tabular-nums shrink-0">
          <div className="h-11 px-2.5 sm:px-3 rounded-xl bg-[#080b14]/82 text-white text-xs font-bold inline-flex items-center gap-1.5 sm:gap-2 border border-white/15">
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Star className="w-3.5 h-3.5" />
              {score}
            </span>
            <span className="text-white/40">·</span>
            <span>{missionsDone}/{missionsTotal}</span>
            <span className="hidden md:inline text-white/40">·</span>
            <span className="hidden md:inline text-sky-200 font-semibold">{diffOption.label}</span>
            <span className="hidden sm:inline text-white/40">·</span>
            <span className="hidden sm:inline font-mono text-zinc-200">{formatClock(elapsedSec)}</span>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
            className="h-11 w-11 rounded-xl bg-[#080b14]/82 text-white inline-flex items-center justify-center border border-white/15 hover:bg-[#080b14]"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setPaused(p => !p)}
            aria-label="Pengaturan & Jeda"
            className="h-11 w-11 rounded-xl bg-[#080b14]/82 text-white inline-flex items-center justify-center border border-white/15 hover:bg-[#080b14]"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {bannerMsg && !activeMission && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-xl bg-[#0f766e] text-white text-xs sm:text-sm font-bold shadow-lg border border-white/20 max-w-[92vw] text-center pointer-events-none">
          {bannerMsg}
        </div>
      )}

      {!activeMission && !paused && !finished && (
        <>
          {flick && floatJoy && (
            <div className="pointer-events-none absolute z-20 w-24 h-24 -ml-12 -mt-12 rounded-full bg-[#080b14]/40 border-2 border-white/50 flex items-center justify-center" style={{ left: floatJoy.x, top: floatJoy.y }}>
              <div className="w-11 h-11 rounded-full bg-white/90 border border-[#0f766e] shadow-md" style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }} />
            </div>
          )}
          {flick && !floatJoy && (
            <p className="pointer-events-none absolute bottom-5 left-4 z-20 max-w-[45vw] text-[11px] font-semibold text-[#080b14] bg-white/85 px-2 py-1 rounded-md">Sentuh kiri untuk berjalan · geser kanan memutar kamera · jentik ke atas untuk lompat</p>
          )}
          <div className={`absolute bottom-5 left-4 z-20 flex-col items-center gap-1.5 ${flick ? 'hidden' : 'flex'}`}>
            <div
              onPointerDown={handleJoystickDown}
              onPointerMove={handleJoystickMove}
              onPointerUp={handleJoystickUp}
              onPointerCancel={handleJoystickUp}
              aria-label="Joystick gerak karakter"
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#080b14]/55 border-2 border-white/35 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
            >
              <div
                className="w-11 h-11 rounded-full bg-white/90 border border-[#0f766e] shadow-md pointer-events-none"
                style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
              />
            </div>
            <span className="text-[11px] font-semibold text-[#080b14] bg-white/80 px-2 py-0.5 rounded-md">
              Geser / WASD
            </span>
          </div>

          <div className="absolute bottom-5 right-4 z-20 flex flex-col items-end gap-2">
            {nearbyCp && (
              <button
                type="button"
                onClick={() => openCheckpoint(nearbyCp.mission)}
                className="px-4 py-3 rounded-2xl bg-[#0369a1] text-white text-sm font-extrabold border-2 border-white/50 shadow-lg hover:bg-[#075985] active:scale-95 transition-transform"
              >
                Periksa Pos: {nearbyCp.mission.title}
              </button>
            )}
            {nearChest && (
              <button
                type="button"
                onClick={finishIsland}
                className="px-4 py-3 rounded-2xl bg-[#d97706] text-white text-sm font-extrabold border-2 border-white/50 shadow-lg hover:bg-[#b45309] active:scale-95 transition-transform"
              >
                Buka Peti Harta
              </button>
            )}
            <button
              type="button"
              onClick={() => { jumpQueuedRef.current = true; }}
              className={`${flick ? 'hidden' : ''} w-16 h-16 rounded-full bg-[#0f766e]/90 text-white text-xs font-extrabold border-2 border-white/45 shadow-lg active:scale-95 transition-transform`}
            >
              Lompat
            </button>
          </div>

          <div className="hidden sm:flex flex-col items-center absolute bottom-3 left-1/2 -translate-x-1/2 z-20">
            <button
              type="button"
              onClick={() => setDockOpen(v => !v)}
              className="px-3 py-0.5 rounded-t-lg bg-[#080b14]/82 text-white text-[11px] font-semibold inline-flex items-center gap-1 border border-b-0 border-white/15"
            >
              {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              <span>{dockOpen ? 'Sembunyikan' : 'Panduan'}</span>
            </button>
            {dockOpen && (
              <div className="px-4 py-2 rounded-xl bg-[#080b14]/82 text-white text-xs flex items-center gap-3 border border-white/15">
                <span>Gerak: WASD / Panah</span>
                <span className="text-white/35">·</span>
                <span>Lompat: Spasi</span>
                <span className="text-white/35">·</span>
                <span>Periksa: E</span>
                <span className="text-white/35">·</span>
                <span>Putar kamera: Seret layar / Q·R</span>
              </div>
            )}
          </div>
        </>
      )}

      {activeMission && (
        <div className="gs-scroll-panel fixed inset-0 z-30 bg-[#080b14]/70 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-lg rounded-2xl bg-[#fcfbfa] border border-[#e5e0da] p-4 sm:p-5 space-y-4 max-h-[calc(100dvh-2rem)] overflow-y-auto shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#0f766e]">
                  Checkpoint · {activeMission.points} poin
                </p>
                <h3 className="text-lg font-extrabold text-[#080b14] mt-0.5">
                  {activeMission.title}
                </h3>
              </div>
              {diffProfile.showHints && activeMission.hint && !feedback && (
                <button
                  type="button"
                  onClick={() => setShowHint(v => !v)}
                  className="gs-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1 shrink-0"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Petunjuk</span>
                </button>
              )}
            </div>

            {diffProfile.showHints && showHint && activeMission.hint && (
              <p className="text-xs text-amber-950 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                {activeMission.hint}
              </p>
            )}

            <p className="text-sm sm:text-base font-medium text-[#080b14] leading-relaxed">
              {activeMission.prompt}
            </p>

            {submitErr && (
              <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {submitErr}
              </p>
            )}

            <div className="grid gap-2">
              {activeMission.options.map((opt, idx) => {
                const isPicked = pickedIndex === idx;
                const isRight = feedback && idx === feedback.correctIndex;
                const isWrong = feedback && isPicked && !feedback.correct;
                const cls = isRight
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-950 gs-shine'
                  : isWrong
                    ? 'border-red-500 bg-red-50 text-red-950'
                    : isPicked
                      ? 'border-[#0369a1] bg-sky-50 text-[#080b14]'
                      : 'border-[#e5e0da] bg-white text-[#080b14] hover:border-[#0369a1]';
                return (
                  <button
                    key={`${activeMission.id}-${idx}`}
                    type="button"
                    disabled={Boolean(feedback) || submitting}
                    onClick={() => handleAnswer(idx)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-semibold transition-colors flex items-center justify-between gap-2 ${cls}`}
                  >
                    <span>{opt}</span>
                    {isRight && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />}
                    {isWrong && <XCircle className="w-4 h-4 text-red-600 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {feedback && (
              <div className="space-y-3 pt-2 border-t border-[#e5e0da]">
                <p className={`text-sm font-bold ${feedback.correct ? 'text-emerald-800' : 'text-amber-800'}`}>
                  {feedback.correct
                    ? `Benar! +${feedback.pointsEarned} poin. Checkpoint aktif!`
                    : !onSubmitAnswer
                      ? 'Belum tepat — checkpoint masih terkunci! Coba lagi.'
                      : 'Belum tepat. Simak pembahasannya:'}
                </p>
                {feedback.explanation && (
                  <p className="text-xs sm:text-sm text-zinc-700">{feedback.explanation}</p>
                )}
                {!feedback.correct && !onSubmitAnswer ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={closeMissionModal}
                      className="gs-btn-secondary flex-1 py-2.5 text-sm"
                    >
                      Tutup &amp; Jelajahi
                    </button>
                    <button
                      type="button"
                      onClick={retryMissionLocal}
                      className="gs-btn-primary flex-1 py-2.5 text-sm"
                    >
                      Coba Lagi
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={closeMissionModal}
                    className="gs-btn-primary w-full py-2.5 text-sm"
                  >
                    Lanjutkan Penjelajahan
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {paused && !finished && (
        <div className="gs-scroll-panel fixed inset-0 z-30 bg-[#080b14]/70 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-[#fcfbfa] border border-[#e5e0da] p-4 sm:p-5 space-y-4 shadow-xl">
            <div>
              <h3 className="text-lg font-extrabold text-[#080b14]">Jeda &amp; Pengaturan 3D</h3>
              <p className="text-xs text-zinc-600">{playerName} · {game.title}</p>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-bold text-zinc-700">Kualitas Grafis 3D (HP / Tablet)</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setQuality('ringan')}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold ${
                    quality === 'ringan' ? 'bg-[#080b14] text-white border-[#080b14]' : 'bg-white text-zinc-700 border-[#e5e0da]'
                  }`}
                >
                  Ringan (Hemat)
                </button>
                <button
                  type="button"
                  onClick={() => setQuality('seimbang')}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold ${
                    quality === 'seimbang' ? 'bg-[#080b14] text-white border-[#080b14]' : 'bg-white text-zinc-700 border-[#e5e0da]'
                  }`}
                >
                  Seimbang
                </button>
              </div>
            </div>

            <ControlModeSwitch flickHint="Sentuh di separuh kiri layar untuk joystick, geser di kanan untuk memutar kamera, jentik ke atas untuk lompat." buttonsHint="Joystick kiri bawah, tombol Lompat kanan bawah, geser layar untuk memutar kamera." joystickHint="Joystick bulat di kiri bawah menggerakkan karakter, seret layar untuk memutar kamera." />

            {onAvatarChange && (
              <div className="space-y-2">
                <span className="block text-xs font-bold text-zinc-700">Kostum Penjelajah</span>
                <div className="flex flex-wrap gap-1.5">
                  {AVATAR_OPTIONS.map(av => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => onAvatarChange(av.id)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                        avatarId === av.id ? 'bg-[#080b14] text-white border-[#080b14]' : 'bg-white text-zinc-700 border-[#e5e0da]'
                      }`}
                    >
                      {av.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-2 pt-2 border-t border-[#e5e0da]">
              <button type="button" onClick={() => setPaused(false)} className="gs-btn-primary py-2.5 text-sm">
                Lanjut Bermain
              </button>
              {allowRestart && (
                <button type="button" onClick={handleRestart} className="gs-btn-secondary py-2 text-sm inline-flex items-center justify-center gap-1.5">
                  <RotateCcw className="w-4 h-4" />
                  <span>Ulangi dari Dermaga</span>
                </button>
              )}
              <button type="button" onClick={onExit} className="gs-btn-danger py-2 text-sm">
                Keluar ke Studio
              </button>
            </div>
          </div>
        </div>
      )}

      {finished && (
        <div className="gs-scroll-panel fixed inset-0 z-30 bg-[#080b14]/75 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="gs-scroll-panel w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-[#fcfbfa] border border-[#e5e0da] p-5 sm:p-6 text-center space-y-4 shadow-xl">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Trophy className="w-8 h-8" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#0f766e]">Ekspedisi Pulau Misteri 3D Selesai</p>
              <h3 className="text-xl font-extrabold text-[#080b14] mt-0.5">{game.title}</h3>
              <p className="text-xs text-zinc-600 mt-1">{playerName}</p>
            </div>
            <div className="grid grid-cols-3 gap-2 tabular-nums">
              <div className="gs-sand p-3">
                <span className="block text-[11px] text-zinc-600">Skor</span>
                <span className="block text-xl font-extrabold text-[#0369a1]">{score}</span>
              </div>
              <div className="gs-sand p-3">
                <span className="block text-[11px] text-zinc-600">Akurasi</span>
                <span className="block text-xl font-extrabold text-emerald-700">{accuracy}%</span>
              </div>
              <div className="gs-sand p-3">
                <span className="block text-[11px] text-zinc-600">Waktu</span>
                <span className="block text-xl font-extrabold font-mono text-[#080b14]">{formatClock(elapsedSec)}</span>
              </div>
            </div>
            <p className="text-xs text-zinc-600">
              {correctCount} benar · {wrongCount} perlu latihan · {missionsDone}/{missionsTotal} checkpoint
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {allowRestart && (
                <button type="button" onClick={handleRestart} className="gs-btn-secondary flex-1 py-2.5 text-sm">
                  Main Lagi
                </button>
              )}
              <button type="button" onClick={onExit} className="gs-btn-primary flex-1 py-2.5 text-sm">
                Kembali ke Studio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
