import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { clamp, damp, wrapAngle } from '../core/math';
import { GROUPS } from '../core/physics';
import type { Input } from '../core/input';

import { buildRig, disposeRig, REST, type Look, type Rig } from './rig';
import type { Pose } from './drape';

export type { Look } from './rig';
const HALF = 0.57, RADIUS = 0.3, FEET = HALF + RADIUS;

export class Character {
  readonly object = new THREE.Group();
  readonly position = new THREE.Vector3();
  yaw = 0;
  speed = 0;
  grounded = true;
  readonly body: RAPIER.RigidBody;
  readonly collider: RAPIER.Collider;
  private ctrl: RAPIER.KinematicCharacterController;
  private rig: Rig;
  private pose: Pose = {
    chest: new THREE.Matrix4(), head: new THREE.Matrix4(), hipsY: REST.hips, trail: 0, sway: 0, flare: 0,
    legs: [0, 1].map(() => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]) as Pose['legs'],
  };
  private vel = new THREE.Vector3();
  private prev = new THREE.Vector3();
  /** Ramène une position dans la zone de promenade ; sans limite dans les scènes intérieures. */
  limite: ((x: number, z: number) => [number, number]) | null = null;
  /** Hauteur du terrain : glisser le long de la limite ne doit pas enfoncer dans une pente. */
  sol: ((x: number, z: number) => number) | null = null;
  /** Secondes depuis la dernière butée contre la limite. */
  butee = 9;
  private phase = 0;
  private air = 0;

  constructor(world: RAPIER.World, look: Look) {
    this.rig = buildRig(look);
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    this.collider = world.createCollider(RAPIER.ColliderDesc.capsule(HALF, RADIUS).setCollisionGroups(GROUPS.acteur), this.body);
    this.ctrl = world.createCharacterController(0.03);
    this.ctrl.enableAutostep(0.4, 0.15, false);
    this.ctrl.enableSnapToGround(0.35);
    this.ctrl.setMaxSlopeClimbAngle(0.87);
    this.ctrl.setMinSlopeSlideAngle(0.95);
    this.ctrl.setApplyImpulsesToDynamicBodies(false);
    this.object.add(this.rig.root);
  }

  /** Hauteur visée par la caméra au-dessus des pieds. */
  get regard() { return this.rig.regard ?? 1.52; }

  /** Ombre portée du personnage ; l'ombre douce sous ses pieds la remplace quand elle est coupée. */
  private porte = true;
  set ombre(on: boolean) { if (on === this.porte) return; this.porte = on; this.object.traverse((o) => { if (on ? o.userData.portait : o.castShadow) { o.userData.portait = true; o.castShadow = on; } }); }

  setLook(look: Look) {
    this.object.clear();
    disposeRig(this.rig);
    this.rig = buildRig(look);
    this.object.add(this.rig.root); this.porte = true;
  }

  teleport(x: number, y: number, z: number, yaw = this.yaw) {
    this.position.set(x, y, z); this.prev.copy(this.position); this.vel.set(0, 0, 0); this.yaw = yaw;
    this.body.setTranslation({ x, y: y + FEET + 0.03, z }, true);
    this.body.setNextKinematicTranslation({ x, y: y + FEET + 0.03, z });
  }

  setActive(on: boolean) { this.collider.setEnabled(on); this.object.visible = on; }

  step(dt: number, input: Input, camYaw: number) {
    this.prev.copy(this.position);
    const mag = Math.min(1, Math.hypot(input.moveX, input.moveY));
    const max = input.run ? 7.4 : 3.9;
    // Axes de la caméra : avant = (sin, cos), droite = (-cos, sin).
    const s = Math.sin(camYaw), c = Math.cos(camYaw);
    const tx = (s * input.moveY - c * input.moveX) * max, tz = (c * input.moveY + s * input.moveX) * max;
    const k = this.grounded ? 11 : 2.5;
    this.vel.x = damp(this.vel.x, tx, k, dt); this.vel.z = damp(this.vel.z, tz, k, dt);
    if (mag > 0.08) this.yaw += wrapAngle(Math.atan2(tx, tz) - this.yaw) * (1 - Math.exp(-13 * dt));
    this.vel.y = Math.max(-40, this.vel.y - 17 * dt);

    this.ctrl.computeColliderMovement(this.collider, { x: this.vel.x * dt, y: this.vel.y * dt, z: this.vel.z * dt }, undefined, undefined, (o) => o.handle !== this.collider.handle);
    const m = this.ctrl.computedMovement(), t = this.body.translation();
    this.grounded = this.ctrl.computedGrounded();
    if (this.grounded && this.vel.y < 0) this.vel.y = -2;
    const n = { x: t.x + m.x, y: t.y + m.y, z: t.z + m.z };
    this.butee += dt;
    if (this.limite) { const [x, z] = this.limite(n.x, n.z); if (Math.hypot(x - n.x, z - n.z) > 1e-4) { n.x = x; n.z = z; this.butee = 0; if (this.sol) n.y = Math.max(n.y, this.sol(x, z) + FEET + 0.03); } }
    this.body.setNextKinematicTranslation(n);
    this.position.set(n.x, n.y - FEET - 0.03, n.z);
    this.speed = Math.hypot(m.x, m.z) / dt;
  }

  render(alpha: number, dt: number) {
    this.object.position.lerpVectors(this.prev, this.position, alpha);
    this.object.rotation.y = this.yaw;
    const r = this.rig, v = this.speed, run = clamp((v - 3.6) / 3.4, 0, 1), amt = clamp(v / 2.2, 0, 1);
    this.air = damp(this.air, this.grounded ? 0 : 1, 12, dt);
    this.phase += dt * (v * (1.95 - run * 0.62)) / Math.sqrt(r.stride) * (r.cadence ?? 1);
    const p = this.phase, a = amt * (1 - this.air), S = Math.sin(p), sw = (0.6 + run * 0.16) * a * r.stride, breath = Math.sin(performance.now() / 900) * 0.02;
    const leg = (l: Rig['legL'], q: number) => {
      const sin = Math.sin(q), lift = Math.max(0, Math.cos(q));
      l.up.rotation.x = -sin * sw - run * 0.14 * a - this.air * 0.5;
      l.low.rotation.x = (lift * (0.5 + run * 0.12) + 0.1) * a * r.stride + this.air * 0.85;
      l.foot.rotation.x = -sin * 0.25 * a + this.air * 0.35;
    };
    leg(r.legL, p); leg(r.legR, p + Math.PI);
    const arm = (o: Rig['armL'], k: number) => {
      const w = r.armSwing;
      o.up.rotation.x = k * S * sw * 0.85 * w - this.air * 0.35 * w;
      o.up.rotation.z = Math.sign(o.up.position.x) * (r.holds ? 0.05 : 0.14 + this.air * 0.5 + run * 0.08);
      o.low.rotation.x = -0.16 - (a * (0.2 + run * 1.15) + this.air * 0.4) * w;
    };
    arm(r.armL, 1); arm(r.armR, -1);
    r.hips.position.y = REST.hips - a * 0.025 - run * 0.03 + Math.abs(Math.cos(p)) * (0.03 + run * 0.035) * a;
    r.hips.rotation.y = S * 0.1 * a;
    r.chest.rotation.set(0.03 + run * 0.17 * a + breath, -S * 0.14 * a, 0);
    r.head.rotation.set(-run * 0.1 * a, S * 0.05 * a, 0);
    this.drape(dt, a, run, S);
  }

  /** Transmet la pose du corps au tissu, avec un peu d'inertie. */
  private drape(dt: number, a: number, run: number, S: number) {
    const r = this.rig, q = this.pose;
    r.hips.updateMatrix(); r.chest.updateMatrix(); r.head.updateMatrix();
    const chest = new THREE.Matrix4().multiplyMatrices(r.hips.matrix, r.chest.matrix), head = new THREE.Matrix4().multiplyMatrices(chest, r.head.matrix);
    q.chest.copy(chest).multiply(new THREE.Matrix4().makeTranslation(0, -REST.chest, 0));
    q.head.copy(head).multiply(new THREE.Matrix4().makeTranslation(0, -REST.head, 0));
    q.hipsY = r.hips.position.y;
    q.trail = damp(q.trail, a * (0.04 + run * 0.05), 7, dt);
    q.sway = damp(q.sway, -S * 0.025 * a, 10, dt);
    q.flare = damp(q.flare, this.air, 9, dt);
    [r.legL, r.legR].forEach((l, i) => {
      const [hip, knee, ankle] = q.legs[i], t = l.up.rotation.x, b = t + l.low.rotation.x;
      hip.copy(l.up.position).applyMatrix4(r.hips.matrix);
      knee.set(hip.x, hip.y - Math.cos(t) * 0.42, hip.z - Math.sin(t) * 0.42);
      ankle.set(knee.x, knee.y - Math.cos(b) * 0.41, knee.z - Math.sin(b) * 0.41);
    });
    for (const d of r.drapes) d.update(q);
  }
}
