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
  'santa-cruz': (c) => {
    c.fillStyle = '#2f7f9e'; c.fillRect(0, 300, W, 120); c.fillStyle = '#4c6f45'; forme(c, [[0, 330], [120, 210], [250, 150], [420, 300], [W, 350], [W, IMG], [0, IMG]]); c.fillStyle = '#c49a72'; forme(c, [[176, 190], [182, 138], [212, 138], [212, 112], [262, 112], [262, 132], [300, 128], [318, 212], [250, 172]]);
    c.fillStyle = '#f3e6cc'; c.fillRect(478, 170, 84, 250); c.fillRect(462, 160, 116, 14); forme(c, [[498, 162], [520, 116], [542, 162]]); c.beginPath(); c.arc(520, 78, 11, 0, 7); c.fill(); forme(c, [[502, 122], [512, 86], [528, 86], [538, 122]]); c.beginPath(); c.arc(660, 330, 66, Math.PI, 0); c.fill(); c.fillRect(594, 328, 132, 92);
    c.fillStyle = '#1b5a5c'; arc(c, 520, IMG, 24, 70); for (const x of [505, 535]) arc(c, x, 270, 9, 50); for (let i = 0; i < 5; i++) arc(c, 612 + i * 24, 380, 7, 22);
  },
  'front-de-mer': (c) => {
    c.fillStyle = '#2f7f9e'; c.fillRect(0, 230, W, 190); c.fillStyle = '#4c6f45'; forme(c, [[0, 232], [90, 130], [190, 170], [330, 232]]); c.fillStyle = '#f7efdf'; c.fillRect(82, 100, 14, 34);
    forme(c, [[520, 262], [690, 262], [668, 292], [540, 292]]); c.fillRect(556, 236, 90, 28); c.fillStyle = '#a4552f'; c.fillRect(590, 214, 18, 24);
    c.fillStyle = '#6d7177'; c.fillRect(0, 396, W, 24); c.fillStyle = '#e0b04a'; for (let x = 20; x < W; x += 104) c.fillRect(x, 396, 40, 24); c.fillStyle = '#22292b'; c.fillRect(0, 318, W, 16); c.fillRect(0, 386, W, 10); for (let x = 0; x < W; x += 24) c.fillRect(x, 330, 11, 60);
    c.strokeStyle = '#1b5a5c'; for (const x of [250, 430]) { c.lineWidth = 13; c.beginPath(); c.moveTo(x, IMG); c.quadraticCurveTo(x + 12, 220, x, 96); c.stroke(); c.lineWidth = 11; for (let i = 0; i < 7; i++) { const a = -Math.PI + (i * Math.PI) / 6; c.beginPath(); c.moveTo(x, 96); c.quadraticCurveTo(x + Math.cos(a) * 60, 74 + Math.sin(a) * 40, x + Math.cos(a) * 96, 124 + Math.sin(a) * 60); c.stroke(); } }
  },
  'place-1er-novembre': (c) => {
    // Hôtel de ville doré, colonne à la Victoire et les deux lions de bronze.
    c.fillStyle = '#e6c899'; c.fillRect(40, 190, 688, 230); c.fillRect(276, 140, 216, 70); forme(c, [[276, 142], [316, 134], [336, 104], [384, 84], [432, 104], [452, 134], [492, 142]]); c.fillStyle = '#4b5661'; forme(c, [[44, 192], [82, 112], [102, 112], [140, 192]]); forme(c, [[628, 192], [666, 112], [686, 112], [724, 192]]);
    c.fillStyle = '#f3e6cd'; for (const y of [190, 284]) c.fillRect(34, y, 700, 8); for (let q = 0; q < 58; q++) c.fillRect(40 + q * 12, 176, 5, 14); c.fillStyle = '#33505f'; for (const x of [70, 150, 206, 540, 596, 676]) { c.fillRect(x, 212, 24, 56); c.fillRect(x, 312, 24, 46); }
    c.fillStyle = '#26333b'; for (const x of [306, 384, 462]) arc(c, x, 384, 27, 72); c.fillStyle = '#33505f'; for (const x of [294, 372, 450]) c.fillRect(x, 206, 24, 56); c.fillStyle = '#fbf3e2'; for (const x of [306, 384, 462]) c.fillRect(x - 28, 262, 56, 10); for (let q = 0; q < 5; q++) c.fillRect(270 - q * 6, 384 + q * 8, 228 + q * 12, 6);
    c.fillStyle = '#3c4441'; for (const k of [-1, 1]) { const x = 384 + k * 168; c.fillStyle = '#f3e6cd'; c.fillRect(x - 50, 388, 100, 32); c.fillStyle = '#3c4441'; c.beginPath(); c.ellipse(x + k * 12, 352, 28, 40, k * -0.35, 0, 7); c.fill(); c.beginPath(); c.ellipse(x - k * 6, 312, 27, 34, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x - k * 24, 298, 17, 11, 0, 0, 7); c.fill(); c.fillRect(x - k * 16 - 7, 330, 14, 60); }
  },
  arenes: (c) => {
    // Mur de moellons, tribune de béton en surplomb et façade jaune et rose.
    c.fillStyle = '#b88a5e'; forme(c, [[62, 170], [W - 62, 170], [W - 50, IMG], [50, IMG]]); c.fillStyle = '#6f6a61'; forme(c, [[12, 96], [W - 12, 96], [W - 62, 172], [62, 172]]); c.fillStyle = '#b3ada0'; forme(c, [[8, 62], [384, 44], [W - 8, 62], [W - 12, 100], [384, 82], [12, 100]]);
    c.strokeStyle = '#a39d90'; c.lineWidth = 9; for (let i = 0; i < 9; i++) { const x = i / 4 - 1; c.beginPath(); c.moveTo(384 + x * 366, 94); c.lineTo(384 + x * 314, 172); c.stroke(); }
    c.fillStyle = '#2f3133'; for (const x of [92, 150, 618, 676]) { c.beginPath(); c.arc(x, 232, 14, 0, 7); c.fill(); }
    c.fillStyle = '#f0b84a'; c.fillRect(276, 172, 216, 60); c.fillRect(190, 222, 388, 100); c.fillStyle = '#ecd24a'; c.fillRect(190, 322, 388, 98);
    c.fillStyle = '#b4777d'; c.fillRect(270, 166, 228, 9); c.fillRect(182, 218, 404, 10); c.fillRect(182, 316, 404, 9); for (const x of [190, 268, 334, 424, 490, 566]) c.fillRect(x, 222, 11, 198); c.fillStyle = '#d6aaa8'; c.fillRect(184, 402, 400, 18);
    for (const x of [234, 306, 462, 534]) for (const y of [244, 342]) { c.fillStyle = '#d6aaa8'; c.fillRect(x - 19, y - 6, 38, 58); c.fillStyle = '#33363b'; c.fillRect(x - 13, y, 26, 46); }
    c.fillStyle = '#33363b'; c.beginPath(); c.arc(384, 314, 34, Math.PI, 0); c.fill(); c.fillStyle = '#16332d'; c.fillRect(352, 328, 64, 92); c.fillStyle = '#e4dcc6'; c.fillRect(338, 182, 92, 30); c.fillStyle = '#59626d'; c.textAlign = 'center'; c.font = '800 12px "Figtree Variable", sans-serif'; c.fillText('NOUVELLES ARÈNES', 384, 201, 84); c.textAlign = 'left';
  },
  'disco-maghreb': (c) => {
    // Immeuble en pointe : pan coupé au centre, façades fuyantes de part et d'autre.
    c.fillStyle = '#d3cab8'; forme(c, [[286, 0], [286, IMG], [60, IMG - 40], [60, 60]]); c.fillStyle = '#dcbd87'; forme(c, [[482, 0], [482, IMG], [708, IMG - 40], [708, 60]]); c.fillStyle = '#efe8d8'; c.fillRect(286, 0, 196, IMG);
    c.fillStyle = '#5d8496'; for (const [x, k] of [[92, 0.72], [156, 0.86], [226, 1]]) { c.fillRect(x, 70 * (2 - k), 36 * k, 84 * k); c.fillRect(768 - x - 36 * k, 70 * (2 - k), 36 * k, 84 * k); } c.fillRect(352, 26, 64, 92);
    c.strokeStyle = '#25282a'; c.lineWidth = 4; c.strokeRect(338, 86, 92, 38); for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(338 + i * 15.3, 86); c.lineTo(338 + i * 15.3, 124); c.stroke(); }
    c.fillStyle = '#5a2a28'; c.fillRect(270, 226, 228, 16); c.fillStyle = '#7f8083'; c.fillRect(290, 146, 188, 78); c.fillStyle = '#eeeaa6'; c.textAlign = 'center'; c.font = '900 34px "Figtree Variable", sans-serif'; c.fillText('DISCO', 384, 182, 170); c.fillText('MAGHREB', 384, 214, 170);
    c.fillStyle = '#857b6e'; c.fillRect(342, 270, 84, 150); c.fillStyle = '#6b6257'; for (let y = 280; y < 420; y += 13) c.fillRect(342, y, 84, 4); c.fillStyle = '#17553a'; c.font = '900 30px Georgia, serif'; [...'DISCO'].forEach((l, i) => c.fillText(l, 314, 300 + i * 28)); c.font = '900 23px Georgia, serif'; [...'MAGHREB'].forEach((l, i) => c.fillText(l, 454, 284 + i * 21)); c.textAlign = 'left';
    c.fillStyle = '#a9a598'; c.fillRect(168, 232, 124, 78); c.fillStyle = '#35332f'; c.fillRect(190, 252, 80, 26); c.fillStyle = '#d2cebf'; for (const x of [206, 254]) { c.beginPath(); c.arc(x, 265, 10, 0, 7); c.fill(); }
  },
  'la-bastille': (c) => {
    c.fillStyle = '#e2c79b'; c.fillRect(0, 0, 190, IMG); c.fillRect(578, 0, 190, IMG); c.fillStyle = '#5d8496'; for (const x of [34, 112, 604, 684]) for (const y of [30, 130]) c.fillRect(x, y, 46, 66);
    for (const [x, t] of [[20, '#c2452f'], [270, '#2f7d58'], [520, '#2f6ea3']] as const) { for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#f7efdf' : t; forme(c, [[x + 20 + i * 32, 212], [x + 52 + i * 32, 212], [x + 38 + i * 38, 274], [x + i * 38, 274]]); } c.fillStyle = '#6d3b20'; c.fillRect(x, 350, 228, 70); }
    ['#ef8a1f', '#cf3322', '#5b8f35', '#e5b13c', '#4a2550', '#ef8a1f'].forEach((t, i) => { c.fillStyle = t; for (let k = 0; k < 8; k++) { c.beginPath(); c.arc(38 + i * 122 + (k % 4) * 27 + (i > 1 ? 14 : 0) + (i > 3 ? 14 : 0), 344 - Math.floor(k / 4) * 20, 15, 0, 7); c.fill(); } });
  },
  'sacre-coeur': (c) => {
    c.fillStyle = '#c98a45'; for (const x of [130, 528]) { c.fillRect(x, 96, 110, 324); c.fillStyle = '#a4552f'; forme(c, [[x - 10, 98], [x + 55, 44], [x + 120, 98]]); c.fillStyle = '#f7efdf'; for (const y of [150, 238, 320]) c.fillRect(x, y, 110, 9); c.fillStyle = '#1b5a5c'; for (const k of [30, 80]) arc(c, x + k, 142, 12, 22); c.fillStyle = '#c98a45'; }
    arc(c, 384, IMG, 144, 150); c.fillStyle = '#1d4c80'; arc(c, 384, IMG, 128, 150); c.fillStyle = '#c98a45'; arc(c, 384, IMG, 100, 150); c.fillStyle = '#f0c27b'; for (let i = 0; i <= 8; i++) { const a = Math.PI + (i * Math.PI) / 8; c.beginPath(); c.arc(384 + Math.cos(a) * 114, 270 + Math.sin(a) * 114, 8, 0, 7); c.fill(); }
    c.fillStyle = '#1d4c80'; c.beginPath(); c.arc(384, 252, 34, 0, 7); c.fill(); for (const x of [324, 384, 444]) arc(c, x, 396, 21, 50); c.fillStyle = '#f7efdf'; for (let i = 0; i < 3; i++) c.fillRect(90 - i * 26, 390 + i * 10, 588 + i * 52, 8);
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
