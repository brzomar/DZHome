import * as THREE from 'three';
import { clamp, smoothstep } from './math';

/** Marges de l'écran occupées par l'interface, en pixels. */
export interface Marges { haut: number; droite: number; bas: number; gauche: number }

const PENTE = 0.98, FOV = 38;

/** Caméra de la vue aérienne : nord en haut, regard plongeant, déplacement et zoom. */
export class Aerien {
  private readonly cam = new THREE.PerspectiveCamera(FOV, 1, 1, 9000);
  private readonly centre = new THREE.Vector3();
  private dist = 900;
  private max = 1400;
  /** Passage de la vue à pied (0) à la vue aérienne (1). */
  vol = 0;

  constructor(private readonly points: THREE.Vector3[]) {}

  private place() {
    this.cam.position.set(this.centre.x, this.centre.y + Math.sin(PENTE) * this.dist, this.centre.z + Math.cos(PENTE) * this.dist);
    this.cam.lookAt(this.centre);
    this.cam.updateMatrixWorld();
  }

  /** Cadre tous les lieux dans la partie libre de l'écran. */
  cadrer(w: number, h: number, m: Marges) {
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    const box = new THREE.Box3().setFromPoints(this.points), v = new THREE.Vector3();
    box.getCenter(this.centre); this.dist = 1200;
    const lw = Math.max(80, w - m.gauche - m.droite), lh = Math.max(80, h - m.haut - m.bas);
    for (let i = 0; i < 14; i++) {
      this.place();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of this.points) { v.copy(p).project(this.cam); const x = (v.x * 0.5 + 0.5) * w, y = (0.5 - v.y * 0.5) * h; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const k = this.pas(h);
      this.centre.x += ((x0 + x1) / 2 - (m.gauche + lw / 2)) * k;
      this.centre.z += (((y0 + y1) / 2 - (m.haut + lh / 2)) * k) / Math.sin(PENTE);
      this.dist = clamp(this.dist * Math.max((x1 - x0) / lw, (y1 - y0) / lh), 250, 4000);
    }
    this.max = this.dist * 1.25;
    this.place();
  }

  /** Mètres par pixel au centre de l'image. */
  private pas(h: number) { return (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * this.dist) / h; }

  glisser(dx: number, dy: number, h: number) {
    const k = this.pas(h);
    const b = new THREE.Box3().setFromPoints(this.points);
    this.centre.x = clamp(this.centre.x - dx * k, b.min.x - 200, b.max.x + 240);
    this.centre.z = clamp(this.centre.z - (dy * k) / Math.sin(PENTE), b.min.z - 220, b.max.z + 240);
  }
  zoomer(f: number) { this.dist = clamp(this.dist * f, 110, this.max); }
  redimensionner(w: number, h: number) { this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }

  /** Avance le vol puis mélange la caméra du jeu et la vue aérienne. */
  appliquer(cam: THREE.PerspectiveCamera, dt: number, ouvert: boolean, calme: boolean) {
    this.vol = calme ? Number(ouvert) : clamp(this.vol + (ouvert ? dt / 1.1 : -dt / 0.8), 0, 1);
    if (!this.vol) return;
    this.place();
    const t = smoothstep(0, 1, this.vol);
    cam.position.lerp(this.cam.position, t); cam.quaternion.slerp(this.cam.quaternion, t);
    const fov = cam.fov + (FOV - cam.fov) * t;
    cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }

  get regard() { return this.centre; }
}
