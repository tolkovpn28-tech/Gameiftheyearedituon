import * as THREE from 'three';
import type { CutsceneFrame } from './types';
import type { FactoryMapData } from './factoryMap';

export const CUTSCENE_DURATION = 19.5;
export const TRANSFORM_DURATION = 5.4;

const _pos = new THREE.Vector3();
const _look = new THREE.Vector3();

/**
 * Chapter 1 Story-Driven Intro Cutscene (zero tutorial tips — pure Soviet industrial horror cinema).
 */
export function evaluateIntroCutscene(
  t: number,
  map: FactoryMapData,
  camera: THREE.PerspectiveCamera,
  denisRoot: THREE.Group,
  denisUpdate: (time: number, speed: number, chasing: boolean, enraged: boolean, lunge: number) => void,
  denisSetTransform: (amt: number) => void,
): CutsceneFrame {
  const progress = Math.min(1, Math.max(0, t / CUTSCENE_DURATION));
  denisSetTransform(0);

  // Shot 1 (0–4.2s): Low slow crane-down past the locked South Gate into the dead plant
  if (t < 4.2) {
    const k = t / 4.2;
    const ease = k * k * (3 - 2 * k);
    _pos.set(map.gate.x - 4.2 + ease * 2.2, 4.1 - ease * 1.9, map.gate.z - 9.8 + ease * 3.4);
    _look.set(map.gate.x, 2.35, map.gate.z + 0.5);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    denisRoot.position.set(map.cellToWorld(14.5, 13.0).x, 0, map.cellToWorld(14.5, 13.0).z);
    denisRoot.rotation.y = 0;
    denisUpdate(t, 0, false, false, 0);
    return {
      shotIndex: 0,
      timecode: '24.10.2007 · 03:17',
      caption: 'Завод №13 замолчал три часа назад. Последний вызов с ночной смены оборвался на полуслове.',
      progress,
    };
  }

  // Shot 2 (4.2–8.4s): Eerie steady tracking shot down the smoking corridor toward Main Hall
  if (t < 8.4) {
    const k = (t - 4.2) / 4.2;
    const ease = k * k * (3 - 2 * k);
    const pStart = map.cellToWorld(14.5, 25.2);
    const pEnd = map.cellToWorld(14.5, 20.6);
    _pos.set(
      THREE.MathUtils.lerp(pStart.x + 1.4, pEnd.x - 1.2, ease),
      1.65 + Math.sin(t * 1.4) * 0.04,
      THREE.MathUtils.lerp(pStart.z, pEnd.z, ease),
    );
    _look.set(14.5 * map.cellSize, 2.5, 14.5 * map.cellSize);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    return {
      shotIndex: 1,
      timecode: '03:17:08 · ПРОХОДНАЯ',
      caption: 'Ворота заперты изнутри. На столе охраны — остывший чай, рваный журнал смен и тишина.',
      progress,
    };
  }

  // Shot 3 (8.4–12.6s): Towering low-angle reveal of the glowing twin blast furnaces & overhead crane
  if (t < 12.6) {
    const k = (t - 8.4) / 4.2;
    const ease = k * k * (3 - 2 * k);
    const hall = map.cellToWorld(14.5, 16.5);
    _pos.set(
      hall.x - 7.4 + ease * 14.8,
      2.1 + Math.sin(ease * Math.PI) * 1.6,
      hall.z + 5.8 - ease * 0.9,
    );
    _look.set(hall.x, 3.8, hall.z - 8.2);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    return {
      shotIndex: 2,
      timecode: '03:17:15 · ГЛАВНЫЙ ЦЕХ',
      caption: 'Люди исчезли... но домны ещё дышат. Кто-то держит их на ходу.',
      progress,
    };
  }

  // Shot 4 (12.6–16.6s): Haunting push-in on Denis emerging from steam between the furnaces
  if (t < 16.6) {
    const k = (t - 12.6) / 4.0;
    const ease = k * k * (3 - 2 * k);
    const hall = map.cellToWorld(14.5, 13.0);
    denisRoot.position.set(hall.x, 0, hall.z + ease * 2.8);
    denisRoot.rotation.y = 0;
    denisUpdate(t, ease > 0.25 ? 2.1 : 0, ease > 0.72, ease > 0.55, 0);

    _pos.set(
      hall.x + Math.sin(t * 0.9) * 0.55,
      1.6 + Math.sin(t * 3.1) * (ease * 0.025),
      hall.z + 8.6 - ease * 3.1,
    );
    _look.set(denisRoot.position.x, 1.88, denisRoot.position.z);
    camera.position.copy(_pos);
    camera.lookAt(_look);
    return {
      shotIndex: 3,
      timecode: '03:17:23 · ОН ЗДЕСЬ',
      caption: 'Это Денис. Он больше не уходит с завода — и никого не собирается выпускать.',
      progress,
    };
  }

  // Shot 5 (16.6–19.5s): Whip smoothly into Sanya's first-person POV at the locked lobby
  const k = (t - 16.6) / (CUTSCENE_DURATION - 16.6);
  const ease = k * k * (3 - 2 * k);
  const approach = map.cellToWorld(14.5, 27.6);
  _pos.set(
    approach.x,
    THREE.MathUtils.lerp(2.35, 1.72, ease),
    THREE.MathUtils.lerp(approach.z, map.spawnZ, ease),
  );
  _look.set(map.spawnX, 1.7, map.spawnZ - 11.0);
  camera.position.copy(_pos);
  camera.lookAt(_look);
  denisRoot.position.set(map.denisSpawnX, 0, map.denisSpawnZ);
  denisRoot.rotation.y = 0;
  denisUpdate(t, 0.8, false, false, 0);
  return {
    shotIndex: 4,
    timecode: '03:17:30 · СМЕНА НАЧАЛАСЬ',
    caption: 'Подстанция на севере. Проходная за спиной. Пока он не услышал тебя — уходи.',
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
