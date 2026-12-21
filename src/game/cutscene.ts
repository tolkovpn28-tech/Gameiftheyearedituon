import * as THREE from 'three';
import type { CutsceneFrame } from './types';
import type { FactoryMapData } from './factoryMap';

export const CUTSCENE_DURATION = 24.0;
export const TRANSFORM_DURATION = 5.4;

const _pos = new THREE.Vector3();
const _look = new THREE.Vector3();

/**
 * Chapter 1 Story-Driven Intro Cutscene:
 * Street outside Plant №13 -> past guardhouse & broken barrier -> entering South Lobby ->
 * collapsing maintenance trench (канава) -> waking up face-to-face with Денчик -> gameplay POV.
 */
export function evaluateIntroCutscene(
  t: number,
  map: FactoryMapData,
  camera: THREE.PerspectiveCamera,
  denisRoot: THREE.Group,
  denisUpdate: (time: number, speed: number, chasing: boolean, enraged: boolean, lunge: number) => void,
  denisSetTransform: (amt: number) => void,
  setTrenchBreak?: (amt: number) => void,
): CutsceneFrame {
  const progress = Math.min(1, Math.max(0, t / CUTSCENE_DURATION));
  denisSetTransform(0);

  // Shot 1 (0–4.4s): Wet night street outside «ЗАВОД №13» arch portal under sodium lamp
  if (t < 4.4) {
    setTrenchBreak?.(0);
    const k = t / 4.4;
    const ease = k * k * (3 - 2 * k);
    _pos.set(
      map.gate.x + 1.8 - ease * 1.4,
      2.35 - ease * 0.45 + Math.sin(t * 1.6) * 0.03,
      map.gate.z + 29.0 - ease * 8.2,
    );
    _look.set(map.gate.x, 4.9 - ease * 1.1, map.gate.z + 12.0);
    camera.position.copy(_pos);
    camera.lookAt(_look);

    denisRoot.position.set(map.cellToWorld(14.5, 13.0).x, 0, map.cellToWorld(14.5, 13.0).z);
    denisRoot.rotation.y = 0;
    denisUpdate(t, 0, false, false, 0);
    return {
      shotIndex: 0,
      timecode: '24.10.2007 · 03:17 · УЛИЦА',
      caption: 'Завод №13 вызвал на ночной ремонт. На подъезде ни души — только гудит натриевый фонарь.',
      progress,
    };
  }

  // Shot 2 (4.4–8.6s): Passing the lit empty guardhouse booth & bent barrier boom arm
  if (t < 8.6) {
    setTrenchBreak?.(0);
    const k = (t - 4.4) / 4.2;
    const ease = k * k * (3 - 2 * k);
    _pos.set(
      THREE.MathUtils.lerp(map.gate.x - 1.2, map.gate.x + 0.35, ease),
      1.72 + Math.sin(t * 5.2) * 0.035,
      THREE.MathUtils.lerp(map.gate.z + 14.5, map.gate.z + 2.8, ease),
    );
    _look.set(
      THREE.MathUtils.lerp(map.gate.x - 5.2, map.gate.x, ease),
      THREE.MathUtils.lerp(1.9, 2.25, ease),
      map.gate.z - 0.5,
    );
    camera.position.copy(_pos);
    camera.lookAt(_look);
    return {
      shotIndex: 1,
      timecode: '03:17:09 · ПРОХОДНАЯ',
      caption: 'Шлагбаум выломан. В будке охраны горит свет, но чай давно остыл — а журнал смен разорван.',
      progress,
    };
  }

  // Shot 3 (8.6–12.4s): Entering South Lobby — stepping onto the INTACT steel trench grate that strains & buckles!
  const trench = map.cellToWorld(14.5, 30.8);
  if (t < 12.4) {
    const k = (t - 8.6) / 3.8;
    const ease = k * k * (3 - 2 * k);
    // Grate stays 100% solid and intact until t=11.15s, then strains & sags under Sanya's boots!
    const strain = t < 11.15 ? 0 : Math.min(1, (t - 11.15) / 1.25);
    const shudder = strain > 0 ? Math.sin(t * 54) * 0.035 * strain : 0;
    setTrenchBreak?.(strain * 0.24 + Math.abs(shudder) * 0.35);

    _pos.set(
      trench.x + Math.sin(t * 4.6) * 0.035 + shudder * 0.7,
      1.68 + Math.sin(t * 5.8) * 0.025 - strain * 0.14,
      THREE.MathUtils.lerp(map.gate.z - 1.1, trench.z + 0.18, ease),
    );
    // Gaze drops sharply straight down onto the flexing intact steel grating underfoot
    const lookY = THREE.MathUtils.lerp(1.85, 0.04, Math.max(0, (k - 0.42) / 0.58));
    const lookZ = THREE.MathUtils.lerp(trench.z - 12.0, trench.z - 0.2, Math.max(0, (k - 0.42) / 0.58));
    _look.set(trench.x, lookY, lookZ);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    return {
      shotIndex: 2,
      timecode: '03:17:16 · ПАРАДНАЯ',
      caption:
        strain < 0.05
          ? 'Дверь за спиной захлопнулась с лязгом. В парадной тишина и темнота...'
          : 'Целая решётка под ботинками прогибается — болты лопаются!',
      progress,
    };
  }

  // Shot 4 (12.4–15.6s): Grate violently SNAPS OPEN & Sanya drops under REAL gravity DOWN into the y=-2.6m concrete pit!
  if (t < 15.6) {
    const dtFall = t - 12.4;
    // Grate swings violently downward past 80° in the first 0.28s
    const snapAmt = Math.min(1, 0.24 + (dtFall / 0.28) * 0.76);
    setTrenchBreak?.(snapAmt);

    // Real parabolic gravity drop: y = 1.54 - 0.5 * 16.5 * t^2 -> slams pit floor (y=-1.92m) at t≈0.65s!
    const fallDuration = 0.65;
    let camY: number;
    let impactShake = 0;
    let rollZ: number;
    if (dtFall < fallDuration) {
      camY = 1.54 - 0.5 * 16.5 * dtFall * dtFall;
      rollZ = (dtFall / fallDuration) * 0.28 + Math.sin(dtFall * 22) * 0.05;
    } else {
      const dtHit = dtFall - fallDuration;
      const bounce = Math.abs(Math.sin(dtHit * 18)) * Math.exp(-dtHit * 7.2) * 0.28;
      camY = -1.92 + bounce;
      impactShake = Math.exp(-dtHit * 6.5) * 0.14;
      rollZ = THREE.MathUtils.lerp(0.28, 0.62, Math.min(1, dtHit * 2.5)) * Math.exp(-dtHit * 0.9);
    }

    const sx = impactShake > 0.005 ? (Math.random() - 0.5) * impactShake : 0;
    const sz = impactShake > 0.005 ? (Math.random() - 0.5) * impactShake : 0;
    _pos.set(
      trench.x + sx,
      camY,
      trench.z + 0.12 - Math.min(0.45, dtFall * 0.45) + sz,
    );
    // Looks straight down while plunging, then snaps UP through the shattered grate opening at the ceiling!
    const lookUpK = Math.max(0, Math.min(1, (dtFall - 0.45) / 0.9));
    const lookEase = lookUpK * lookUpK * (3 - 2 * lookUpK);
    _look.set(
      trench.x + Math.sin(dtFall * 7) * 0.35 * (1 - lookEase),
      THREE.MathUtils.lerp(-2.4, 3.8, lookEase),
      trench.z - 0.45,
    );
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.rotateZ(rollZ);
    return {
      shotIndex: 3,
      timecode: '03:17:21 · ОБВАЛ',
      caption:
        dtFall < fallDuration
          ? 'Решётка ломается пополам — падение в смотровую канаву!'
          : 'Глухой удар о бетонное дно. Кто-то нарочно подпилил болты...',
      progress,
    };
  }

  // Shot 5 (15.6–20.8s): Waking up inside Main Hall — Денчик emerges from steam with subtle ember eyes
  if (t < 20.8) {
    const k = (t - 15.6) / 5.2;
    const ease = k * k * (3 - 2 * k);
    const hall = map.cellToWorld(14.5, 13.0);
    denisRoot.position.set(hall.x, 0, hall.z + ease * 3.1);
    denisRoot.rotation.y = 0;
    denisUpdate(t, ease > 0.2 ? 2.0 : 0, ease > 0.78, ease > 0.6, 0);

    _pos.set(
      hall.x + Math.sin(t * 0.85) * 0.45,
      THREE.MathUtils.lerp(0.65, 1.62, Math.min(1, k * 1.4)),
      hall.z + 8.8 - ease * 3.2,
    );
    _look.set(denisRoot.position.x, THREE.MathUtils.lerp(1.4, 1.92, ease), denisRoot.position.z);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    return {
      shotIndex: 4,
      timecode: '03:17:28 · ГЛАВНЫЙ ЦЕХ',
      caption:
        k < 0.5
          ? 'Денчик: «Очнулся, Саня? Значит, не зря я эту канаву готовил.»'
          : 'Денчик: «Смена ещё не закрыта. Попробуешь сбежать — найду.»',
      progress,
    };
  }

  // Shot 6 (20.8–24.0s): Smooth hand-off into Sanya's first-person POV facing North inside South Lobby
  const k = (t - 20.8) / (CUTSCENE_DURATION - 20.8);
  const ease = k * k * (3 - 2 * k);
  const approach = map.cellToWorld(14.5, 27.6);
  _pos.set(
    approach.x,
    THREE.MathUtils.lerp(2.15, 1.72, ease),
    THREE.MathUtils.lerp(approach.z, map.spawnZ, ease),
  );
  _look.set(map.spawnX, 1.7, map.spawnZ - 11.0);
  camera.position.copy(_pos);
  camera.lookAt(_look);
  denisRoot.position.set(map.denisSpawnX, 0, map.denisSpawnZ);
  denisRoot.rotation.y = 0;
  denisUpdate(t, 0.8, false, false, 0);
  return {
    shotIndex: 5,
    timecode: '03:17:35 · СМЕНА НАЧАЛАСЬ',
    caption: 'Свет вырублен, выход заблокирован. Найди три предохранителя и запусти подстанцию на севере.',
    progress,
  };
}

/**
 * Mid-Chapter 1 Monster Mutation sequence (after 2nd fuse)!
 */
export function evaluateTransformCutscene(
  t: number,
  map: FactoryMapData,
  camera: THREE.PerspectiveCamera,
  denisRoot: THREE.Group,
  denisUpdate: (time: number, speed: number, chasing: boolean, enraged: boolean, lunge: number) => void,
  denisSetTransform: (amt: number) => void,
): CutsceneFrame {
  const progress = Math.min(1, Math.max(0, t / TRANSFORM_DURATION));
  const hall = map.cellToWorld(14.5, 15.8);
  denisRoot.position.set(hall.x, 0, hall.z);
  denisRoot.rotation.y = 0;

  const mut = Math.min(1, Math.max(0, (t - 0.7) / 3.4));
  denisSetTransform(mut * mut * (3 - 2 * mut));
  denisUpdate(t * 2.2, 0, true, true, mut > 0.7 ? 0.65 : 0);

  const shake = mut * 0.14;
  _pos.set(
    hall.x + Math.sin(t * 1.1) * 1.0 + (Math.random() - 0.5) * shake,
    1.55 + mut * 0.45 + (Math.random() - 0.5) * shake,
    hall.z + 6.4 - mut * 1.3,
  );
  _look.set(hall.x, 1.7 + mut * 0.95, hall.z);
  camera.position.copy(_pos);
  camera.lookAt(_look);

  return {
    shotIndex: 0,
    timecode: 'АВАРИЯ · ВЫБРОС ТОКА',
    caption:
      t < 2.2
        ? 'Свет погас. Реакторная дрянь в крови Дениса вскипела...'
        : 'Его выворачивает наизнанку. Беги.',
    progress,
  };
}
