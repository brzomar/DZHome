import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { clamp, damp, lerp } from '../core/math';
import { GROUPS } from '../core/physics';
import type { Input } from '../core/input';

const WHEEL_R = 0.31, TRACK = 0.7, FRONT = 1.16, REAR = -1.16, HUB_Y = -0.12;

function buildCar(color: string) {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.18 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#1b2a30', roughness: 0.08, metalness: 0.2, envMapIntensity: 2.2 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#d7d9d8', roughness: 0.22, metalness: 0.9, envMapIntensity: 2 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1b1b1c', roughness: 0.85 });
  const lamp = new THREE.MeshStandardMaterial({ color: '#fff6da', emissive: '#ffe9b0', emissiveIntensity: 0.15, roughness: 0.2 });
  const tail = new THREE.MeshStandardMaterial({ color: '#8f1712', emissive: '#ff2a18', emissiveIntensity: 0.25, roughness: 0.3 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };

  /** Profil latéral (longueur, hauteur) extrudé sur la largeur. */
  const profile = (draw: (s: THREE.Shape) => void, width: number, bevel: number) => {
    const s = new THREE.Shape(); draw(s);
    const e = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 14 });
    return e.translate(0, 0, -width / 2 + bevel).rotateY(-Math.PI / 2);
  };
  const arch = 0.39;
  add(profile((s) => {
    s.moveTo(1.76, -0.14);
    s.quadraticCurveTo(1.84, 0.16, 1.76, 0.33);
    s.quadraticCurveTo(1.35, 0.47, 0.74, 0.5);
    s.lineTo(-1.6, 0.52);
    s.quadraticCurveTo(-1.79, 0.46, -1.78, 0.2);
    s.lineTo(-1.75, -0.14);
    s.lineTo(REAR - arch, -0.14); s.absarc(REAR, -0.14, arch, Math.PI, 0, true);
    s.lineTo(FRONT - arch, -0.14); s.absarc(FRONT, -0.14, arch, Math.PI, 0, true);
    s.lineTo(1.76, -0.14);
  }, 1.56, 0.06), paint);
  const cabin = profile((s) => {
    s.moveTo(0.78, 0.48); s.lineTo(0.3, 0.98); s.quadraticCurveTo(0.22, 1.05, 0.08, 1.06);
    s.lineTo(-1.2, 1.05); s.quadraticCurveTo(-1.36, 1.03, -1.42, 0.92); s.lineTo(-1.62, 0.5); s.lineTo(0.78, 0.48);
  }, 1.44, 0.05);
  const taper = (geo: THREE.BufferGeometry) => { const p = geo.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - Math.max(0, p.getY(i) - 0.5) * 0.24)); geo.computeVertexNormals(); return geo; };
  add(taper(cabin), glass);
  // Pavillon et montants peints par-dessus le vitrage.
  add(taper(profile((s) => { s.moveTo(0.27, 1.03); s.quadraticCurveTo(0.18, 1.1, 0.05, 1.11); s.lineTo(-1.2, 1.1); s.quadraticCurveTo(-1.38, 1.08, -1.43, 0.98); s.lineTo(0.27, 1.0); }, 1.5, 0.05)), paint);
  for (const k of [-1, 1]) {
    const post = (z0: number, y0: number, z1: number, y1: number, w: number) => {
      const x = (y: number) => k * 0.735 * (1 - Math.max(0, y - 0.5) * 0.24);
      const a = new THREE.Vector3(x(y0), y0, z0), b = new THREE.Vector3(x(y1), y1, z1), d = b.clone().sub(a);
      const o = add(new THREE.BoxGeometry(0.035, d.length(), w), paint);
      o.position.copy(a).addScaledVector(d, 0.5);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    };
    post(0.8, 0.47, 0.27, 1.04, 0.065); post(-0.36, 0.48, -0.38, 1.05, 0.06); post(-1.04, 0.48, -1.0, 1.05, 0.05); post(-1.62, 0.48, -1.4, 1.02, 0.08);
    add(new THREE.BoxGeometry(0.012, 0.56, 0.012), dark, k * 0.781, 0.17, 0.66);
    add(new THREE.BoxGeometry(0.012, 0.56, 0.012), dark, k * 0.781, 0.17, -0.36);
    add(new THREE.BoxGeometry(0.03, 0.03, 0.14), chrome, k * 0.79, 0.35, -0.22);
    add(new THREE.BoxGeometry(0.02, 0.035, 3.1), chrome, k * 0.782, 0.03, 0);
    add(new THREE.BoxGeometry(0.16, 0.1, 0.05), chrome, k * 0.83, 0.58, 0.66);
    add(new THREE.CylinderGeometry(0.125, 0.125, 0.07, 24).rotateX(Math.PI / 2), chrome, k * 0.55, 0.2, 1.8);
    add(new THREE.SphereGeometry(0.11, 20, 12).scale(1, 1, 0.45), lamp, k * 0.55, 0.2, 1.83);
    add(new THREE.BoxGeometry(0.13, 0.22, 0.05), tail, k * 0.6, 0.24, -1.835);
  }
  for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.74, 0.018, 0.04), i % 4 ? dark : chrome, 0, 0.1 + i * 0.05, 1.85);
  add(new THREE.CapsuleGeometry(0.055, 1.46, 4, 10).rotateZ(Math.PI / 2), chrome, 0, -0.08, 1.88);
  add(new THREE.CapsuleGeometry(0.055, 1.46, 4, 10).rotateZ(Math.PI / 2), chrome, 0, -0.08, -1.9);
  add(new THREE.BoxGeometry(0.44, 0.1, 0.02), new THREE.MeshStandardMaterial({ color: '#f2efe4' }), 0, 0.05, -1.86);
  add(new THREE.BoxGeometry(1.36, 0.08, 3.3), dark, 0, -0.16, 0);

  const tyre = new THREE.TorusGeometry(WHEEL_R - 0.075, 0.075, 12, 28).rotateY(Math.PI / 2).scale(1.25, 1, 1);
  const disc = new THREE.CylinderGeometry(WHEEL_R - 0.09, WHEEL_R - 0.09, 0.12, 24).rotateZ(Math.PI / 2);
  const cap = new THREE.SphereGeometry(0.12, 18, 10).scale(0.62, 1, 1);
  const wheels = [0, 1, 2, 3].map(() => {
    const w = new THREE.Group();
    for (const [geo, m] of [[tyre, dark], [disc, new THREE.MeshStandardMaterial({ color: '#cfcac0', roughness: 0.5 })], [cap, chrome]] as const) { const o = new THREE.Mesh(geo, m); o.castShadow = true; w.add(o); }
    for (let i = 0; i < 6; i++) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.035, 0.05), dark); const a = (i / 6) * 6.28; o.position.set(0, Math.cos(a) * 0.17, Math.sin(a) * 0.17); w.add(o); }
    g.add(w); return w;
  });
  const beams = [-1, 1].map((k) => {
    const l = new THREE.SpotLight('#ffe6b8', 0, 46, 0.5, 0.6, 1.4);
    l.position.set(k * 0.55, 0.2, 1.9); l.target.position.set(k * 0.8, -0.9, 14); g.add(l, l.target); return l;
  });
  return { g, wheels, lamp, tail, beams };
}

export class Car {
  readonly object: THREE.Group;
  readonly position = new THREE.Vector3();
  readonly quaternion = new THREE.Quaternion();
  readonly body: RAPIER.RigidBody;
  /** Vitesse signée vers l'avant, en m/s. */
  speed = 0;
  private vc: RAPIER.DynamicRayCastVehicleController;
  private model = buildCar('#4f8f95');
  private prevP = new THREE.Vector3();
  private prevQ = new THREE.Quaternion();
  private steer = 0;
  private spin = 0;

  constructor(private world: RAPIER.World, x: number, y: number, z: number, yaw: number) {
    this.object = this.model.g;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y + 0.9, z).setRotation(q).setLinearDamping(0.08).setAngularDamping(1.2).setCanSleep(false));
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.76, 0.3, 1.8).setTranslation(0, 0.17, 0).setMass(0).setFriction(0.3).setCollisionGroups(GROUPS.acteur), this.body);
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.6, 0.28, 0.85).setTranslation(0, 0.78, -0.5).setMass(0).setFriction(0.3).setCollisionGroups(GROUPS.acteur), this.body);
    this.body.setAdditionalMassProperties(720, { x: 0, y: -0.18, z: 0.05 }, { x: 900, y: 1000, z: 340 }, { x: 0, y: 0, z: 0, w: 1 }, true);
    this.vc = world.createVehicleController(this.body);
    this.vc.indexUpAxis = 1;
    this.vc.setIndexForwardAxis = 2;
    for (const [sx, wz] of [[1, FRONT], [-1, FRONT], [1, REAR], [-1, REAR]]) {
      this.vc.addWheel({ x: sx * TRACK, y: HUB_Y + 0.22, z: wz }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, 0.3, WHEEL_R);
    }
    for (let i = 0; i < 4; i++) {
      this.vc.setWheelSuspensionStiffness(i, 26); this.vc.setWheelMaxSuspensionTravel(i, 0.22);
      this.vc.setWheelSuspensionCompression(i, 2.4); this.vc.setWheelSuspensionRelaxation(i, 3.4);
      this.vc.setWheelMaxSuspensionForce(i, 12000);
      this.vc.setWheelFrictionSlip(i, i < 2 ? 1.9 : 1.75); this.vc.setWheelSideFrictionStiffness(i, 0.9);
    }
    this.sync(); this.prevP.copy(this.position); this.prevQ.copy(this.quaternion);
  }

  get yaw() { const f = new THREE.Vector3(0, 0, 1).applyQuaternion(this.quaternion); return Math.atan2(f.x, f.z); }

  private sync() {
    const t = this.body.translation(), r = this.body.rotation();
    this.position.set(t.x, t.y, t.z); this.quaternion.set(r.x, r.y, r.z, r.w);
  }

  teleport(x: number, y: number, z: number, yaw: number) {
    this.body.setTranslation({ x, y: y + 0.9, z }, true);
    this.body.setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.sync(); this.prevP.copy(this.position); this.prevQ.copy(this.quaternion);
  }

  /** Remet la voiture sur ses roues si elle est retournée. */
  upright() {
    if (new THREE.Vector3(0, 1, 0).applyQuaternion(this.quaternion).y < 0.5) this.teleport(this.position.x, this.position.y + 0.4, this.position.z, this.yaw);
  }

  /** À appeler avant world.step(). `input` absent = voiture garée. */
  drive(dt: number, input?: Input) {
    let gas = input ? clamp(input.moveY, -1, 1) : 0;
    if (input?.touch) gas = input.pedal;
    const v = this.speed, kmh = Math.abs(v) * 3.6;
    let engine = 0, brake = input ? 1.2 : 26;
    if (gas > 0) { if (v < -0.8) brake = 34; else { engine = 2300 * gas * clamp(1 - kmh / 118, 0, 1); brake = 0; } }
    else if (gas < 0) { if (v > 0.8) brake = 34; else { engine = -1500 * clamp(1 - kmh / 28, 0, 1); brake = 0; } }
    const max = lerp(0.58, 0.1, clamp(kmh / 95, 0, 1));
    this.steer = damp(this.steer, input ? -input.moveX * max : 0, 6.5, dt);
    for (let i = 0; i < 4; i++) {
      const hand = input?.brake && i > 1;
      this.vc.setWheelEngineForce(i, i < 2 ? engine : 0);
      this.vc.setWheelBrake(i, hand ? 50 : brake);
      this.vc.setWheelFrictionSlip(i, i < 2 ? 1.9 : hand ? 0.9 : 1.75);
      if (i < 2) this.vc.setWheelSteering(i, this.steer);
    }
    this.model.tail.emissiveIntensity = brake > 30 && input ? 2.4 : 0.25;
    this.vc.updateVehicle(dt, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC | RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC);
  }

  afterStep(dt: number) {
    this.prevP.copy(this.position); this.prevQ.copy(this.quaternion);
    this.sync();
    const l = this.body.linvel(), f = new THREE.Vector3(0, 0, 1).applyQuaternion(this.quaternion);
    this.speed = l.x * f.x + l.y * f.y + l.z * f.z;
    this.spin += (this.speed * dt) / WHEEL_R;
  }

  render(alpha: number, night: number, driven: boolean) {
    this.object.position.lerpVectors(this.prevP, this.position, alpha);
    this.object.quaternion.slerpQuaternions(this.prevQ, this.quaternion, alpha);
    this.model.wheels.forEach((w, i) => {
      const len = this.vc.wheelSuspensionLength(i) ?? 0.3;
      w.position.set((i % 2 ? -1 : 1) * TRACK, HUB_Y + 0.22 - len, i < 2 ? FRONT : REAR);
      w.rotation.set(this.spin, i < 2 ? this.steer : 0, 0, 'YXZ');
    });
    const on = driven && night > 0.3 ? 1 : 0;
    this.model.lamp.emissiveIntensity = on ? 4 : 0.15;
    for (const b of this.model.beams) { b.intensity = on * 80; b.visible = !!on; }
  }

  /** Place libre à côté de la voiture, portière conducteur d'abord. */
  exitSpot() {
    const v = new THREE.Vector3();
    for (const [x, z] of [[1.45, 0.1], [-1.45, 0.1], [0, -2.6], [0, 2.6]]) {
      v.set(x, 0.6, z).applyQuaternion(this.quaternion).add(this.position);
      const hit = this.world.intersectionWithShape(v, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(0.4), undefined, undefined, undefined, this.body);
      if (!hit) return v;
    }
    return v.copy(this.position).add(new THREE.Vector3(0, 1.6, 0));
  }
}
