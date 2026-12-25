import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseMainSave,
  parsePrologueSave,
  resolvePreferredSave,
  sanitizeLockerCounts,
} from './saveSystem';

test('parseMainSave migrates legacy v1 save cleanly with safe defaults', () => {
  const legacy = JSON.stringify({
    v: 1,
    savedAt: 1000,
    checkpointStage: 'boss_phase2',
    elapsedSeconds: 245,
    powerRestored: true,
    transformTriggered: true,
    fusesCollected: ['f1', 'f1', 42, 'f2'],
    valveValues: [
      { id: 'v1', value: 3 },
      { id: 'v2', value: 99 },
      { id: 'v3', value: Number.NaN },
    ],
    battery: 200,
    bolts: -3,
  });

  const parsed = parseMainSave(legacy);
  assert.ok(parsed);
  assert.equal(parsed.v, 2);
  assert.equal(parsed.checkpointStage, 'east');
  assert.equal(parsed.elapsedSeconds, 245);
  assert.equal(parsed.mapDownloaded, true);
  assert.equal(parsed.denisForm, 'monster');
  assert.equal(parsed.battery, 100);
  assert.equal(parsed.bolts, 0);
  assert.deepEqual(parsed.fusesCollected, ['f1', 'f2']);
  assert.deepEqual(parsed.valveValues, [{ id: 'v1', value: 3 }]);
  assert.deepEqual(parsed.readNoteIds, []);
});

test('parseMainSave roundtrips exact v2 player coordinates, yaw, pitch, and mapDownloaded=false', () => {
  const raw = JSON.stringify({
    v: 2,
    savedAt: 5000,
    checkpointStage: 'west',
    elapsedSeconds: 88.5,
    playerX: 12.25,
    playerZ: 28.75,
    yaw: -1.4,
    pitch: 0.25,
    crouching: true,
    flashlightOn: false,
    mapDownloaded: false,
    battery: 64,
    bolts: 2,
    readNoteIds: ['n1', 'n3'],
    denisX: 40,
    denisZ: 18,
    denisState: 'patrol',
    denisSuspicion: 0.35,
  });

  const parsed = parseMainSave(raw);
  assert.ok(parsed);
  assert.equal(parsed.playerX, 12.25);
  assert.equal(parsed.playerZ, 28.75);
  assert.equal(parsed.yaw, -1.4);
  assert.equal(parsed.pitch, 0.25);
  assert.equal(parsed.crouching, true);
  assert.equal(parsed.flashlightOn, false);
  assert.equal(parsed.mapDownloaded, false);
  assert.deepEqual(parsed.readNoteIds, ['n1', 'n3']);
  assert.equal(parsed.denisState, 'patrol');
  assert.equal(parsed.denisSuspicion, 0.35);
});

test('parsePrologueSave preserves elapsedSeconds, position, and mapDownloaded', () => {
  const raw = JSON.stringify({
    v: 2,
    savedAt: 9999,
    elapsedSeconds: 61,
    playerX: 19.5,
    playerZ: 6.2,
    yaw: 0.5,
    hasFlashlight: true,
    mapDownloaded: true,
    fuelCollected: false,
    generatorStarted: true,
    elevatorUnlocked: false,
    battery: 82,
    cluesFound: ['c1'],
    notesRead: ['pn1'],
  });

  const parsed = parsePrologueSave(raw);
  assert.ok(parsed);
  assert.equal(parsed.elapsedSeconds, 61);
  assert.equal(parsed.playerX, 19.5);
  assert.equal(parsed.mapDownloaded, true);
  assert.equal(parsed.generatorStarted, true);
  assert.deepEqual(parsed.cluesFound, ['c1']);
});

test('resolvePreferredSave picks the newest valid save and ignores corrupted JSON', () => {
  const mainOlder = JSON.stringify({ v: 2, savedAt: 1000, elapsedSeconds: 50 });
  const prologueNewer = JSON.stringify({ v: 2, savedAt: 2000, elapsedSeconds: 20 });
  const pick = resolvePreferredSave(mainOlder, prologueNewer);
  assert.equal(pick?.kind, 'prologue');

  const pick2 = resolvePreferredSave('{broken', prologueNewer);
  assert.equal(pick2?.kind, 'prologue');

  const pick3 = resolvePreferredSave('{broken', JSON.stringify({ v: 99 }));
  assert.equal(pick3, null);
});

test('sanitizeLockerCounts blocks prototype pollution keys and invalid values', () => {
  const polluted = JSON.parse('{"__proto__":{"x":1},"constructor":5,"locker_1":3.9,"locker_2":-2,"locker_3":9999}');
  const clean = sanitizeLockerCounts(polluted);
  assert.equal(Object.prototype.hasOwnProperty.call(clean, '__proto__'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(clean, 'constructor'), false);
  assert.equal(clean.locker_1, 3);
  assert.equal(clean.locker_2, undefined);
  assert.equal(clean.locker_3, 999);
});
