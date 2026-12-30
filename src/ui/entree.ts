import * as THREE from 'three';

/** Arche et flèche : ici, on peut entrer. Même dessin sur la carte, la mini-carte et devant les portes. */
const ARCHE = 'M4.500 21.500V10.500a7.500 7.500 0 0 1 15 0v11', FLECHE = 'M12 20.500v-9M8.300 14.700 12 11l3.700 3.700';
export const PORTE = `<svg class="porte" viewBox="0 0 24 24" aria-hidden="true"><path d="${ARCHE}M2.500 21.500h19"/><path d="${FLECHE}"/></svg>`;

/** Pictogramme centré en (x, y), de côté t. */
export function dessinePorte(c: CanvasRenderingContext2D, x: number, y: number, t: number, couleur: string) {
  c.save(); c.translate(x - t / 2, y - t / 2); c.scale(t / 24, t / 24); c.strokeStyle = couleur; c.lineWidth = 2.6; c.lineCap = c.lineJoin = 'round';
  c.stroke(new Path2D(ARCHE)); c.stroke(new Path2D(FLECHE)); c.restore();
}

/** Panneau « Entrer » qui flotte devant une porte, et anneau au sol à l'endroit où se placer. */
export class RepereEntree {
  readonly objet = new THREE.Group();
  private readonly panneau: THREE.Sprite; private readonly anneau: THREE.Mesh; private readonly base: number;
  constructor(porte: { position: THREE.Vector3; cap: number }) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 224; const c = cv.getContext('2d')!;
    c.fillStyle = '#0e2f33'; c.beginPath(); c.roundRect(8, 8, 496, 160, 34); c.fill(); c.beginPath(); c.moveTo(222, 166); c.lineTo(290, 166); c.lineTo(256, 210); c.fill();
    c.fillStyle = '#e39a3b'; c.beginPath(); c.roundRect(26, 26, 124, 124, 22); c.fill(); dessinePorte(c, 88, 87, 92, '#0e2f33');
    c.fillStyle = '#fff'; c.font = '700 86px "Figtree Variable", sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText('Entrer', 326, 92, 320);
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    this.panneau = new THREE.Sprite(new THREE.SpriteMaterial({ map, fog: false, toneMapped: false, depthWrite: false, depthTest: false })); this.panneau.center.set(0.5, 0); this.panneau.renderOrder = 6;
    this.anneau = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e39a3b', transparent: true, opacity: 0.9, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }));
    const { position: p, cap } = porte, x = p.x + Math.sin(cap) * 1.3, z = p.z + Math.cos(cap) * 1.3;
    this.base = p.y + 2.35; this.panneau.position.set(x, this.base, z); this.anneau.position.set(x, p.y + 0.07, z); this.objet.add(this.panneau, this.anneau);
  }
  /** Le panneau grandit avec la distance pour rester lisible, et s'efface quand le bouton « Entrer » prend le relais. */
  /** Mètres entre le visiteur et l'anneau. */
  loin(visiteur: THREE.Vector3) { return visiteur.distanceTo(this.anneau.position); }
  animer(t: number, cam: THREE.PerspectiveCamera, visiteur: THREE.Vector3, titre: boolean) {
    const d = cam.position.distanceTo(this.anneau.position), k = Math.min(3.4, Math.max(1, d / 11));
    this.panneau.visible = !titre && this.loin(visiteur) > 2.4; // le nom du lieu d'abord, le panneau ensuite
    this.panneau.scale.set(1.75 * k, 0.766 * k, 1); this.panneau.position.y = this.base + (k - 1) * 1.3 + Math.sin(t * 2) * 0.08;
    // Jamais sous les boutons du haut de l'écran : le panneau descend s'il le faut.
    cam.updateMatrixWorld(); const q = this.panneau.position.clone().applyMatrix4(cam.matrixWorldInverse), f = Math.tan((cam.fov * Math.PI) / 360) * -q.z;
    if (f > 0) this.panneau.position.y -= Math.max(0, q.y + 0.766 * k - 0.7 * f);
    this.anneau.scale.setScalar(1 + Math.sin(t * 3) * 0.06);
  }
}
