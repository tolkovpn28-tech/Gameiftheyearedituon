import assert from 'node:assert/strict';
import test from 'node:test';
import {
  chooseAmbushDropPoint,
  chooseBoltInvestigateTarget,
  createDenisDirectorState,
  createHabitTracker,
  getAdaptationModifiers,
  recordPlayerHabit,
  scoreInterceptPoint,
  shouldRadarPingLeak,
  stepDenisDirector,
  stepSuspicionMeter,
} from './denisAi';

test('Director raises menace during chase/proximity and grants breather cooldown', () => {
  let st = createDenisDirectorState();
  for (let i = 0; i < 6; i++) {
    const res = stepDenisDirector(st, {
      dt: 1.0,
      distToPlayer: 8,
      hasLos: true,
      isHunting: true,
      isSearching: false,
      playerHiding: false,
      playerNoise: 0.7,
      form: 'human',
      bossPhase: 0,
      difficulty: 'normal',
      ventsAllowed: true,
    });
    st = res.state;
  }
  assert.ok(st.menace >= 70, `Expected high menace after chase, got ${st.menace}`);

  // Player loses LOS and hides quietly -> Director eventually enters breather cooldown
  let enteredBreather = false;
  for (let i = 0; i < 16; i++) {
    const res = stepDenisDirector(st, {
      dt: 1.0,
      distToPlayer: 12,
      hasLos: false,
      isHunting: false,
      isSearching: true,
      playerHiding: true,
      playerNoise: 0.02,
      form: 'human',
      bossPhase: 0,
      difficulty: 'normal',
      ventsAllowed: false,
    });
    st = res.state;
    if (st.mode === 'retreat_cooldown') {
      enteredBreather = true;
      break;
    }
  }
  assert.equal(enteredBreather, true);
  assert.ok(st.leashRadius >= 28);
});

test('Director sends Denis into ceiling vents when out of LOS and drops him back out', () => {
  let st = createDenisDirectorState();
  st.ventCooldown = 0;
  st.timeSinceLos = 12;

  const enterRes = stepDenisDirector(st, {
    dt: 0.5,
    distToPlayer: 34,
    hasLos: false,
    isHunting: false,
    isSearching: false,
    playerHiding: false,
    playerNoise: 0.05,
    form: 'human',
    bossPhase: 0,
    difficulty: 'normal',
    ventsAllowed: true,
    roll: 0.2,
  });
  assert.equal(enterRes.enterVent, true);
  assert.equal(enterRes.state.mode, 'vent_reposition');

  let exited = false;
  st = enterRes.state;
  for (let i = 0; i < 20; i++) {
    const res = stepDenisDirector(st, {
      dt: 0.5,
      distToPlayer: 18,
      hasLos: false,
      isHunting: false,
      isSearching: false,
      playerHiding: false,
      playerNoise: 0.05,
      form: 'human',
      bossPhase: 0,
      difficulty: 'normal',
      ventsAllowed: true,
    });
    st = res.state;
    if (res.exitVent) {
      exited = true;
      break;
    }
  }
  assert.equal(exited, true);
  assert.equal(st.mode, 'stalk_close');
  assert.ok(st.ventCooldown >= 16);
});

test('Adaptive habit learning escalates locker checks, steam recovery, and bolt skepticism', () => {
  let h = createHabitTracker();
  const base = getAdaptationModifiers(h, 10);
  assert.equal(base.aggressionTier, 0);
  assert.equal(base.boltSkepticism, 0);

  for (let i = 0; i < 5; i++) h = recordPlayerHabit(h, 'locker_hide', 10 + i);
  for (let i = 0; i < 4; i++) h = recordPlayerHabit(h, 'steam_blast', 20 + i);
  for (let i = 0; i < 3; i++) h = recordPlayerHabit(h, 'bolt_throw', 30 + i * 2);
  for (let i = 0; i < 3; i++) h = recordPlayerHabit(h, 'flashlight_spot', 40 + i);

  const adapted = getAdaptationModifiers(h, 42);
  assert.ok(adapted.lockerCheckBonus > 0.25);
  assert.equal(adapted.ripOpenThresholdDelta, -1);
  assert.ok(adapted.steamStunMult < 0.7);
  assert.ok(adapted.boltSkepticism >= 0.5);
  assert.ok(adapted.visionRangeMult > 1.1);
  assert.ok(adapted.aggressionTier >= 2);
});

test('chooseBoltInvestigateTarget lures normally then traces back toward thrower when skeptical', () => {
  const naive = chooseBoltInvestigateTarget(20, 0, 0, 0, 0.1);
  assert.equal(naive.skeptical, false);
  assert.equal(naive.x, 20);

  const skeptical = chooseBoltInvestigateTarget(20, 0, 0, 0, 0.85);
  assert.equal(skeptical.skeptical, true);
  assert.ok(skeptical.x < 15 && skeptical.x > 0);
});

test('Suspicion meter telegraphs stalk state at distance and snaps to hunt at point-blank', () => {
  const mid = stepSuspicionMeter({
    current: 0.25,
    dt: 0.35,
    seesPlayer: true,
    distToPlayer: 14,
    detectRange: 18,
    viewDot: 0.9,
    flashlightOn: false,
    crouching: true,
    hidingBreathingLoudly: false,
    isMonster: false,
    difficulty: 'normal',
  });
  assert.equal(mid.triggerStalk, true);
  assert.equal(mid.triggerHunt, false);
  assert.ok(mid.suspicion >= 0.32 && mid.suspicion < 1);

  const close = stepSuspicionMeter({
    current: 0.1,
    dt: 0.1,
    seesPlayer: true,
    distToPlayer: 4.0,
    detectRange: 18,
    viewDot: 0.8,
    flashlightOn: false,
    crouching: false,
    hidingBreathingLoudly: false,
    isMonster: false,
    difficulty: 'normal',
  });
  assert.equal(close.triggerHunt, true);
  assert.equal(close.suspicion, 1);

  const decayed = stepSuspicionMeter({
    current: 0.6,
    dt: 1.0,
    seesPlayer: false,
    distToPlayer: 20,
    detectRange: 18,
    viewDot: 0,
    flashlightOn: false,
    crouching: true,
    hidingBreathingLoudly: false,
    isMonster: false,
    difficulty: 'normal',
  });
  assert.ok(decayed.suspicion < 0.35);
});

test('chooseAmbushDropPoint rejects direct LOS and close drops, picking flank exits', () => {
  const picked = chooseAmbushDropPoint(
    [
      { x: 5, z: 0, hasLosToPlayer: false }, // too close
      { x: 0, z: -18, hasLosToPlayer: true }, // visible
      { x: 17, z: -5, hasLosToPlayer: false }, // ideal flank out of sight
    ],
    0,
    0,
    0,
    -1,
    13.5,
    24.5,
    0.1,
  );
  assert.ok(picked !== null);
  assert.equal(picked?.x, 17);
  assert.equal(picked?.z, -5);
});

test('scoreInterceptPoint favors leading ahead of moving player velocity', () => {
  const ahead = scoreInterceptPoint(14, 0, 0, -18, 8, 0, 4, 0, 14);
  const behind = scoreInterceptPoint(2, 0, 0, -18, 8, 0, 4, 0, 14);
  assert.ok(ahead < behind);
});

test('shouldRadarPingLeak detects close motion-tracker beep risk even in lockers', () => {
  assert.equal(shouldRadarPingLeak(false, 5, false, false), false);
  assert.equal(shouldRadarPingLeak(true, 10, false, false), true);
  assert.equal(shouldRadarPingLeak(true, 10, true, true), false);
  assert.equal(shouldRadarPingLeak(true, 6.5, true, true), true);
});
