import * as THREE from 'three';
import { assetUrl } from './assetUrl';

export const SANYA_MODEL_URL = assetUrl('assets/models/sanya/scene.gltf');
export const SANYA_TARGET_HEIGHT = 1.72;

export type SanyaBoneKey =
  | 'hips'
  | 'spine'
  | 'spine1'
  | 'spine2'
  | 'neck'
  | 'head'
  | 'leftShoulder'
  | 'leftArm'
  | 'leftForeArm'
  | 'leftHand'
  | 'leftHandIndex1'
  | 'leftHandIndex2'
  | 'leftHandIndex3'
  | 'rightShoulder'
  | 'rightArm'
  | 'rightForeArm'
  | 'rightHand'
  | 'rightHandIndex1'
  | 'rightHandIndex2'
  | 'rightHandIndex3'
  | 'leftUpLeg'
  | 'leftLeg'
  | 'leftFoot'
  | 'leftToe'
  | 'rightUpLeg'
  | 'rightLeg'
  | 'rightFoot'
  | 'rightToe';

export interface SanyaPlacement {
  scale: number;
  groundOffsetY: number;
}

export interface SanyaPoseAngles {
  hipsOffsetY: number;
  hipsPitchX: number;
  spinePitchX: number;
  spine1YawY: number;
  spine2PitchX: number;
  leftArmZ: number;
  leftArmX: number;
  leftForeArmX: number;
  rightArmZ: number;
  rightArmX: number;
  rightForeArmX: number;
  leftUpLegX: number;
  leftLegX: number;
  leftFootX: number;
  rightUpLegX: number;
  rightLegX: number;
  rightFootX: number;
  headScale: number;
}

export interface SanyaPoseInput {
  time: number;
  moveSpeed: number;
  crouchAmount: number;
  sprinting: boolean;
  bobPhase: number;
  hideHead: boolean;
  /** Pull skeletal arms slightly behind/down when IK is inactive. */
  firstPersonArms?: boolean;
}

export interface SanyaArmIKTargets {
  /** Desired wrist position in player-root local space (facing -Z, +X right, +Y up, feet at y=0). */
  rightWristRoot?: THREE.Vector3 | null;
  rightElbowPoleRoot?: THREE.Vector3;
  rightGripCurl?: number;
  rightFingersDirRoot?: THREE.Vector3;
  rightPalmNormalRoot?: THREE.Vector3;
  /** Desired left wrist position in player-root local space. */
  leftWristRoot?: THREE.Vector3 | null;
  leftElbowPoleRoot?: THREE.Vector3;
  leftGripCurl?: number;
  leftFingersDirRoot?: THREE.Vector3;
  leftPalmNormalRoot?: THREE.Vector3;
}

/**
 * Strips Mixamo prefix ("mixamorig:") and Sketchfab numeric suffixes ("_01", "_024")
 * so bone lookup works cleanly across GLTF exports.
 */
export function normalizeBoneKey(rawName: string): SanyaBoneKey | null {
  const stripped = rawName
    .replace(/^mixamorig[:_\s]?/i, '')
    .replace(/_\d+$/, '')
    .toLowerCase();

  switch (stripped) {
    case 'hips':
      return 'hips';
    case 'spine':
      return 'spine';
    case 'spine1':
      return 'spine1';
    case 'spine2':
      return 'spine2';
    case 'neck':
      return 'neck';
    case 'head':
      return 'head';
    case 'leftshoulder':
      return 'leftShoulder';
    case 'leftarm':
      return 'leftArm';
    case 'leftforearm':
      return 'leftForeArm';
    case 'lefthand':
      return 'leftHand';
    case 'lefthandindex1':
      return 'leftHandIndex1';
    case 'lefthandindex2':
      return 'leftHandIndex2';
    case 'lefthandindex3':
      return 'leftHandIndex3';
    case 'rightshoulder':
      return 'rightShoulder';
    case 'rightarm':
      return 'rightArm';
    case 'rightforearm':
      return 'rightForeArm';
    case 'righthand':
      return 'rightHand';
    case 'righthandindex1':
      return 'rightHandIndex1';
    case 'righthandindex2':
      return 'rightHandIndex2';
    case 'righthandindex3':
      return 'rightHandIndex3';
    case 'leftupleg':
      return 'leftUpLeg';
    case 'leftleg':
      return 'leftLeg';
    case 'leftfoot':
      return 'leftFoot';
    case 'lefttoebase':
      return 'leftToe';
    case 'rightupleg':
      return 'rightUpLeg';
    case 'rightleg':
      return 'rightLeg';
    case 'rightfoot':
      return 'rightFoot';
    case 'righttoebase':
      return 'rightToe';
    default:
      return null;
  }
}

/**
 * Computes uniform scale and vertical offset so Sanya's boots sit exactly at y = 0
 * and his proportions stay completely undistorted.
 */
export function computeSanyaPlacement(
  boxMinY: number,
  boxMaxY: number,
  targetHeight = SANYA_TARGET_HEIGHT,
): SanyaPlacement {
  const rawHeight = Math.max(0.1, boxMaxY - boxMinY);
  const scale = targetHeight / rawHeight;
  return {
    scale,
    groundOffsetY: -boxMinY * scale,
  };
}

/**
 * Computes anatomical pose deltas in Sanya's native model-root frame:
 *   +X = Sanya's left
 *   +Y = up
 *   +Z = forward (facing direction before the wrapper rotates PI to face -Z)
 */
export function computeSanyaPose(input: SanyaPoseInput): SanyaPoseAngles {
  const moveFactor = Math.max(0, Math.min(1, input.moveSpeed / 4.2));
  const crouch = Math.max(0, Math.min(1, input.crouchAmount));
  const sprintBoost = input.sprinting ? 1.32 : 1.0;

  // Clear, grounded stride visible both looking down and from third-person angles
  const stride = Math.sin(input.bobPhase) * 0.56 * moveFactor * sprintBoost;
  const breath = Math.sin(input.time * 2.1);

  const leftSwing = stride;
  const rightSwing = -stride;

  // Phase-aligned knee flexion: bends strongly through mid-swing to clear the concrete, extends cleanly at heel strike and push-off
  const leftKneeWalk = Math.max(0, Math.cos(input.bobPhase - 0.25)) * 0.58 * moveFactor * sprintBoost;
  const rightKneeWalk = Math.max(0, -Math.cos(input.bobPhase - 0.25)) * 0.58 * moveFactor * sprintBoost;

  const crouchThigh = crouch * 0.72;
  const crouchKnee = crouch * 1.18;
  const crouchAnkle = crouch * 0.46;

  const leftUpLegX = -leftSwing - crouchThigh;
  const rightUpLegX = -rightSwing - crouchThigh;
  const leftLegX = leftKneeWalk + crouchKnee;
  const rightLegX = rightKneeWalk + crouchKnee;

  // Counter-rotate ankles so work-boot soles stay flat & grounded on concrete
  const leftFootX = Math.max(-0.55, Math.min(0.65, -leftKneeWalk * 0.42 + leftSwing * 0.28 - crouchAnkle));
  const rightFootX = Math.max(-0.55, Math.min(0.65, -rightKneeWalk * 0.42 + rightSwing * 0.28 - crouchAnkle));

  // Billy's native rest pose is already an A-pose (~0.95 rad out from vertical).
  const fpBack = input.firstPersonArms ? 0.32 : 0.0;
  const fpTuck = input.firstPersonArms ? 0.06 : 0.0;
  const armSwing = stride * 0.45;

  const leftArmZ = -0.78 - fpTuck + breath * 0.012;
  const rightArmZ = 0.78 + fpTuck - breath * 0.012;
  const leftArmX = -armSwing + fpBack;
  const rightArmX = armSwing + fpBack;
  const leftForeArmX = -0.24 - moveFactor * 0.16;
  const rightForeArmX = -0.24 - moveFactor * 0.16;

  // Crisp vertical walk bob & deep crouch hip drop matching camera crouch height
  const walkBob = Math.abs(Math.sin(input.bobPhase)) * 0.042 * moveFactor;
  const hipsOffsetY = -crouch * 0.56 - walkBob;

  return {
    hipsOffsetY,
    hipsPitchX: crouch * 0.24,
    spinePitchX: crouch * 0.14 + (input.sprinting ? 0.09 : 0) + breath * 0.012,
    spine1YawY: Math.sin(input.bobPhase) * 0.075 * moveFactor,
    spine2PitchX: breath * 0.014,
    leftArmZ,
    leftArmX,
    leftForeArmX,
    rightArmZ,
    rightArmX,
    rightForeArmX,
    leftUpLegX,
    leftLegX,
    leftFootX,
    rightUpLegX,
    rightLegX,
    rightFootX,
    headScale: input.hideHead ? 0.0001 : 1.0,
  };
}

interface CapturedBone {
  bone: THREE.Bone;
  restLocalQ: THREE.Quaternion;
  restLocalPos: THREE.Vector3;
  restLocalScale: THREE.Vector3;
  parentInModelRestQ: THREE.Quaternion;
  parentInModelRestQInv: THREE.Quaternion;
  metersToLocalScale: number;
}

export interface SanyaRigController {
  bones: Partial<Record<SanyaBoneKey, CapturedBone>>;
  applyPose: (pose: SanyaPoseAngles, armIK?: SanyaArmIKTargets) => void;
  getHandWorldPosition: (side: 'left' | 'right', out: THREE.Vector3) => boolean;
  getHandWorldQuaternion: (side: 'left' | 'right', out: THREE.Quaternion) => boolean;
  resetToRest: () => void;
}

const _qModel = new THREE.Quaternion();
const _qTemp1 = new THREE.Quaternion();
const _qTemp2 = new THREE.Quaternion();
const _eulerModel = new THREE.Euler(0, 0, 0, 'ZYX');
const _vScale = new THREE.Vector3();

// Reusable scratch vectors/quaternions for zero-allocation 2-bone IK
const _aWorld = new THREE.Vector3();
const _bWorld = new THREE.Vector3();
const _cWorld = new THREE.Vector3();
const _tWorld = new THREE.Vector3();
const _pWorld = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _pole = new THREE.Vector3();
const _elbowWorld = new THREE.Vector3();
const _curDir = new THREE.Vector3();
const _desDir = new THREE.Vector3();
const _parentWQ = new THREE.Quaternion();
const _parentWQInv = new THREE.Quaternion();
const _boneWQ = new THREE.Quaternion();
const _deltaWQ = new THREE.Quaternion();
const _newBoneWQ = new THREE.Quaternion();
const _qLocal = new THREE.Quaternion();
const _basisX = new THREE.Vector3();
const _basisY = new THREE.Vector3();
const _basisZ = new THREE.Vector3();
const _basisMat = new THREE.Matrix4();
const _rootWQ = new THREE.Quaternion();
const _defaultPoleR = new THREE.Vector3(0.42, 1.12, 0.06);
const _defaultPoleL = new THREE.Vector3(-0.42, 1.12, 0.06);

export function modelDeltaToLocalDelta(
  qModelDelta: THREE.Quaternion,
  parentInModelRestQ: THREE.Quaternion,
  parentInModelRestQInv: THREE.Quaternion,
  out: THREE.Quaternion,
): THREE.Quaternion {
  return out.copy(parentInModelRestQInv).multiply(qModelDelta).multiply(parentInModelRestQ);
}

/**
 * Computes exact elbow world position using the Law of Cosines for a 2-bone chain.
 */
export function solveTwoBoneElbow(
  shoulder: THREE.Vector3,
  target: THREE.Vector3,
  poleHint: THREE.Vector3,
  upperLen: number,
  foreLen: number,
  outElbow: THREE.Vector3,
): THREE.Vector3 {
  _dir.copy(target).sub(shoulder);
  const rawDist = _dir.length();
  if (rawDist < 1e-4) {
    _dir.set(0, -1, 0);
  } else {
    _dir.divideScalar(rawDist);
  }

  const minDist = Math.abs(upperLen - foreLen) + 0.008;
  const maxDist = Math.max(minDist, upperLen + foreLen - 0.004);
  const dist = Math.max(minDist, Math.min(maxDist, rawDist));

  const cosAlpha = Math.max(
    -1,
    Math.min(1, (upperLen * upperLen + dist * dist - foreLen * foreLen) / (2 * upperLen * dist)),
  );
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

  // Project pole vector perpendicular to shoulder->target axis
  _pole.copy(poleHint).sub(shoulder);
  const proj = _pole.dot(_dir);
  _pole.addScaledVector(_dir, -proj);
  if (_pole.lengthSq() < 1e-6) {
    _pole.set(0, -1, 0);
  }
  _pole.normalize();

  return outElbow
    .copy(shoulder)
    .addScaledVector(_dir, upperLen * cosAlpha)
    .addScaledVector(_pole, upperLen * sinAlpha);
}

/**
 * Rotates a bone cleanly in world space so the vector from `bone` to `childBone` aligns with `desiredWorldDir`.
 */
function aimBoneTowardWorldPoint(bone: THREE.Bone, childBone: THREE.Bone, targetWorldPoint: THREE.Vector3) {
  bone.parent?.updateMatrixWorld(true);
  bone.getWorldPosition(_aWorld);
  childBone.getWorldPosition(_bWorld);
  _curDir.copy(_bWorld).sub(_aWorld);
  _desDir.copy(targetWorldPoint).sub(_aWorld);
  if (_curDir.lengthSq() < 1e-8 || _desDir.lengthSq() < 1e-8) return;
  _curDir.normalize();
  _desDir.normalize();

  _deltaWQ.setFromUnitVectors(_curDir, _desDir);
  bone.getWorldQuaternion(_boneWQ);
  _newBoneWQ.copy(_deltaWQ).multiply(_boneWQ);

  if (bone.parent) {
    bone.parent.getWorldQuaternion(_parentWQ);
    _parentWQInv.copy(_parentWQ).invert();
    bone.quaternion.copy(_parentWQInv).multiply(_newBoneWQ);
  } else {
    bone.quaternion.copy(_newBoneWQ);
  }
  bone.updateMatrixWorld(true);
}

/**
 * Discovers all Mixamo bones inside Sanya's loaded GLTF scene, captures rest transforms,
 * and returns a zero-allocation pose + 2-bone arm IK controller.
 */
export function createSanyaRigController(modelRoot: THREE.Object3D): SanyaRigController {
  modelRoot.updateMatrixWorld(true);

  const rootWorldQ = new THREE.Quaternion();
  modelRoot.getWorldQuaternion(rootWorldQ);
  const rootWorldQInv = rootWorldQ.clone().invert();

  const bones: Partial<Record<SanyaBoneKey, CapturedBone>> = {};

  modelRoot.traverse((obj) => {
    if (!(obj as THREE.Bone).isBone) return;
    const bone = obj as THREE.Bone;
    const key = normalizeBoneKey(bone.name);
    if (!key || bones[key]) return;

    const parentWorldQ = new THREE.Quaternion();
    const parentWorldScale = new THREE.Vector3(1, 1, 1);
    if (bone.parent) {
      bone.parent.getWorldQuaternion(parentWorldQ);
      bone.parent.getWorldScale(parentWorldScale);
    }

    const parentInModelRestQ = rootWorldQInv.clone().multiply(parentWorldQ);
    const parentInModelRestQInv = parentInModelRestQ.clone().invert();
    const avgParentScale = Math.max(
      1e-5,
      (Math.abs(parentWorldScale.x) + Math.abs(parentWorldScale.y) + Math.abs(parentWorldScale.z)) / 3,
    );

    bones[key] = {
      bone,
      restLocalQ: bone.quaternion.clone(),
      restLocalPos: bone.position.clone(),
      restLocalScale: bone.scale.clone(),
      parentInModelRestQ,
      parentInModelRestQInv,
      metersToLocalScale: 1 / avgParentScale,
    };
  });

  const applyBoneModelEuler = (
    key: SanyaBoneKey,
    rx: number,
    ry: number,
    rz: number,
    order: THREE.EulerOrder = 'XYZ',
  ) => {
    const entry = bones[key];
    if (!entry) return;
    _eulerModel.set(rx, ry, rz, order);
    _qModel.setFromEuler(_eulerModel);
    modelDeltaToLocalDelta(_qModel, entry.parentInModelRestQ, entry.parentInModelRestQInv, _qTemp1);
    _qTemp2.copy(_qTemp1).multiply(entry.restLocalQ);
    entry.bone.quaternion.copy(_qTemp2);
  };

  const applyBoneLocalEuler = (
    key: SanyaBoneKey,
    rx: number,
    ry: number,
    rz: number,
  ) => {
    const entry = bones[key];
    if (!entry) return;
    _eulerModel.set(rx, ry, rz, 'XYZ');
    _qLocal.setFromEuler(_eulerModel);
    entry.bone.quaternion.copy(entry.restLocalQ).multiply(_qLocal);
  };

  const orientHandInRootFrame = (
    hand: THREE.Bone,
    fingersDirRoot: THREE.Vector3,
    palmNormalRoot: THREE.Vector3,
    rootObj: THREE.Object3D,
  ) => {
    rootObj.getWorldQuaternion(_rootWQ);
    // Billy's hand bones use local +Y along fingers, local +Z out of palm, local +X = Y x Z
    _basisY.copy(fingersDirRoot).normalize().applyQuaternion(_rootWQ);
    _basisZ.copy(palmNormalRoot).normalize().applyQuaternion(_rootWQ);
    _basisX.crossVectors(_basisY, _basisZ);
    if (_basisX.lengthSq() < 1e-6) return;
    _basisX.normalize();
    _basisZ.crossVectors(_basisX, _basisY).normalize();
    _basisMat.makeBasis(_basisX, _basisY, _basisZ);
    _newBoneWQ.setFromRotationMatrix(_basisMat);

    if (hand.parent) {
      hand.parent.updateMatrixWorld(true);
      hand.parent.getWorldQuaternion(_parentWQ);
      _parentWQInv.copy(_parentWQ).invert();
      hand.quaternion.copy(_parentWQInv).multiply(_newBoneWQ);
    } else {
      hand.quaternion.copy(_newBoneWQ);
    }
    hand.updateMatrixWorld(true);
  };

  const solveSideArmIK = (
    side: 'left' | 'right',
    targetRootLocal: THREE.Vector3,
    poleRootLocal: THREE.Vector3,
    gripCurl: number,
    rootObj: THREE.Object3D,
    fingersDirRoot?: THREE.Vector3,
    palmNormalRoot?: THREE.Vector3,
  ) => {
    const upperKey: SanyaBoneKey = side === 'right' ? 'rightArm' : 'leftArm';
    const foreKey: SanyaBoneKey = side === 'right' ? 'rightForeArm' : 'leftForeArm';
    const handKey: SanyaBoneKey = side === 'right' ? 'rightHand' : 'leftHand';
    const idx1Key: SanyaBoneKey = side === 'right' ? 'rightHandIndex1' : 'leftHandIndex1';
    const idx2Key: SanyaBoneKey = side === 'right' ? 'rightHandIndex2' : 'leftHandIndex2';
    const idx3Key: SanyaBoneKey = side === 'right' ? 'rightHandIndex3' : 'leftHandIndex3';

    const upper = bones[upperKey]?.bone;
    const fore = bones[foreKey]?.bone;
    const hand = bones[handKey]?.bone;
    if (!upper || !fore || !hand) return;

    rootObj.updateMatrixWorld(true);
    _tWorld.copy(targetRootLocal);
    _pWorld.copy(poleRootLocal);
    rootObj.localToWorld(_tWorld);
    rootObj.localToWorld(_pWorld);

    upper.getWorldPosition(_aWorld);
    fore.getWorldPosition(_bWorld);
    hand.getWorldPosition(_cWorld);

    const upperLen = _aWorld.distanceTo(_bWorld);
    const foreLen = _bWorld.distanceTo(_cWorld);

    solveTwoBoneElbow(_aWorld, _tWorld, _pWorld, upperLen, foreLen, _elbowWorld);
    aimBoneTowardWorldPoint(upper, fore, _elbowWorld);
    aimBoneTowardWorldPoint(fore, hand, _tWorld);

    if (fingersDirRoot && palmNormalRoot) {
      orientHandInRootFrame(hand, fingersDirRoot, palmNormalRoot, rootObj);
    }

    // Curl fingers around bone-local +X axis so +Y (fingertips) bends directly INTO +Z (palm)!
    if (bones[idx1Key]) {
      applyBoneLocalEuler(idx1Key, gripCurl * 0.72, 0, 0);
    }
    if (bones[idx2Key]) {
      applyBoneLocalEuler(idx2Key, gripCurl * 1.02, 0, 0);
    }
    if (bones[idx3Key]) {
      applyBoneLocalEuler(idx3Key, gripCurl * 0.85, 0, 0);
    }
    hand.updateMatrixWorld(true);
  };

  const applyPose = (pose: SanyaPoseAngles, armIK?: SanyaArmIKTargets) => {
    const hips = bones.hips;
    if (hips) {
      hips.bone.position.copy(hips.restLocalPos);
      hips.bone.position.y += pose.hipsOffsetY * hips.metersToLocalScale;
      applyBoneModelEuler('hips', pose.hipsPitchX, 0, 0);
    }

    applyBoneModelEuler('spine', pose.spinePitchX, 0, 0);
    applyBoneModelEuler('spine1', 0, pose.spine1YawY, 0);
    applyBoneModelEuler('spine2', pose.spine2PitchX, 0, 0);

    // Default relaxed arm hang (used when IK target isn't supplied or arm is stowed)
    applyBoneModelEuler('leftArm', pose.leftArmX, 0, pose.leftArmZ, 'XZY');
    applyBoneModelEuler('leftForeArm', pose.leftForeArmX, 0, 0);
    applyBoneModelEuler('rightArm', pose.rightArmX, 0, pose.rightArmZ, 'XZY');
    applyBoneModelEuler('rightForeArm', pose.rightForeArmX, 0, 0);
    if (bones.leftHand) bones.leftHand.bone.quaternion.copy(bones.leftHand.restLocalQ);
    if (bones.rightHand) bones.rightHand.bone.quaternion.copy(bones.rightHand.restLocalQ);
    if (bones.leftHandIndex1) bones.leftHandIndex1.bone.quaternion.copy(bones.leftHandIndex1.restLocalQ);
    if (bones.leftHandIndex2) bones.leftHandIndex2.bone.quaternion.copy(bones.leftHandIndex2.restLocalQ);
    if (bones.leftHandIndex3) bones.leftHandIndex3.bone.quaternion.copy(bones.leftHandIndex3.restLocalQ);
    if (bones.rightHandIndex1) bones.rightHandIndex1.bone.quaternion.copy(bones.rightHandIndex1.restLocalQ);
    if (bones.rightHandIndex2) bones.rightHandIndex2.bone.quaternion.copy(bones.rightHandIndex2.restLocalQ);
    if (bones.rightHandIndex3) bones.rightHandIndex3.bone.quaternion.copy(bones.rightHandIndex3.restLocalQ);

    // Legs & knees
    applyBoneModelEuler('leftUpLeg', pose.leftUpLegX, 0, 0);
    applyBoneModelEuler('leftLeg', pose.leftLegX, 0, 0);
    applyBoneModelEuler('leftFoot', pose.leftFootX, 0, 0);

    applyBoneModelEuler('rightUpLeg', pose.rightUpLegX, 0, 0);
    applyBoneModelEuler('rightLeg', pose.rightLegX, 0, 0);
    applyBoneModelEuler('rightFoot', pose.rightFootX, 0, 0);

    // Hide head & upper neck rim cleanly in first-person camera view so nothing clips forward/downward vision
    const head = bones.head;
    if (head) {
      _vScale.copy(head.restLocalScale).multiplyScalar(pose.headScale);
      head.bone.scale.copy(_vScale);
    }
    const neck = bones.neck;
    if (neck) {
      const neckFactor = pose.headScale < 0.5 ? 0.0001 : 1.0;
      _vScale.copy(neck.restLocalScale).multiplyScalar(neckFactor);
      neck.bone.scale.copy(_vScale);
    }

    // Apply exact 2-bone analytical IK for Billy's real arms holding flashlight & radar!
    if (armIK) {
      // Walk up two levels (rawScene -> facingWrapper -> sanyaAnchor -> playerRoot) so targets match player local space
      const rootObj = modelRoot.parent?.parent?.parent ?? modelRoot;
      if (armIK.rightWristRoot) {
        solveSideArmIK(
          'right',
          armIK.rightWristRoot,
          armIK.rightElbowPoleRoot ?? _defaultPoleR,
          armIK.rightGripCurl ?? 0.65,
          rootObj,
          armIK.rightFingersDirRoot,
          armIK.rightPalmNormalRoot,
        );
      }
      if (armIK.leftWristRoot) {
        solveSideArmIK(
          'left',
          armIK.leftWristRoot,
          armIK.leftElbowPoleRoot ?? _defaultPoleL,
          armIK.leftGripCurl ?? 0.45,
          rootObj,
          armIK.leftFingersDirRoot,
          armIK.leftPalmNormalRoot,
        );
      }
    }
  };

  const getHandWorldPosition = (side: 'left' | 'right', out: THREE.Vector3): boolean => {
    const key: SanyaBoneKey = side === 'right' ? 'rightHand' : 'leftHand';
    const hand = bones[key]?.bone;
    if (!hand) return false;
    hand.getWorldPosition(out);
    return true;
  };

  const getHandWorldQuaternion = (side: 'left' | 'right', out: THREE.Quaternion): boolean => {
    const key: SanyaBoneKey = side === 'right' ? 'rightHand' : 'leftHand';
    const hand = bones[key]?.bone;
    if (!hand) return false;
    hand.getWorldQuaternion(out);
    return true;
  };

  const resetToRest = () => {
    Object.values(bones).forEach((entry) => {
      if (!entry) return;
      entry.bone.quaternion.copy(entry.restLocalQ);
      entry.bone.position.copy(entry.restLocalPos);
      entry.bone.scale.copy(entry.restLocalScale);
    });
  };

  return {
    bones,
    applyPose,
    getHandWorldPosition,
    getHandWorldQuaternion,
    resetToRest,
  };
}
