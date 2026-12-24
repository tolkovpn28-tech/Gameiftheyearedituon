import * as THREE from 'three';
import type { CutsceneFrame } from './types';
import { CHASE_SHIFT, type FactoryMapData } from './factoryMap';

export const CUTSCENE_DURATION = 25.0;
export const TRANSFORM_DURATION = 5.4;

const _pos = new THREE.Vector3();
const _look = new THREE.Vector3();

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

/**
 * Chapter 1 Story-Driven Intro Cutscene:
 * Wet street under «ЗАВОД №13» -> past «КПП · КОНТРОЛЬ» & broken barrier into front lobby ->
 * rusted steel grate collapses underfoot -> plunges straight down into Главный цех ->
 * wakes up beneath the blown-open overhead hatch -> confronts Денчик emerging from furnace steam ->
 * seamless hand-off to gameplay POV at the south bay of Главный цех.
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

  const trench = map.cellToWorld(14.5, 30.8);
  const dropSpot = map.cellToWorld(14.5, 20.6);
  const hallDenisStart = map.cellToWorld(14.5, 13.0);

  // Shot 1 (0–4.0s): Wet night street outside «ЗАВОД №13» arch portal
  if (t < 4.0) {
    setTrenchBreak?.(0);
    const ease = smooth(t / 4.0);
    _pos.set(
      map.gate.x + 1.6 - ease * 1.2,
      2.25 - ease * 0.42 + Math.sin(t * 2.2) * 0.03,
      map.gate.z + 28.5 - ease * 8.4,
    );
    _look.set(map.gate.x, 4.6 - ease * 1.1, map.gate.z + 11.5);
    camera.position.copy(_pos);
    camera.lookAt(_look);

    denisRoot.position.set(hallDenisStart.x, 0, hallDenisStart.z);
    denisRoot.rotation.y = 0;
    denisUpdate(t, 0, false, false, 0);
    return {
      shotIndex: 0,
      timecode: '24.10.2007 · 03:17 · УЛИЦА',
      caption: 'Саня приехал к парадной на ночной контроль. Вокруг ни души — только гудит натриевый фонарь.',
      progress,
      fade: t < 0.45 ? 1 - smooth(t / 0.45) : 0,
    };
  }

  // Shot 2 (4.0–7.6s): Passing «КПП · КОНТРОЛЬ» booth & broken barrier toward front lobby
  if (t < 7.6) {
    setTrenchBreak?.(0);
    const ease = smooth((t - 4.0) / 3.6);
    _pos.set(
      THREE.MathUtils.lerp(map.gate.x - 1.1, map.gate.x + 0.25, ease),
      1.72 + Math.sin(t * 5.0) * 0.035,
      THREE.MathUtils.lerp(map.gate.z + 14.8, map.gate.z + 2.4, ease),
    );
    _look.set(
      THREE.MathUtils.lerp(map.gate.x - 5.4, map.gate.x, ease),
      THREE.MathUtils.lerp(2.15, 2.0, ease),
      THREE.MathUtils.lerp(map.gate.z + 5.2, map.gate.z - 2.0, ease),
    );
    camera.position.copy(_pos);
    camera.lookAt(_look);
    return {
      shotIndex: 1,
      timecode: '03:17:08 · КПП · КОНТРОЛЬ',
      caption: 'Контрольный пункт пустой, шлагбаум выломан. Вход в парадную открыт — пора проверить цех.',
      progress,
    };
  }

  // Shot 3 (7.6–10.8s): Stepping into the front lobby onto the steel grate that strains & buckles!
  if (t < 10.8) {
    const k = (t - 7.6) / 3.2;
    const ease = smooth(k);
    // Solid intact grate until t=9.6s, then violently flexes & shudders under boots
    const strain = t < 9.6 ? 0 : Math.min(1, (t - 9.6) / 1.2);
    const shudder = strain > 0 ? Math.sin(t * 56) * 0.038 * strain : 0;
    setTrenchBreak?.(strain * 0.24 + Math.abs(shudder) * 0.35);

    _pos.set(
      trench.x + Math.sin(t * 4.5) * 0.035 + shudder * 0.75,
      1.68 + Math.sin(t * 5.6) * 0.024 - strain * 0.14,
      THREE.MathUtils.lerp(map.gate.z - 1.1, trench.z + 0.16, ease),
    );
    const gazeDown = Math.max(0, (k - 0.38) / 0.62);
    const lookY = THREE.MathUtils.lerp(1.82, 0.02, gazeDown);
    const lookZ = THREE.MathUtils.lerp(trench.z - 11.0, trench.z - 0.15, gazeDown);
    _look.set(trench.x, lookY, lookZ);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    return {
      shotIndex: 2,
      timecode: '03:17:15 · ПАРАДНАЯ',
      caption:
        strain < 0.05
          ? 'В парадной глухо тянет гарью и сыростью. Под ногами металлический настил...'
          : 'Решётка резко прогибается — болты лопаются с треском!',
      progress,
    };
  }

  // Shot 4 (10.8–13.4s): Grate SNAPS OPEN — Sanya plunges straight through the floor into Главный цех below!
  if (t < 13.4) {
    const dtFall = t - 10.8;
    const snapAmt = Math.min(1, 0.24 + (dtFall / 0.25) * 0.76);
    setTrenchBreak?.(snapAmt);

    if (dtFall < 1.15) {
      // Plunging downward inside the dark lobby shaft
      const camY = 1.54 - 0.5 * 19.5 * dtFall * dtFall;
      const rollZ = dtFall * 0.42 + Math.sin(dtFall * 20) * 0.06;
      const fade = dtFall > 0.58 ? smooth((dtFall - 0.58) / 0.42) : 0;

      _pos.set(
        trench.x + Math.sin(dtFall * 13) * 0.12,
        Math.max(-2.35, camY),
        trench.z + 0.16 + dtFall * 0.14,
      );
      _look.set(
        trench.x + Math.sin(dtFall * 8) * 0.35,
        THREE.MathUtils.lerp(-2.5, 4.5, smooth((dtFall - 0.22) / 0.65)),
        trench.z - 0.4,
      );
      camera.position.copy(_pos);
      camera.lookAt(_look);
      camera.rotateZ(rollZ);

      return {
        shotIndex: 3,
        timecode: '03:17:19 · ОБВАЛ',
        caption: 'Пол проваливается — падение прямо в Главный цех!',
        progress,
        fade,
      };
    }

    // Impact & stunned rebound on the wet concrete floor of Главный цех beneath the broken ceiling hatch!
    const dtHit = dtFall - 1.15;
    const bounce = Math.abs(Math.sin(dtHit * 14)) * Math.exp(-dtHit * 6.0) * 0.28;
    const shake = Math.exp(-dtHit * 5.2) * 0.18;
    const fade = dtHit < 0.22 ? 1.0 - smooth(dtHit / 0.22) * 0.3 : 0.7 * (1 - smooth((dtHit - 0.22) / 0.9));

    _pos.set(
      dropSpot.x + Math.sin(dtHit * 87.3) * shake * 0.5,
      0.34 + bounce,
      dropSpot.z + 0.35 + Math.cos(dtHit * 71.9) * shake * 0.5,
    );
    _look.set(dropSpot.x + 0.45, 7.2, dropSpot.z - 0.25);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.rotateZ(THREE.MathUtils.lerp(0.68, 0.46, smooth(dtHit / 0.9)));

    return {
      shotIndex: 3,
      timecode: '03:17:21 · ГЛАВНЫЙ ЦЕХ',
      caption: 'Глухой удар о бетонный пол. В ушах звенит, сверху сыплется ржавчина...',
      progress,
      fade,
    };
  }

  // Shot 5 (13.4–17.2s): Waking up on the Main Hall floor beneath the blown-open hatch, pushing up & standing!
  if (t < 17.2) {
    setTrenchBreak?.(1.0);
    const r = t - 13.4; // 0 .. 3.8s

    let camX = dropSpot.x;
    let camY = 0.34;
    let camZ = dropSpot.z + 0.35;
    let lookX = dropSpot.x;
    let lookY = 7.2;
    let lookZ = dropSpot.z - 0.4;
    let rollZ = 0.46;
    let fade = 0;

    if (r < 1.5) {
      // Stunned blink looking straight UP at the shattered overhead steel hatch he fell through
      const k = r / 1.5;
      const e = smooth(k);
      if (k > 0.25 && k < 0.58) {
        fade = Math.sin(((k - 0.25) / 0.33) * Math.PI) * 0.48;
      }
      camX = dropSpot.x + Math.sin(k * Math.PI) * 0.08;
      camY = THREE.MathUtils.lerp(0.34, 0.52, e);
      camZ = THREE.MathUtils.lerp(dropSpot.z + 0.35, dropSpot.z + 0.42, e);
      lookX = dropSpot.x + Math.sin(k * Math.PI * 1.4) * 0.45;
      lookY = THREE.MathUtils.lerp(8.8, 3.2, smooth(Math.max(0, (k - 0.35) / 0.65)));
      lookZ = THREE.MathUtils.lerp(dropSpot.z - 0.2, dropSpot.z - 8.5, smooth(Math.max(0, (k - 0.35) / 0.65)));
      rollZ = THREE.MathUtils.lerp(0.46, 0.2, e);
    } else {
      // Pushing off wet concrete onto his feet facing North into Главный цех
      const k = (r - 1.5) / 2.3;
      const e = smooth(k);
      const pushDip = -Math.sin(Math.min(1, k / 0.35) * Math.PI) * 0.14;
      const sway = Math.sin(k * Math.PI * 1.5) * 0.08 * (1 - k);
      camX = dropSpot.x + sway;
      camY = THREE.MathUtils.lerp(0.52, 1.72, e) + pushDip;
      camZ = THREE.MathUtils.lerp(dropSpot.z + 0.42, dropSpot.z + 1.15, e);
      lookX = dropSpot.x + sway * 0.5;
      lookY = THREE.MathUtils.lerp(1.4, 1.82, e) - Math.sin(Math.min(1, k / 0.55) * Math.PI) * 0.55;
      lookZ = hallDenisStart.z + 8.0;
      rollZ = THREE.MathUtils.lerp(0.2, 0.0, e) + Math.sin(k * Math.PI * 2) * 0.04 * (1 - k);
    }

    _pos.set(camX, camY, camZ);
    _look.set(lookX, lookY, lookZ);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.rotateZ(rollZ);

    denisRoot.position.set(hallDenisStart.x, 0, hallDenisStart.z);
    denisRoot.rotation.y = 0;
    denisUpdate(t, 0, false, false, 0);

    return {
      shotIndex: 4,
      timecode: '03:17:24 · ГЛАВНЫЙ ЦЕХ',
      caption:
        r < 1.8
          ? 'Наверху зияет пролом в парадную. Обратно уже не залезть...'
          : 'Саня с трудом поднимается. Из пара между домнами кто-то выходит.',
      progress,
      fade,
    };
  }

  // Shot 6 (17.2–22.6s): Денчик emerges from blast-furnace steam right in front of Sanya!
  if (t < 22.6) {
    setTrenchBreak?.(1.0);
    const k = (t - 17.2) / 5.4;
    const ease = smooth(k);
    // Denis stalks out from behind the twin furnaces up to the drainage grate (clear of the conveyor belt!)
    denisRoot.position.set(hallDenisStart.x, 0, THREE.MathUtils.lerp(hallDenisStart.z, map.cellToWorld(14.5, 16.5).z, ease));
    denisRoot.rotation.y = 0;
    denisUpdate(t, ease > 0.12 && ease < 0.88 ? 2.1 : 0, ease > 0.72, ease > 0.52, 0);

    // Subtle backing-up dread in the south bay of Главный цех
    _pos.set(
      dropSpot.x + Math.sin(t * 1.1) * 0.34,
      1.66 + Math.sin(t * 2.4) * 0.03,
      THREE.MathUtils.lerp(dropSpot.z + 1.15, map.spawnZ - 0.8, ease),
    );
    _look.set(denisRoot.position.x, THREE.MathUtils.lerp(1.55, 1.92, ease), denisRoot.position.z);
    camera.position.copy(_pos);
    camera.lookAt(_look);

    const showSecondIntro = introVoiceStage === 2 || (introVoiceStage === 0 && k >= 0.52);
    return {
      shotIndex: 5,
      timecode: '03:17:28 · ДЕНЧИК',
      caption: showSecondIntro
        ? 'Денчик: «Смена ещё не закрыта. Попробуешь сбежать — найду.»'
        : 'Денчик: «Очнулся, Саня? Значит, не зря я этот настил подпилил.»',
      progress,
    };
  }

  // Shot 7 (22.6–25.0s): Seamless hand-off straight into Sanya's exact gameplay spawn POV in Главный цех
  setTrenchBreak?.(1.0);
  const k = (t - 22.6) / (CUTSCENE_DURATION - 22.6);
  const ease = smooth(k);
  _pos.set(
    map.spawnX,
    1.72 + Math.sin(k * Math.PI * 2) * 0.02 * (1 - k),
    THREE.MathUtils.lerp(map.spawnZ - 0.8, map.spawnZ, ease),
  );
  _look.set(map.spawnX, 1.72, map.denisSpawnZ);
  camera.position.copy(_pos);
  camera.lookAt(_look);

  // Denis retreats smoothly into the shadowed north bay of Главный цех (ready to start patrol!)
  denisRoot.position.set(
    map.denisSpawnX,
    0,
    THREE.MathUtils.lerp(map.cellToWorld(14.5, 16.5).z, map.denisSpawnZ, ease),
  );
  denisRoot.rotation.y = Math.PI;
  denisUpdate(t, 1.4, false, false, 0);

  return {
    shotIndex: 6,
    timecode: '03:17:33 · СМЕНА НАЧАЛАСЬ',
    caption:
      introVoiceStage === 2
        ? 'Денчик: «Смена ещё не закрыта. Попробуешь сбежать — найду.»'
        : 'Свет вырублен, выход заперт. Найди 6 предохранителей и вруби Подстанцию на севере!',
    progress,
    fade: k > 0.78 ? smooth((k - 0.78) / 0.22) * 0.12 : 0,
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

export const BOSS_KILL_DURATION = 6.4;
export const DESCENT_DURATION = 5.4;

/**
 * Multi-shot execution cutscene inside HV Electro-Press «ЭП-13 · 400 Т»:
 * Shot 0 (0.00–2.10s): Low establishing shot showing backlit «ЭП-13 · 400 Т» sign, twin pistons & Denis locked in plasma cage.
 * Shot 1 (2.10–4.35s): Tight low-angle straight between front columns — serrated ram slams down & obliterates Denis in blood spray!
 * Shot 2 (4.35–6.40s): Pull-back & pan sweeping past the bloody aftermath to the newly unlocked crimson-lit Shaft −2 blast door.
 */
export function evaluateBossKillCutscene(
  t: number,
  map: FactoryMapData,
  camera: THREE.PerspectiveCamera,
  denisRoot: THREE.Group,
  denisUpdate: (time: number, speed: number, chasing: boolean, enraged: boolean, lunge: number) => void,
): { frame: CutsceneFrame; ramY: number; arcVisible: boolean; lightIntensity: number; impactNow: boolean } {
  const progress = Math.min(1, Math.max(0, t / BOSS_KILL_DURATION));
  const px = map.press.x;
  const pz = map.press.z;

  // Deterministic harmonic micro-shake (smooth, never jagged random jitter!)
  const harmonic = (amp: number, freq = 23) =>
    amp * (Math.sin(t * freq) * 0.65 + Math.sin(t * freq * 1.73 + 1.1) * 0.35);

  if (t < 2.10) {
    const k = t / 2.10;
    const ease = smooth(k);
    // Low establishing hero framing showing the backlit «ЭП-13 · 400 Т» header + trapped Denis
    _pos.set(
      THREE.MathUtils.lerp(px - 4.4, px - 2.9, ease) + harmonic(0.04, 31),
      THREE.MathUtils.lerp(1.55, 1.85, ease) + harmonic(0.03, 27),
      THREE.MathUtils.lerp(pz + 7.2, pz + 6.3, ease),
    );
    _look.set(px, THREE.MathUtils.lerp(3.15, 2.25, ease) + Math.sin(t * 2.4) * 0.08, pz);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.fov = THREE.MathUtils.lerp(68, 56, ease);
    camera.updateProjectionMatrix();

    // Denis convulses violently inside the crackling plasma cage
    const convX = Math.sin(t * 42) * 0.12;
    const convZ = Math.cos(t * 47) * 0.12;
    denisRoot.position.set(px + convX, 0, pz + convZ);
    denisRoot.rotation.y = Math.atan2(_pos.x - px, _pos.z - pz);
    denisUpdate(t * 3.2, 0, true, true, 1.0);

    return {
      frame: {
        shotIndex: 0,
        timecode: 'ЭП-13 · 400 Т · 40 кВ',
        caption: 'Ловушка захлопнулась! Денис заперт в плазменной дуге ЭП-13!',
        progress,
      },
      ramY: 4.65 - Math.sin(k * Math.PI * 0.5) * 0.18,
      arcVisible: Math.sin(t * 58) > -0.45,
      lightIntensity: 20 + Math.sin(t * 48) * 10,
      impactNow: false,
    };
  }

  if (t < 4.35) {
    const k = (t - 2.10) / 2.25;
    // Rapid brutal gravity slam spanning 0..0.34s -> EXACT anvil crush at t=2.44s
    const slamK = Math.min(1, k / 0.15);
    const ramY = THREE.MathUtils.lerp(4.47, 0.84, slamK * slamK * slamK * slamK);
    const impactAge = Math.max(0, t - 2.44);
    const impactShake = slamK >= 1 && impactAge < 0.9 ? (1 - impactAge / 0.9) * 0.34 : 0.012;
    const ease = smooth(k);

    // Tight dramatic south-aisle framing straight between front columns (zero pillar occlusion!)
    _pos.set(
      px - THREE.MathUtils.lerp(0.95, 2.25, ease) + harmonic(impactShake, 43),
      THREE.MathUtils.lerp(1.42, 1.18, ease) + harmonic(impactShake * 0.9, 39),
      pz + THREE.MathUtils.lerp(6.4, 5.1, ease),
    );
    _look.set(px, THREE.MathUtils.lerp(2.45, 0.72, Math.min(1, slamK * 1.15)), pz);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.fov = THREE.MathUtils.lerp(56, 46 + (slamK >= 1 ? 9 * (1 - Math.min(1, impactAge / 0.45)) : 0), 0.38);
    camera.updateProjectionMatrix();

    denisRoot.position.set(px, 0, pz);
    denisRoot.rotation.y = Math.atan2(_pos.x - px, _pos.z - pz);

    return {
      frame: {
        shotIndex: 1,
        timecode: 'ЭП-13 · СМЫКАНИЕ 400 Т',
        caption: slamK < 0.78 ? 'Плита срывается вниз...' : 'Удар 400 тонн. Денис раздавлен насмерть.',
        progress,
      },
      ramY,
      arcVisible: slamK < 0.92 && Math.sin(t * 64) > -0.3,
      lightIntensity: slamK < 0.85 ? 30 : Math.max(3.5, 42 * Math.exp(-impactAge * 3.1)),
      impactNow: slamK >= 0.86,
    };
  }

  // Shot 2 (4.35–6.40s): Pull back & sweep past the blood-drenched anvil revealing the unlocked Shaft −2 blast door!
  const k = (t - 4.35) / (BOSS_KILL_DURATION - 4.35);
  const ease = smooth(k);
  const doorPos = map.descentTarget;
  _pos.set(
    THREE.MathUtils.lerp(px - 1.6, px + 4.8, ease),
    THREE.MathUtils.lerp(1.38, 2.05, ease),
    THREE.MathUtils.lerp(pz + 5.2, pz + 0.6, ease),
  );
  _look.set(
    THREE.MathUtils.lerp(px, doorPos.x, ease),
    THREE.MathUtils.lerp(0.85, 2.15, ease),
    THREE.MathUtils.lerp(pz, doorPos.z, ease),
  );
  camera.position.copy(_pos);
  camera.lookAt(_look);
  camera.fov = THREE.MathUtils.lerp(52, 68, ease);
  camera.updateProjectionMatrix();

  return {
    frame: {
      shotIndex: 2,
      timecode: 'ШАХТА −2 · РАЗБЛОКИРОВАНО',
      caption: 'Денис ликвидирован. В восточной стене открылся шлюз в Шахту −2.',
      progress,
      fade: k > 0.84 ? smooth((k - 0.84) / 0.16) * 0.35 : 0,
    },
    ramY: 0.84,
    arcVisible: false,
    lightIntensity: 2.2,
    impactNow: true,
  };
}

/**
 * Multi-shot ending descent into Шахта −2:
 * Shot 0 (0.00–1.55s): Glance back at the slamming blast door sealing the press hall behind Sanya.
 * Shot 1 (1.55–3.85s): Turn into the crimson abyss shaft and walk deeper with realistic step bob & vertigo FOV.
 * Shot 2 (3.85–5.40s): Slow tilt down into the glowing red pit & smooth fade to black.
 */
export function evaluateDescentCutscene(
  t: number,
  map: FactoryMapData,
  camera: THREE.PerspectiveCamera,
  isSecret = false,
): { frame: CutsceneFrame; flashlightIntensity: number } {
  const progress = Math.min(1, Math.max(0, t / DESCENT_DURATION));
  const zMid = 26.5 * map.cellSize;
  const doorX = (56.2 + CHASE_SHIFT) * map.cellSize;
  const entryX = (57.3 + CHASE_SHIFT) * map.cellSize;
  const abyssX = (60.5 + CHASE_SHIFT) * map.cellSize;

  if (t < 1.55) {
    const k = t / 1.55;
    const ease = smooth(k);
    _pos.set(
      entryX + ease * 0.35,
      1.68 + Math.sin(k * Math.PI * 2) * 0.025,
      zMid + Math.sin(k * Math.PI) * 0.12,
    );
    const yawBack = THREE.MathUtils.lerp(Math.PI, Math.PI * 0.28, smooth(Math.max(0, (k - 0.55) / 0.45)));
    _look.set(
      _pos.x + Math.cos(yawBack) * 6.0,
      THREE.MathUtils.lerp(1.75, 1.45, ease),
      _pos.z + Math.sin(yawBack) * 2.2,
    );
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.fov = isSecret ? 66 : 68;
    camera.updateProjectionMatrix();
    return {
      frame: {
        shotIndex: 0,
        timecode: isSecret ? 'СЕКТОР-0 · ДОСЬЕ В РУКАХ' : 'ШАХТА −2 · ГЕРМОДВЕРЬ',
        caption: isSecret
          ? 'Архивный диск №0 спрятан под курткой. Шлюз захлопывается за спиной.'
          : 'Позади захлопывается шлюз. Пути назад больше нет.',
        progress,
      },
      flashlightIntensity: 115,
    };
  }

  if (t < 3.85) {
    const k = (t - 1.55) / 2.3;
    const ease = smooth(k);
    const stepBob = Math.abs(Math.sin(k * Math.PI * 6)) * 0.055;
    _pos.set(
      THREE.MathUtils.lerp(entryX + 0.35, abyssX - 0.6, ease),
      THREE.MathUtils.lerp(1.68, 1.46, ease) - stepBob,
      zMid + Math.sin(k * Math.PI * 3) * (isSecret ? 0.08 : 0.14),
    );
    _look.set(
      Math.max(doorX + 6, abyssX + 3.2),
      THREE.MathUtils.lerp(1.38, isSecret ? 0.65 : 0.35, ease),
      zMid + Math.sin(k * Math.PI * 2) * 0.18,
    );
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.fov = THREE.MathUtils.lerp(isSecret ? 66 : 68, isSecret ? 74 : 78, ease);
    camera.updateProjectionMatrix();
    return {
      frame: {
        shotIndex: 1,
        timecode: isSecret ? 'СЕКТОР-0 · РАССЕКРЕЧИВАНИЕ' : 'ШАХТА −2 · СПУСК',
        caption: isSecret
          ? 'Спускаться туда, где начался эксперимент «Завод №13»...'
          : 'Саня спускается в холодный красный воздух Шахты −2...',
        progress,
      },
      flashlightIntensity: 115 * (1 - ease * 0.5),
    };
  }

  const k = (t - 3.85) / (DESCENT_DURATION - 3.85);
  const ease = smooth(k);
  _pos.set(
    THREE.MathUtils.lerp(abyssX - 0.6, abyssX + 0.2, ease),
    THREE.MathUtils.lerp(1.46, isSecret ? 1.15 : 0.95, ease),
    zMid,
  );
  _look.set(abyssX + 2.8, THREE.MathUtils.lerp(isSecret ? 0.65 : 0.35, -1.6, ease), zMid);
  camera.position.copy(_pos);
  camera.lookAt(_look);
  camera.fov = THREE.MathUtils.lerp(isSecret ? 74 : 78, isSecret ? 80 : 84, ease);
  camera.updateProjectionMatrix();

  return {
    frame: {
      shotIndex: 2,
      timecode: isSecret ? 'СЕКТОР-0 · ПРАВДА' : 'ШАХТА −2 · ГЛУБИНА',
      caption: isSecret
        ? 'На этот раз мир узнает, что было скрыто под цехами.'
        : 'Смена не окончена. Гул снизу становится всё громче...',
      progress,
      fade: smooth(Math.min(1, k * 1.12)),
    },
    flashlightIntensity: Math.max(0, 56 * (1 - k * 1.2)),
  };
}

export const GATE_ESCAPE_DURATION = 5.6;

/**
 * Animated finale for South Gate Escape ending:
 * Shot 0 (0.00–2.45s): Sprint south out through the open factory gate into the cool pre-dawn yard.
 * Shot 1 (2.45–4.10s): Slow down on the wet road and look back over the shoulder at Завод №13.
 * Shot 2 (4.10–5.60s): Drift back slightly as the dark silhouette fades out.
 */
export function evaluateGateEscapeCutscene(
  t: number,
  map: FactoryMapData,
  camera: THREE.PerspectiveCamera,
): { frame: CutsceneFrame; flashlightIntensity: number } {
  const progress = Math.min(1, Math.max(0, t / GATE_ESCAPE_DURATION));
  const gx = map.gate.x;
  const gz = map.gate.z;

  if (t < 2.45) {
    const k = t / 2.45;
    const ease = smooth(k);
    const bob = Math.abs(Math.sin(k * Math.PI * 8)) * 0.08;
    _pos.set(
      gx + Math.sin(k * Math.PI * 2) * 0.22,
      1.68 + bob,
      THREE.MathUtils.lerp(gz - 2.4, gz + 8.5, ease),
    );
    _look.set(gx + Math.sin(k * Math.PI) * 0.4, 1.55, gz + 20.0);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.fov = THREE.MathUtils.lerp(72, 82, ease);
    camera.updateProjectionMatrix();
    return {
      frame: {
        shotIndex: 0,
        timecode: 'ПРОХОДНАЯ · ВЫХОД',
        caption: 'Ворота открыты! Холодный утренний воздух бьёт в лицо...',
        progress,
      },
      flashlightIntensity: THREE.MathUtils.lerp(120, 45, ease),
    };
  }

  if (t < 4.1) {
    const k = (t - 2.45) / 1.65;
    const ease = smooth(k);
    _pos.set(
      gx + ease * 1.4,
      THREE.MathUtils.lerp(1.68, 1.78, ease),
      THREE.MathUtils.lerp(gz + 8.5, gz + 11.4, ease),
    );
    // Smooth turn back over shoulder toward the factory silhouette
    const lookZ = THREE.MathUtils.lerp(gz + 18, gz - 12, smooth(k));
    const lookY = THREE.MathUtils.lerp(1.55, 5.2, smooth(k));
    _look.set(gx, lookY, lookZ);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.fov = THREE.MathUtils.lerp(82, 64, ease);
    camera.updateProjectionMatrix();
    return {
      frame: {
        shotIndex: 1,
        timecode: 'ЮЖНЫЕ ВОРОТА · СВОБОДА',
        caption: 'Оглянуться в последний раз на молчащий силуэт Завода №13.',
        progress,
      },
      flashlightIntensity: Math.max(0, 45 * (1 - ease)),
    };
  }

  const k = (t - 4.1) / (GATE_ESCAPE_DURATION - 4.1);
  const ease = smooth(k);
  _pos.set(gx + 1.4 + ease * 0.6, 1.78, gz + 11.4 + ease * 3.8);
  _look.set(gx, THREE.MathUtils.lerp(5.2, 6.4, ease), gz - 12);
  camera.position.copy(_pos);
  camera.lookAt(_look);
  camera.fov = THREE.MathUtils.lerp(64, 58, ease);
  camera.updateProjectionMatrix();
  return {
    frame: {
      shotIndex: 2,
      timecode: 'РАССВЕТ · 05:42',
      caption: 'Смена закончилась. Саня выбрался живым.',
      progress,
      fade: smooth(Math.min(1, k * 1.15)),
    },
    flashlightIntensity: 0,
  };
}

export const OVERLOAD_DURATION = 5.6;

/**
 * Animated finale for Press ЭП-13 Overload ending:
 * Shot 0 (0.00–1.90s): Tight dramatic low-angle push on the armed Press ЭП-13 core arcing orange-red.
 * Shot 1 (1.90–4.05s): Camera recoils backward across the press hall under violent arc-pulse tremors.
 * Shot 2 (4.05–5.60s): Blinding amber overload surge collapsing to black.
 */
export function evaluateOverloadCutscene(
  t: number,
  map: FactoryMapData,
  camera: THREE.PerspectiveCamera,
): { frame: CutsceneFrame; flashlightIntensity: number; pulse: number } {
  const progress = Math.min(1, Math.max(0, t / OVERLOAD_DURATION));
  const px = (49.5 + CHASE_SHIFT) * map.cellSize;
  const pz = 27.0 * map.cellSize;
  const shakeAmt = t < 1.9 ? 0.04 + (t / 1.9) * 0.14 : 0.18 + Math.sin(t * 28) * 0.06;
  const sx = Math.sin(t * 47.1) * shakeAmt;
  const sy = Math.cos(t * 53.7) * shakeAmt * 0.7;
  const pulse = 0.5 + 0.5 * Math.sin(t * (t < 2.5 ? 10 : 22));

  if (t < 1.9) {
    const k = t / 1.9;
    const ease = smooth(k);
    _pos.set(
      THREE.MathUtils.lerp(px - 8.2, px - 5.2, ease) + sx,
      THREE.MathUtils.lerp(1.55, 1.32, ease) + sy,
      pz + THREE.MathUtils.lerp(1.8, 0.9, ease),
    );
    _look.set(px, THREE.MathUtils.lerp(2.1, 2.9, ease), pz);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.fov = THREE.MathUtils.lerp(70, 62, ease);
    camera.updateProjectionMatrix();
    return {
      frame: {
        shotIndex: 0,
        timecode: 'ПРЕСС ЭП-13 · ПЕРЕГРУЗКА',
        caption: 'Силовые шины краснеют — контур перегрузки не остановить.',
        progress,
      },
      flashlightIntensity: 90,
      pulse,
    };
  }

  if (t < 4.05) {
    const k = (t - 1.9) / 2.15;
    const ease = smooth(k);
    _pos.set(
      THREE.MathUtils.lerp(px - 5.2, px - 14.5, ease) + sx * 1.4,
      THREE.MathUtils.lerp(1.32, 2.25, ease) + sy * 1.4,
      pz + Math.sin(k * Math.PI) * 1.8,
    );
    _look.set(px, THREE.MathUtils.lerp(2.9, 3.6, ease), pz);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.fov = THREE.MathUtils.lerp(62, 86, ease);
    camera.updateProjectionMatrix();
    return {
      frame: {
        shotIndex: 1,
        timecode: 'КРИТИЧЕСКИЙ СБРОС · ДУГА',
        caption: 'Зал заливает янтарной вспышкой. Пресс уходит в точку невозврата!',
        progress,
      },
      flashlightIntensity: 40 + pulse * 60,
      pulse,
    };
  }

  const k = (t - 4.05) / (OVERLOAD_DURATION - 4.05);
  const ease = smooth(k);
  _pos.set(px - 14.5 - ease * 3.0 + sx * 1.8, 2.25 + sy * 1.8, pz);
  _look.set(px, 3.6, pz);
  camera.position.copy(_pos);
  camera.lookAt(_look);
  camera.fov = THREE.MathUtils.lerp(86, 94, ease);
  camera.updateProjectionMatrix();
  return {
    frame: {
      shotIndex: 2,
      timecode: 'ОБЪЕКТ 13 · ЛИКВИДАЦИЯ',
      caption: 'Завод №13 похоронен вместе со своей тайной.',
      progress,
      fade: smooth(Math.min(1, k * 1.15)),
    },
    flashlightIntensity: 0,
    pulse: 1,
  };
}

