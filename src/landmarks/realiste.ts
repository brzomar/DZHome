import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, rng } from '../core/math';
import type { Level } from '../core/quality';
import { EMBRASURE, PIECE_VILLE, RIDEAUX, ombrer, relever, sansCiel, soleil } from './ambiance';
import { moulures, type Rues } from '../world/moulures';
import type { Town } from '../world/town';
import { leafTex } from '../world/textures';
import { brise, buissonVrai, face, type Kind, sauvages, wind } from '../world/vegetation';
import { limbe, FEUILLE, tiges } from './plantes';
import { TILE, type MatKey, type Materials } from './kit';
import { Facades } from '../world/fleurir';
import { BuissonsProches, fondu } from '../world/buissons';
import type { Landmark } from './types';
import type { DecorSoir } from './soir';
import TEINTES from './teintes.json';

/** Villes qui possèdent le mode réaliste. */
export const REALISTES = ['oran', 'tlemcen'];
type Photo = keyof typeof TEINTES;
/** Taille réelle, en mètres, de ce que montre chaque photo. */
const METRES: Record<Photo, number> = { marble_01: 3.4, sandstone_cracks: 2, plastered_wall: 2.6, floor_pavement: 2.6, granite_tile_03: 2.4, asphalt_02: 4, roof_slates_02: 2.2, leafy_grass: 1.8, palm_tree_bark: 1.6, rough_linen: 1, red_brick: 1.4, rock_face_03: 4, stone_wall: 2.4, wood_planks: 1.5, clay_roof_tiles_02: 2.5, rocky_trail: 2.4, pine_bark: 2, painted_metal_shutter: 1.4, patterned_cobblestone: 5, large_floor_tiles_02: 2.4 };
interface Recette { photo?: Photo; teinte: string; relief?: number; rugueux?: number; metal?: number; /** Salissures en bas des murs et coulures, de 0 à 1. */ sale?: number; /** Garde le motif dessiné, trop particulier pour une photo. */ motif?: boolean; /** Photo qui donne son grain à un motif dessiné. */ grain?: Photo; /** Reprend de la photo le relief seul. */ trame?: boolean; /** Reflète la place autour de lui. */ miroir?: number; /** Peinture de carrosserie, sous son vernis. */ vernis?: boolean; /** Côté de la photo, en mètres, s'il diffère de l'habitude. */ metres?: number; /** Trottoir très passant : gommes, auréoles, bandes de couleur usées. */ foule?: 'dalle' | 'bande'; /** Petits carreaux par motif : chacun prend sa propre nuance. */ carreaux?: number; /** Gradins ou sable des arènes, dessinés d'après leur cercle. */ cercle?: 'gradins' | 'piste' }
/** Teinte moyenne voulue pour chaque matière, relevée sur les photos de la place. */
const RECETTES: Partial<Record<MatKey, Recette>> = {
  pierreBlonde: { photo: 'marble_01', teinte: '#d6b685', relief: 1.1, rugueux: 1.5, sale: 0.8 }, pierreBlanche: { photo: 'plastered_wall', teinte: '#dfcfae', relief: 0.9, sale: 0.9 },
  chaux: { photo: 'plastered_wall', teinte: '#e9e2d2', relief: 0.7, sale: 0.7 }, murSafranPale: { photo: 'plastered_wall', teinte: '#dfc58c', relief: 1, sale: 1 }, enduitGris: { photo: 'plastered_wall', teinte: '#c2b9a8', relief: 1, sale: 1, cercle: 'gradins' }, piste: { photo: 'rocky_trail', teinte: '#c99a62', relief: 0.22, sale: 0.2, cercle: 'piste' },
  beton: { photo: 'plastered_wall', teinte: '#a9a59b', relief: 1, sale: 0.6 }, betonSombre: { photo: 'plastered_wall', teinte: '#8d877b', relief: 1, sale: 0.7, cercle: 'gradins' }, sable: { photo: 'plastered_wall', teinte: '#ceb07c', sale: 0.5 }, dome: { photo: 'plastered_wall', teinte: '#c08a45', relief: 0.7, sale: 0.5 },
  paveGris: { photo: 'floor_pavement', teinte: '#a08f7c', relief: 1, sale: 0.9 }, dallePale: { photo: 'granite_tile_03', teinte: '#a89c8b', relief: 0.9, sale: 0.9 }, granit: { photo: 'granite_tile_03', teinte: '#989089', relief: 0.8, sale: 0.7 },
  marbre: { photo: 'marble_01', teinte: '#d3c9b6', relief: 0.8, sale: 0.7 }, marbreRouge: { photo: 'marble_01', teinte: '#a9684c', relief: 0.4, rugueux: 0.7 }, bitume: { photo: 'asphalt_02', teinte: '#68605a', relief: 1, sale: 0.6 }, bitumeUse: { photo: 'asphalt_02', teinte: '#544c45', relief: 1, sale: 0.9 }, ardoise: { photo: 'roof_slates_02', teinte: '#56606a', relief: 1.2, sale: 0.4 }, gazon: { photo: 'leafy_grass', teinte: '#556f2b', relief: 1.2 },
  murBeige: { photo: 'plastered_wall', teinte: '#b8ac90', relief: 0.7, sale: 0.5 }, briqueOcre: { photo: 'red_brick', teinte: '#b98658', relief: 0.9, sale: 0.5 }, alveole: { motif: true, teinte: '#f1ece3', grain: 'plastered_wall', sale: 0.25 }, moquette: { motif: true, teinte: '#eef2ee', grain: 'rough_linen', rugueux: 1 },
  arabesque: { motif: true, teinte: '#e9e6de', rugueux: 0.24, miroir: 0.6, sale: 0.3 }, semis: { motif: true, teinte: '#e9e6de', rugueux: 0.35, miroir: 0.4, sale: 0.4 }, mosaique: { motif: true, teinte: '#e9e6de', rugueux: 0.3, miroir: 0.5, sale: 0.4 }, losange: { motif: true, teinte: '#dcdad4', rugueux: 0.7, sale: 0.3 }, onyx: { photo: 'marble_01', teinte: '#c9a86c', relief: 0.4, rugueux: 0.7 },
  tuilePale: { photo: 'clay_roof_tiles_02', teinte: '#b88a62', relief: 1.2, sale: 0.4 }, gypse: { motif: true, teinte: '#efe6d6', grain: 'plastered_wall', sale: 0.35 }, quadrille: { motif: true, teinte: '#ece8de', rugueux: 0.3, miroir: 0.5, sale: 0.3 }, frise: { motif: true, teinte: '#e9e6de', rugueux: 0.25, miroir: 0.6 }, dalleMarbre: { motif: true, teinte: '#e6e4de', rugueux: 0.75, grain: 'marble_01', sale: 0.3 }, marbreGris: { photo: 'marble_01', teinte: '#aeb0b0', relief: 0.5, rugueux: 0.8, sale: 0.2 },
  // Tlemcen : pisé, pierre taillée, stuc sculpté, faïences et parois rocheuses.
  pise: { motif: true, teinte: '#dfe4e6', grain: 'sandstone_cracks', sale: 1 }, pierre: { motif: true, teinte: '#e6e8e8', grain: 'sandstone_cracks', sale: 0.9 }, sculpte: { motif: true, teinte: '#dfe2e2', grain: 'sandstone_cracks', sale: 0.7 }, stuc: { motif: true, teinte: '#e6dfd2', grain: 'plastered_wall', sale: 0.5 }, stucOcre: { motif: true, teinte: '#e6dccb', grain: 'plastered_wall', sale: 0.5 },
  enduit: { photo: 'plastered_wall', teinte: '#bd9d72', relief: 1, sale: 0.9 }, zellige: { motif: true, teinte: '#e9e6de', rugueux: 0.16, miroir: 0.8, sale: 0.3 }, rosace: { motif: true, teinte: '#e9e6de', rugueux: 0.16, miroir: 0.8, sale: 0.3 }, turquoise: { teinte: '#3f9a7e', rugueux: 0.16, miroir: 0.8, sale: 0.4 }, vernis: { motif: true, teinte: '#d9ddd6', rugueux: 0.24, miroir: 0.8, sale: 0.5 },
  damier: { motif: true, teinte: '#cbbfb0', grain: 'granite_tile_03', sale: 0.7 }, tapis: { motif: true, teinte: '#f0e8e2', grain: 'rough_linen', rugueux: 1 }, vitre: { teinte: '#1d3b50', rugueux: 0.06, metal: 0.15, miroir: 1.4 },
  travertin: { photo: 'rock_face_03', teinte: '#b39a7c', relief: 1.1 }, falaise: { photo: 'rock_face_03', teinte: '#a68061', relief: 1.4 }, humide: { photo: 'rock_face_03', teinte: '#5d5a4e', relief: 1.5, rugueux: 0.6 }, grotte: { photo: 'rock_face_03', teinte: '#b3a591', relief: 0.65 },
  // Santa Cruz, front de mer, arènes, Disco Maghreb, la Bastille et la cathédrale.
  ivoire: { photo: 'plastered_wall', teinte: '#dccfb6', relief: 0.7, sale: 0.7 }, pierreTour: { photo: 'marble_01', teinte: '#d9c5a3', relief: 1.5, rugueux: 1.5, sale: 0.7, metres: 2.3 }, murVieux: { photo: 'plastered_wall', teinte: '#8f7c68', relief: 1.2, sale: 1 }, pierreFort: { photo: 'stone_wall', teinte: '#bf9a76', relief: 1.3, sale: 0.8 }, donjon: { photo: 'stone_wall', teinte: '#b08765', relief: 1, sale: 0.8 }, toitBrun: { photo: 'clay_roof_tiles_02', teinte: '#77604f', relief: 1.1, sale: 0.5 }, dalleCuite: { photo: 'floor_pavement', teinte: '#b88a72', relief: 0.9, sale: 0.8 }, terreBattue: { photo: 'rocky_trail', teinte: '#b39a76', relief: 0.5, sale: 0.3 },
  murPeche: { photo: 'plastered_wall', teinte: '#d9ac82', sale: 0.8 }, creme: { photo: 'plastered_wall', teinte: '#dcc294', sale: 0.8 }, ocre: { photo: 'plastered_wall', teinte: '#cb9a66', sale: 0.8 }, murDeco: { photo: 'plastered_wall', teinte: '#e4e2dc', relief: 0.7, sale: 0.7 }, murDecoGris: { photo: 'plastered_wall', teinte: '#bdb9b0', relief: 0.8, sale: 0.9 },
  murCitron: { photo: 'plastered_wall', teinte: '#d9be45', sale: 0.8 }, murSafran: { photo: 'plastered_wall', teinte: '#dca544', sale: 0.8 }, roseVif: { photo: 'plastered_wall', teinte: '#a5696e', sale: 0.8 }, rosePale: { photo: 'plastered_wall', teinte: '#c99b98', sale: 0.8 }, bandeVerte: { photo: 'plastered_wall', teinte: '#3a6b57', sale: 0.6 }, ocreRouge: { photo: 'plastered_wall', teinte: '#a4624f', sale: 0.8, cercle: 'gradins' }, gradinRouge: { photo: 'plastered_wall', teinte: '#ad8172', sale: 0.7, cercle: 'gradins' }, zinc: { photo: 'plastered_wall', teinte: '#8a96a0', relief: 0.4, metal: 0.35, rugueux: 0.75, sale: 0.7 },
  gres: { photo: 'marble_01', teinte: '#c69f6d', relief: 1.3, rugueux: 1.6, sale: 0.9 }, briqueJaune: { photo: 'red_brick', teinte: '#c29a58', relief: 1.1, sale: 0.6 }, brique: { photo: 'red_brick', teinte: '#a2563b', relief: 0.9, sale: 0.5 }, moellon: { photo: 'stone_wall', teinte: '#a07c56', relief: 1.2, sale: 0.6 }, opus: { photo: 'stone_wall', teinte: '#a99c88', relief: 1, sale: 0.4 }, roche: { photo: 'rock_face_03', teinte: '#a48a6c', relief: 1.4 }, tuile: { photo: 'clay_roof_tiles_02', teinte: '#a8613f', relief: 1.2, sale: 0.4 },
  bois: { photo: 'wood_planks', teinte: '#7a5233', relief: 0.8, sale: 0.2 }, brun: { photo: 'wood_planks', teinte: '#523628', relief: 0.8, sale: 0.3 }, rideau: { photo: 'painted_metal_shutter', teinte: '#93928c', metal: 0.3, sale: 0.8 }, rideauUse: { photo: 'painted_metal_shutter', teinte: '#7b7164', metal: 0.2, sale: 1 }, dalle: { motif: true, teinte: '#d9cdbb', grain: 'granite_tile_03', sale: 1, carreaux: 8 }, paveRose: { photo: 'floor_pavement', teinte: '#a38a7b', sale: 0.7 },
  tomette: { motif: true, teinte: '#bcc4bb', grain: 'granite_tile_03', sale: 0.9, carreaux: 8 }, carrelage: { motif: true, teinte: '#ece0d6', rugueux: 0.6, sale: 1, carreaux: 8 }, balustre: { photo: 'plastered_wall', teinte: '#2b2826', relief: 0.8, sale: 0.5 }, pilastre: { photo: 'plastered_wall', teinte: '#73777b', relief: 0.6, sale: 0.6 }, voletBleu: { teinte: '#236fab', rugueux: 0.6, sale: 0.5 }, siloJaune: { photo: 'plastered_wall', teinte: '#d8ab2a', relief: 0.6, sale: 0.7 },
  // Front de mer : dalles de 60 cm usées par les promeneurs, fonte peinte, troncs chaulés, voitures et tôles du port.
  dalleQuai: { photo: 'large_floor_tiles_02', teinte: '#4c4e50', relief: 1.5, sale: 1, metres: 1.8, carreaux: 3, foule: 'dalle' }, dalleOcre: { photo: 'large_floor_tiles_02', teinte: '#8f7a52', relief: 1.5, sale: 1, metres: 1.8, carreaux: 3, foule: 'bande' }, fonteNoire: { photo: 'plastered_wall', teinte: '#1f2122', relief: 0.22, rugueux: 0.85, metal: 0.1, sale: 0.6, metres: 0.9 }, chaule: { photo: 'palm_tree_bark', teinte: '#bdb8ab', relief: 2, sale: 1 },
  storeBleu: { photo: 'painted_metal_shutter', teinte: '#2f5d80', relief: 1.4, rugueux: 0.9, sale: 1 }, storeGris: { photo: 'painted_metal_shutter', teinte: '#a19d92', relief: 1.4, rugueux: 0.9, sale: 1 }, toleRouge: { photo: 'painted_metal_shutter', teinte: '#7d3526', relief: 1.6, sale: 1, metres: 3 }, toleBleue: { photo: 'painted_metal_shutter', teinte: '#2d4d69', relief: 1.6, sale: 1, metres: 3 }, toleVerte: { photo: 'painted_metal_shutter', teinte: '#2f5142', relief: 1.6, sale: 1, metres: 3 }, toleOrange: { photo: 'painted_metal_shutter', teinte: '#94562a', relief: 1.6, sale: 1, metres: 3 }, tolePale: { photo: 'painted_metal_shutter', teinte: '#a5a399', relief: 1.6, sale: 1, metres: 3 }, coqueNoire: { photo: 'plastered_wall', teinte: '#262a2e', relief: 0.6, sale: 1 }, coqueRouge: { photo: 'plastered_wall', teinte: '#6b2a22', relief: 0.6, sale: 1 },
  vitreAuto: { teinte: '#0c1013', vernis: true, rugueux: 0.14, metal: 0, miroir: 0.5, sale: 0.15 }, caisseBlanche: { teinte: '#b4b3ad', vernis: true, rugueux: 0.42, metal: 0.05, miroir: 1, sale: 0.75 }, caisseGrise: { teinte: '#7e8488', vernis: true, rugueux: 0.42, metal: 0.35, miroir: 1, sale: 0.45 }, caisseNoire: { teinte: '#17191b', vernis: true, rugueux: 0.42, metal: 0.05, miroir: 1, sale: 0.45 }, caisseBleue: { teinte: '#1d3350', vernis: true, rugueux: 0.42, metal: 0.35, miroir: 1, sale: 0.45 }, caisseRouge: { teinte: '#7c1d18', vernis: true, rugueux: 0.42, metal: 0.05, miroir: 1, sale: 0.45 }, pneu: { teinte: '#1a1a1a', rugueux: 0.85, sale: 0.3 }, jante: { teinte: '#8f9396', rugueux: 0.35, metal: 0.8, miroir: 1, sale: 0.5 }, phare: { teinte: '#767d80', vernis: true, rugueux: 0.12, metal: 0.8, miroir: 1.3 }, feuArriere: { teinte: '#5e0f0c', vernis: true, rugueux: 0.2, metal: 0.1, miroir: 1.2 },
  paveBleu: { photo: 'large_floor_tiles_02', teinte: '#97948f', relief: 1, sale: 0.8 }, paveJaune: { photo: 'large_floor_tiles_02', teinte: '#c0a066', relief: 1, sale: 0.8 }, bronze: { motif: true, teinte: '#ffffff', rugueux: 0.4, metal: 0.7, miroir: 1 },
  volet: { teinte: '#54788a', rugueux: 0.65, sale: 0.7 }, voletGris: { teinte: '#737069', rugueux: 0.7, sale: 0.8 }, bleuPorte: { teinte: '#36506a', rugueux: 0.55, sale: 0.5 }, rouge: { teinte: '#94392a', rugueux: 0.6, sale: 0.6 }, jaune: { teinte: '#cf9b28', rugueux: 0.45, sale: 0.4 }, azur: { teinte: '#3a739e', rugueux: 0.5, sale: 0.5 }, cobalt: { teinte: '#1f3266', rugueux: 0.18, miroir: 0.7 }, fonte: { teinte: '#1c4336', rugueux: 0.45, metal: 0.5, sale: 0.4 }, laiton: { teinte: '#b98a3f', rugueux: 0.3, metal: 0.95, miroir: 1 }, sardine: { teinte: '#aab7bf', rugueux: 0.2, metal: 0.7, miroir: 1 }, mer: { teinte: '#14506f', rugueux: 0.22, miroir: 0.7 },
  toileCreme: { photo: 'rough_linen', trame: true, teinte: '#d8c488', relief: 0.6, sale: 0.3 }, toileGrenat: { photo: 'rough_linen', trame: true, teinte: '#8a1c38', relief: 0.6, sale: 0.3 }, toileRouge: { photo: 'rough_linen', trame: true, teinte: '#ab3e2b', relief: 0.6, sale: 0.5 }, toileVerte: { photo: 'rough_linen', trame: true, teinte: '#2b6e4e', relief: 0.6, sale: 0.5 }, toileBleue: { photo: 'rough_linen', trame: true, teinte: '#2c628f', relief: 0.6, sale: 0.5 }, toileJaune: { photo: 'rough_linen', trame: true, teinte: '#cc9d38', relief: 0.6, sale: 0.5 }, toileBlanche: { photo: 'rough_linen', trame: true, teinte: '#ddd7c9', relief: 0.6, sale: 0.6 }, bache: { photo: 'rough_linen', trame: true, teinte: '#70404a', relief: 0.6, sale: 0.5 },
  lion: { teinte: '#33463a', rugueux: 0.42, metal: 0.85, sale: 0.5, miroir: 1 }, bronzeNoir: { teinte: '#57534a', rugueux: 0.4, metal: 0.5, sale: 0.4, miroir: 1 }, or: { teinte: '#c9933f', rugueux: 0.34, metal: 0.9, miroir: 1 }, fer: { teinte: '#5a5c5c', rugueux: 0.42, metal: 0.8, sale: 0.3 }, mat: { teinte: '#87929a', rugueux: 0.45, metal: 0.55, sale: 0.4 },
  carreau: { teinte: '#1f2c33', rugueux: 0.07, metal: 0.1, miroir: 1.3 }, faienceVerte: { motif: true, teinte: '#ffffff', rugueux: 0.18, miroir: 0.7 }, eau: { teinte: '#0f2b2a', rugueux: 0.03, miroir: 1.5 }, rougeUse: { teinte: '#9a3129', rugueux: 0.75, sale: 0.9 }, blanc: { teinte: '#ddd8ca', rugueux: 0.8, sale: 0.8 }, boisRouge: { teinte: '#6b3022', rugueux: 0.6, sale: 0.6 },
};

/** Réglages propres à une ville, quand la même matière n'y a pas la même couleur. */
const PAR_VILLE: Record<string, Partial<Record<MatKey, Partial<Recette> & { teinte: string }>>> = {
  tlemcen: {
    murSafran: { teinte: '#c49a58', relief: 1, sale: 1 }, brique: { teinte: '#a87c5e', sale: 0.7 }, chaux: { teinte: '#ddd5c4' }, creme: { teinte: '#d3b98c' }, ocre: { teinte: '#c08f5e' }, marbre: { teinte: '#b8a585' }, tuile: { teinte: '#a35f3e' }, roche: { teinte: '#9a8468' },
    dalle: { teinte: '#cdc3b2', grain: 'granite_tile_03' }, cobalt: { teinte: '#22376f' }, bois: { teinte: '#6d4529' }, eau: { teinte: '#1c4a4a' }, bassin: { teinte: '#33492a', rugueux: 0.05, miroir: 1.2 }, fer: { teinte: '#2b2f30' }, buis: { teinte: '#26361a', rugueux: 1 },
  },
};

export { bruit };
/** Petite image de nuages répétable : bien moins coûteuse qu'un bruit calculé pour chaque point. */
let nuages: THREE.DataTexture | undefined;
function bruit() {
  if (nuages) return nuages;
  const N = 128, d = new Uint8Array(N * N * 4), r = rng(909), v = new Float32Array(N * N * 4);
  for (const [n, k] of [[4, 0.5], [8, 0.27], [16, 0.15], [32, 0.08]]) { const g = Float32Array.from({ length: n * n * 4 }, () => r()); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x / N) * n, w = (y / N) * n, i = Math.floor(u), j = Math.floor(w), s = (e: number) => e * e * (3 - 2 * e), a = s(u - i), b = s(w - j); for (let c = 0; c < 4; c++) { const p = (X: number, Y: number) => g[((Y % n) * n + (X % n)) * 4 + c]; v[(y * N + x) * 4 + c] += k * ((p(i, j) * (1 - a) + p(i + 1, j) * a) * (1 - b) + (p(i, j + 1) * (1 - a) + p(i + 1, j + 1) * a) * b); } } }
  v.forEach((e, i) => { d[i] = Math.min(255, Math.max(0, (e - 0.5) * 1.5 + 0.5) * 255); });
  nuages = new THREE.DataTexture(d, N, N); nuages.wrapS = nuages.wrapT = THREE.RepeatWrapping; nuages.magFilter = THREE.LinearFilter; nuages.minFilter = THREE.LinearMipmapLinearFilter; nuages.generateMipmaps = true; nuages.needsUpdate = true; return nuages;
}
/** Usure : teinte jamais tout à fait égale, pied des murs sali, coulures verticales. */
/** Laine chinée des vêtements, dans l'ambiance du soir. */
export const laine = { value: 0 };
const sol = { value: 0 }, dehors = { value: 1 }, centre = { value: new THREE.Vector2() };
/** Sur téléphone, l'usure se contente d'une lecture de moins. */
let leger = false;
const MONDE = { sommet: (s: string) => 'varying vec3 vMonde;\n' + s.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 mondeR = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n mondeR = instanceMatrix * mondeR;\n#endif\n vMonde = (modelMatrix * mondeR).xyz;') };
function user(m: THREE.Material, sale: number, facade?: { photo: THREE.Texture; moyenne: number[] }, vitre = false, grain?: { photo: THREE.Texture; moyenne: number[]; metres: number }, plus: { enduit?: boolean; carreaux?: number; cercle?: 'gradins' | 'piste'; foule?: 'dalle' | 'bande' } = {}) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uCentre = centre;
    s.uniforms.uSale = { value: sale }; s.uniforms.uSol = sol; s.uniforms.uDehors = dehors; s.uniforms.uBruit = { value: bruit() };
    if (grain) { s.uniforms.uEnduit = { value: grain.photo }; s.uniforms.uMoyenne = { value: new THREE.Vector3(...grain.moyenne) }; }
    if (facade) { s.uniforms.uEnduit = { value: facade.photo }; s.uniforms.uMoyenne = { value: new THREE.Vector3(...facade.moyenne) }; }
    s.vertexShader = facade ? 'attribute float aBaie; varying float vBaieR; varying vec3 vMurR;\n' + MONDE.sommet(s.vertexShader).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vMurR = objectNormal; vBaieR = aBaie;') : MONDE.sommet(s.vertexShader);
    s.fragmentShader = `varying vec3 vMonde; uniform float uSale, uSol, uDehors; uniform vec2 uCentre; uniform sampler2D uBruit;${facade ? ' uniform sampler2D uEnduit; uniform vec3 uMoyenne; float vitreR = 0.; varying float vBaieR; varying vec3 vMurR; vec3 soirV = vec3(0.); uniform sampler2D uPieces; uniform vec3 uNord; uniform vec3 uSoleil;' : grain ? ' uniform sampler2D uEnduit; uniform vec3 uMoyenne; float grainR;\n' + PLIS : ''}\n` + s.fragmentShader.replace('#include <color_fragment>', `${facade ? 'if (revR > .5) diffuseColor.rgb = vec3(.8, .77, .7); float clairR = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)); vitreR = smoothstep(.07, .035, clairR) * step(diffuseColor.r, diffuseColor.b);' : ''}
      #include <color_fragment>
      vec3 nR = normalize(cross(dFdx(vMonde), dFdy(vMonde))); float mur = smoothstep(.35, .8, 1. - abs(nR.y)), hR0 = vMonde.y - uSol, saleR = uSale * uDehors;
      float tR = abs(nR.x) > abs(nR.z) ? vMonde.z : vMonde.x; vec2 pR = mix(vMonde.xz, vec2(tR, vMonde.y), step(.5, mur)); float gR = texture2D(uBruit, pR * .11).r${leger ? '' : ' * .6 + texture2D(uBruit, pR * .73).g * .4'};
      float pied = ${facade ? '0.' : 'smoothstep(1.5, .0, hR0 + gR * 1.4 - .3) * smoothstep(-2.5, -.8, hR0) * mur'}, coule = smoothstep(.55, .85, texture2D(uBruit, vec2((vMonde.x + vMonde.z) * .42, vMonde.y * .028)).b) * mur;
      float tache = smoothstep(.52, .72, gR) * (1. - mur);
      ${facade ? 'diffuseColor.rgb *= mix(vec3(1.), texture2D(uEnduit, pR / 2.6).rgb / uMoyenne, .85 * (1. - vitreR)) * .9; float etageR = step(float(ranR), 1.) * mur * (1. - revR); diffuseColor.rgb *= 1. + etageR * (smoothstep(246., 248., posR.y) * .1 - smoothstep(7., 0., posR.y) * .3);' : ''}
      ${facade ? PIECE_VILLE : ''}
      ${vitre ? RIDEAUX : ''}
      ${grain ? `vec3 phR = texture2D(uEnduit, pR / ${grain.metres.toFixed(2)}).rgb / uMoyenne; grainR = dot(phR, vec3(.333)); diffuseColor.rgb *= mix(vec3(1.), mix(vec3(grainR), phR, .5), .8);` : ''}
      diffuseColor.rgb *= mix(1., .8 + gR * .4, .35 + saleR * .4) * (1. - saleR * vec3(.4, .43, .47) * pied) * (1. - saleR * vec3(.17, .19, .22) * coule) * (1. - saleR * .2 * tache);
      ${plus.enduit ? ECAILLES : ''}${plus.carreaux ? `{ vec2 cR = floor(vMapUv * ${plus.carreaux.toFixed(1)}); float hR = fract(sin(dot(cR, vec2(12.9898, 78.233))) * 43758.5453); diffuseColor.rgb *= mix(vec3(.8, .79, .77), vec3(1.1, 1.08, 1.04), hR); }` : ''}${plus.cercle === 'gradins' ? GRADINS : plus.cercle === 'piste' ? PISTE : ''}${plus.foule ? foule(plus.foule === 'bande') : ''}`);
    if (facade) {
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `${EMBRASURE}\n vec4 texR = textureGrad(map, mapR, dFdx(vMapUv), dFdy(vMapUv)); diffuseColor *= texR;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .06, vitreR);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (uGrandSoir > .5) totalEmissiveRadiance = soirV;');
    }
    if (grain && !leger) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = froisser(normal, grainR * .008 * smoothstep(16., 3., length(vViewPosition)), -vViewPosition, faceDirection);');
    ombrer(s, 'nR', facade ? 'reflectedLight.directDiffuse *= 1. - ombR * .95; reflectedLight.directSpecular *= 1. - ombR; reflectedLight.indirectDiffuse *= 1. - max(revR * .35, step(.1, creuxR) * step(1., length(mapR - vMapUv) * 1e5) * .3);' : '');
  };
  m.customProgramCacheKey = () => (facade ? 'usure-facade' : vitre ? 'usure-vitre' : grain ? `grain${grain.metres}` : 'usure') + (plus.enduit ? '-ecailles' : '') + (plus.carreaux ? `-c${plus.carreaux}` : '') + (plus.cercle ?? '') + (plus.foule ? `-foule-${plus.foule}` : '');
}
/** Vieil enduit : quelques reprises au pied des murs, et passages de peinture d'un ton voisin. */
const ECAILLES = `
      { float eR = texture2D(uBruit, pR * .043 + .37).g * .62 + texture2D(uBruit, pR * .37 + .11).a * .3 + (gR - .5) * .3, seuil = .77 - .11 * smoothstep(1.6, .1, hR0) * smoothstep(-1., 0., hR0) + (1. - saleR) * .1, w = max(fwidth(eR), .004), nu = smoothstep(seuil - w, seuil + w, eR) * mur * uDehors;
        float bordE = smoothstep(.022, 0., abs(eR - seuil)) * mur * uDehors, lumE = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lumE) * vec3(1.05, .93, .78) * (.78 + gR * .3), nu * .4) * (1. - bordE * .1);
        diffuseColor.rgb *= 1. + .13 * (smoothstep(.47, .5, texture2D(uBruit, pR * .029 + .7).b) - .5) * mur; }`;
/** Promenade très passante : le milieu poli et clair, gommes noircies, auréoles et, sur les bandes ocre, des carreaux dont la couleur est partie. */
const foule = (bande: boolean) => `
      { float gF = texture2D(uBruit, vMonde.xz * .023 + .2).g, fF = texture2D(uBruit, vMonde.xz * .47).b, hF = fract(sin(dot(floor(vMapUv * 3.), vec2(41.3, 289.1))) * 23421.63);
        ${bande ? 'float useF = clamp(smoothstep(.35, .75, gF * .6 + fF * .5) * .55 + step(.8, hF) * .45, 0., .85); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .55, .15))) * vec3(.78, .76, .73), useF);' : ''}
        diffuseColor.rgb *= mix(.74, 1.16, smoothstep(.3, .72, gF)) * mix(.84, 1.06, smoothstep(.28, .6, fF)) * (1. - .22 * step(.93, hF));
        vec2 cF = floor(vMonde.xz / .42), oF = fract(sin(vec2(dot(cF, vec2(127.1, 311.7)), dot(cF, vec2(269.5, 183.3)))) * 43758.5); float rF = length(fract(vMonde.xz / .42) - .2 - oF * .6) * .42; diffuseColor.rgb *= 1. - .42 * step(.72, fract(oF.x * 7.3 + oF.y)) * smoothstep(.024, .016, rF) * smoothstep(14., 5., length(vViewPosition));
        float eF = texture2D(uBruit, vMonde.xz * .071 + .6).a; diffuseColor.rgb *= 1. - .2 * smoothstep(.03, .0, abs(eF - .6)) - .14 * smoothstep(.6, .66, eF); }`;
/** Gradins de béton : crasse au pied de chaque marche, nez usé et clair, joints de coulage, coulures de pluie. Cotes de src/landmarks/oran/arenes.ts. */
const GRADINS = `
      { vec2 cG = vMonde.xz - uCentre; float qG = length(cG), hautG = step(29.5, qG), HG = mix(.42, .66, hautG), fy = fract((hR0 - mix(1.5, 8.18, hautG)) / HG), fr = fract((qG - mix(18., 29.68, hautG)) / .84), netG = smoothstep(.5, .12, max(fwidth(qG) / .84, fwidth(hR0) / HG));
        if (qG > 17.5 && qG < 36.5 && hR0 > 1.4) { float contreG = mix(.5, 1.06, smoothstep(0., .5, fy)) + .3 * smoothstep(.84, .93, fy), giron = mix(1.14, .62, smoothstep(.45, 1., fr)) + .16 * smoothstep(.12, .05, fr); diffuseColor.rgb *= mix(.86, mix(giron, contreG, step(.5, mur)), netG);
          float aG = atan(cG.x, cG.y), jG = abs(fract(aG * 7.9577) - .5), gG = texture2D(uBruit, vec2(aG * 5., qG * .05)).g; diffuseColor.rgb *= (1. - .3 * smoothstep(.496, .4985, jG) * netG) * mix(.72, 1.14, smoothstep(.3, .68, gG)); } }`;
/** Sable de la piste : cercles laissés par le râteau, traces de pas et zones humides plus sombres. */
const PISTE = `
      { vec2 cP = vMonde.xz - uCentre; float qP = length(cP), rP = texture2D(uBruit, vMonde.xz * .09).g, netP = smoothstep(.09, .02, fwidth(qP)); diffuseColor.rgb *= 1. + .11 * sin(qP * 34. + rP * 14.) * netP * smoothstep(.3, .55, rP);
        diffuseColor.rgb *= mix(vec3(.66, .61, .56), vec3(1.12, 1.1, 1.05), smoothstep(.28, .7, texture2D(uBruit, vMonde.xz * .034 + .4).r)); diffuseColor.rgb *= 1. - .14 * smoothstep(.55, .75, texture2D(uBruit, vMonde.xz * .31).b + texture2D(uBruit, vMonde.zx * .057).a * .4 - .2); diffuseColor.rgb *= 1. - .3 * smoothstep(1.6, 0., abs(qP - 15.4)); }`;
/** Plis d'une étoffe qui tombe : d'abord serrés et discrets, ils s'ouvrent vers l'ourlet ; rien sur la patte de devant. */
const TOMBE = `float tombeR(vec2 u){ float w = textureLod(uBruit, vec2(u.x * 2., u.y * .35), 0.).r, k = sin(u.x * 62.83 + w * 9.) * .5 + .5; return mix(.5, pow(k, .7), smoothstep(.95, .25, u.y) * smoothstep(.015, .08, min(u.x, 1. - u.x)) * (.35 + w * .9)); }`;
/** Grands plis tombants et petits froissés d'un vêtement, et leur relief. */
const PLIS = `float plisR(vec2 u){ return texture2D(uBruit, u * vec2(3., 1.2) + u.yx * .5).g; }
  ${TOMBE}
  vec3 froisser(vec3 n, float h, vec3 p, float f){ vec3 a = dFdx(p), b = dFdy(p), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1) * f; vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * n - g); }\n`;
/** Où pousse le maquis, dans chaque ville : le Murdjadjo à l'ouest d'Oran, le plateau et les gorges au sud de Tlemcen. */
const VERSANTS: Record<string, string> = { oran: 'smoothstep(-150., -195., vMonde.x)', tlemcen: 'max(smoothstep(125., 175., vMonde.z), smoothstep(85., 130., vMonde.x) * smoothstep(15., 70., vMonde.z)) * .8' };
/** Mer vue de haut : trois tailles de vagues qui se croisent et s'effacent avec la distance, sans carrelage visible, et larges risées. */
function houle(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = MONDE.sommet(s.vertexShader);
    s.fragmentShader = 'varying vec3 vMonde;\n' + s.fragmentShader.replace('#include <bumpmap_pars_fragment>', THREE.ShaderChunk.bumpmap_pars_fragment.replace('vec2 dHdxy_fwd() {', `float vagueR(vec2 p, float d) {
        vec2 q = mat2(.8, .6, -.6, .8) * p, r = mat2(.36, -.93, .93, .36) * p;
        return texture2D(bumpMap, p).x * (1. - smoothstep(40., 260., d)) + texture2D(bumpMap, q * .31 + .17).x * 1.4 * (1. - smoothstep(200., 1100., d)) + texture2D(bumpMap, r * .083 + .43).x * 1.7 * (1. - smoothstep(900., 3800., d));
      }
      vec2 dHdxy_fwd() { float dR = length(vViewPosition); vec2 a = dFdx(vBumpMapUv), b = dFdy(vBumpMapUv); float o = vagueR(vBumpMapUv, dR); return vec2(vagueR(vBumpMapUv + a, dR) - o, vagueR(vBumpMapUv + b, dR) - o) * bumpScale; }
      vec2 dHdxy_ancien() {`)).replace('#include <map_fragment>', `
      { vec2 pR = vMonde.xz; float a = texture2D(bumpMap, mat2(.9, .44, -.44, .9) * pR * .0031).x + texture2D(bumpMap, mat2(.5, -.87, .87, .5) * pR * vec2(.0009, .0021)).x; diffuseColor.rgb *= mix(vec3(.72, .8, .86), vec3(1.28, 1.2, 1.14), smoothstep(.75, 1.25, a)); }`);
  };
  m.customProgramCacheKey = () => 'houle';
}
/** Sol naturel : photo de terre à deux échelles, et roche projetée sur les pentes, sans étirement. */
function terrain(m: THREE.MeshStandardMaterial, roche: THREE.Texture, relief: THREE.Texture | null, maquis: string | undefined, leger: boolean) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uRoche = { value: roche }; if (relief) s.uniforms.uRelief = { value: relief }; s.uniforms.uMS = { value: new THREE.Vector3(...TEINTES.rocky_trail) }; s.uniforms.uMR = { value: new THREE.Vector3(...TEINTES.rock_face_03) };
    s.vertexShader = 'varying vec3 vPente;\n' + MONDE.sommet(s.vertexShader).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vPente = objectNormal;');
    s.fragmentShader = `varying vec3 vMonde, vPente; uniform sampler2D uRoche;${relief ? ' uniform sampler2D uRelief;' : ''} uniform vec3 uMS, uMR; float rocR; vec2 axeR;
      ${leger ? 'vec4 parois(sampler2D t, float e){ return texture2D(t, vec2(vMonde.z, vMonde.y) / e) * axeR.x + texture2D(t, vec2(vMonde.x, vMonde.y) / e) * axeR.y; }' : `vec3 dxR, dyR; // rien n'est lu sur le plat, ni du côté que la paroi ne montre pas
      vec4 parois(sampler2D t, float e){ vec4 r = vec4(0.); if (rocR < .004) return r; if (axeR.x > 0.) r += textureGrad(t, vMonde.zy / e, dxR.zy / e, dyR.zy / e) * axeR.x; if (axeR.y > 0.) r += textureGrad(t, vMonde.xy / e, dxR.xy / e, dyR.xy / e) * axeR.y; return r; }`}\n` + s.fragmentShader.replace('#include <map_fragment>', `
      vec3 nP = normalize(vPente); rocR = smoothstep(.1, .3, 1. - nP.y); axeR = pow(abs(nP.xz), vec2(3.)); axeR /= axeR.x + axeR.y + 1e-4;${leger ? '' : ' axeR *= step(vec2(.03), axeR); axeR /= axeR.x + axeR.y + 1e-4; dxR = dFdx(vMonde); dyR = dFdy(vMonde);'}
      vec3 terreR = texture2D(map, vMapUv).rgb / uMS; terreR = mix(terreR, vec3(1.), smoothstep(25., 120., -(viewMatrix * vec4(vMonde, 1.)).z) * .6) * mix(vec3(1.), texture2D(map, vMapUv.yx * .061 + .31).rgb / uMS, .6);
      vec3 rocheR = mix(vec3(1.), parois(uRoche, 4.).rgb / uMR, .75) * mix(vec3(1.), parois(uRoche, 46.).rgb / uMR, .7); float presR = ${maquis ? '1. - smoothstep(8., 40., -(viewMatrix * vec4(vMonde, 1.)).z)' : '0.'}; if (presR > 0. && rocR > .01) rocheR *= mix(vec3(1.), parois(uRoche, 1.1).rgb / uMR, .8 * presR);
      diffuseColor.rgb *= mix(terreR, rocheR, rocR) * vec3(.57, .6, .585);${maquis ? `
      { float nM = texture2D(map, vMapUv * .019 + .37).g / uMS.g + .35 * texture2D(map, vMapUv * .11).g / uMS.g; diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.93, .98, .95), vec3(.62, .82, .5), smoothstep(1.12, 1.5, nM)), (${maquis}) * (1. - rocR * .6)); }
      { float dT = distance(vMonde, cameraPosition); diffuseColor.rgb = mix(diffuseColor.rgb, ${maquis === VERSANTS.oran ? 'vec3(.036, .068, .026)' : 'vec3(.075, .088, .036)'} * (.55 + .9 * dot(rocheR, vec3(.333))), (${maquis}) * smoothstep(120., 420., dT) * ${maquis === VERSANTS.oran ? '.95' : '.8'}); }` : ''}`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', !relief ? '#include <normal_fragment_maps>' : `vec3 lisseR = normal;
      #include <normal_fragment_maps>
      vec2 bR = (parois(uRelief, ${leger ? '2.6' : '4.'}).xy * 2. - 1.) * 1.1;${leger ? '' : ' bR += (parois(uRelief, 46.).xy * 2. - 1.) * 1.2;'}${maquis && !leger ? ' if (presR > 0.) bR += (parois(uRelief, 1.1).xy * 2. - 1.) * .9 * presR;' : ''}
      normal = normalize(mix(normal, lisseR + (viewMatrix * vec4(bR.x * axeR.y, bR.y, bR.x * axeR.x, 0.)).xyz, rocR));`);
    ombrer(s, 'nP');
  };
  m.customProgramCacheKey = () => (relief ? 'terrain' : 'terrain-plat') + (leger ? '-leger' : '') + (maquis ? `-maquis-${maquis}` : '');
}
/** Des lames si fines se strieraient de leur propre ombre : on cherche ce qui les couvre à partir de 2,5 m vers le soleil (murs, arbres), pas plus près. */
const SANS_STRIES = `#include <shadowmap_vertex>
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    { mat4 mO = directionalShadowMatrix[0]; vDirectionalShadowCoord[0].z -= 2.5 * length(vec3(mO[0].z, mO[1].z, mO[2].z)); }
  #endif`;
/** Pied des arbustes photographiés : l'image, dense jusqu'en bas, couperait le sol d'un trait droit. On l'arrondit, on la déchiquette feuille à feuille et on l'assombrit vers la terre. `si` : cases concernées de la planche. */
const PIED = (si: string) => `vec2 caseB = fract(vMapUv * 4.); if (caseB.y < .67 && ${si}) { vec4 nB = textureLod(uBruit, caseB * vec2(.9, .55) + vColor.rg * 7.3, 0.); float coteB = abs(caseB.x - .5) * 2., feuilleB = dot(diffuseColor.rgb, vec3(.5)) / max(dot(vColor.rgb, vec3(.5)), .05);
        float basB = .05 + .24 * nB.g + .3 * coteB * coteB * coteB + .1 * (.5 - min(feuilleB * 2., 1.)); diffuseColor.a *= smoothstep(basB - .025, basB + .025, caseB.y); diffuseColor.rgb *= mix(.42, 1., smoothstep(.05, .5, caseB.y)); }
      vec2 finF`;
/** Ombre douce, lueurs et brume du soir, sans usure. */
function ombreSeule(m: THREE.Material) { m.onBeforeCompile = (s) => { s.vertexShader = MONDE.sommet(s.vertexShader); s.fragmentShader = 'varying vec3 vMonde;\n' + s.fragmentShader; ombrer(s, 'normalize(cross(dFdx(vMonde), dFdy(vMonde)))'); }; m.customProgramCacheKey = () => 'ombre-seule'; }
const lineaire = (c: string) => new THREE.Color(c);
/** Copie d'une matière simple vers une matière vernie ou textile. */
function physique(m: THREE.MeshStandardMaterial, o: THREE.MeshPhysicalMaterialParameters) {
  const p = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(p, m); p.defines = { STANDARD: '', PHYSICAL: '' }; p.setValues(o); return p;
}

export interface Decor { /** Ciel limpide de bord de mer, et d'où vient le soleil : azimut et hauteur, en radians. */ clair?: [number, number]; /** Heure de jour à laquelle le lieu s'ouvre, plutôt que le soir. */ heure?: number; /** Plantes redessinées en plus fin, à la place de celles d'une matière ou d'un nom ; `n` : tronçons par feuille. */ /** Les arbustes à grandes tiges, que l'on frôle, sont modélisés plutôt que photographiés. */ tiges?: boolean; fines?: { cle?: MatKey; nom?: string; geo: (n: number) => THREE.BufferGeometry; /** Terre et pierres au pied des plantes. */ sol?: () => THREE.BufferGeometry; /** Pénombre au pied des plantes. */ pied?: () => THREE.BufferGeometry }[]; /** Arêtes de marches à arrondir, en marbre : repère, puis largeur, hauteur et avancée. */ marches?: { m: THREE.Matrix4; l: number; y: number; z: number }[]; /** Point d'où l'on capte les reflets, en local ; par défaut, devant la borne du lieu. */ reflets?: [number, number, number]; /** Ambiance du soir : sol mouillé, fenêtres et lampadaires allumés. */ soir?: DecorSoir }
interface Ajout { details: THREE.Group; caches: THREE.Object3D[]; reflets?: THREE.Vector3 }

/** Mode réaliste d'une ville : seconde série de matières, échangée d'un coup avec l'originale, qui n'est jamais modifiée. */
export class Realiste {
  private echange = new Map<THREE.Material, THREE.Material>();
  private inverse = new Map<THREE.Material, THREE.Material>();
  private miroirs = new Set<THREE.MeshStandardMaterial>();
  /** Herbe et nez de marche, propres à ce mode, lieu par lieu. */
  private ajouts = new Map<string, Ajout>();
  private prets = new Map<string, Promise<void>>();
  private photos = new Map<string, Promise<THREE.Texture>>();
  private troncs: Partial<Record<Photo, THREE.MeshStandardMaterial>> = {};
  private rues?: Rues;
  private reflet?: THREE.WebGLRenderTarget; private heure = -99; private trame!: THREE.Texture; private oeil = new THREE.Vector3(); private lieu = '';
  constructor(private monde: THREE.Object3D, private mats: Materials, private level: Level, private ville: Town, private cite: string, private sol: (x: number, z: number) => number) { leger = level !== 'haute'; }

  ecorce = (k: Kind) => this.troncs[k === 'palmier' ? 'palm_tree_bark' : 'pine_bark'];

  /** Télécharge les photos qui manquent pour ce lieu, une seule fois ; un échec permet de réessayer. */
  preparer(id: string, lieu: Landmark, salle: MatKey[], renderer: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera) {
    if (!this.prets.has(id)) this.prets.set(id, this.construire(id, lieu, salle, renderer, scene, cam).catch((e) => { this.prets.delete(id); throw e; }));
    return this.prets.get(id)!;
  }

  /** `large` : photo vue de près ou de loin sur de grandes surfaces ; les autres se contentent d'une taille moyenne. */
  private photo(id: Photo, carte: 'diff' | 'nor' | 'arm', large = true) {
    const l = this.level, t = carte === 'diff' ? (l === 'haute' && large ? 2048 : l === 'basse' ? 512 : 1024) : carte === 'nor' ? (l === 'basse' || !large ? 512 : 1024) : l === 'haute' ? 1024 : 512;
    const u = `${import.meta.env.BASE_URL}matieres/${id}-${carte}-${t}.webp`;
    if (!this.photos.has(u)) this.photos.set(u, new THREE.TextureLoader().loadAsync(u).then((x) => { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = l === 'haute' ? 4 : 2; if (carte === 'diff') x.colorSpace = THREE.SRGBColorSpace; return x; }, (e) => { this.photos.delete(u); throw e; }));
    return this.photos.get(u)!;
  }

  private async regler(m: THREE.MeshStandardMaterial, id: Photo, teinte: string, repete: number, relief: number, large = true) {
    const [map, normalMap, arm] = await Promise.all([this.photo(id, 'diff', large), this.photo(id, 'nor', large), this.level !== 'haute' ? null : this.photo(id, 'arm')]), pose = (t: THREE.Texture) => { const c = t.clone(); c.repeat.setScalar(repete); return c; }, moyenne = TEINTES[id], c = lineaire(teinte);
    m.color.setRGB(c.r / moyenne[0], c.g / moyenne[1], c.b / moyenne[2]); m.map = pose(map); m.normalMap = pose(normalMap); m.normalScale.setScalar(relief); m.bumpMap = null;
    if (arm) { m.roughnessMap = pose(arm); m.roughness = 1; }
  }

  /** Feuillage : feuilles plus fines, que le soleil traverse à contre-jour. */
  private feuilles = new Map<THREE.Material, THREE.Material>();
  feuillage = (k: Kind, de: THREE.MeshStandardMaterial) => {
    if (!this.feuilles.has(de)) {
      const m = de.clone(); if (k !== 'palmier') m.map = leafTex(k, true); m.roughness = this.cite === 'tlemcen' ? 1 : 0.75; m.color.set(k === 'palmier' ? '#d2d884' : this.cite === 'tlemcen' ? '#a3ad8c' : '#ccd0bd');
      m.onBeforeCompile = (s, r) => {
        de.onBeforeCompile(s, r); s.vertexShader = MONDE.sommet(s.vertexShader);
        s.fragmentShader = 'varying vec3 vMonde;\n' + s.fragmentShader; ombrer(s, 'vec3(0., 1., 0.)', `reflectedLight.directSpecular *= .15;
          #if NUM_DIR_LIGHTS > 0
            float contreR = pow(saturate(dot(normalize(-vViewPosition), directionalLights[0].direction)), 3.); reflectedLight.directDiffuse += diffuseColor.rgb * ${k === 'palmier' ? 'vec3(1.2, 1.4, .36)' : 'vec3(1.15, 1.2, .45)'} * directionalLights[0].color * (contreR * ${k === 'palmier' ? '1.1 + .16' : '.6 + .02'}) * RECIPROCAL_PI;
          #endif`);
      };
      m.customProgramCacheKey = () => (k === 'palmier' ? 'feuillage-palme' : 'feuillage'); this.feuilles.set(de, m);
    }
    return this.feuilles.get(de)!;
  };
  /** Plantes photographiées, à Oran : une même image pour les touffes, les buissons et les silhouettes lointaines. */
  private planche?: THREE.Texture; private planche2?: THREE.Texture; private flores = new Map<string, THREE.MeshStandardMaterial>();
  get flore() {
    const p1 = this.planche, p2 = this.planche2; if (!p1 || !p2) return undefined;
    /** `pres` : photo qui s'efface devant l'arbuste en volume. */
    return (k: Kind | 'sauvage' | 'gazon', pres = false) => {
      const t = k === 'sauvage' || k === 'gazon' ? p2 : p1, cle = k === 'sauvage' || k === 'gazon' ? k : k === 'pin' ? 'pin' : k === 'olive' ? 'olive' : k === 'buisson' ? 'buisson' : 'feuille', rang = cle + (pres ? '-pres' : ''); if (this.flores.has(rang)) return this.flores.get(rang)!;
      const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: this.level === 'haute' ? 0.12 : cle === 'gazon' ? 0.74 : 0.5, alphaToCoverage: this.level === 'haute', side: THREE.DoubleSide, vertexColors: true, roughness: 0.9 }); m.color.setRGB(...({ pin: [2.1, 2.75, 1.95], olive: [1.9, 2.3, 2.1], buisson: [1.1, 1.5, 1.15], sauvage: [1.45, 1.6, 1.4], gazon: [2.3, 2.5, 1.35], feuille: [1.5, 2.25, 1.6] } as Record<string, [number, number, number]>)[cle]);
      face(m); const f = pres && fondu(this.portee, false, cle === 'sauvage' ? '(uv.y > .5 && !(uv.x > .75 && uv.y < .75))' : 'true'); const avant = m.onBeforeCompile, pied = cle === 'buisson' ? 'true' : cle === 'sauvage' ? 'vMapUv.y > .5' : ''; // les herbes gardent leurs brins
      m.onBeforeCompile = (s, r) => { if (f) s.fragmentShader = f.pixel(s.fragmentShader); avant(s, r); if (f) s.vertexShader = f.sommet(s.vertexShader); s.vertexShader = MONDE.sommet(s.vertexShader); s.fragmentShader = 'varying vec3 vMonde;\n' + s.fragmentShader; if (pied) { s.uniforms.uBruit = { value: bruit() }; s.fragmentShader = 'uniform sampler2D uBruit;\n' + s.fragmentShader.replace('vec2 finF', PIED(pied)); } ombrer(s, 'vec3(0., 1., 0.)', `reflectedLight.directSpecular *= .1; reflectedLight.indirectSpecular *= .2;
          #if NUM_DIR_LIGHTS > 0
            float contreR = pow(saturate(dot(normalize(-vViewPosition), directionalLights[0].direction)), 3.); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.15, 1.1, .5) * directionalLights[0].color * (contreR * .55 + .05) * RECIPROCAL_PI;
          #endif`); };
      m.customProgramCacheKey = () => 'flore' + (pied && `-pied-${cle}`) + (pres ? '-pres' : ''); const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.52, side: THREE.DoubleSide }); face(d); d.customProgramCacheKey = () => 'flore-ombre'; m.userData.ombre = d; this.flores.set(rang, m); return m;
    };
  }
  /** Distance en deçà de laquelle un arbuste est en volume. */
  private get portee() { return { haute: 10, moyenne: 7, basse: 5 }[this.level]; }
  private volumes?: BuissonsProches;
  /** Arbustes en volume, à Oran. */
  get proches() { if (!this.volumes) { this.volumes = new BuissonsProches(this.rameaux(true), { haute: 2, moyenne: 1, basse: 0 }[this.level], this.portee); this.monde.add(this.volumes.group); } return this.volumes; }
  /** Matière des arbustes en volume : rameaux, feuilles nervurées et soleil au travers. */
  private rameaux(pres: boolean) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, alphaToCoverage: true });
    m.onBeforeCompile = (s) => {
      s.uniforms.uWind = wind; s.vertexShader = 'uniform float uWind; varying vec2 vLong;\n' + MONDE.sommet(s.vertexShader).replace('#include <begin_vertex>', '#include <begin_vertex>\n vLong = uv; transformed.xz += (sin(uWind * 1.4 + position.x * .8 + position.z * .6) + .5 * sin(uWind * 3.1 + position.x * 2.3 + position.y * 3.)) * .011 * step(uv.x, 3.5);');
      if (pres) { const f = fondu(this.portee, true); s.vertexShader = f.sommet(s.vertexShader); s.fragmentShader = f.pixel(s.fragmentShader); }
      s.fragmentShader = 'varying vec3 vMonde; varying vec2 vLong;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <map_fragment>', `float loinL = length(vViewPosition); if (loinL < .5${pres ? ' || (vLong.x > 1.5 && vLong.x - 2. > vOuvre)' : ''}) discard; // rien ne bouche la vue
        ${limbe(`1.1 * smoothstep(.8, .55, loinL)${pres ? ' + 1.1 * (1. - vOuvre)' : ''}`)}
        if (vLong.x < 1.5 && (formeL < .5 || formeL == 2.)) { float dF = vL, prF = 1. - smoothstep(3., 9., length(vViewPosition)), nF = abs(fract(uL * 7. - dF * 1.6) - .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .3, .1), smoothstep(.12, .03, dF) * .6 * prF) * (1. - .16 * smoothstep(.12, .02, nF) * prF) * mix(1., .84, smoothstep(.2, 0., bordL) * prF); }`);
      ombrer(s, 'vec3(0., 1., 0.)', `reflectedLight.directSpecular *= .4; reflectedLight.indirectSpecular *= .4;
        #if NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.2, 1.15, .45) * directionalLights[0].color * pow(saturate(dot(normalize(-vViewPosition), directionalLights[0].direction)), 3.) * .5 * RECIPROCAL_PI;
        #endif`);
    };
    m.customProgramCacheKey = () => 'tiges' + (pres ? '-pres' : '');
    return m;
  }
  /** Teinte des touffes sauvages : moins blondes sur les prairies de Tlemcen. */
  get paille() { return this.cite === 'tlemcen' ? '#a9ad78' : '#ffffff'; }
  get richesse() { return this.level === 'haute' ? 2 : 0; }

  private feuillesOranger?: THREE.Material;
  /** Orangers : feuilles une à une, éclairées comme les arbustes en volume. */
  get verger() { return { feuilles: this.feuillesOranger ??= this.rameaux(false), fin: { haute: 2, moyenne: 1, basse: 0 }[this.level] }; }

  private poser(de: THREE.Material, m: THREE.Material) { this.echange.set(de, m); this.inverse.set(m, de); }

  /** Matière d'un monument, selon sa recette. */
  private async matiere(cle: MatKey, r: Recette) {
    const de = this.mats[cle] as THREE.MeshStandardMaterial, m = r.vernis && this.level !== 'basse' ? physique(de, { clearcoat: 1, clearcoatRoughness: 0.09 }) : de.clone(), detaillee = this.level === 'haute'; m.envMapIntensity = 1;
    if (r.photo && r.trame && this.level !== 'haute') m.color.copy(lineaire(r.teinte));
    else if (r.photo && r.trame) { m.color.copy(lineaire(r.teinte)); const n = (await this.photo(r.photo, 'nor')).clone(); n.repeat.setScalar(1.6); m.normalMap = n; m.normalScale.setScalar(r.relief ?? 1); }
    else if (r.photo) await this.regler(m, r.photo, r.teinte, (TILE[cle] ?? 1) / (r.metres ?? METRES[r.photo]), r.relief ?? 1);
    else if (!r.motif) m.color.copy(lineaire(r.teinte));
    else m.color.multiply(lineaire(r.teinte));
    // Les grands dallages couvrent l'écran : leur grain est réservé au PC.
    const grain = r.grain && (this.level === 'haute' || (this.level === 'moyenne' && cle !== 'dalle' && cle !== 'damier')) ? { photo: await this.photo(r.grain, 'diff', false), moyenne: TEINTES[r.grain], metres: METRES[r.grain] } : undefined;
    if (r.rugueux !== undefined) m.roughness = r.photo && detaillee ? r.rugueux : Math.min(1, r.rugueux); if (r.metal !== undefined) m.metalness = r.metal;
    if (r.miroir) { m.envMapIntensity = r.miroir; this.miroirs.add(m); }
    // Sur téléphone, seules les grandes surfaces reçoivent l'usure.
    const nappe = cle === 'eau' || cle === 'mer' || cle === 'bassin';
    if (!nappe && (this.level === 'haute' || (r.photo && !r.trame) || r.motif || cle === 'carreau')) user(m, r.sale ?? 0.2, undefined, cle === 'carreau', grain, { enduit: r.photo === 'plastered_wall' && !r.cercle && (r.sale ?? 0) >= 0.6, carreaux: r.carreaux, cercle: r.cercle, foule: r.foule });
    // Les petites pièces gardent au moins leur ombre douce et la brume du soir.
    else if (!nappe) ombreSeule(m);
    else if (cle === 'mer') houle(m);
    this.poser(de, m);
  }

  /** Immeubles, chaussées et terrain, communs à toute la ville. */
  private async decorer(de: THREE.MeshStandardMaterial) {
    const m = de.clone(), k = de.userData.monde as string; m.userData = {};
    if (k === 'facade') {
      Object.defineProperty(m, 'emissiveIntensity', { get: () => de.emissiveIntensity, set: () => {} });
      m.envMapIntensity = 1; this.miroirs.add(m); user(m, 0.7, { photo: await this.photo('plastered_wall', 'diff'), moyenne: TEINTES.plastered_wall });
    } else if (k === 'terrain') {
      const [map, normalMap, roche, relief] = await Promise.all([this.photo('rocky_trail', 'diff', false), this.photo('rocky_trail', 'nor', false), this.photo('rock_face_03', 'diff', false), this.level !== 'basse' ? this.photo('rock_face_03', 'nor', false) : null]);
      m.map = map.clone(); m.normalMap = normalMap.clone(); for (const t of [m.map, m.normalMap]) t.repeat.setScalar(7 / METRES.rocky_trail); m.bumpMap = null; terrain(m, roche, relief, VERSANTS[this.cite], this.level !== 'haute');
    } else {
      const [id, teinte, taille] = ({ asphalte: ['asphalt_02', '#6b625b', 5], trottoir: ['floor_pavement', '#aa9b86', 5], pave: ['patterned_cobblestone', '#8d8172', 5], terre: ['rocky_trail', '#b39a78', 5], toit: ['clay_roof_tiles_02', '#a8613f', 2.6] } as Record<string, [Photo, string, number]>)[k];
      await this.regler(m, id, teinte, taille / METRES[id], 1, id !== 'rocky_trail' && id !== 'clay_roof_tiles_02'); user(m, 0.5);
    }
    this.poser(de, m);
  }

  private async tronc(id: 'palm_tree_bark' | 'pine_bark') {
    if (this.troncs[id]) return;
    const m = new THREE.MeshStandardMaterial({ roughness: 1 }); await this.regler(m, id, id === 'pine_bark' ? '#55443a' : '#7b6b58', 1, 1.6, false);
    for (const t of [m.map, m.normalMap, m.roughnessMap]) t?.repeat.set(...(id === 'palm_tree_bark' ? [1.1, 5.5] : [1.4, 4.4]) as [number, number]); this.troncs[id] = m;
  }

  private async construire(id: string, lieu: Landmark, salle: MatKey[], renderer: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera) {
    this.centres.set(id, id === 'arenes' ? new THREE.Vector2(lieu.group.position.x, lieu.group.position.z) : new THREE.Vector2(1e5, 1e5));
    const avant = new Set(this.echange.values()), noms = new Map(Object.entries(this.mats).map(([k, m]) => [m as THREE.Material, k as MatKey])), vues = new Set<THREE.Material>(salle.map((k) => this.mats[k])), monde = new Set<THREE.MeshStandardMaterial>(), taches: Promise<unknown>[] = [];
    lieu.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material; if (m && !Array.isArray(m)) vues.add(this.inverse.get(m) ?? m); });
    this.monde.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial; if (m?.userData?.monde) monde.add(m); });
    for (const m of monde) if (!this.echange.has(m)) taches.push(this.decorer(m));
    if (!this.echange.has(this.mats.mer)) vues.add(this.mats.mer);
    for (const m of vues) {
      const cle = noms.get(m), b = cle && RECETTES[cle], pv = cle && PAR_VILLE[this.cite]?.[cle], r: Recette | undefined = pv ? { ...b, ...pv } : b || undefined;
      if (this.echange.has(m)) continue;
      if (cle && r) taches.push(this.matiere(cle, r));
      // Panneaux d'émail peints : vernis irrégulier, joints mats, usure et poussière du lieu.
      else if (m.userData.faience) { const p = physique(m as THREE.MeshStandardMaterial, { clearcoat: 0, envMapIntensity: 1 }); this.miroirs.add(p); user(p, 0.35); this.poser(m, p); }
      // Carrosserie du tramway : peinture vernie qui reflète la place.
      else if (!cle && m instanceof THREE.MeshStandardMaterial && !m.userData.monde && !m.userData.propre && !(m.map && m.roughnessMap)) { const p = m.clone(); ombreSeule(p); this.poser(m, p); }
      else if (!cle && m instanceof THREE.MeshStandardMaterial && m.map && m.roughnessMap) { const p = physique(m, { clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1 }); this.miroirs.add(p); this.poser(m, p); }
    }
    for (const t of new Set(lieu.trees.map((a) => a.kind))) taches.push(this.tronc(t === 'palmier' ? 'palm_tree_bark' : 'pine_bark'));
    if (!this.planche) taches.push(new THREE.TextureLoader().loadAsync(`${import.meta.env.BASE_URL}matieres/flore-1-${this.level === 'haute' ? 2048 : 1024}.webp`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = this.level === 'haute' ? 4 : 1; this.planche = t; }), new THREE.TextureLoader().loadAsync(`${import.meta.env.BASE_URL}matieres/garrigue-1-${this.level === 'haute' ? 2048 : 1024}.webp`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = this.level === 'haute' ? 4 : 1; this.planche2 = t; }));
    taches.push(this.photo('rough_linen', 'nor').then((t) => { this.trame = t; }));
    await Promise.all(taches);
    if (!this.rues) {
      const r = this.rues = moulures(this.ville, this.level); user(r.mats[0], 0.45); user(r.mats[1], 0); r.group.visible = false; this.ville.group.add(r.group);
      // Bougainvillées et balcons fleuris, tirés des plantes photographiées.
      this.monde.traverse((o) => { if (o.userData.fleuries) r.plantes.push(...o.userData.fleuries); });
      if (this.flore && r.plantes.length) {
        this.facades = new Facades(r.plantes, this.rameaux(false), this.level); this.jardins = this.facades.group; this.ville.group.add(this.jardins);
      }
      if (this.level !== 'haute') r.group.traverse((o) => { o.receiveShadow = this.level === 'moyenne'; o.castShadow = false; });
    }
    const details = new THREE.Group(), caches: THREE.Object3D[] = [], d = lieu.decor; details.name = 'realiste'; details.visible = false;
    if (d?.marches) this.arrondir(details, d.marches);
    if (this.level !== 'basse') this.semer(details, lieu.group, this.level === 'haute' ? 24 : 14);
    if (d?.fines) this.affiner(details, lieu.group, d.fines, caches);
    this.buissonner(details, lieu.group, caches, !!d?.tiges);
    lieu.group.add(details); lieu.group.updateMatrixWorld(true);
    this.ajouts.set(id, { details, caches, reflets: d?.reflets && new THREE.Vector3(...d.reflets).applyMatrix4(lieu.group.matrixWorld) });
    renderer.toneMapping = THREE.CustomToneMapping;
    // Les shaders se compilent avant l'échange : l'image ne se fige pas.
    const essai = new THREE.Group(), g = new THREE.BoxGeometry(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72).fill(1), 3));
    for (const m of [...this.echange.values(), ...Object.values(this.troncs), ...(avant.size ? [] : this.rues.mats)]) if (!avant.has(m)) { const o = new THREE.Mesh(g, m); o.receiveShadow = true; essai.add(o); }
    const pret = renderer.compileAsync(essai, cam, scene); renderer.toneMapping = THREE.AgXToneMapping; await pret; g.dispose();
  }

  /** Plantes des façades de la ville. */
  private jardins = new THREE.Group(); private facades?: Facades;
  private centres = new Map<string, THREE.Vector2>();
  /** Matière du terrain, à la version affichée. */
  terre(monde: THREE.Object3D) { let t!: THREE.Material; monde.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material, de = m && (this.inverse.get(m) ?? m); if (de?.userData?.monde === 'terrain') t = m; }); return t; }

  /** Prépare en tâche de fond les programmes de tout ce qui est visible : une fois pour la prise des reflets, une fois pour l'écran. Sans cela, la première image fige l'appareil. */
  async chauffer(renderer: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, ciel: THREE.Texture | null, ecran: boolean) {
    const vus: THREE.Object3D[] = [], lot = new THREE.Group(), cible = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }), avant = renderer.getRenderTarget(), env = scene.environment;
    scene.traverseVisible((o) => { if (!(o as THREE.Light).isLight && o !== scene) vus.push(o); });
    lot.traverse = lot.traverseVisible = (f) => { vus.forEach(f); };
    if (this.heure < 0) scene.environment = ciel;
    renderer.setRenderTarget(cible); const p = [renderer.compileAsync(lot, cam, scene)]; renderer.setRenderTarget(avant);
    if (ecran) p.push(renderer.compileAsync(lot, cam, scene));
    scene.environment = env; await Promise.all(p); cible.dispose();
  }

  /** Nez de marche arrondis, posés sur les arêtes vives. */
  private arrondir(details: THREE.Group, marches: NonNullable<Decor['marches']>) {
    const t = TILE.marbre ?? 1, g = mergeGeometries(marches.map(({ m, l, y, z }) => {
      const c = new THREE.CylinderGeometry(0.045, 0.045, l, 8, 1).rotateZ(Math.PI / 2), p = c.getAttribute('position'), uv = c.getAttribute('uv');
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + y * 7) / t, (p.getY(i) + p.getZ(i)) / t);
      return c.translate(0, y - 0.035, z + 0.02).applyMatrix4(m);
    }));
    const o = new THREE.Mesh(g, this.echange.get(this.mats.marbre)!); o.receiveShadow = true; details.add(o);
  }

  /** Agaves et longues feuilles : lames courbes et creusées, que le soleil traverse un peu. */
  private affiner(details: THREE.Group, groupe: THREE.Group, fines: NonNullable<Decor['fines']>, caches: THREE.Object3D[]) {
    for (const f of fines) {
      groupe.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (f.nom ? m.name === f.nom : m.material === this.mats[f.cle!])) caches.push(m); });
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 }), souple = !!f.nom;
      m.onBeforeCompile = (s) => {
        s.uniforms.uBruit = { value: bruit() }; s.vertexShader = FEUILLE.sommet(MONDE.sommet(s.vertexShader)).replace('#include <shadowmap_vertex>', SANS_STRIES);
        s.fragmentShader = 'varying vec3 vMonde, vFeuille; varying vec2 vLong; uniform sampler2D uBruit;\n' + s.fragmentShader.replace('#include <map_fragment>', FEUILLE.teinte(souple));
        ombrer(s, 'vec3(0., 1., 0.)', `reflectedLight.directSpecular *= .35; reflectedLight.indirectSpecular *= .45;
          #if NUM_DIR_LIGHTS > 0
            reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.1, 1.05, .5) * directionalLights[0].color * pow(saturate(dot(normalize(-vViewPosition), directionalLights[0].direction)), 3.) * ${souple ? '.5' : '.16'} * RECIPROCAL_PI;
          #endif`);
      };
      m.customProgramCacheKey = () => (souple ? 'feuille-souple' : 'feuille-charnue');
      const o = new THREE.Mesh(f.geo({ haute: 11, moyenne: 7, basse: 4 }[this.level]), m); o.castShadow = o.receiveShadow = true; details.add(o);
      if (f.pied) {
        const v = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        // Sans la chaîne d'effets du PC, l'écran mélange des couleurs déjà éclaircies : le même voile y paraîtrait bien plus noir.
        if (this.level !== 'haute') { v.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a = 1. - pow(1. - diffuseColor.a, .45);'); }; v.customProgramCacheKey = () => 'penombre'; }
        details.add(new THREE.Mesh(f.pied(), v));
      }
      if (f.sol) { const t = this.terre(this.monde), p = new THREE.Mesh(f.sol(), this.echange.get(t) ?? t); p.receiveShadow = true; details.add(p); }
    }
  }

  /** Broussailles d'Oran : un vrai buisson par volume d'origine, assez gros pour le recouvrir. */
  private plants(details: THREE.Group, groupe: THREE.Group, caches: THREE.Object3D[], enVolume: boolean) {
    const l: { p: [number, number, number]; t: number }[] = [], b = new THREE.Box3(), v = new THREE.Vector3(); groupe.updateWorldMatrix(true, false); const inv = groupe.matrixWorld.clone().invert();
    // Les volumes d'origine sont à demi enterrés : la photo, elle, se pose sur le sol, sinon son pied découpé disparaît dessous.
    const pose = (x: number, y: number, z: number, t: number) => { v.set(x, y, z).applyMatrix4(groupe.matrixWorld); v.y = Math.max(v.y, this.sol(v.x, v.z) - 0.05 * t); return v.applyMatrix4(inv).y; };
    groupe.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || (this.inverse.get(m.material as THREE.Material) ?? m.material) !== this.mats.broussaille) return; caches.push(m);
      const p = m.geometry.getAttribute('position'); let i0 = 0;
      for (const n of (m.userData.parts as number[] | undefined) ?? [p.count]) { b.makeEmpty(); for (let i = i0; i < i0 + n; i++) b.expandByPoint(v.fromBufferAttribute(p, i)); i0 += n; const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), t = Math.max(s.x, s.y, s.z); l.push({ p: [c.x, pose(c.x, b.min.y + s.y * 0.12, c.z, t), c.z], t: Math.min(2.6, Math.max(0.55, t * 1.25)) }); }
    });
    if (!l.length) return;
    // Une plante sur deux vient de la nouvelle planche : romarins, cistes et arbousiers parmi les lentisques.
    const autres = l.filter((_, i) => i % 2).map(({ p, t }, i) => ({ p, t: t * 1.3, cas: [3, 0, 2, 4, 1, 3][i % 6], n: 3 })), grandes = enVolume ? autres.filter((a) => a.cas === 2 || a.cas === 4) : [];
    if (grandes.length) {
      const m = this.rameaux(false); grandes.forEach((a, i) => { const o = new THREE.Mesh(tiges([a], { haute: 2, moyenne: 1, basse: 0 }[this.level], i), m); o.name = 'buissons'; o.receiveShadow = true; details.add(o); }); // une par une : hors de vue, elles ne coûtent rien
    }
    const w = new THREE.Mesh(sauvages(autres.filter((a) => !grandes.includes(a))), this.flore!('sauvage', enVolume)); w.name = 'buissons'; w.receiveShadow = true; w.frustumCulled = false; if (autres.length) details.add(w);
    const lentisques = l.filter((_, i) => !(i % 2)), o = new THREE.Mesh(buissonVrai(lentisques), this.flore!('buisson', enVolume));
    if (enVolume) for (const { p, t, cas } of [...autres.filter((a) => !grandes.includes(a)), ...lentisques.map((e) => ({ ...e, cas: -1 }))]) { v.set(...p).applyMatrix4(groupe.matrixWorld); this.proches.inscrire({ x: v.x, y: v.y, z: v.z, t, cas }); }
    o.name = 'buissons'; o.receiveShadow = true; o.frustumCulled = false; details.add(o);
  }

  /** Broussailles : bouquets de feuilles semés sur les volumes d'origine, qu'ils remplacent. */
  private buissonner(details: THREE.Group, groupe: THREE.Group, caches: THREE.Object3D[], enVolume: boolean) {
    if (this.flore) this.plants(details, groupe, caches, enVolume);
    const r = rng(77), M = new THREE.Matrix4(), ms: THREE.Matrix4[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), d = { haute: 9, moyenne: 3.5, basse: 2.5 }[this.level];
    groupe.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || (this.inverse.get(m.material as THREE.Material) ?? m.material) !== this.mats.broussaille && (m.material !== this.mats.buis || this.cite !== 'tlemcen')) return; if (this.flore && m.material !== this.mats.buis) return;
      // Le buis taillé garde sa forme, sous de petites feuilles serrées.
      const buis = m.material === this.mats.buis, D = buis ? d * (this.level === 'haute' ? 2.6 : 1) : d, T = buis ? (this.level === 'haute' ? 0.38 : 0.6) : 1; if (!buis) caches.push(m);
      const p = m.geometry.getAttribute('position'), ix = m.geometry.index, I = (i: number) => (ix ? ix.getX(i) : i), N = ix ? ix.count : p.count;
      for (let i = 0; i < N; i += 3) {
        a.fromBufferAttribute(p, I(i)); b.fromBufferAttribute(p, I(i + 1)).sub(a); c.fromBufferAttribute(p, I(i + 2)).sub(a); n.crossVectors(b, c); const aire = n.length() / 2; if (aire < 1e-5) continue; n.normalize(); if (n.y < -0.35) continue;
        for (let k = Math.floor(aire * D + r()); k > 0; k--) { let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const t = (0.75 + r() * 0.7) * T; ms.push(M.compose(a.clone().addScaledVector(b, u).addScaledVector(c, v), q.setFromUnitVectors(Y, n).multiply(new THREE.Quaternion().setFromAxisAngle(Y, r() * 6.28)), new THREE.Vector3(t, t, t)).clone()); }
      }
    });
    if (!ms.length) return;
    const carte = (y: number) => new THREE.PlaneGeometry(0.75, 0.75).translate(0, 0.2, 0).rotateX(0.35).rotateY(y), g = mergeGeometries([carte(0), carte(2.1), carte(4.2)]), nor = g.getAttribute('normal'); for (let i = 0; i < nor.count; i++) nor.setXYZ(i, 0, 1, 0);
    const m = new THREE.MeshStandardMaterial({ map: leafTex('buisson', true), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85, color: '#b9b795' }); brise(m, 'position.y * .06');
    const h = new THREE.InstancedMesh(g, m, ms.length); ms.forEach((x, i) => h.setMatrixAt(i, x)); h.name = 'buissons'; h.computeBoundingSphere(); h.receiveShadow = true; details.add(h);
  }

  /** Brins d'herbe sur toutes les pelouses du lieu, `d` touffes par mètre carré, rangés par carrés de 5 m. */
  private semer(details: THREE.Group, groupe: THREE.Group, d: number) {
    const r = rng(303), pos: number[] = [], nor: number[] = [], col: number[] = [], places = new Map<string, number[]>(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    groupe.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || (this.inverse.get(m.material as THREE.Material) ?? m.material) !== this.mats.gazon) return;
      const p = m.geometry.getAttribute('position'), ix = m.geometry.index, I = (i: number) => (ix ? ix.getX(i) : i);
      for (let i = 0; i < (ix ? ix.count : p.count); i += 3) {
        a.fromBufferAttribute(p, I(i)); b.fromBufferAttribute(p, I(i + 1)).sub(a); c.fromBufferAttribute(p, I(i + 2)).sub(a); n.crossVectors(b, c); const aire = n.length() / 2;
        if (aire < 1e-4 || n.y / (aire * 2) < 0.7) continue;
        for (let k = Math.floor(aire * d + r()); k > 0; k--) { let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const x = a.x + b.x * u + c.x * v, y = a.y + b.y * u + c.y * v, z = a.z + b.z * u + c.z * v, cle = `${Math.floor(x / 5)} ${Math.floor(z / 5)}`; (places.get(cle) ?? places.set(cle, []).get(cle)!).push(x, y, z); }
      }
    });
    if (!places.size) return;
    // Gazon photographié : des touffes basses et serrées donnent son épaisseur à la pelouse, les brins l'affinent de près.
    if (this.flore) { const l: Parameters<typeof sauvages>[0] = [], pas = this.level === 'haute' ? 2 : 1; for (const p of places.values()) for (let i = 0; i < p.length; i += 3 * pas) { const m = fbm(p[i] / 3.2, p[i + 2] / 3.2, 3, 41), fleur = m > 0.08 && r() < 0.03; l.push({ p: [p[i], p[i + 1] - 0.015, p[i + 2]], t: fleur ? 0.22 : (0.24 + r() * 0.16) * (1 + m * 0.9), cas: fleur ? 11 : 12 + Math.floor(r() * 4), clair: fleur ? 0.75 : (1.5 + m * 1.2) * (0.85 + r() * 0.3) }); } const o = new THREE.Mesh(sauvages(l, 21), this.flore('gazon')); o.name = 'pelouse'; o.receiveShadow = true; details.add(o); }
    for (let i = 0; i < 16; i++) { const a = r() * 6.28, e = r() * 0.17, x = Math.cos(a) * e, z = Math.sin(a) * e, h = 0.08 + r() * 0.15, w = 0.006 + r() * 0.006, t = r() * 6.28, dx = Math.cos(t) * w, dz = Math.sin(t) * w; pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + (r() - 0.5) * 0.12, h, z + (r() - 0.5) * 0.12); for (let k = 0; k < 3; k++) { nor.push(0, 1, 0); const c = k === 2 ? 1.95 : 0.75; col.push(c * (0.9 + r() * 0.25), c, c * 0.8); } }
    const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['color', col]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
    const m = new THREE.MeshStandardMaterial({ color: '#557428', vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }); brise(m, 'position.y * .1');
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    for (const p of places.values()) {
      const h = new THREE.InstancedMesh(g, m, p.length / 3);
      for (let i = 0; i < p.length; i += 3) h.setMatrixAt(i / 3, M.compose(new THREE.Vector3(p[i], p[i + 1], p[i + 2]), q.setFromAxisAngle(Y, r() * 6.28), new THREE.Vector3(1, 0.7 + r() * 0.8, 1)));
      h.computeBoundingSphere(); h.receiveShadow = true; h.visible = false; details.add(h);
    }
  }

  /** Ne garde que l'herbe proche de la caméra. */
  suivre(cam: THREE.Camera) {
    const oeil = cam.position; this.rues?.suivre(oeil); this.volumes?.suivre(cam); this.facades?.suivre(cam);
    const a = this.ajouts.get(this.lieu); if (!a) return;
    const p = a.details.worldToLocal(oeil.clone()), loin = (this.level === 'haute' ? 22 : 9) + 3.5;
    for (const h of a.details.children) if (h instanceof THREE.InstancedMesh && h.name !== 'buissons') h.visible = h.boundingSphere!.center.distanceTo(p) < loin;
  }

  private changer(o: THREE.Object3D, table: Map<THREE.Material, THREE.Material>) { o.traverse((x) => { const m = x as THREE.Mesh, v = m.isMesh && table.get(m.material as THREE.Material); if (v) m.material = v; }); }

  /** Version réaliste d'une matière. */
  version = (m: THREE.Material) => this.echange.get(m) ?? m;

  /** Affiche le mode sur toute la ville, réglé pour un lieu : altitude du sol et point de reflet. */
  appliquer(id: string, y: number, oeil: [number, number, number]) {
    this.changer(this.monde, this.echange);
    centre.value.copy(this.centres.get(id)!); this.lieu = id; sol.value = y; this.oeil.copy(this.ajouts.get(id)!.reflets ?? this.oeil.set(...oeil)); this.heure = -99;
    for (const [k, a] of this.ajouts) a.details.visible = k === id;
    if (this.volumes) this.volumes.group.visible = true;
    this.rues!.group.visible = this.jardins.visible = true; for (const [k, a] of this.ajouts) for (const o of a.caches) o.visible = k !== id;
  }
  /** Revêtements de sol, dans ce mode : ceux du lieu, plus la chaussée et les trottoirs. */
  sols(cles: MatKey[]) { return new Set([...this.echange].filter(([de]) => ['asphalte', 'trottoir', 'pave'].includes(de.userData.monde) || cles.some((k) => this.mats[k] === de)).map(([, m]) => m)); }
  get mer() { return this.echange.get(this.mats.mer); }
  /** Vitres et façades vitrées, dans ce mode. */
  get vitres() { return new Set([...this.echange].filter(([de]) => de.userData.monde === 'facade' || de === this.mats.carreau).map(([, m]) => m)); }
  retirer() { if (this.volumes) this.volumes.group.visible = false; this.changer(this.monde, this.inverse); for (const a of this.ajouts.values()) { a.details.visible = false; for (const o of a.caches) o.visible = true; } this.jardins.visible = false; if (this.rues) this.rues.group.visible = false; }

  /** Relève les volumes autour du lieu, pour ombrer rues, porches et cours. */
  relever(renderer: THREE.WebGLRenderer, scene: THREE.Scene, plantes: THREE.Object3D, x: number, z: number) { const g = this.rues!.group, vol = this.volumes?.group, vu = !!vol?.visible; if (vol) vol.visible = false; g.visible = this.jardins.visible = false; relever(renderer, scene, (o) => (o === this.monde || o.parent === this.monde) && o !== plantes && o.visible, x, z, sol.value); g.visible = this.jardins.visible = true; if (vol) vol.visible = vu; }

  /** Habille la salle où l'on entre, sans salissures ; rend ses matières d'origine à celle que l'on quitte. */
  interieur(salle: THREE.Object3D | null, quittee?: THREE.Object3D) {
    dehors.value = salle ? 0 : 1; sansCiel(!salle);
    if (salle) this.changer(salle, this.echange); if (quittee) this.changer(quittee, this.inverse);
  }

  /** Capte les alentours, pour les vitres, le bronze, l'eau et la rame. */
  refleter(pmrem: THREE.PMREMGenerator, scene: THREE.Scene, heure: number, dir: THREE.Vector3, ciel: THREE.Texture | null) {
    soleil.copy(dir);
    if (Math.abs(heure - this.heure) < (this.level === 'haute' ? 0.75 : 1.5)) return this.reflet?.texture ?? null;
    this.heure = heure;
    // La prise se fait à la seule lumière du ciel du moment, sans l'écho de la prise précédente.
    for (const m of this.miroirs) m.envMap = null; scene.environment = ciel;
    const r = pmrem.fromScene(scene, 0, 0.3, 900, { size: this.level === 'haute' ? 256 : 128, position: this.oeil });
    for (const m of this.miroirs) { m.envMap = r.texture; m.needsUpdate = true; } this.reflet?.dispose(); this.reflet = r; return r.texture;
  }

  /** Pièces unies : peau légèrement marbrée, que la lumière réchauffe sur les bords ; toile froissée pour les autres. */
  private uni(m: THREE.MeshStandardMaterial) {
    const p = m.clone(), toile = m.side === THREE.DoubleSide; p.userData = { origine: m }; if (!toile) p.roughness = Math.min(m.roughness, 0.58);
    p.onBeforeCompile = (s) => {
      s.uniforms.uBruit = { value: bruit() }; s.vertexShader = 'varying vec3 vOs;\n' + MONDE.sommet(s.vertexShader).replace('#include <begin_vertex>', '#include <begin_vertex>\n vOs = position;');
      s.fragmentShader = 'varying vec3 vMonde, vOs; uniform sampler2D uBruit;\n' + PLIS + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (toile
        ? 'float pliR = plisR(vec2((vOs.x + vOs.z) * .8, vOs.y * 1.4)); diffuseColor.rgb *= mix(.86, 1.06, smoothstep(.2, .75, pliR));'
        : 'float pliR = texture2D(uBruit, vec2(vOs.x + vOs.z * .7, vOs.y) * 3.1).g; float peauR = smoothstep(1.7, 2.4, diffuseColor.r / max(diffuseColor.b, .01)) * step(diffuseColor.r, .75) * step(.2, diffuseColor.r);' + (m.map ? '' : 'diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.93, .9, .89), vec3(1.05, 1.03, 1.02), pliR), peauR);')));
      if (m.userData.peau && this.level === 'haute') s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = froisser(normal, texture2D(uBruit, vMapUv * 9.).a * .0001 * peauR, -vViewPosition, faceDirection);');
      if (toile) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = froisser(normal, pliR * .012, -vViewPosition, faceDirection);');
      ombrer(s, 'vec3(0.)', toile ? '' : 'reflectedLight.directDiffuse += diffuseColor.rgb * vec3(.14, .04, .02) * peauR * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.);');
    };
    p.customProgramCacheKey = () => (toile ? 'uni-toile' : m.map ? 'uni-visage' : 'uni-peau'); this.tissus.set(m, p); return p;
  }

  private tissus = new WeakMap<THREE.Material, THREE.Material>();
  /** Trame et velouté sur les vêtements ; la peau et les cheveux ne changent pas. */
  tisser(personnage: THREE.Object3D, on: boolean) {
    personnage.traverse((o) => {
      const mesh = o as THREE.Mesh, m = mesh.material as THREE.MeshStandardMaterial; if (!mesh.isMesh) return;
      if (!on) { if (m.userData.origine) mesh.material = m.userData.origine; return; }
      if (m.userData.origine || !(m instanceof THREE.MeshStandardMaterial) || (m.alphaTest && !m.userData.peau) || m.userData.oeil || m.metalness > 0.5) return;
      let t = this.tissus.get(m);
      if (!t) {
        if (!m.map || !m.bumpMap) { if (this.level !== 'basse') mesh.material = this.uni(m); return; }
        const souple = !(mesh as THREE.SkinnedMesh).isSkinnedMesh, velours = this.level === 'haute', p = velours ? physique(m, { sheen: 0.6, sheenRoughness: 0.55, roughness: Math.max(0.75, m.roughness), sheenColor: '#fff4e2' }) : m.clone(); if (!velours) p.bumpMap = null; p.userData = { origine: m }; const trame = { value: this.trame };
        p.onBeforeCompile = (s) => { s.uniforms.uTrame = trame; s.uniforms.uLaine = laine; s.uniforms.uBruit = { value: bruit() }; s.vertexShader = `uniform sampler2D uBruit;\n${TOMBE}\n` + MONDE.sommet(s.vertexShader).replace('#include <begin_vertex>', `#include <begin_vertex>\n ${souple ? 'transformed += objectNormal * (tombeR(uv) - .5) * .02;' : ''}`); s.fragmentShader = 'varying vec3 vMonde; uniform sampler2D uTrame, uBruit; uniform float uLaine;\n' + PLIS + s.fragmentShader.replace('#include <color_fragment>', `#define AMPLEUR ${souple ? '.02' : '.004'}\n #include <color_fragment>\n float pliR = ${souple ? 'tombeR(vMapUv); diffuseColor.rgb *= mix(.78, 1.04, pliR)' : 'plisR(vMapUv)'}; diffuseColor.rgb *= 1. + uLaine * smoothstep(.02, .14, diffuseColor.r - diffuseColor.b) * ((texture2D(uBruit, vMapUv * vec2(9., 1.3)).b - .5) * .42 + (texture2D(uBruit, vMapUv * vec2(2.3, 1.7)).r - .5) * .3);`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n vec3 trR = texture2D(uTrame, vMapUv * 7.0).xyz * 2.0 - 1.0; normal = normalize(normal + vec3(trR.xy * .55, 0.0)); normal = froisser(normal, pliR * AMPLEUR, -vViewPosition, faceDirection);'); ombrer(s, 'vec3(0.)'); };
        p.customProgramCacheKey = () => (velours ? 'tissu' : 'tissu-leger') + souple; this.tissus.set(m, t = p);
      }
      mesh.material = t;
    });
  }
}
