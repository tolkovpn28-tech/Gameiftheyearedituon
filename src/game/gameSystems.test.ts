import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_ENDING_IDS,
  advanceDenisDoorBreach,
  computeDoorToggle,
  getDenisEscalationProfile,
  getLockerSuspicion,
  isFlashlightBeamOnDenis,
  isPointInsideSteamBarrier,
  mergeUnlockedEndings,
  parseUnlockedEndings,
  pickSuspiciousLocker,
  pickTopSoundEvent,
  pushSoundEvent,
  recordLockerUse,
  resolveEndingId,
  stepLockerBreath,
} from './gameSystems';

test('computeDoorToggle distinguishes quiet toggle vs urgent slam', () => {
  const quietClose = computeDoorToggle(true, false);
  assert.equal(quietClose.open, false);
  assert.equal(quietClose.slammed, false);
  assert.ok(quietClose.noiseLevel < 0.5);

  const slamClose = computeDoorToggle(true, true);
  assert.equal(slamClose.open, false);
  assert.equal(slamClose.slammed, true);
  assert.ok(slamClose.noiseLevel > 0.85);
  assert.ok(slamClose.noiseRadius > quietClose.noiseRadius);

  const open = computeDoorToggle(false, true);
  assert.equal(open.open, true);
  assert.equal(open.slammed, false);
});

test('advanceDenisDoorBreach emits pounding beats and breaks faster as monster', () => {
  let humanP = 0;
  let humanCues = 0;
  let steps = 0;
  while (steps < 100) {
    const res = advanceDenisDoorBreach(humanP, 0.1, 'human', 'normal', false);
    if (res.poundCue) humanCues++;
    humanP = res.nextProgress;
    steps++;
    if (res.breached) break;
  }
  assert.ok(humanCues >= 2, 'Should pound at least twice before breaking through');

  let monsterP = 0;
  let mSteps = 0;
  while (mSteps < 100) {
    const res = advanceDenisDoorBreach(monsterP, 0.1, 'monster', 'normal', false);
    monsterP = res.nextProgress;
    mSteps++;
    if (res.breached) break;
  }
  assert.ok(mSteps < steps, 'Monster Denis should breach closed doors faster than human form');
});

test('isPointInsideSteamBarrier checks oriented corridor rectangle', () => {
  assert.equal(isPointInsideSteamBarrier(3.5, 0.8, 0, 0, 1, 0), true);
  assert.equal(isPointInsideSteamBarrier(3.5, 4.0, 0, 0, 1, 0), false);
  assert.equal(isPointInsideSteamBarrier(-2.0, 0, 0, 0, 1, 0), false);
  assert.equal(isPointInsideSteamBarrier(8.5, 0, 0, 0, 1, 0), false);
  assert.equal(isPointInsideSteamBarrier(1.2, -5.0, 0, 0, 0, -1), true);
  assert.equal(isPointInsideSteamBarrier(0, 2.0, 0, 0, 0, -1), false);
});

test('locker memory escalates suspicion and prioritizes previously used lockers', () => {
  let counts: Record<string, number> = {};
  assert.equal(getLockerSuspicion(counts, 'loc_a'), 0);
  counts = recordLockerUse(counts, 'loc_a');
  assert.equal(getLockerSuspicion(counts, 'loc_a'), 1);
  counts = recordLockerUse(counts, 'loc_a');
  assert.equal(getLockerSuspicion(counts, 'loc_a'), 2);
  const lockers = [
    { id: 'loc_unused', x: 1, z: 0, exitX: 1, exitZ: 1 },
    { id: 'loc_a', x: 6, z: 0, exitX: 6, exitZ: 1 },
  ];
  assert.equal(pickSuspiciousLocker(counts, lockers, 0, 0, 10)?.id, 'loc_a');
});

test('stepLockerBreath triggers involuntary gasp and exhaustion lockout at zero', () => {
  const res = stepLockerBreath({ breathLeft: 10, holdingBreath: false, exhausted: false }, 0.6, true, 4.0, 'normal');
  assert.equal(res.breathLeft, 0);
  assert.equal(res.exhausted, true);
  assert.equal(res.gasped, true);
  assert.equal(res.holdingBreath, false);
  assert.ok(res.noiseLevel >= 0.9);
  const locked = stepLockerBreath(res, 0.2, true, 4.0, 'normal');
  assert.equal(locked.exhausted, true);
  assert.equal(locked.holdingBreath, false);
  const recovered = stepLockerBreath(locked, 2.5, false, 15.0, 'normal');
  assert.equal(recovered.exhausted, false);
});

test('isFlashlightBeamOnDenis detects shining beam at Denis back/side', () => {
  assert.equal(isFlashlightBeamOnDenis({ flashlightOn: true, hasLos: true, distance: 10, maxRange: 18, playerLookX: 1, playerLookZ: 0, denisX: 10, denisZ: 1, playerX: 0, playerZ: 0, hiding: false }), true);
  assert.equal(isFlashlightBeamOnDenis({ flashlightOn: true, hasLos: true, distance: 10, maxRange: 18, playerLookX: -1, playerLookZ: 0, denisX: 10, denisZ: 0, playerX: 0, playerZ: 0, hiding: false }), false);
  assert.equal(isFlashlightBeamOnDenis({ flashlightOn: true, hasLos: false, distance: 8, maxRange: 18, playerLookX: 1, playerLookZ: 0, denisX: 8, denisZ: 0, playerX: 0, playerZ: 0, hiding: false }), false);
});

test('sound memory queue prioritizes urgent fresh sounds and expires old ones', () => {
  let q = pushSoundEvent([], { x: 2, z: 2, intensity: 0.4, kind: 'footstep', time: 10 }, 10);
  q = pushSoundEvent(q, { x: 20, z: 5, intensity: 0.9, kind: 'door_slam', time: 11 }, 11);
  assert.equal(pickTopSoundEvent(q, 12)?.kind, 'door_slam');
  assert.equal(pickTopSoundEvent(q, 40), null);
});

test('Denis escalation profile increases aggression from human to monster phase 2', () => {
  const human = getDenisEscalationProfile('human', 0, 'normal');
  const monster = getDenisEscalationProfile('monster', 1, 'normal');
  assert.ok(monster.searchFanCount > human.searchFanCount);
  assert.ok(monster.lockerCheckChance > human.lockerCheckChance);
  assert.ok(monster.flashlightReactRange > human.flashlightReactRange);
});

test('multiple endings resolve and persist unlocked set cleanly', () => {
  assert.equal(resolveEndingId('gate', false), 'gate_escape');
  assert.equal(resolveEndingId('gate', true), 'gate_escape');
  assert.equal(resolveEndingId('shaft', false), 'shaft_descent');
  assert.equal(resolveEndingId('shaft', true), 'secret_sector0');
  assert.equal(resolveEndingId('overload', false), 'overload_heroic');
  assert.deepEqual(mergeUnlockedEndings(['gate_escape'], 'secret_sector0'), ['gate_escape', 'secret_sector0']);
  assert.deepEqual(parseUnlockedEndings(JSON.stringify(['bad', 'overload_heroic', 'gate_escape'])), ['gate_escape', 'overload_heroic']);
  assert.equal(ALL_ENDING_IDS.length, 4);
});
