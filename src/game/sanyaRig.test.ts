import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three';
import {
  computeSanyaPlacement,
  computeSanyaPose,
  createSanyaRigController,
  normalizeBoneKey,
  solveTwoBoneElbow,
} from './sanyaRig.ts';

function buildRealBillyRigHierarchy() {
  const gltf = JSON.parse(fs.readFileSync('public/assets/models/sanya/scene.gltf', 'utf8'));
  const objects: THREE.Object3D[] = gltf.nodes.map((node: any, idx: number) => {
    const isBone = gltf.skins[0].joints.includes(idx);
    const obj = isBone ? new THREE.Bone() : new THREE.Object3D();
    obj.name = node.name || '';
    if (node.matrix) {
      const m = new THREE.Matrix4().fromArray(node.matrix);
      m.decompose(obj.position, obj.quaternion, obj.scale);
    } else {
      if (node.translation) obj.position.fromArray(node.translation);
      if (node.rotation) obj.quaternion.fromArray(node.rotation);
      if (node.scale) obj.scale.fromArray(node.scale);
    }
    return obj;
  });
  gltf.nodes.forEach((node: any, idx: number) => {
    if (node.children) {
      node.children.forEach((childIdx: number) => objects[idx].add(objects[childIdx]));
    }
  });
  const playerRoot = new THREE.Group();
  const sanyaAnchor = new THREE.Group();
  sanyaAnchor.position.set(0, 0, 0.14);
  const facingWrapper = new THREE.Group();
  facingWrapper.rotation.y = Math.PI;
  const rawScene = new THREE.Group();
  rawScene.add(objects[gltf.scenes[0].nodes[0]]);
  rawScene.scale.setScalar(1.033);
  facingWrapper.add(rawScene);
  sanyaAnchor.add(facingWrapper);
  playerRoot.add(sanyaAnchor);
  return { playerRoot, rawScene };
}

test('normalizeBoneKey maps Mixamo Sketchfab bone names cleanly', () => {
  assert.equal(normalizeBoneKey('mixamorig:Hips_01'), 'hips');
  assert.equal(normalizeBoneKey('mixamorigHips_01'), 'hips');
  assert.equal(normalizeBoneKey('mixamorig:Head_06'), 'head');
  assert.equal(normalizeBoneKey('mixamorigHead_06'), 'head');
  assert.equal(normalizeBoneKey('mixamorig:RightHand_019'), 'rightHand');
  assert.equal(normalizeBoneKey('mixamorigRightHand_019'), 'rightHand');
  assert.equal(normalizeBoneKey('mixamorig_LeftUpLeg_024'), 'leftUpLeg');
  assert.equal(normalizeBoneKey('mixamorig:RightHandIndex1_020'), 'rightHandIndex1');
  assert.equal(normalizeBoneKey('mixamorig:LeftHandIndex1_011'), 'leftHandIndex1');
  assert.equal(normalizeBoneKey('mixamorig:LeftFoot_026'), 'leftFoot');
  assert.equal(normalizeBoneKey('mixamorigLeftFoot_026'), 'leftFoot');
  assert.equal(normalizeBoneKey('mixamorig:LeftHandIndex4_end_015'), null);
});

test('computeSanyaPlacement grounds boots at y=0 without stretching', () => {
  const placement = computeSanyaPlacement(0.0119, 1.677, 1.72);
  assert.ok(placement.scale > 0.95 && placement.scale < 1.15);
  assert.ok(Math.abs(0.0119 * placement.scale + placement.groundOffsetY) < 1e-6);
  assert.ok(Math.abs(1.677 * placement.scale + placement.groundOffsetY - 1.72) < 1e-6);
});

test('solveTwoBoneElbow preserves exact bone lengths', () => {
  const s = new THREE.Vector3(0.18, 1.33, 0.14);
  const t = new THREE.Vector3(0.22, 1.46, -0.26);
  const pole = new THREE.Vector3(0.45, 1.08, 0.05);
  const elbow = new THREE.Vector3();
  solveTwoBoneElbow(s, t, pole, 0.21, 0.275, elbow);
  assert.ok(Math.abs(s.distanceTo(elbow) - 0.21) < 1e-4);
  assert.ok(Math.abs(elbow.distanceTo(t) - 0.275) < 1e-4);
  assert.ok(elbow.y < Math.max(s.y, t.y)); // elbow bends naturally downward, never up!
});

test('rig controller swings legs strongly and drives Billy real hands accurately to IK targets', () => {
  const { playerRoot, rawScene } = buildRealBillyRigHierarchy();
  const ctrl = createSanyaRigController(rawScene);

  playerRoot.updateMatrixWorld(true);
  const restLeftFoot = new THREE.Vector3();
  ctrl.bones.leftFoot!.bone.getWorldPosition(restLeftFoot);
  const restRightFoot = new THREE.Vector3();
  ctrl.bones.rightFoot!.bone.getWorldPosition(restRightFoot);

  const rightTarget = new THREE.Vector3(0.21, 1.44, -0.21);
  const leftTarget = new THREE.Vector3(-0.21, 1.44, -0.21);

  ctrl.applyPose(
    computeSanyaPose({
      time: 0,
      moveSpeed: 4.2,
      crouchAmount: 0,
      sprinting: false,
      bobPhase: Math.PI / 2,
      hideHead: true,
      firstPersonArms: true,
    }),
    {
      rightWristRoot: rightTarget,
      leftWristRoot: leftTarget,
      rightElbowPoleRoot: new THREE.Vector3(0.46, 1.1, 0.12),
      leftElbowPoleRoot: new THREE.Vector3(-0.46, 1.1, 0.12),
    },
  );
  playerRoot.updateMatrixWorld(true);

  // Verify Billy's real hands land directly on target positions (< 2cm error!)
  const actualRightHand = new THREE.Vector3();
  const actualLeftHand = new THREE.Vector3();
  assert.ok(ctrl.getHandWorldPosition('right', actualRightHand));
  assert.ok(ctrl.getHandWorldPosition('left', actualLeftHand));
  assert.ok(
    actualRightHand.distanceTo(rightTarget) < 0.02,
    `Right hand IK miss: ${actualRightHand.distanceTo(rightTarget).toFixed(4)}m`,
  );
  assert.ok(
    actualLeftHand.distanceTo(leftTarget) < 0.02,
    `Left hand IK miss: ${actualLeftHand.distanceTo(leftTarget).toFixed(4)}m`,
  );

  // Because facingWrapper rotated PI around Y, Sanya's forward is -Z!
  const poseLeftFoot = new THREE.Vector3();
  const poseRightFoot = new THREE.Vector3();
  ctrl.bones.leftFoot!.bone.getWorldPosition(poseLeftFoot);
  ctrl.bones.rightFoot!.bone.getWorldPosition(poseRightFoot);
  assert.ok(poseLeftFoot.z < restLeftFoot.z - 0.25, `Expected left foot striding forward (-Z): ${poseLeftFoot.z} vs ${restLeftFoot.z}`);
  assert.ok(poseRightFoot.z > restRightFoot.z + 0.25, `Expected right foot striding back (+Z): ${poseRightFoot.z} vs ${restRightFoot.z}`);
});
