import assert from 'node:assert/strict';
import test from 'node:test';
import { NOTE_TEMPLATES, PUZZLE_LOCKED_IN_LINE } from './constants';
import {
  CHASE_CENTER_Z,
  CHASE_DOOR_X,
  CHASE_SHIFT,
  CHASE_START_X,
  createFactoryMap,
} from './factoryMap';

function canReach(
  map: ReturnType<typeof createFactoryMap>,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): boolean {
  const path = map.findPath(ax, az, bx, bz);
  if (path.length === 0) return false;
  const last = path[path.length - 1];
  const goal = map.nearestWalkable(map.worldToCell(bx, bz).cx, map.worldToCell(bx, bz).cz);
  return Math.hypot(last.cx - goal.cx, last.cz - goal.cz) <= 1.5;
}

test('all story objects, pickups, notes, and locker exits lie in walkable cells', () => {
  const map = createFactoryMap();
  const check = (label: string, x: number, z: number) => {
    const c = map.worldToCell(x, z);
    assert.equal(
      map.isWallCell(c.cx, c.cz),
      false,
      `${label} at world (${x.toFixed(1)}, ${z.toFixed(1)}) -> cell (${c.cx}, ${c.cz}) is inside a wall`,
    );
  };

  check('spawn', map.spawnX, map.spawnZ);
  check('denisSpawn', map.denisSpawnX, map.denisSpawnZ);
  check('breaker', map.breaker.x, map.breaker.z);
  check('puzzleReset', map.puzzleReset.x, map.puzzleReset.z);
  check('puzzleConfirm', map.puzzleConfirm.x, map.puzzleConfirm.z);
  check('puzzleGear', map.puzzleGear.x, map.puzzleGear.z);
  check('puzzleMechanism', map.puzzleMechanism.x, map.puzzleMechanism.z);
  check('secretSwitch', map.secretSwitch.x, map.secretSwitch.z);
  check('secretDisk', map.secretDisk.x, map.secretDisk.z);
  check('press', map.press.x, map.press.z);
  check('pressConsole', map.pressConsole.x, map.pressConsole.z);
  check('descentTarget', map.descentTarget.x, map.descentTarget.z);

  for (const f of map.fuses) check(`fuse:${f.id}`, f.x, f.z);
  for (const b of map.batteries) check(`battery:${b.id}`, b.x, b.z);
  for (const n of map.notes) check(`note:${n.id}`, n.x, n.z);
  for (const t of map.tapes) check(`tape:${t.id}`, t.x, t.z);
  for (const bo of map.bolts) check(`bolt:${bo.id}`, bo.x, bo.z);
  for (const tp of map.trapParts) check(`trapPart:${tp.id}`, tp.x, tp.z);
  for (const r of map.relays) check(`relay:${r.id}`, r.x, r.z);
  for (const v of map.puzzleValves) check(`valve:${v.id}`, v.x, v.z);
  for (const cl of map.puzzleClues) check(`clue:${cl.id}`, cl.x, cl.z);
  for (const l of map.lockers) check(`lockerExit:${l.id}`, l.exitX, l.exitZ);

  assert.equal(map.notes.length, NOTE_TEMPLATES.length);
  assert.equal(NOTE_TEMPLATES.length, 10);
  assert.match(PUZZLE_LOCKED_IN_LINE, /4\s+таблички/);
});

test('full route reachability across West Wing, КИПиА, Secret Sector-0, East Wing, and Shaft -2', () => {
  const map = createFactoryMap();

  // Verify enlarged negative-offset grid & compact puzzle_wing preserved
  assert.equal(map.minCx, -14);
  assert.equal(map.minCz, -10);
  assert.equal(map.width, 89 + CHASE_SHIFT);
  assert.equal(map.height, 44);
  let pwMinX = Infinity, pwMaxX = -Infinity, pwMinZ = Infinity, pwMaxZ = -Infinity;
  const maxCx = map.minCx + map.width;
  const maxCz = map.minCz + map.height;
  for (let z: number = map.minCz; z < maxCz; z++) {
    for (let x: number = map.minCx; x < maxCx; x++) {
      const i = (z - map.minCz) * map.width + (x - map.minCx);
      if (map.zones[i] === 'puzzle_wing') {
        if (x < pwMinX) pwMinX = x;
        if (x > pwMaxX) pwMaxX = x;
        if (z < pwMinZ) pwMinZ = z;
        if (z > pwMaxZ) pwMaxZ = z;
      }
    }
  }
  assert.deepEqual(
    { pwMinX, pwMaxX, pwMinZ, pwMaxZ },
    { pwMinX: 31 + CHASE_SHIFT, pwMaxX: 40 + CHASE_SHIFT, pwMinZ: 11, pwMaxZ: 21 },
  );

  // Act 1: all 6 fuses & breaker reachable from spawn
  assert.equal(map.fuses.length, 6);
  assert.deepEqual(map.fuses.map((f) => f.code), ['К-1', 'Р-2', 'Н-3', 'П-4', 'Г-5', 'Л-6']);
  for (const f of map.fuses) {
    assert.equal(canReach(map, map.spawnX, map.spawnZ, f.x, f.z), true, `fuse ${f.id} unreachable`);
  }
  assert.equal(canReach(map, map.spawnX, map.spawnZ, map.breaker.x, map.breaker.z), true, 'breaker unreachable');

  // Verify all 6 new Act 1 rooms are reachable from spawn and correctly zoned
  const westNewRooms: Array<[string, number, number]> = [
    ['compressor', -7.5, 16.0],
    ['garage', -7.5, 4.5],
    ['otk_lab', -1.0, -5.0],
    ['locker_room', 16.5, -5.0],
    ['canteen', 29.0, -5.0],
    ['dispatch', -6.0, 27.0],
  ];
  for (const [zone, cx, cz] of westNewRooms) {
    const pt = map.cellToWorld(cx, cz);
    assert.equal(map.getZoneAt(pt.x, pt.z), zone, `${zone} center zone mismatch`);
    assert.equal(canReach(map, map.spawnX, map.spawnZ, pt.x, pt.z), true, `${zone} unreachable from spawn`);
  }

  // Verify door_secret physically blocks when closed
  const secretDoor = map.blastDoors.find((d) => d.id === 'door_secret');
  assert.ok(secretDoor, 'door_secret missing');
  assert.equal(secretDoor.open, false);
  assert.equal(map.isSolidWorld(secretDoor.x, secretDoor.z, 0.5), true, 'closed door_secret must block movement');

  // Act 2: Long 116m chase corridor straight from РМЦ into Узел КИПиА + Secret Sector-0 archive
  const chaseEntryDoor = map.blastDoors.find((d) => d.id === 'door_chase_entry');
  assert.ok(chaseEntryDoor, 'door_chase_entry missing');
  assert.equal(chaseEntryDoor.open, false);
  assert.equal(
    map.isSolidWorld(chaseEntryDoor.x, chaseEntryDoor.z, 0.45),
    true,
    'closed door_chase_entry must block corridor entry before power is restored',
  );
  map.setBlastDoorOpen('door_chase_entry', true);
  map.setBlastDoorOpen('door_chase_in', true);
  map.rebuildNavGrid();
  // Center bulkhead island MUST block running straight ahead and block LOS directly to the exit door
  assert.equal(
    map.isSolidWorld(CHASE_START_X + 78.0, CHASE_CENTER_Z, 0.45),
    true,
    'Chase fork bulkhead must physically block running straight through',
  );
  assert.equal(
    map.hasLineOfSight(CHASE_START_X, CHASE_CENTER_Z, CHASE_DOOR_X + 2.0, CHASE_CENTER_Z),
    false,
    'Chase fork bulkhead must block straight LOS to the exit door',
  );
  // Verify BOTH left & right randomized safe configurations seal the wrong wing and let the safe wing reach Узел КИПиА
  for (const side of ['left', 'right'] as const) {
    map.setChaseForkSafeSide(side);
    map.rebuildNavGrid();
    const safeWorldZ = side === 'left' ? CHASE_CENTER_Z - 10.0 : CHASE_CENTER_Z + 10.0;
    const trapWorldZ = side === 'left' ? CHASE_CENTER_Z + 10.0 : CHASE_CENTER_Z - 10.0;
    assert.equal(
      map.isSolidWorld(CHASE_START_X + 74.1, trapWorldZ, 0.45),
      true,
      `Wrong chase fork branch (${side} safe) must be sealed as a dead end`,
    );
    assert.equal(
      map.isSolidWorld(CHASE_START_X + 78.0, safeWorldZ, 0.45),
      false,
      `Safe chase fork bypass (${side}) must stay clear`,
    );
    assert.equal(
      canReach(map, CHASE_START_X + 2.0, CHASE_CENTER_Z, CHASE_DOOR_X + 2.0, CHASE_CENTER_Z),
      true,
      `Chase corridor must reach Узел КИПиА via ${side} branch`,
    );
  }
  const puzzleCenter = map.cellToWorld(35.5 + CHASE_SHIFT, 16.0);
  assert.equal(canReach(map, map.breaker.x, map.breaker.z, puzzleCenter.x, puzzleCenter.z), true, 'КИПиА unreachable');
  assert.equal(canReach(map, puzzleCenter.x, puzzleCenter.z, map.secretSwitch.x, map.secretSwitch.z), true, 'secretSwitch unreachable');
  assert.equal(canReach(map, puzzleCenter.x, puzzleCenter.z, map.puzzleGear.x, map.puzzleGear.z), true, 'puzzleGear unreachable');

  map.setBlastDoorOpen('door_secret', true);
  map.rebuildNavGrid();
  assert.equal(map.isSolidWorld(secretDoor.x, secretDoor.z, 0.5), false, 'open door_secret must allow passage');
  assert.equal(canReach(map, puzzleCenter.x, puzzleCenter.z, map.secretDisk.x, map.secretDisk.z), true, 'secretDisk unreachable');
  assert.equal(map.getZoneAt(map.secretDisk.x, map.secretDisk.z), 'secret_archive');

  // Act 3: East Wing workshops, 3 new rooms, relays, trap parts, press
  map.setBlastDoorOpen('door_to_lathe', true);
  map.rebuildNavGrid();
  const eastNewRooms: Array<[string, number, number]> = [
    ['vent_hall', 51.0 + CHASE_SHIFT, -4.0],
    ['foundry', 65.5 + CHASE_SHIFT, 6.5],
    ['tool_crib', 65.0 + CHASE_SHIFT, 17.0],
  ];
  for (const [zone, cx, cz] of eastNewRooms) {
    const pt = map.cellToWorld(cx, cz);
    assert.equal(map.getZoneAt(pt.x, pt.z), zone, `${zone} center zone mismatch`);
    assert.equal(canReach(map, puzzleCenter.x, puzzleCenter.z, pt.x, pt.z), true, `${zone} unreachable from КИПиА`);
  }
  for (const r of map.relays) {
    assert.equal(canReach(map, puzzleCenter.x, puzzleCenter.z, r.x, r.z), true, `relay ${r.id} unreachable`);
  }
  for (const tp of map.trapParts) {
    assert.equal(canReach(map, puzzleCenter.x, puzzleCenter.z, tp.x, tp.z), true, `trapPart ${tp.id} unreachable`);
  }
  assert.equal(canReach(map, puzzleCenter.x, puzzleCenter.z, map.pressConsole.x, map.pressConsole.z), true, 'pressConsole unreachable');

  // Act 4: Shaft -2 descent tunnel
  map.setBlastDoorOpen('door_descent', true);
  map.rebuildNavGrid();
  assert.equal(canReach(map, map.pressConsole.x, map.pressConsole.z, map.descentTarget.x, map.descentTarget.z), true, 'descentTarget unreachable');
});

test('coupled 4-valve puzzle has unique solution [1,4,2,4] over Z/5Z and unique plaque target [4,5,2,3]', () => {
  const map = createFactoryMap();
  const vals = map.puzzleValves.map((v) => v.value);
  assert.deepEqual(vals, [1, 1, 1, 1]);
  const targets = map.puzzleValves.map((v) => v.target);
  assert.deepEqual(targets, [4, 5, 2, 3]);

  // Verify no single-valve shortcut (every valve couples to at least 2 gauges)
  for (const v of map.puzzleValves) {
    assert.ok(v.couplesTo.length >= 2, `${v.id} must couple to >= 2 gauges`);
  }

  // Brute-force all 5^4 = 625 click combinations to prove UNIQUE solvability
  const solutions: number[][] = [];
  for (let c0 = 0; c0 < 5; c0++) {
    for (let c1 = 0; c1 < 5; c1++) {
      for (let c2 = 0; c2 < 5; c2++) {
        for (let c3 = 0; c3 < 5; c3++) {
          const cur = [1, 1, 1, 1];
          const clicks = [c0, c1, c2, c3];
          clicks.forEach((cnt, vi) => {
            for (let k = 0; k < cnt; k++) {
              for (const ti of map.puzzleValves[vi].couplesTo) {
                cur[ti] = (cur[ti] % 5) + 1;
              }
            }
          });
          if (cur.every((val, i) => val === targets[i])) {
            solutions.push(clicks);
          }
        }
      }
    }
  }
  assert.deepEqual(solutions, [[1, 4, 2, 4]]);
});

test('interactive compartment doors are framed by solid walls and block movement/LOS when closed', () => {
  const map = createFactoryMap();
  assert.ok(map.compartmentDoors.length >= 6, 'Expected at least 6 interactive compartment doors');
  for (const cd of map.compartmentDoors) {
    const c = map.worldToCell(cd.x, cd.z);
    assert.equal(map.isWallCell(c.cx, c.cz), false, `Door ${cd.id} center must be walkable`);
    if (cd.axis === 'x') {
      const zMin = Math.floor(cd.z / map.cellSize) - 1;
      const zMax = Math.ceil(cd.z / map.cellSize) + 1;
      assert.equal(map.isWallCell(Math.round(cd.x / map.cellSize), zMin), true, `Door ${cd.id} missing north jamb wall`);
      assert.equal(map.isWallCell(Math.round(cd.x / map.cellSize), zMax), true, `Door ${cd.id} missing south jamb wall`);
    } else {
      const xMin = Math.floor(cd.x / map.cellSize) - 1;
      const xMax = Math.ceil(cd.x / map.cellSize) + 1;
      assert.equal(map.isWallCell(xMin, Math.round(cd.z / map.cellSize)), true, `Door ${cd.id} missing west jamb wall`);
      assert.equal(map.isWallCell(xMax, Math.round(cd.z / map.cellSize)), true, `Door ${cd.id} missing east jamb wall`);
    }
    map.setCompartmentDoorOpen(cd.id, false, true);
    assert.equal(map.isSolidWorld(cd.x, cd.z, 0.45), true);
    assert.equal(map.isSolidWorld(cd.x, cd.z, 0.45, true), false);
    const offset = cd.axis === 'x' ? { x: 2.5, z: 0 } : { x: 0, z: 2.5 };
    assert.equal(map.hasLineOfSight(cd.x - offset.x, cd.z - offset.z, cd.x + offset.x, cd.z + offset.z), false);
    map.setCompartmentDoorOpen(cd.id, true);
    assert.equal(map.isSolidWorld(cd.x, cd.z, 0.45), false);
  }
});

test('all 6 wall-mounted steam valves anchor to solid jambs, stay clear of props/doors, and post-boss exits are reachable', () => {
  const map = createFactoryMap();
  const cs = map.cellSize;
  const steamValveSpecs: Array<[string, number, number, number]> = [
    ['sv_main', 12.66, 23.0, Math.PI / 2],
    ['sv_boiler', 8.66, 23.0, Math.PI / 2],
    ['sv_rmc', 20.34, 23.0, -Math.PI / 2],
    ['sv_chase', 28.85, 14.66, 0],
    ['sv_fitters', 46.66 + CHASE_SHIFT, 11.0, Math.PI / 2],
    ['sv_press', 46.66 + CHASE_SHIFT, 22.0, Math.PI / 2],
  ];
  for (const [id, cx, cz, rotY] of steamValveSpecs) {
    const wx = cx * cs;
    const wz = cz * cs;
    const dx = Math.sin(rotY);
    const dz = Math.cos(rotY);
    const cur = map.worldToCell(wx, wz);
    const back = map.worldToCell(wx - dx * 0.85, wz - dz * 0.85);
    assert.equal(map.isWallCell(cur.cx, cur.cz), false, `Steam valve ${id} must sit on walkable floor`);
    assert.equal(map.isWallCell(back.cx, back.cz), true, `Steam valve ${id} must anchor to a solid wall jamb`);
    for (let d = 0.6; d <= 6.2; d += 0.8) {
      const c = map.worldToCell(wx + dx * d, wz + dz * d);
      assert.equal(map.isWallCell(c.cx, c.cz), false, `Steam valve ${id} jet blocked at ${d.toFixed(1)}m`);
    }
    for (const cd of map.compartmentDoors) {
      assert.ok(Math.hypot(cd.x - wx, cd.z - wz) >= 3.2, `Steam valve ${id} overlaps door ${cd.id}`);
    }
    for (const l of map.lockers) {
      assert.ok(Math.hypot(l.x - wx, l.z - wz) >= 3.2, `Steam valve ${id} overlaps locker ${l.id}`);
    }
  }

  // After Denis is defeated, all 3 ending exits must be reachable from Press Console
  map.setBlastDoorOpen('door_chase_entry', true);
  map.setBlastDoorOpen('door_chase_in', true);
  map.setBlastDoorOpen('door_to_lathe', true);
  map.setBlastDoorOpen('door_descent', true);
  map.setExitGateOpen(true);
  map.rebuildNavGrid();
  const gatePath = map.findPath(map.pressConsole.x, map.pressConsole.z, map.gate.x, map.exitZone.minZ + 0.5);
  const shaftPath = map.findPath(
    map.pressConsole.x,
    map.pressConsole.z,
    map.descentZone.minX + 1.0,
    (map.descentZone.minZ + map.descentZone.maxZ) * 0.5,
  );
  assert.ok(gatePath.length > 0, 'South Gate must be reachable from Press Hall after boss defeat');
  assert.ok(shaftPath.length > 0, 'Shaft -2 must be reachable from Press Hall after boss defeat');
});

