import * as THREE from 'three';
import type { CutsceneFrame } from './types';
import { CHASE_SHIFT, type FactoryMapData } from './factoryMap';
import type { PrologueMapData } from './prologueMap';

export const PROLOGUE_CUTSCENE_DURATION = 12.6;
export const ELEVATOR_DROP_DURATION = 21.0;
export const TRANSFORM_DURATION = 5.4;

const _pos = new THREE.Vector3();
const _look = new THREE.Vector3();

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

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

/**
 * NEW Opening Cutscene (Prologue — 4 wall-safe cinematic shots):
 * Shot 0 (0.0–3.2s): Looking SOUTH inside the vestibule as the outer steel door slams shut behind Sanya (with stove embers & impact jolt at 1.15s).
 * Shot 1 (3.2–6.4s): Sweeping NORTH through the vestibule past «ЛИФТ №13» sign toward Freight Elevator №13.
 * Shot 2 (6.4–9.6s): Clean mid-lobby framing of the armored red power cable running up into the wall-mounted «КП-13» keypad.
 * Shot 3 (9.6–12.6s): Pan past the West «ЭЛЕКТРОЩИТОВАЯ» doorway and settle cleanly onto Sanya's spawn POV.
 */
export function evaluatePrologueOpeningCutscene(
  t: number,
  pmap: PrologueMapData,
  camera: THREE.PerspectiveCamera,
  setOuterDoorClose?: (amt: number) => void,
): CutsceneFrame {
  const progress = Math.min(1, Math.max(0, t / PROLOGUE_CUTSCENE_DURATION));
  const oy = pmap.origin.y;
  const outerDoor = pmap.cellToWorld(11.5, 20.45);
  const stove = pmap.cellToWorld(10.2, 19.3);
  const spawnX = pmap.spawnX;
  const spawnZ = pmap.spawnZ;
  const lobbyCenter = pmap.cellToWorld(11.5, 13.8);
  const elev = pmap.elevatorCenter;
  const elevDoor = pmap.cellToWorld(11.5, 10.45);
  const keypad = pmap.keypad;

  // Physical outer entrance door swings from ajar (0) and slams shut (1) precisely at t=1.15s!
  const doorProgress = t < 0.22 ? 0 : Math.min(1, (t - 0.22) / 0.93);
  setOuterDoorClose?.(doorProgress * doorProgress);

  // Shot 0 (0.0–3.2s): Look SOUTH right at the closing outer steel door & «ВЫХОД ЗАПЕРТ» sign with warm stove embers!
  if (t < 3.2) {
    const k = smooth(t / 3.2);
    // Sharp door-slam impact jolt synced to playDoorSlam() at t=1.15s
    const slamAge = t >= 1.15 ? t - 1.15 : -1;
    const slamJolt = slamAge >= 0 && slamAge < 0.45 ? Math.exp(-slamAge * 9.0) * 0.14 : 0;
    _pos.set(
      THREE.MathUtils.lerp(spawnX + 0.55, spawnX + 0.2, k) + Math.sin(t * 48) * slamJolt * 0.5,
      oy + 1.66 + Math.sin(t * 2.1) * 0.02 + Math.cos(t * 53) * slamJolt * 0.6,
      THREE.MathUtils.lerp(spawnZ - 2.6, spawnZ - 1.6, k),
    );
    _look.set(
      THREE.MathUtils.lerp(stove.x + 0.8, outerDoor.x, k),
      oy + THREE.MathUtils.lerp(1.35, 2.05, k),
      outerDoor.z,
    );
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.rotateZ(Math.sin(t * 1.9) * 0.012 + slamJolt * 0.18);
    camera.fov = THREE.MathUtils.lerp(70, 64, k);
    camera.updateProjectionMatrix();
    return {
      shotIndex: 0,
      timecode: '24.10.2007 · 03:11 · СЛУЖЕБНЫЙ ВХОД',
      caption: 'Саня вошёл через старый служебный вход «Завода №13». Сзади с грохотом захлопывается железная дверь.',
      progress,
      fade: t < 0.55 ? 1 - smooth(t / 0.55) : 0,
    };
  }

  // Shot 1 (3.2–6.4s): Turn NORTH from vestibule toward the towering locked Freight Elevator №13
  if (t < 6.4) {
    const k = smooth((t - 3.2) / 3.2);
    _pos.set(
      THREE.MathUtils.lerp(spawnX - 0.35, lobbyCenter.x - 0.9, k),
      oy + THREE.MathUtils.lerp(1.68, 1.82, k),
      THREE.MathUtils.lerp(pmap.cellToWorld(11.5, 18.0).z, pmap.cellToWorld(11.5, 14.2).z, k),
    );
    _look.set(
      THREE.MathUtils.lerp(lobbyCenter.x, elev.x, k),
      oy + THREE.MathUtils.lerp(2.4, 2.35, k),
      THREE.MathUtils.lerp(lobbyCenter.z - 1.5, elevDoor.z, k),
    );
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.rotateZ(Math.sin(t * 1.7) * 0.008);
    camera.fov = THREE.MathUtils.lerp(72, 68, k);
    camera.updateProjectionMatrix();
    return {
      shotIndex: 1,
      timecode: '03:11:05 · ВЕСТИБЮЛЬ ЛИФТА №13',
      caption: 'Впереди — единственный спуск в Главный цех. Створки грузового лифта №13 намертво заблокированы.',
      progress,
    };
  }

  // Shot 2 (6.4–9.6s): Safe mid-lobby push showing the floor power cable rising straight into «КП-13» keypad (well clear of wall!)
  if (t < 9.6) {
    const k = smooth((t - 6.4) / 3.2);
    const camStart = pmap.cellToWorld(11.2, 13.8);
    const camEnd = pmap.cellToWorld(12.3, 12.1);
    _pos.set(
      THREE.MathUtils.lerp(camStart.x, camEnd.x, k),
      oy + THREE.MathUtils.lerp(1.62, 1.52, k),
      THREE.MathUtils.lerp(camStart.z, camEnd.z, k),
    );
    _look.set(
      THREE.MathUtils.lerp(elevDoor.x + 1.2, keypad.x, k),
      oy + THREE.MathUtils.lerp(1.25, 1.48, k),
      THREE.MathUtils.lerp(elevDoor.z + 1.4, keypad.z - 0.16, k),
    );
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.fov = THREE.MathUtils.lerp(66, 58, k);
    camera.updateProjectionMatrix();
    return {
      shotIndex: 2,
      timecode: '03:11:10 · ТЕРМИНАЛ «КП-13»',
      caption: 'Терминал «КП-13» обесточен, а 4 цифры кода разбросаны по постам верхнего яруса.',
      progress,
    };
  }

  // Shot 3 (9.6–12.6s): Pan across the West Generator doorway and settle seamlessly onto Sanya's gameplay spawn POV
  const k = smooth((t - 9.6) / (PROLOGUE_CUTSCENE_DURATION - 9.6));
  const genDoor = pmap.cellToWorld(7.2, 13.5);
  const startPos = pmap.cellToWorld(12.3, 12.1);
  _pos.set(
    THREE.MathUtils.lerp(startPos.x, spawnX, k),
    oy + THREE.MathUtils.lerp(1.56, 1.72, k),
    THREE.MathUtils.lerp(startPos.z, spawnZ, k),
  );
  _look.set(
    THREE.MathUtils.lerp(genDoor.x, spawnX, k),
    oy + THREE.MathUtils.lerp(1.45, 1.68, k),
    THREE.MathUtils.lerp(genDoor.z, lobbyCenter.z, k),
  );
  camera.position.copy(_pos);
  camera.lookAt(_look);
  camera.fov = THREE.MathUtils.lerp(62, 72, k);
  camera.updateProjectionMatrix();
  return {
    shotIndex: 3,
    timecode: '03:11:16 · ЦЕЛЬ: ЛИФТ №13',
    caption: 'Запусти генератор на западе, собери 4 цифры ПИН-кода и открой грузовой лифт.',
    progress,
    fade: k > 0.86 ? smooth((k - 0.86) / 0.14) * 0.14 : 0,
  };
}

/**
 * REWRITTEN Elevator Descent & Fall Cutscene (replaces the old street grate collapse!):
 * Shot 0 (0.0–3.4s): Inside rear of open-cage Freight Elevator №13 looking SOUTH through closing safety grate —
 *                    real lobby doorway & light visibly rise away above the grate while LCD ticks +1 -> 0!
 * Shot 1 (3.4–7.2s): Looking forward-up through the open roof grate & caged walls — red emergency strobe flares,
 *                    sparks pour down onto the cabin floor, hoist cables whip, shaft steel rings rush upward!
 * Shot 2 (7.2–9.4s): Main hoist cables SNAP overhead! Violent free-fall plunge with ERR indicator -> impact blackout!
 * Shot 3 (9.4–11.8s): Crashes straight into Главный цех (`dropSpot`) — stunned bounce on wet concrete!
 * Shot 4 (11.8–15.0s): Waking up beneath the shattered hatch, pushing up onto feet.
 * Shot 5 (15.0–18.8s): Денчик emerges from furnace steam (subtitle matches actual ElevenLabs denis_intro_1 & denis_intro_2!).
 * Shot 6 (18.8–21.0s): Seamless hand-off into Main Hall gameplay spawn POV (preserving denis_intro_2 subtitle if still speaking).
 */
export function evaluateElevatorDropCutscene(
  t: number,
  pmap: PrologueMapData,
  map: FactoryMapData,
  camera: THREE.PerspectiveCamera,
  denisRoot: THREE.Group,
  denisUpdate: (time: number, speed: number, chasing: boolean, enraged: boolean, lunge: number) => void,
  denisSetTransform: (amt: number) => void,
  setTrenchBreak?: (amt: number) => void,
  setDropState?: (
    cabinOffsetY: number,
    snapAmt: number,
    strobe: number,
    sparkAmt: number,
    elapsedSec?: number,
    floorLabel?: string,
  ) => void,
  introVoiceStage: 0 | 1 | 2 = 0,
): { frame: CutsceneFrame; inFactory: boolean; denisVisible: boolean } {
  const progress = Math.min(1, Math.max(0, t / ELEVATOR_DROP_DURATION));
  denisSetTransform(0);

  const oy = pmap.origin.y;
  const elev = pmap.elevatorCenter;
  const dropSpot = map.cellToWorld(14.5, 20.6);
  const hallDenisStart = map.cellToWorld(14.5, 13.0);

  // Shot 0 (0.0–3.4s): Look SOUTH through safety cage grate & live LCD (+1 -> 0) as the real lobby light retreats upward!
  if (t < 3.4) {
    const k = t / 3.4;
    const ease = smooth(k);
    const cabinOffY = -ease * 5.2;
    setDropState?.(cabinOffY, 0, 0, 0, t, k < 0.52 ? '+1' : '0');
    setTrenchBreak?.(0);

    _pos.set(
      elev.x + Math.sin(t * 2.0) * 0.05,
      oy + cabinOffY + 1.66 + Math.sin(t * 8.2) * 0.014,
      elev.z - 2.35,
    );
    _look.set(
      elev.x + Math.sin(t * 0.85) * 0.14,
      oy + cabinOffY + THREE.MathUtils.lerp(1.95, 2.85, ease),
      elev.z + 4.8,
    );
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.rotateZ(Math.sin(t * 2.2) * 0.009);
    camera.fov = 72;
    camera.updateProjectionMatrix();

    return {
      frame: {
        shotIndex: 0,
        timecode: '03:16:48 · ЛИФТ №13 · СПУСК',
        caption: 'Клеть дёрнулась и пошла вниз. Сквозь решётку уходит последний свет вестибюля...',
        progress,
        fade: t < 0.35 ? 1 - smooth(t / 0.35) : 0,
      },
      inFactory: false,
      denisVisible: false,
    };
  }

  // Shot 1 (3.4–7.2s): Open-cage descent — red strobe flares, sparks pour through skylight roof, hoist cables whip & rings rush upward!
  if (t < 7.2) {
    const k = (t - 3.4) / 3.8;
    const cabinOffY = -5.2 - k * 15.3;
    const strain = smooth(k);
    const strobe = Math.sin(t * 14) > 0.2 ? 0.55 + strain * 0.45 : 0.1;
    const shake = strain * 0.085;
    setDropState?.(cabinOffY, strain * 0.42, strobe, strain * 0.9, t, k < 0.45 ? '0' : '−1');
    setTrenchBreak?.(0);

    _pos.set(
      elev.x + THREE.MathUtils.lerp(0.55, -0.35, strain) + Math.sin(t * 48) * shake,
      oy + cabinOffY + 1.56 + Math.cos(t * 54) * shake,
      elev.z + THREE.MathUtils.lerp(1.45, 0.85, strain),
    );
    _look.set(
      elev.x + Math.sin(t * 14) * 0.14,
      oy + cabinOffY + THREE.MathUtils.lerp(3.15, 4.95, strain),
      elev.z - THREE.MathUtils.lerp(0.9, 0.2, strain),
    );
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.rotateZ(Math.sin(t * 16) * 0.028 * strain);
    camera.fov = THREE.MathUtils.lerp(72, 82, strain);
    camera.updateProjectionMatrix();

    return {
      frame: {
        shotIndex: 1,
        timecode: '03:16:54 · АВАРИЯ · ТРОС',
        caption: k < 0.5 ? 'Сквозь крышу сыплются искры — трос начинает выть!' : 'Крепления не выдерживают! Защёлка срывается!',
        progress,
      },
      inFactory: false,
      denisVisible: false,
    };
  }

  // Shot 2 (7.2–9.4s): CABLES SNAP overhead! Look up at snapping cables then whip down in free-fall with ERR!
  if (t < 9.4) {
    const dtFall = t - 7.2;
    const k = dtFall / 2.2;
    const cabinOffY = -20.5 - dtFall * dtFall * 8.5;
    const strobe = Math.sin(t * 28) > 0 ? 1.0 : 0.22;
    const shake = 0.13 + k * 0.15;
    setDropState?.(cabinOffY, Math.min(1, 0.5 + k * 0.5), strobe, 1.0, t, 'ERR');
    setTrenchBreak?.(0);

    _pos.set(
      elev.x + Math.sin(t * 62) * shake,
      oy + cabinOffY + 1.52 + Math.cos(t * 71) * shake,
      elev.z + 1.1,
    );
    // Start staring up at the snapping hoist cables (0..0.38s), then violently plunge gaze toward the falling shaft!
    const snapLook = smooth(Math.min(1, dtFall / 0.95));
    _look.set(
      elev.x + Math.sin(t * 12) * 0.38,
      oy + cabinOffY + THREE.MathUtils.lerp(5.8, -0.5, snapLook),
      elev.z - THREE.MathUtils.lerp(0.1, 1.2, snapLook),
    );
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.rotateZ(dtFall * 0.28 + Math.sin(t * 20) * 0.055);
    camera.fov = THREE.MathUtils.lerp(82, 94, k);
    camera.updateProjectionMatrix();

    return {
      frame: {
        shotIndex: 2,
        timecode: '03:17:00 · ОБРЫВ ТРОСА',
        caption: 'Трос лопается! Кабина летит прямо в шахту Главного цеха!',
        progress,
        fade: dtFall > 1.52 ? smooth((dtFall - 1.52) / 0.62) : 0,
      },
      inFactory: false,
      denisVisible: false,
    };
  }

  // Shot 3 (9.4–11.8s): Crashes straight into Главный цех below the blown-open overhead hatch!
  if (t < 11.8) {
    const dtHit = t - 9.4;
    setTrenchBreak?.(1.0);
    const bounce = Math.abs(Math.sin(dtHit * 13)) * Math.exp(-dtHit * 5.2) * 0.3;
    const shake = Math.exp(-dtHit * 4.5) * 0.2;
    const fade = dtHit < 0.25 ? 1.0 - smooth(dtHit / 0.25) * 0.35 : 0.65 * (1 - smooth((dtHit - 0.25) / 0.95));

    _pos.set(
      dropSpot.x + Math.sin(dtHit * 87.3) * shake * 0.5,
      0.34 + bounce,
      dropSpot.z + 0.35 + Math.cos(dtHit * 71.9) * shake * 0.5,
    );
    _look.set(dropSpot.x + 0.4, 7.6, dropSpot.z - 0.25);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.rotateZ(THREE.MathUtils.lerp(0.66, 0.44, smooth(dtHit / 1.2)));
    camera.fov = THREE.MathUtils.lerp(82, 72, smooth(dtHit / 1.0));
    camera.updateProjectionMatrix();

    denisRoot.position.set(hallDenisStart.x, 0, hallDenisStart.z);
    denisRoot.rotation.y = 0;
    denisUpdate(t, 0, false, false, 0);

    return {
      frame: {
        shotIndex: 3,
        timecode: '03:17:04 · ГЛАВНЫЙ ЦЕХ',
        caption: 'Оглушительный удар о бетонный пол. Клеть проломила люк прямо в Главный цех...',
        progress,
        fade,
      },
      inFactory: true,
      denisVisible: true,
    };
  }

  // Shot 4 (11.8–15.0s): Waking up beneath the shattered overhead hatch & standing up
  if (t < 15.0) {
    const r = t - 11.8;
    setTrenchBreak?.(1.0);
    let camX = dropSpot.x;
    let camY = 0.34;
    let camZ = dropSpot.z + 0.35;
    let lookX = dropSpot.x;
    let lookY = 7.6;
    let lookZ = dropSpot.z - 0.4;
    let rollZ = 0.44;
    let fade = 0;

    if (r < 1.35) {
      const k = r / 1.35;
      const e = smooth(k);
      if (k > 0.2 && k < 0.55) {
        fade = Math.sin(((k - 0.2) / 0.35) * Math.PI) * 0.45;
      }
      camY = THREE.MathUtils.lerp(0.34, 0.52, e);
      lookY = THREE.MathUtils.lerp(8.8, 3.0, smooth(Math.max(0, (k - 0.35) / 0.65)));
      lookZ = THREE.MathUtils.lerp(dropSpot.z - 0.2, dropSpot.z - 8.5, smooth(Math.max(0, (k - 0.35) / 0.65)));
      rollZ = THREE.MathUtils.lerp(0.44, 0.18, e);
    } else {
      const k = (r - 1.35) / 1.85;
      const e = smooth(k);
      const pushDip = -Math.sin(Math.min(1, k / 0.35) * Math.PI) * 0.14;
      camX = dropSpot.x + Math.sin(k * Math.PI * 1.5) * 0.08 * (1 - k);
      camY = THREE.MathUtils.lerp(0.52, 1.72, e) + pushDip;
      camZ = THREE.MathUtils.lerp(dropSpot.z + 0.42, dropSpot.z + 1.15, e);
      lookY = THREE.MathUtils.lerp(1.4, 1.82, e);
      lookZ = hallDenisStart.z + 8.0;
      rollZ = THREE.MathUtils.lerp(0.18, 0.0, e);
    }

    _pos.set(camX, camY, camZ);
    _look.set(lookX, lookY, lookZ);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    camera.rotateZ(rollZ);
    camera.fov = 72;
    camera.updateProjectionMatrix();

    denisRoot.position.set(hallDenisStart.x, 0, hallDenisStart.z);
    denisRoot.rotation.y = 0;
    denisUpdate(t, 0, false, false, 0);

    return {
      frame: {
        shotIndex: 4,
        timecode: '03:17:09 · ГЛАВНЫЙ ЦЕХ',
        caption: r < 1.5 ? 'Наверху зияет облом шахты. Обратно уже не выбраться...' : 'Из пара между домнами выходит силуэт.',
        progress,
        fade,
      },
      inFactory: true,
      denisVisible: true,
    };
  }

  // Shot 5 (15.0–18.8s): Денчик confronts Sanya — subtitle accurately matches ElevenLabs denis_intro_1 & denis_intro_2!
  if (t < 18.8) {
    setTrenchBreak?.(1.0);
    const k = (t - 15.0) / 3.8;
    const ease = smooth(k);
    denisRoot.position.set(
      hallDenisStart.x,
      0,
      THREE.MathUtils.lerp(hallDenisStart.z, map.cellToWorld(14.5, 16.5).z, ease),
    );
    denisRoot.rotation.y = 0;
    denisUpdate(t, ease > 0.1 && ease < 0.88 ? 2.1 : 0, ease > 0.72, ease > 0.5, 0);

    _pos.set(
      dropSpot.x + Math.sin(t * 1.1) * 0.3,
      1.66 + Math.sin(t * 2.4) * 0.03,
      THREE.MathUtils.lerp(dropSpot.z + 1.15, map.spawnZ - 0.8, ease),
    );
    _look.set(denisRoot.position.x, THREE.MathUtils.lerp(1.55, 1.92, ease), denisRoot.position.z);
    camera.position.copy(_pos);
    camera.lookAt(_look);

    const showSecond = introVoiceStage === 2 || (introVoiceStage === 0 && k >= 0.52);
    return {
      frame: {
        shotIndex: 5,
        timecode: '03:17:14 · ДЕНЧИК',
        caption: showSecond
          ? 'Денчик: «Смена ещё не закрыта. Попробуешь сбежать — найду.»'
          : 'Денчик: «Саня-а-а... Зря ты приехал. Смена сегодня будет последней.»',
        progress,
      },
      inFactory: true,
      denisVisible: true,
    };
  }

  // Shot 6 (18.8–21.0s): Seamless hand-off straight into Main Hall gameplay spawn
  setTrenchBreak?.(1.0);
  const k = (t - 18.8) / (ELEVATOR_DROP_DURATION - 18.8);
  const ease = smooth(k);
  _pos.set(
    map.spawnX,
    1.72,
    THREE.MathUtils.lerp(map.spawnZ - 0.8, map.spawnZ, ease),
  );
  _look.set(map.spawnX, 1.72, map.denisSpawnZ);
  camera.position.copy(_pos);
  camera.lookAt(_look);

  denisRoot.position.set(
    map.denisSpawnX,
    0,
    THREE.MathUtils.lerp(map.cellToWorld(14.5, 16.5).z, map.denisSpawnZ, ease),
  );
  denisRoot.rotation.y = Math.PI;
  denisUpdate(t, 1.4, false, false, 0);

  return {
    frame: {
      shotIndex: 6,
      timecode: '03:17:17 · СМЕНА НАЧАЛАСЬ',
      caption:
        introVoiceStage === 2
          ? 'Денчик: «Смена ещё не закрыта. Попробуешь сбежать — найду.»'
          : 'Свет вырублен, выход заперт. Найди 6 предохранителей и вруби Подстанцию на севере!',
      progress,
      fade: k > 0.78 ? smooth((k - 0.78) / 0.22) * 0.14 : 0,
    },
    inFactory: true,
    denisVisible: true,
  };
}
