import * as THREE from 'three';
import type { CutsceneFrame } from './types';
import type { FactoryMapData } from './factoryMap';

export const CUTSCENE_DURATION = 28.4;
export const TRANSFORM_DURATION = 5.4;

const _pos = new THREE.Vector3();
const _look = new THREE.Vector3();

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

/**
 * Chapter 1 Story-Driven Intro Cutscene:
 * Street outside Plant №13 -> past guardhouse & broken barrier -> entering South Lobby ->
 * collapsing maintenance trench (канава) -> stunned wake-up, push-up, standing, climbing out
 * via the north pit ladder -> glimpsing Денчик -> seamless hand-off to gameplay POV.
 */
export function evaluateIntroCutscene(
  t: number,
  map: FactoryMapData,
  camera: THREE.PerspectiveCamera,
  denisRoot: THREE.Group,
  denisUpdate: (time: number, speed: number, chasing: boolean, enraged: boolean, lunge: number) => void,
  denisSetTransform: (amt: number) => void,
  setTrenchBreak?: (amt: number) => void,
  introVoiceStage: 0 | 1 | 2 = 0,
): CutsceneFrame {
  const progress = Math.min(1, Math.max(0, t / CUTSCENE_DURATION));
  denisSetTransform(0);

  // Shot 1 (0–4.4s): Wet night street outside «ЗАВОД №13» arch portal under sodium lamp
  if (t < 4.4) {
    setTrenchBreak?.(0);
    const ease = smooth(t / 4.4);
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
      fade: t < 0.45 ? 1 - smooth(t / 0.45) : 0,
    };
  }

  // Shot 2 (4.4–8.6s): Passing the lit empty guardhouse booth & bent barrier boom arm
  if (t < 8.6) {
    setTrenchBreak?.(0);
    const ease = smooth((t - 4.4) / 4.2);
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
    const ease = smooth(k);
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

  // Shot 4 (12.4–14.3s): Grate violently SNAPS OPEN & Sanya plunges under REAL gravity into the y=-2.65m concrete pit!
  if (t < 14.3) {
    const dtFall = t - 12.4;
    const snapAmt = Math.min(1, 0.24 + (dtFall / 0.28) * 0.76);
    setTrenchBreak?.(snapAmt);

    // Real parabolic gravity drop: hits concrete floor (y=-2.65m, eye=-2.16m) at t≈0.65s!
    const fallDuration = 0.65;
    let camY: number;
    let impactShake = 0;
    let rollZ: number;
    let fade = 0;

    if (dtFall < fallDuration) {
      camY = 1.54 - 0.5 * 17.5 * dtFall * dtFall;
      rollZ = (dtFall / fallDuration) * 0.26 + Math.sin(dtFall * 22) * 0.04;
    } else {
      const dtHit = dtFall - fallDuration;
      const bounce = Math.abs(Math.sin(dtHit * 15)) * Math.exp(-dtHit * 6.5) * 0.34;
      camY = -2.16 + bounce;
      impactShake = Math.exp(-dtHit * 6.0) * 0.16;
      // Head flops onto his right side on the concrete floor
      rollZ = THREE.MathUtils.lerp(0.26, 0.62, smooth(dtHit / 0.42));
      // Brief stunned blackout flash right after hitting concrete, opening slowly as he wakes
      if (dtHit < 0.22) {
        fade = smooth(dtHit / 0.08) * 0.78;
      } else {
        fade = 0.78 * (1 - smooth((dtHit - 0.22) / 0.65));
      }
    }

    const sx = impactShake > 0.005 ? Math.sin(dtFall * 91.3) * impactShake * 0.5 : 0;
    const sz = impactShake > 0.005 ? Math.cos(dtFall * 73.7) * impactShake * 0.5 : 0;
    const zEase = smooth(dtFall / 1.1);
    _pos.set(
      trench.x + sx,
      camY,
      THREE.MathUtils.lerp(trench.z + 0.18, trench.z + 0.34, zEase) + sz,
    );

    // Looks down while plunging, snaps slightly upward at the shattered grate on impact, then slumps sideways
    const lookUpK = smooth((dtFall - 0.48) / 0.55);
    const slumpK = smooth((dtFall - 1.1) / 0.8);
    const lookX = trench.x + THREE.MathUtils.lerp(Math.sin(dtFall * 7) * 0.25 * (1 - lookUpK), 0.7, slumpK);
    const lookY = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(-2.5, 2.8, lookUpK),
      -0.8,
      slumpK,
    );
    _look.set(lookX, lookY, trench.z - 0.55);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.rotateZ(rollZ);

    return {
      shotIndex: 3,
      timecode: '03:17:21 · ОБВАЛ',
      caption:
        dtFall < fallDuration
          ? 'Решётка ломается пополам — падение в смотровую канаву!'
          : 'Глухой удар о бетонное дно. В ушах звенит...',
      progress,
      fade,
    };
  }

  // Shot 5 (14.3–21.4s): Grounded continuous physical recovery — wake up, push onto hands/knees,
  // stand inside the pit, climb the rusted north steel ladder rung-by-rung, vault over the rim & stand upright!
  if (t < 21.4) {
    setTrenchBreak?.(1.0);
    const r = t - 14.3; // 0 .. 7.1s

    let camX = trench.x;
    let camY = -2.16;
    let camZ = trench.z + 0.34;
    let lookX = trench.x;
    let lookY = -0.8;
    let lookZ = trench.z - 1.16;
    let rollZ = 0.62;
    let fade = 0;
    let caption = 'Саня с трудом приходит в себя и опирается руками о мокрый бетон...';

    if (r < 1.35) {
      // 0..1.35s: Lying stunned on the wet pit floor, blinking groggily & spotting the ladder
      const k = r / 1.35;
      const e = smooth(k);
      const grogShake = Math.sin(k * Math.PI * 2) * 0.24 * (1 - k * 0.35);
      // Heavy dazed eyelid blink
      if (k > 0.2 && k < 0.52) {
        fade = Math.sin(((k - 0.2) / 0.32) * Math.PI) * 0.52;
      }
      camX = trench.x + Math.sin(k * Math.PI) * 0.08;
      camY = THREE.MathUtils.lerp(-2.16, -2.02, e) + Math.sin(r * 2.4) * 0.018;
      camZ = THREE.MathUtils.lerp(trench.z + 0.34, trench.z + 0.28, e);
      lookX = trench.x + THREE.MathUtils.lerp(0.7, 0.0, e) + grogShake;
      lookY = THREE.MathUtils.lerp(-0.8, -0.55, e) - Math.sin(k * Math.PI) * 0.22;
      lookZ = trench.z - 1.16;
      rollZ = THREE.MathUtils.lerp(0.62, 0.28, e) + Math.sin(r * 3.1) * 0.03;
    } else if (r < 2.65) {
      // 1.35..2.65s: Pushing up onto hands & knees (slight weight-shift dip before rising!)
      const k = (r - 1.35) / 1.3;
      const e = smooth(k);
      const pushDip = -Math.sin(Math.min(1, k / 0.38) * Math.PI) * 0.11;
      const effortTremor = Math.sin(r * 24) * 0.008 * Math.sin(k * Math.PI);
      const swayX = Math.sin(k * Math.PI) * 0.12;
      camX = trench.x + swayX + effortTremor;
      camY = THREE.MathUtils.lerp(-2.02, -1.4, e) + pushDip;
      camZ = THREE.MathUtils.lerp(trench.z + 0.28, trench.z + 0.06, e);
      // Looks down at hands pushing off concrete, then up toward the lower rungs
      const lookDip = -Math.sin(k * Math.PI) * 1.1;
      lookX = trench.x + swayX * 0.6;
      lookY = THREE.MathUtils.lerp(-0.55, -0.82, e) + lookDip;
      lookZ = trench.z - 1.18;
      rollZ = THREE.MathUtils.lerp(0.28, 0.09, e) - Math.sin(k * Math.PI) * 0.09;
    } else if (r < 3.85) {
      // 2.65..3.85s: Heaving up onto his feet inside the pit & stepping toward the ladder
      const k = (r - 2.65) / 1.2;
      const e = smooth(k);
      const overshoot = Math.sin(k * Math.PI) * 0.045;
      const swayX = -Math.sin(k * Math.PI) * 0.09;
      camX = trench.x + swayX;
      camY = THREE.MathUtils.lerp(-1.4, -0.92, e) + overshoot;
      camZ = THREE.MathUtils.lerp(trench.z + 0.06, trench.z - 0.56, e);
      lookX = trench.x;
      lookY = THREE.MathUtils.lerp(-0.82, -0.15, e);
      lookZ = trench.z - 1.2;
      rollZ = THREE.MathUtils.lerp(0.09, 0.02, e) + Math.sin(k * Math.PI) * 0.04;
      caption = 'Кто-то нарочно подпилил болты... Надо выбираться по лестнице.';
    } else if (r < 5.6) {
      // 3.85..5.6s: Climbing the rusted steel ladder on the north wall (4 distinct rung surges!)
      const k = (r - 3.85) / 1.75;
      const rungs = 4;
      const rungPhase = k * rungs;
      const rungIdx = Math.floor(rungPhase);
      const rungFrac = rungPhase - rungIdx;
      const steppedK = Math.min(1, (rungIdx + smooth(Math.min(1, rungFrac * 1.25))) / rungs);
      const climbBob = Math.sin(rungFrac * Math.PI) * 0.055;
      const handSway = Math.sin(rungPhase * Math.PI) * 0.075;

      camX = trench.x + handSway;
      camY = THREE.MathUtils.lerp(-0.92, 1.06, steppedK) + climbBob;
      camZ = THREE.MathUtils.lerp(trench.z - 0.56, trench.z - 0.64, smooth(k));
      // Looks slightly upward at upper rungs, then levels out above the floor rim
      const pitchTarget = THREE.MathUtils.lerp(0.62, 0.15, smooth((k - 0.45) / 0.55));
      lookX = trench.x + handSway * 0.5;
      lookY = camY + Math.sin(pitchTarget) * 1.6;
      lookZ = trench.z - 2.6;
      rollZ = -Math.sin(rungPhase * Math.PI) * 0.038;
      caption = 'Кто-то нарочно подпилил болты... Надо выбираться по лестнице.';
    } else {
      // 5.6..7.1s: Vaulting over the hazard curb, crouching briefly, then straightening to full height (1.72m)!
      const k = (r - 5.6) / 1.5;
      const e = smooth(k);
      // Natural vault arc over rim: lift -> dip over knees -> push straight up to PLAYER_EYE_STAND (1.72)
      let standY: number;
      if (k < 0.42) {
        const vk = k / 0.42;
        standY = THREE.MathUtils.lerp(1.06, 1.22, Math.sin(vk * Math.PI * 0.5)) - Math.pow(vk, 2) * 0.18;
      } else {
        const uk = smooth((k - 0.42) / 0.58);
        standY = THREE.MathUtils.lerp(1.04, 1.72, uk);
      }
      const dizzySway = Math.sin(k * Math.PI * 1.5) * 0.06 * (1 - k);
      camX = trench.x + dizzySway;
      camY = standY;
      camZ = THREE.MathUtils.lerp(trench.z - 0.64, trench.z - 2.55, e);
      // Briefly glances back down at the broken hole as he crosses the edge, then looks straight into the plant
      const glanceDown = -Math.sin(Math.min(1, k / 0.65) * Math.PI) * 0.72;
      lookX = trench.x + dizzySway * 0.4;
      lookY = THREE.MathUtils.lerp(1.3, 1.72, e) + glanceDown;
      lookZ = trench.z - 12.5;
      rollZ = Math.sin(k * Math.PI * 2) * 0.035 * (1 - k);
      caption = 'Выбрался. Но дверь за спиной заблокирована — из цеха тянет сыростью и паром...';
    }

    // Soft cinema dip right at the end of Shot 5 so the cut to Main Hall feels smooth
    if (r > 6.72) {
      fade = Math.max(fade, smooth((r - 6.72) / 0.38));
    }

    _pos.set(camX, camY, camZ);
    _look.set(lookX, lookY, lookZ);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.rotateZ(rollZ);
    return {
      shotIndex: 4,
      timecode: '03:17:24 · КАНАВА',
      caption,
      progress,
      fade,
    };
  }

  // Shot 6 (21.4–25.8s): Inside Main Hall — Денчик emerges from steam with subtle ember eyes
  if (t < 25.8) {
    const k = (t - 21.4) / 4.4;
    const ease = smooth(k);
    const hall = map.cellToWorld(14.5, 13.0);
    denisRoot.position.set(hall.x, 0, hall.z + ease * 3.1);
    denisRoot.rotation.y = 0;
    denisUpdate(t, ease > 0.2 ? 2.0 : 0, ease > 0.78, ease > 0.6, 0);

    _pos.set(
      hall.x + Math.sin(t * 0.85) * 0.42,
      THREE.MathUtils.lerp(0.85, 1.62, Math.min(1, k * 1.4)),
      hall.z + 8.8 - ease * 3.1,
    );
    _look.set(denisRoot.position.x, THREE.MathUtils.lerp(1.42, 1.92, ease), denisRoot.position.z);
    camera.position.copy(_pos);
    camera.lookAt(_look);

    let fade = 0;
    if (k < 0.08) fade = 1 - smooth(k / 0.08);
    else if (k > 0.92) fade = smooth((k - 0.92) / 0.08);

    const showSecondIntro = introVoiceStage === 2 || (introVoiceStage === 0 && k >= 0.52);
    return {
      shotIndex: 5,
      timecode: '03:17:30 · ГЛАВНЫЙ ЦЕХ',
      caption: showSecondIntro
        ? 'Денчик: «Смена ещё не закрыта. Попробуешь сбежать — найду.»'
        : 'Денчик: «Очнулся, Саня? Значит, не зря я эту канаву готовил.»',
      progress,
      fade,
    };
  }

  // Shot 7 (25.8–28.4s): Seamless steady walk straight into Sanya's exact gameplay spawn POV
  const k = (t - 25.8) / (CUTSCENE_DURATION - 25.8);
  const ease = smooth(k);
  const startZ = trench.z - 2.55; // exact spot where Sanya finished climbing out of the pit!
  _pos.set(
    map.spawnX,
    1.72 + Math.sin(k * Math.PI * 3) * 0.025 * (1 - k),
    THREE.MathUtils.lerp(startZ, map.spawnZ, ease),
  );
  _look.set(map.spawnX, 1.72, map.spawnZ - 11.0);
  camera.position.copy(_pos);
  camera.lookAt(_look);
  denisRoot.position.set(map.denisSpawnX, 0, map.denisSpawnZ);
  denisRoot.rotation.y = 0;
  denisUpdate(t, 0.8, false, false, 0);
  return {
    shotIndex: 6,
    timecode: '03:17:35 · СМЕНА НАЧАЛАСЬ',
    caption:
      introVoiceStage === 2
        ? 'Денчик: «Смена ещё не закрыта. Попробуешь сбежать — найду.»'
        : introVoiceStage === 1
        ? 'Денчик: «Очнулся, Саня? Значит, не зря я эту канаву готовил.»'
        : 'Свет вырублен, выход заблокирован. Найди три предохранителя и запусти подстанцию на севере.',
    progress,
    fade: k < 0.14 ? 1 - smooth(k / 0.14) : 0,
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
