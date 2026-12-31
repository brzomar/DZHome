import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { clamp, damp, wrapAngle } from '../core/math';
import { GROUPS } from '../core/physics';
import type { Input } from '../core/input';

export class FollowCamera {
  yaw = 0; pitch = 0.1;
  private zoom = 1; private dist = 4.4; private idle = 0;
  private focus = new THREE.Vector3(); private first = true;
  /** Cadrage tactile : personnage centré et remonté, au-dessus du joystick. */
  tactile = false;
  /** Hauteur visée au-dessus des pieds du visiteur. */
  regard = 1.52;
  constructor(readonly cam: THREE.PerspectiveCamera, private world: RAPIER.World) {}

  reset(yaw: number) { this.yaw = yaw; this.pitch = this.tactile ? 0.015 : 0.06; this.first = true; }

  /** Ramène doucement la caméra derrière le visiteur qui marche seul, tant qu'il ne regarde pas ailleurs. */
  suivre(cap: number, dt: number) { if (this.idle > 0.8) this.yaw += wrapAngle(cap - this.yaw) * (1 - Math.exp(-1.3 * dt)); }

  update(dt: number, input: Input, target: THREE.Vector3, car: { yaw: number; speed: number } | null, floor: (x: number, z: number) => number) {
    const moved = Math.abs(input.lookX) + Math.abs(input.lookY) > 1e-4;
    this.yaw = wrapAngle(this.yaw - input.lookX);
    this.pitch = clamp(this.pitch + input.lookY, -0.72, 1.15);
    this.zoom = clamp(this.zoom * (1 + input.zoom * 0.1), 0.6, 1.8);
    input.lookX = input.lookY = input.zoom = 0;
    this.idle = moved ? 0 : this.idle + dt;
    if (car && this.idle > 0.9 && Math.abs(car.speed) > 2) {
      const back = car.speed < -2 ? Math.PI : 0;
      this.yaw += wrapAngle(car.yaw + back - this.yaw) * (1 - Math.exp(-2.6 * dt));
      this.pitch = damp(this.pitch, 0.13, 1.4, dt);
    }
    const want = new THREE.Vector3(target.x, target.y + (car ? 1.05 : this.regard), target.z);
    if (this.first || this.focus.distanceTo(want) > 12) this.focus.copy(want);
    else { this.focus.x = want.x; this.focus.z = want.z; this.focus.y = damp(this.focus.y, want.y, 14, dt); }

    const cp = Math.cos(this.pitch), back = new THREE.Vector3(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp);
    // Léger décalage à droite à pied, façon jeu à la 3e personne.
    const side = car || this.tactile ? 0 : 0.62, o = this.focus.clone().add(new THREE.Vector3(-Math.cos(this.yaw) * side, 0, Math.sin(this.yaw) * side));
    const full = (car ? 6.6 : this.tactile ? 4.7 : 3.9) * this.zoom;
    const hit = this.world.castShape(o, { x: 0, y: 0, z: 0, w: 1 }, back, new RAPIER.Ball(0.22), 0, full, true, undefined, GROUPS.camera);
    const d = hit ? Math.max(0.5, hit.time_of_impact) : full;
    this.dist = this.first || d < this.dist ? d : damp(this.dist, d, 5, dt);
    this.first = false;
    this.cam.position.copy(o).addScaledVector(back, this.dist);
    this.cam.position.y = Math.max(this.cam.position.y, floor(this.cam.position.x, this.cam.position.z) + 0.25);
    this.cam.lookAt(o.addScaledVector(back, -6));
    if (this.tactile) this.cam.rotateX(-0.085);
    const fov = 58 + (car ? clamp(Math.abs(car.speed) / 30, 0, 1) * 15 : 0);
    if (Math.abs(fov - this.cam.fov) > 0.05) { this.cam.fov = damp(this.cam.fov, fov, 4, dt); this.cam.updateProjectionMatrix(); }
  }
}
