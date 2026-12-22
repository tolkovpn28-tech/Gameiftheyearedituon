import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  computeRadarBlipSweepState,
  getRadarBlipBearing,
  normalizeAngleRad,
} from './radarSweep.ts';

test('getRadarBlipBearing maps straight ahead, right, back, and left clockwise from 12 o’clock', () => {
  assert.ok(Math.abs(getRadarBlipBearing(0, -1) - 0) < 1e-6);
  assert.ok(Math.abs(getRadarBlipBearing(1, 0) - Math.PI * 0.5) < 1e-6);
  assert.ok(Math.abs(getRadarBlipBearing(0, 1) - Math.PI) < 1e-6);
  assert.ok(Math.abs(getRadarBlipBearing(-1, 0) - Math.PI * 1.5) < 1e-6);
});

test('normalizeAngleRad wraps negative and overflow angles into [0, 2π)', () => {
  assert.ok(Math.abs(normalizeAngleRad(-Math.PI * 0.5) - Math.PI * 1.5) < 1e-6);
  assert.ok(Math.abs(normalizeAngleRad(Math.PI * 2.5) - Math.PI * 0.5) < 1e-6);
});

test('computeRadarBlipSweepState flares on beam contact and decays smoothly afterward', () => {
  const hit = computeRadarBlipSweepState(0.02, 0, -1);
  assert.equal(hit.inBeam, true);
  assert.ok(hit.flash > 0.85);
  assert.ok(hit.persistence > 0.95);
  assert.ok(hit.ringProgress !== null && hit.ringProgress < 0.05);

  const mid = computeRadarBlipSweepState(0.6, 0, -1);
  assert.equal(mid.inBeam, false);
  assert.equal(mid.flash, 0);
  assert.ok(mid.persistence < hit.persistence && mid.persistence > 0.55);
  assert.ok(mid.ringProgress !== null && mid.ringProgress > 0.5);

  const late = computeRadarBlipSweepState(Math.PI * 1.8, 0, -1);
  assert.ok(late.persistence < mid.persistence && late.persistence >= 0.16);
  assert.equal(late.ringProgress, null);

  // Just before wrap-around contact: still dim until the beam crosses 0
  const before = computeRadarBlipSweepState(Math.PI * 2 - 0.05, 0, -1);
  assert.equal(before.inBeam, false);
  assert.equal(before.flash, 0);
});
