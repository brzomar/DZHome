import * as THREE from 'three';
import type { City, Place } from '../data/types';
import type { Heightmap } from './heightmap';

const W = 768, H = 1088, IMG = 420;
/** Distance à laquelle on peut lire l'affiche. */
export const PORTEE = 3.4;

type Dessin = (c: CanvasRenderingContext2D) => void;
const forme = (c: CanvasRenderingContext2D, pts: number[][]) => { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.fill(); };
const arc = (c: CanvasRenderingContext2D, x: number, bas: number, r: number, h: number) => { c.beginPath(); c.moveTo(x - r, bas); c.lineTo(x - r, bas - h); c.arc(x, bas - h, r, Math.PI, 0); c.lineTo(x + r, bas); c.closePath(); c.fill(); };
const creneaux = (c: CanvasRenderingContext2D, x0: number, x1: number, y: number, p = 26) => { for (let x = x0; x < x1 - p / 2; x += p) c.fillRect(x, y - 16, p * 0.58, 17); };
const minaret = (c: CanvasRenderingContext2D, x: number, w: number, y: number) => {
  c.fillRect(x - w / 2, y, w, IMG - y); creneaux(c, x - w / 2, x + w / 2, y, w / 4);
  c.fillRect(x - w / 5, y - 58, w / 2.5, 60); c.beginPath(); c.arc(x, y - 58, w / 5, Math.PI, 0); c.fill();
};
/** Une silhouette par lieu, dessinée sur 768 × 420. */
const DESSINS: Record<string, Dessin> = {
  mansourah: (c) => {
    c.fillStyle = '#a4552f'; c.fillRect(0, 330, W, 90); creneaux(c, 0, W, 330, 40);
    forme(c, [[300, IMG], [300, 74], [352, 60], [400, 78], [468, 66], [468, IMG]]);
    c.fillStyle = '#f0c27b'; arc(c, 384, IMG, 38, 70); for (const y of [120, 190]) for (const x of [350, 418]) arc(c, x, y + 40, 13, 24);
  },
  'grande-mosquee': (c) => {
    c.fillStyle = '#b0623a'; minaret(c, 560, 84, 130);
    c.fillStyle = '#f7efdf'; c.fillRect(60, 250, 440, 170); c.fillStyle = '#a4552f'; for (let i = 0; i < 5; i++) forme(c, [[60 + i * 88, 252], [104 + i * 88, 208], [148 + i * 88, 252]]);
    c.fillStyle = '#1b5a5c'; for (let i = 0; i < 5; i++) arc(c, 104 + i * 88, IMG, 27, 78);
  },
  mechouar: (c) => {
    c.fillStyle = '#a4552f'; c.fillRect(0, 240, W, 180); creneaux(c, 0, W, 240, 38);
    c.fillStyle = '#8c4527'; for (const x of [212, 446]) { c.fillRect(x, 150, 110, 270); creneaux(c, x, x + 110, 150, 28); }
    c.fillStyle = '#f0c27b'; arc(c, 384, IMG, 46, 100);
  },
  'sidi-boumediene': (c) => {
    c.fillStyle = '#b0623a'; minaret(c, 590, 96, 120);
    c.fillStyle = '#f3e6cc'; c.fillRect(190, 150, 270, 270); c.fillStyle = '#2f8068'; forme(c, [[165, 152], [215, 104], [435, 104], [485, 152]]);
    c.fillStyle = '#2c7f8a'; arc(c, 325, IMG, 98, 118); c.fillStyle = '#6d3b20'; arc(c, 325, IMG, 66, 104);
  },
  'lalla-setti': (c) => {
    c.fillStyle = '#c98a55'; for (let i = 0; i < 9; i++) c.fillRect(40 + i * 82, 268 - (i % 3) * 16, 58, 60);
    c.fillStyle = '#5c7a4a'; forme(c, [[0, 300], [240, 272], [520, 296], [W, 262], [W, IMG], [0, IMG]]);
    c.fillStyle = '#f7efdf'; c.fillRect(0, 318, W, 18); c.fillRect(0, 398, W, 22); for (let x = 14; x < W; x += 44) { c.beginPath(); c.ellipse(x, 368, 9, 34, 0, 0, 7); c.fill(); }
  },
  'el-ourit': (c) => {
    c.fillStyle = '#a4552f'; forme(c, [[0, 90], [190, 130], [300, IMG], [0, IMG]]); forme(c, [[W, 60], [590, 120], [470, IMG], [W, IMG]]);
    c.fillStyle = '#26474a'; c.fillRect(120, 128, 530, 14); c.fillRect(120, 172, 530, 9); c.strokeStyle = '#26474a'; c.lineWidth = 6; for (let x = 130; x < 640; x += 44) { c.beginPath(); c.moveTo(x, 175); c.lineTo(x + 22, 136); c.lineTo(x + 44, 175); c.stroke(); }
    c.fillStyle = '#e6f3f1'; for (let i = 0; i < 4; i++) { c.fillRect(352 - i * 14, 222 + i * 50, 64 + i * 28, 40); } c.fillStyle = '#4b9aa3'; c.fillRect(240, 402, 300, 18);
  },
  'beni-add': (c) => {
    c.fillStyle = '#3a2a24'; c.fillRect(0, 0, W, IMG); c.fillStyle = '#e39a3b'; c.beginPath(); c.ellipse(384, 250, 270, 130, 0, 0, 7); c.fill();
    c.fillStyle = '#7d4a30'; for (let i = 0; i < 13; i++) { const x = i * 64, h = 120 + ((i * 53) % 90); forme(c, [[x - 32, 0], [x + 32, 0], [x + 3, h], [x - 3, h]]); forme(c, [[x - 6, IMG], [x + 58, IMG], [x + 27, IMG - h * 0.72]]); }
  },
};

function affiche(p: Place) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!, ciel = c.createLinearGradient(0, 0, 0, IMG);
  ciel.addColorStop(0, '#2c7f8a'); ciel.addColorStop(0.65, '#f0c27b'); ciel.addColorStop(1, '#f6dcae');
  c.fillStyle = '#f7f1e3'; c.fillRect(0, 0, W, H);
  c.save(); c.beginPath(); c.rect(0, 0, W, IMG); c.clip(); c.fillStyle = ciel; c.fillRect(0, 0, W, IMG); DESSINS[p.id]?.(c); c.restore();
  c.fillStyle = '#e39a3b'; c.fillRect(0, IMG, W, 12);
  const lignes = (texte: string, y: number, pas: number) => {
    let l = '';
    for (const m of texte.split(' ')) { const e = l ? `${l} ${m}` : m; if (c.measureText(e).width > W - 112 && l) { c.fillText(l, 56, y); y += pas; l = m; } else l = e; }
    c.fillText(l, 56, y); return y + pas;
  };
  c.textBaseline = 'alphabetic';
  let t = 92; c.fillStyle = '#0e2f33';
  do c.font = `600 ${t}px "Reem Kufi", sans-serif`; while (c.measureText(p.nom).width > W - 112 && --t > 40);
  c.fillText(p.nom, 56, 540);
  c.font = '600 42px "Figtree Variable", sans-serif'; c.fillStyle = '#9a5418'; let y = lignes(p.sousTitre, 602, 48) + 20;
  c.font = '500 46px "Figtree Variable", sans-serif'; c.fillStyle = '#0e2f33'; lignes(p.resume, y, 56);
  c.fillStyle = '#0e2f33'; c.fillRect(0, H - 118, W, 118); c.fillStyle = '#fff'; c.font = '600 42px "Figtree Variable", sans-serif'; c.fillText('Approchez pour en savoir plus', 56, H - 46);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return map;
}

/** Bornes d'information : une affiche encadrée à l'entrée de chaque lieu. */
export class Bornes {
  readonly group = new THREE.Group();
  readonly vertices: Float32Array;
  constructor(private city: City, hm: Heightmap) {
    const cadre = new THREE.MeshStandardMaterial({ color: '#16474b', roughness: 0.45, metalness: 0.35 }), pierre = new THREE.MeshStandardMaterial({ color: '#cbb994', roughness: 0.9 }), ocre = new THREE.MeshStandardMaterial({ color: '#e39a3b', roughness: 0.5 });
    const bloc = (w: number, h: number, d: number, y: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.y = y; return o; };
    const pts: number[] = [], v = new THREE.Vector3();
    for (const p of city.lieux) {
      const map = affiche(p), g = new THREE.Group(), [x, z] = p.borne.position;
      g.add(bloc(2, 0.75, 0.7, 0.1, pierre), bloc(1.72, 2.36, 0.16, 1.64, cadre), bloc(1.86, 0.1, 0.34, 2.86, ocre));
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.54, (1.54 * H) / W), new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.4 }));
      const dos = f.clone(); f.position.set(0, 1.65, 0.085); dos.position.set(0, 1.65, -0.085); dos.rotation.y = Math.PI;
      g.add(f, dos);
      g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
      g.position.set(x, hm.height(x, z), z); g.rotation.y = p.borne.cap; g.updateMatrixWorld(true);
      const col = new THREE.BoxGeometry(2, 3, 0.7).toNonIndexed().getAttribute('position');
      for (let i = 0; i < col.count; i++) { v.fromBufferAttribute(col, i); v.y += 1.4; v.applyMatrix4(g.matrixWorld); pts.push(v.x, v.y, v.z); }
      this.group.add(g);
    }
    this.vertices = new Float32Array(pts);
  }
  /** Rien ne pousse ni ne se construit devant une affiche. */
  blocked(x: number, z: number, m: number) { return this.city.lieux.some((l) => Math.hypot(x - l.borne.position[0], z - l.borne.position[1]) < 2.4 + m); }
  /** Lieu dont l'affiche est à portée de lecture. */
  proche(p: THREE.Vector3) { return this.city.lieux.find((l) => Math.hypot(p.x - l.borne.position[0], p.z - l.borne.position[1]) < PORTEE) ?? null; }
}
