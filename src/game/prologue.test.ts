import assert from 'node:assert/strict';
import test from 'node:test';
import { createPrologueMap, generateShiftPin, PROLOGUE_WALL_HEIGHT } from './prologueMap.ts';

test('generateShiftPin produces valid non-trivial 4-digit codes', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const pin = generateShiftPin();
    assert.match(pin, /^[1-9]\d{3}$/, `PIN ${pin} must be 4 digits starting with 1-9`);
    assert.ok(new Set(pin.split('')).size >= 3, `PIN ${pin} must have at least 3 distinct digits`);
    assert.notEqual(pin, '1234');
    assert.notEqual(pin, '4321');
    assert.notEqual(pin, '0317');
    seen.add(pin);
  }
  assert.ok(seen.size > 20, 'PIN generator should produce varied codes');
});

test('all 4 clue documents accurately embed the generated shift PIN', () => {
  const map = createPrologueMap('5821');
  assert.equal(map.pinCode, '5821');
  assert.equal(map.clues.length, 4);
  for (let i = 0; i < 4; i++) {
    const clue = map.clues[i];
    assert.equal(clue.digitIndex, i);
    assert.equal(clue.digit, '5821'[i]);
    assert.ok(
      clue.body.includes(`[ ${clue.digit} ]`),
      `Clue ${clue.id} body must contain [ ${clue.digit} ]`,
    );
  }
});

test('spawn, interactive objects, clues, notes, batteries, and tapes sit in walkable unobstructed cells', () => {
  const map = createPrologueMap('6394');
  const checkPoint = (label: string, x: number, z: number, radius = 0.35) => {
    const c = map.worldToCell(x, z);
    assert.equal(map.isWallCell(c.cx, c.cz), false, `${label} (${c.cx},${c.cz}) must not be inside a wall cell`);
    assert.equal(
      map.isSolidWorld(x, z, radius),
      false,
      `${label} at (${x.toFixed(2)},${z.toFixed(2)}) overlaps a solid wall, closed door, or prop collider`,
    );
  };

  checkPoint('spawn', map.spawnX, map.spawnZ, 0.45);
  checkPoint('fuelCan', map.fuelCan.x, map.fuelCan.z, 0.25);
  checkPoint('flashlightPickup', map.flashlightPickup.x, map.flashlightPickup.z, 0.25);
  checkPoint('radarPickup', map.radarPickup.x, map.radarPickup.z, 0.25);
  checkPoint('elevatorLever', map.elevatorLever.x, map.elevatorLever.z, 0.25);
  // Keypad is bolted flush onto the north wall face; verify standing spot right in front of it is unobstructed
  checkPoint('keypad front stand', map.keypad.x, map.keypad.z + 0.65, 0.35);

  for (const clue of map.clues) checkPoint(clue.id, clue.x, clue.z, 0.25);
  for (const note of map.notes) checkPoint(note.id, note.x, note.z, 0.25);
  for (const bat of map.batteries) checkPoint(bat.id, bat.x, bat.z, 0.2);
  for (const tape of map.tapes) checkPoint(tape.id, tape.x, tape.z, 0.25);

  // Generator hero prop itself has a collider, so confirm an adjacent walkable cell is unobstructed
  const gc = map.worldToCell(map.generator.x, map.generator.z);
  assert.equal(map.isWallCell(gc.cx, gc.cz), false, 'generator must sit inside a carved room');
  const standRight = { x: map.generator.x + 1.5, z: map.generator.z };
  assert.equal(map.isSolidWorld(standRight.x, standRight.z, 0.4), false, 'player must be able to stand next to generator');
});

test('progression doors gate dispatch and elevator cleanly via BFS reachability', () => {
  const map = createPrologueMap('7418');
  const start = map.worldToCell(map.spawnX, map.spawnZ);

  const canReach = (x: number, z: number) => {
    const g = map.worldToCell(x, z);
    return map.findCellPath(start.cx, start.cz, g.cx, g.cz).length > 0;
  };

  // Before power: vestibule, lobby, guard (clue 1), archive (clue 2), generator (clue 3), workshop (fuelCan), keypad reachable
  assert.equal(canReach(map.clues[0].x, map.clues[0].z), true, 'clue 1 (guard) must be reachable initially');
  assert.equal(canReach(map.clues[1].x, map.clues[1].z), true, 'clue 2 (archive) must be reachable initially');
  assert.equal(canReach(map.clues[2].x, map.clues[2].z), true, 'clue 3 (generator) must be reachable initially');
  assert.equal(canReach(map.fuelCan.x, map.fuelCan.z), true, 'fuel canister (workshop) must be reachable initially');
  assert.equal(canReach(map.flashlightPickup.x, map.flashlightPickup.z), true, 'flashlightPickup (vestibule) must be reachable initially');
  assert.equal(canReach(map.radarPickup.x, map.radarPickup.z), true, 'radarPickup (guard) must be reachable initially');
  assert.equal(canReach(map.generator.x, map.generator.z), true, 'generator must be reachable initially');
  assert.equal(canReach(map.keypad.x, map.keypad.z + 0.65), true, 'keypad standing spot must be reachable initially');
  for (const bat of map.batteries) assert.equal(canReach(bat.x, bat.z), true, `${bat.id} must be reachable`);
  for (const tape of map.tapes) assert.equal(canReach(tape.x, tape.z), true, `${tape.id} must be reachable`);
  for (const note of map.notes) assert.equal(canReach(note.x, note.z), true, `${note.id} must be reachable`);

  // Magnetic door blocks Dispatch (clue 4); elevator door blocks cabin (elevatorLever)
  assert.equal(canReach(map.clues[3].x, map.clues[3].z), false, 'clue 4 (dispatch) must be locked behind mag_door initially');
  assert.equal(canReach(map.elevatorLever.x, map.elevatorLever.z), false, 'elevatorLever must be locked behind elevator_door initially');

  // After starting generator: mag_door opens -> clue 4 reachable, elevator still locked
  map.setDoorOpen('mag_door', true);
  assert.equal(canReach(map.clues[3].x, map.clues[3].z), true, 'clue 4 (dispatch) must be reachable after generator starts');
  assert.equal(canReach(map.elevatorLever.x, map.elevatorLever.z), false, 'elevatorLever must stay locked until PIN is entered');

  // After entering PIN: elevator_door opens -> elevatorLever reachable
  map.setDoorOpen('elevator_door', true);
  assert.equal(canReach(map.elevatorLever.x, map.elevatorLever.z), true, 'elevatorLever must be reachable after elevator unlock');
});

test('props do not seal any doorway corridors or spawn area', () => {
  const map = createPrologueMap('2957');
  const doorwayCells: Array<[string, number, number]> = [
    ['lobby->guard', 16, 16],
    ['vestibule->guard', 15, 18],
    ['lobby->archive', 16, 12],
    ['guard->archive', 19, 13.5],
    ['lobby->generator (north)', 7, 13.5],
    ['lobby->generator (south)', 7, 16],
    ['generator->workshop', 4.5, 10],
    ['north gallery west', 8, 5.5],
    ['north gallery east', 15, 5.5],
  ];
  for (const [label, cx, cz] of doorwayCells) {
    const w = map.cellToWorld(cx, cz);
    assert.equal(
      map.isSolidWorld(w.x, w.z, 0.35),
      false,
      `Doorway ${label} at cell (${cx},${cz}) must be clear of prop colliders and walls`,
    );
  }
});

test('resetDynamicState resets doors, pickups, clues, and regenerates a valid PIN', () => {
  const map = createPrologueMap('4729');
  map.setDoorOpen('mag_door', true);
  map.setDoorOpen('elevator_door', true);
  map.fuelCan.collected = true;
  map.flashlightPickup.collected = true;
  map.radarPickup.collected = true;
  map.clues.forEach((c) => {
    c.found = true;
  });
  map.notes.forEach((n) => {
    n.read = true;
  });
  map.batteries.forEach((b) => {
    b.collected = true;
  });
  map.tapes.forEach((t) => {
    t.played = true;
  });

  map.resetDynamicState('8146');
  assert.equal(map.pinCode, '8146');
  assert.equal(map.fuelCan.collected, false);
  assert.equal(map.flashlightPickup.collected, false);
  assert.equal(map.radarPickup.collected, false);
  assert.equal(map.doors.every((d) => !d.open), true);
  assert.equal(map.clues.every((c, i) => !c.found && c.digit === '8146'[i]), true);
  assert.equal(map.notes.every((n) => !n.read), true);
  assert.equal(map.batteries.every((b) => !b.collected), true);
  assert.equal(map.tapes.every((t) => !t.played), true);
});

test('every prologue door is flanked by solid walls so it cannot be bypassed', () => {
  const map = createPrologueMap('5392');
  for (const d of map.doors) {
    assert.equal(d.axis, 'z', `door ${d.id} expected axis z`);
    const leftWallCx = Math.floor(d.cx - d.widthCells / 2 - 0.1);
    const rightWallCx = Math.ceil(d.cx + d.widthCells / 2 + 0.1);
    const doorCz = Math.round(d.cz);
    // For fractional cz (like 10.45 between row 10 and 11), check row floor(cz)
    const row = Math.floor(d.cz);
    assert.equal(
      map.isWallCell(leftWallCx, row),
      true,
      `Door ${d.id} left jamb (${leftWallCx},${row}) must be a solid wall (doorCz=${doorCz})`,
    );
    assert.equal(
      map.isWallCell(rightWallCx, row),
      true,
      `Door ${d.id} right jamb (${rightWallCx},${row}) must be a solid wall (doorCz=${doorCz})`,
    );
  }
});

test('every light sits inside a carved room and every prop lies inside map bounds', () => {
  const map = createPrologueMap('6814');
  for (let i = 0; i < map.lights.length; i++) {
    const l = map.lights[i];
    const c = map.worldToCell(l.x, l.z);
    assert.equal(
      map.isWallCell(c.cx, c.cz),
      false,
      `Light #${i} (${l.kind}) at cell (${c.cx},${c.cz}) must not sit inside a solid wall`,
    );
  }
  for (const p of map.props) {
    const c = map.worldToCell(p.x, p.z);
    assert.equal(
      c.cx >= 1 && c.cx <= map.width - 2 && c.cz >= 1 && c.cz <= map.height - 2,
      true,
      `Prop ${p.id} (${p.model}) at (${c.cx},${c.cz}) must be inside interior bounds`,
    );
  }
});

test('all 4 clue rooms and workshop contain distinct zone labels and valid world coords', () => {
  const map = createPrologueMap('3926');
  const seenZones = new Set<string>();
  for (const clue of map.clues) {
    const z = map.getZoneAt(clue.x, clue.z);
    assert.equal(z, clue.zone, `Clue ${clue.id} must sit in declared zone ${clue.zone}`);
    assert.equal(seenZones.has(z), false, `Each clue should occupy a unique zone (${z} duplicated)`);
    seenZones.add(z);
  }
  assert.equal(map.getZoneAt(map.fuelCan.x, map.fuelCan.z), 'prologue_workshop');
  assert.equal(map.getZoneAt(map.generator.x, map.generator.z), 'prologue_generator');
  assert.equal(map.getZoneAt(map.elevatorLever.x, map.elevatorLever.z), 'prologue_elevator');
});

test('wall-mounted props, keypad, ceiling lights, and parent attachments are flush and grounded', () => {
  const map = createPrologueMap('5183');
  const wallModels = new Set(['industrial_wall_lamp', 'fire_alarm', 'security_camera', 'power_box']);
  const ids = new Set(map.props.map((p) => p.id));

  for (const p of map.props) {
    if (p.mountOnParentId) {
      assert.equal(ids.has(p.mountOnParentId), true, `${p.id} references missing parent ${p.mountOnParentId}`);
    }
    if (!wallModels.has(p.model)) continue;
    const fx = Math.sin(p.rotY);
    const fz = Math.cos(p.rotY);
    assert.equal(map.isSolidWorld(p.x - fx * 0.25, p.z - fz * 0.25, 0.05), true, `${p.id} back must touch solid wall`);
    assert.equal(map.isSolidWorld(p.x + fx * 0.55, p.z + fz * 0.55, 0.05), false, `${p.id} front must face open air`);
  }

  // Keypad flush against north wall facing south
  const kp = map.keypad;
  assert.equal(map.isSolidWorld(kp.x - Math.sin(kp.rotY) * 0.25, kp.z - Math.cos(kp.rotY) * 0.25, 0.05), true, 'keypad back must touch solid wall');
  assert.equal(map.isSolidWorld(kp.x + Math.sin(kp.rotY) * 0.55, kp.z + Math.cos(kp.rotY) * 0.55, 0.05), false, 'keypad front must face open lobby');

  // Ceiling lights anchored cleanly near wall height
  for (const l of map.lights) {
    if (l.kind === 'elevator' || l.kind === 'stove') continue;
    const gap = PROLOGUE_WALL_HEIGHT - l.y;
    assert.equal(gap >= 0 && gap <= 0.25, true, `Light ${l.kind} floats ${gap.toFixed(2)}m below ceiling`);
  }
});
