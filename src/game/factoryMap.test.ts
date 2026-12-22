import assert from 'node:assert/strict';
import test from 'node:test';
import { NOTE_TEMPLATES, PUZZLE_LOCKED_IN_LINE } from './constants';
import { createFactoryMap } from './factoryMap';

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
  assert.equal(map.width, 89);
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
  assert.deepEqual({ pwMinX, pwMaxX, pwMinZ, pwMaxZ }, { pwMinX: 31, pwMaxX: 40, pwMinZ: 11, pwMaxZ: 21 });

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

  // Act 2: Узел КИПиА + Secret Sector-0 archive
  map.setBlastDoorOpen('door_chase_in', true);
  map.rebuildNavGrid();
  const puzzleCenter = map.cellToWorld(35.5, 16.0);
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
    ['vent_hall', 51.0, -4.0],
    ['foundry', 65.5, 6.5],
    ['tool_crib', 65.0, 17.0],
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

test('coupled 4-valve puzzle is solvable from [1,1,1,1] with clicks [2,2,4,4]', () => {
  const map = createFactoryMap();
  const vals = map.puzzleValves.map((v) => v.value);
  assert.deepEqual(vals, [1, 1, 1, 1]);

  const clicks = [2, 2, 4, 4];
  clicks.forEach((count, vi) => {
    for (let c = 0; c < count; c++) {
      for (const targetIdx of map.puzzleValves[vi].couplesTo) {
        vals[targetIdx] = (vals[targetIdx] % 5) + 1;
      }
    }
  });
  const targets = map.puzzleValves.map((v) => v.target);
  assert.deepEqual(vals, targets);
  assert.deepEqual(targets, [3, 5, 2, 4]);
});
