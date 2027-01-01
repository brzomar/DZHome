import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import type { City, Place, Vec2 } from '../data/types';
import { Bornes } from '../world/bornes';
import { LANDMARKS } from '../landmarks';
import { createMaterials, type Materials, type MatKey } from '../landmarks/kit';
import type { Landmark } from '../landmarks/types';
import { grotte } from '../interiors/grotte';
import { apparat } from '../interiors/apparat';
import { bibliotheque } from '../interiors/bibliotheque';
import { Clarte } from '../interiors/clarte';
import { sallePriere } from '../interiors/priere';
import type { Interior } from '../interiors/types';
import { Car } from '../player/car';
import { Character } from '../player/character';
import { FollowCamera } from '../player/camera';
import { Heightmap } from '../world/heightmap';
import { Sky } from '../world/sky';
import { buildSigns } from '../world/signs';
import { buildRoads, buildSea, buildTerrain } from '../world/terrain';
import { Town } from '../world/town';
import { garrigue } from '../world/garrigue';
import { Vegetation, wind } from '../world/vegetation';
import { RepereEntree } from '../ui/entree';
import { UI } from '../ui/ui';
import { Aerien } from './aerien';
import { Ambiance } from './ambiance';
import { Input, type Action } from './input';
import { addTerrain, addTrimesh, addTrunks, GROUPS } from './physics';
import { Occlusion } from './occlusion';
import { laine, Realiste, REALISTES } from '../landmarks/realiste';
import { HEURE_SOIR, photosSoir, Soir, type PhotosSoir } from '../landmarks/soir';
import { chargerDenrees, type Pack } from '../landmarks/denrees';
import { villeLointaine } from '../world/horizon';
import { falaises } from '../world/falaises';
import { releverFaces, soirU } from '../landmarks/ambiance';
import { detect, LEVELS, lower, type Level } from './quality';
import { finesse } from './toile';
import { Halo, Sortie } from './halo';
import { clamp, hash2, smoothstep, wrapAngle } from './math';
import { load, store } from './save';

const STEP = 1 / 60;
const pause = () => new Promise<void>((r) => setTimeout(r, 0));

/** Rochers et café d'El Ourit, visibles depuis les lieux voisins : à habiller avec eux. */
const EL_OURIT: MatKey[] = ['falaise', 'humide', 'roche', 'tuile', 'creme', 'bassin'], VOISINS: Record<string, MatKey[]> = { 'beni-add': EL_OURIT, 'sidi-boumediene': EL_OURIT };
export class Game {
  readonly save = load();
  readonly ui: UI;
  readonly input: Input;
  hour = 17.6;
  driving = false;
  level: Level;
  /** Absente quand la ville se visite entièrement à pied. */
  car?: Car;
  character!: Character;
  hm!: Heightmap;
  fps = 60;
  readonly scene = new THREE.Scene();
  readonly renderer: THREE.WebGLRenderer;
  private readonly cam = new THREE.PerspectiveCamera(58, 1, 0.12, 9000);
  private composer?: EffectComposer;
  private world!: RAPIER.World;
  private sky!: Sky;
  private veg!: Vegetation;
  private follow!: FollowCamera;
  private aerien!: Aerien;
  private landmarks = new Map<Place, Landmark>();
  /** Tout ce qui se trouve à l'air libre, masqué dans les scènes intérieures. */
  private readonly dehors = new THREE.Group();
  private mats!: Materials;
  private town!: Town;
  private salles = new Map<string, Interior>();
  /** Scènes intérieures : construites à la première entrée, pour ne pas retarder le démarrage. */
  private readonly interieurs: Record<string, { invite: string; faire: (m: Materials) => Interior; /** Matières de la salle à préparer en mode réaliste. */ matieres: MatKey[]; /** Portes signalées, si ce n'est pas la première seule. */ signalees?: number[] }> = {
    'grande-mosquee': { invite: 'Entrer dans la salle de prière', faire: sallePriere, matieres: ['creme', 'tapis', 'chaux', 'bois', 'sculpte', 'stuc', 'fer', 'marbre', 'laiton'], signalees: [0, 3] }, 'beni-add': { invite: 'Entrer dans la grotte', faire: grotte, matieres: ['travertin', 'grotte', 'pierre', 'chaux', 'eau'] },
    mechouar: { invite: 'Entrer dans la salle d’apparat', faire: apparat, matieres: ['gypse', 'rosace', 'frise', 'stuc', 'chaux', 'boisRouge', 'brun', 'bois', 'or', 'zellige', 'turquoise', 'quadrille', 'laiton'] },
    'sacre-coeur': { invite: 'Entrer dans la bibliothèque', faire: bibliotheque, matieres: ['bois', 'boisRouge', 'chaux', 'pilastre', 'marbre', 'betonSombre', 'rosePale', 'laiton', 'fer', 'toileNoire', 'blanc', 'rouge', 'vernis'] },
  };
  /** Salles ouvertes, où l'on entre en marchant ; celle du lieu visité, et ce qu'elle cache quand on y est. */
  private clartes = new Map<Place, Clarte>(); private clarte: Clarte | null = null; private enSalle = false; private caches: THREE.Object3D[] | null = null;
  private solides = new Set<Place>();
  private caisses?: RAPIER.RigidBody[];
  private coups = 0;
  private entrees = new Map<Place, RepereEntree[]>();
  /** Part de la densité de pixels réellement utilisée, ajustée à la vitesse du téléphone. */
  private echelle = 1;
  private depuis = 0;
  readonly ambiance = new Ambiance();
  /** Marche automatique vers un point touché du doigt. */
  private but: { x: number; z: number; reste: number; bloque: number } | null = null;
  private readonly cible = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7fe0bd', transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }));
  private image = 0;
  /** Où les ombres fixes ont été dessinées. */
  private readonly ombreEn = new THREE.Vector3(1e9, 0, 0);
  /** Netteté à ne plus dépasser dans ce lieu : elle ne remonte pas après une baisse, pour éviter un va-et-vient visible. */
  private plafond = 1;
  /** Scène intérieure en cours, et porte par laquelle on est entré. */
  dedans: { salle: Interior; lieu: Place; porte: number } | null = null;
  private passage = false;
  /** Image arrêtée le temps de préparer les programmes graphiques. */
  private fige = 0;
  /** Fin de la mise en place du graphisme pour le lieu où l'on arrive. */
  private pret: Promise<void> = Promise.resolve();
  /** Lieu où l'on se promène ; aucun tant qu'on n'a pas choisi sur la carte. */
  lieu: Place | null = null;
  private bornes!: Bornes;
  /** Lieu dont l'affiche est à portée de lecture. */
  private affiche: Place | null = null;
  private acc = 0;
  private last = 0;
  private elapsed = 0;
  private slow = 0;
  private distance = 0;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(readonly city: City, canvas: HTMLCanvasElement, auRetour: () => void) {
    this.input = new Input(canvas);
    this.level = detect(this.input.touch);
    finesse.textures = this.input.touch ? 0.5 : 1;
    this.ui = new UI(city, {
      start: () => this.start(),
      close: () => this.resume(),
      action: (a) => this.action(a),
      graphisme: (on) => { this.save.classique = !on; store(this.save); this.horloge(); void this.graphisme(); },
      soir: (on) => { this.sansSoir = !on; this.horloge(); void this.graphisme(); },
      son: (on) => { this.save.son = on; store(this.save); this.ambiance.activer(on); },
      voyager: (id) => { void this.voyager(this.city.lieux.find((l) => l.id === id)!); },
      vue: (v) => { if (v.zoom) this.aerien.zoomer(v.zoom); if (v.dx || v.dy) this.aerien.glisser(v.dx ?? 0, v.dy ?? 0, innerHeight); if (v.cadrer) this.aerien.cadrer(innerWidth, innerHeight, this.ui.marges()); },
      home: () => { this.input.enabled = false; this.input.release(); this.ui.show('accueil'); auRetour(); },
    }, this.save, this.input.touch);
    this.input.bindTouch(this.ui.touchParts.pad, this.ui.touchParts.knob, this.ui.touchParts.buttons);
    this.input.onAction = (a) => this.action(a);
    this.input.onPad = () => this.ui.finDemo();
    this.input.onTouche = (x, y) => this.viser(x, y);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 1.55;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
  }

  async init() {
    const step = async (p: number, label: string) => { this.ui.progress(p, label); await pause(); };
    await step(0.08, 'Préparation du monde');
    await RAPIER.init();
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = STEP;
    await step(0.2, 'Tracé du relief et des routes');
    this.hm = new Heightmap(this.city);
    this.scene.add(this.dehors);
    this.dehors.add(buildTerrain(this.hm), buildRoads(this.hm), buildSigns(this.hm));
    addTerrain(this.world, this.hm);
    await step(0.45, 'Construction des monuments');
    await Promise.all(['600 92px "Reem Kufi"', '500 46px "Figtree Variable"', '600 42px "Figtree Variable"'].map((f) => document.fonts.load(f).catch(() => [])));
    this.bornes = new Bornes(this.city, this.hm);
    this.dehors.add(this.bornes.group);
    addTrimesh(this.world, this.bornes.vertices);
    const mats = this.mats = createMaterials();
    for (const p of this.city.lieux) {
      const l = LANDMARKS[p.id](p, this.hm, mats);
      this.landmarks.set(p, l);
      this.dehors.add(l.group);
      if (l.salle) { l.salle.group.traverse((o) => { o.renderOrder = -1; }); l.salle.group.visible = false; this.dehors.add(l.salle.group); this.clartes.set(p, new Clarte(l.salle, mats)); }
      await pause();
    }
    if (this.city.relief.mer !== undefined) this.dehors.add(buildSea(this.city.relief.mer, mats.mer));
    await step(0.6, 'Construction des quartiers');
    const all = [...this.landmarks.values()];
    this.town = new Town(this.hm, (x, z, m) => this.bornes.blocked(x, z, m) || all.some((l) => l.blocked(x, z, m)));
    this.dehors.add(this.town.group);
    addTrimesh(this.world, this.town.vertices);
    await step(0.75, 'Plantation des oliviers');
    const d = this.city.depart, vue = this.city.lieux[0].cap + Math.PI + 0.56, { x: ax, z: az } = all[0].focus;
    // La vue reste dégagée devant le premier monument.
    const allee = (x: number, z: number) => { const u = (x - ax) * Math.sin(vue) + (z - az) * Math.cos(vue), v = (x - ax) * Math.cos(vue) - (z - az) * Math.sin(vue); return u > 0 && u < 68 && Math.abs(v) < 13; };
    const clear = (x: number, z: number) => allee(x, z) || Math.hypot(x - d.position[0], z - d.position[1]) < 7 || (!!d.voiture && Math.hypot(x - d.voiture.position[0], z - d.voiture.position[1]) < 7);
    this.veg = new Vegetation(this.hm, (x, z, m) => (m > 1 && clear(x, z)) || this.town.blocked(x, z, Math.min(m, 1.5)) || this.bornes.blocked(x, z, Math.min(m, 1)) || all.some((l) => l.blocked(x, z, m)), all.flatMap((l) => l.trees));
    if (this.input.touch) this.veg.allegerPalmes();
    this.dehors.add(this.veg.group);
    addTrunks(this.world, this.veg.trunks);
    await step(0.85, 'Réglage de la lumière');
    this.sky = new Sky(this.scene, this.pmrem = new THREE.PMREMGenerator(this.renderer), this.renderer, this.input.touch ? 512 : 1024);
    if (d.voiture) {
      const [vx, vz] = d.voiture.position;
      this.car = new Car(this.world, vx, this.hm.height(vx, vz), vz, d.voiture.cap);
      this.dehors.add(this.car.object);
    }
    this.character = new Character(this.world, this.save.look);
    this.character.teleport(d.position[0], this.hm.height(...d.position), d.position[1], d.cap);
    this.cible.visible = false; this.cible.renderOrder = 5;
    this.scene.add(this.character.object, this.cible);
    this.follow = new FollowCamera(this.cam, this.world);
    this.follow.tactile = this.input.touch; this.follow.regard = this.character.regard;
    this.follow.reset(d.cap);
    this.aerien = new Aerien(this.city.lieux.map((l) => new THREE.Vector3(l.position[0], this.hm.height(...l.position), l.position[1])));
    this.ui.buildMap(this.hm, all.flatMap((l) => l.plan) as Vec2[][], this.town.outlines());
    this.setLevel(this.level);
    addEventListener('resize', () => this.resize());
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && this.ui.screen === 'jeu' && document.hasFocus()) this.action('menu'); });
    document.addEventListener('visibilitychange', () => { this.last = performance.now(); if (document.hidden) this.input.release(); this.ambiance.pause(document.hidden); });
    await step(0.95, 'Derniers détails');
    this.sky.update(this.hour, this.character.position, 0);
    // Compilation en parallèle quand le téléphone le permet : la page ne se fige pas.
    await this.renderer.compileAsync(this.scene, this.cam);
    this.last = performance.now();
    this.renderer.setAnimationLoop((t) => this.frame(t));
    this.start();
  }

  setLevel(l: Level) {
    this.level = l;
    const q = LEVELS[l];
    this.ombres();
    this.veg.setGrass(q.grass, q.grassRadius);
    // Sur ordinateur, du plus proche au plus lointain : ce qui est caché n'est pas calculé. Le sol, le plus coûteux, passe en dernier, juste avant le ciel.
    this.renderer.setOpaqueSort(q.post ? (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id : null as never);
    this.dehors.traverse((o) => { if (((o as THREE.Mesh).material as THREE.Material)?.userData?.monde === 'terrain') o.renderOrder = q.post ? 4 : 0; });
    this.composer?.dispose();
    this.composer = undefined;
    if (q.post) {
      this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2, depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) }));
      this.composer.addPass(new RenderPass(this.scene, this.cam));
      this.contact = new Occlusion(this.cam); this.contact.enabled = !!this.vrai && !this.sansContact; this.composer.addPass(this.contact);
      const halo = new Halo(); this.composer.addPass(halo); this.composer.addPass(new Sortie(halo));
    }
    this.slow = 0; this.echelle = 1;
    this.resize();
  }

  private pmrem!: THREE.PMREMGenerator;
  private contact?: Occlusion; private sansContact = false; private lourd = 0;
  /** Secondes pendant lesquelles la fluidité n'est pas jugée, après un changement de décor. */
  private repit = 0;
  /** Mode réaliste de la ville : préparé une fois, puis complété lieu par lieu. */
  private rendu?: Realiste;
  /** Le mode, tant qu'il est affiché. */
  private vrai: Realiste | null = null;
  /** Ambiance du soir (essai) : par lieu, celle qui est affichée, et le refus du visiteur. */
  private soirs = new Map<string, Soir>(); private soir: Soir | null = null; private sansSoir: boolean | null = null; private avantSoir: number | null = null;
  /** Sans choix du visiteur, les lieux qui ont leur heure de jour s'ouvrent de jour, les autres le soir. */
  private get soirVoulu() { const d = this.lieu && this.landmarks.get(this.lieu)?.decor; return !!d && !!d.soir && !this.save.classique && !(this.sansSoir ?? d.heure !== undefined); }
  /** Le soir s'arrête sur le couchant ; ailleurs, l'heure d'avant reprend. */
  private horloge() {
    this.ui.noteSoir(!this.save.classique && !!this.lieu && !!this.landmarks.get(this.lieu)?.decor?.soir, this.soirVoulu);
    this.sky.clair = (!this.save.classique && !this.soirVoulu && this.lieu && this.landmarks.get(this.lieu)?.decor?.clair) || null;
    const jour = this.save.classique || !this.lieu ? undefined : this.landmarks.get(this.lieu)?.decor?.heure, heure = this.soirVoulu ? HEURE_SOIR : jour;
    if (heure !== undefined) { this.avantSoir ??= this.hour; this.hour = heure; }
    else if (this.avantSoir !== null) { this.hour = this.avantSoir; this.avantSoir = null; }
  }
  /** Met l'image en accord avec le réglage « Graphisme » et le lieu visité. */
  async graphisme() {
    const l = this.lieu, voulu = () => !this.save.classique && this.lieu === l;
    if (!l) return; let photos: PhotosSoir | undefined, pack: Pack | undefined;
    if (!REALISTES.includes(this.city.id)) { this.ui.noteGraphisme(!this.save.classique ? 'Le mode réaliste n’existe pas encore dans cette ville.' : undefined); return; }
    if (!this.save.classique) {
      const r = this.rendu ??= new Realiste(this.dehors, this.mats, this.level, this.town, this.city.id, (x, z) => this.hm.height(x, z));
      this.ui.noteGraphisme('Chargement des matières…');
      try { if (this.soirVoulu) { [photos, pack] = await Promise.all([photosSoir(this.level), chargerDenrees(this.level)]); this.landmarks.get(l)!.marchandises?.(pack); } await r.preparer(l.id, this.landmarks.get(l)!, [...(this.interieurs[l.id]?.matieres ?? this.clartes.get(l)?.cles ?? []), ...(VOISINS[l.id] ?? [])], this.renderer, this.scene, this.cam); } catch { if (voulu()) this.ui.noteGraphisme('Chargement impossible. Vérifiez la connexion, puis choisissez à nouveau « Réaliste ».'); return; }
      if (!voulu()) { if (this.lieu === l) this.ui.noteGraphisme(); return; }
      this.ui.noteGraphisme('Mode réaliste affiché.');
    } else this.ui.noteGraphisme();
    if (!this.save.classique && !this.roches) { if (this.city.relief.mer === undefined) this.hm.retenue = (x, z) => this.retenue(x, z); this.roches = falaises(this.hm, this.rendu!.terre(this.dehors), this.level === 'haute' ? 1.15 : 2.1); if (LEVELS[this.level].post) this.roches.renderOrder = 3; this.dehors.add(this.roches); }
    if (this.roches && !this.maquis && this.rendu?.flore) { const [pas, portee, herbes] = ({ haute: [1.9, 420, 5], moyenne: [2.1, 330, 3], basse: [4.4, 65, 2] } as const)[this.level]; this.maquis = garrigue(this.hm, this.rendu.flore('buisson', true), this.rendu.flore('sauvage', true), this.rendu.terre(this.dehors), pas, portee, herbes, (x, z) => this.placeGarrigue(x, z), (a) => this.rendu!.proches.inscrire(a)); this.dehors.add(this.maquis.group); this.veg.arbustes().forEach((a) => this.rendu!.proches.inscrire(a)); }
    if (this.roches) this.roches.visible = !this.save.classique; if (this.maquis) this.maquis.group.visible = !this.save.classique;
    const r = this.save.classique ? null : this.rendu!;
    this.clarte?.rendre(); this.masquer(false);
    const etaitSoir = this.soir; this.soir?.retirer(); this.soir = null; this.sky.soir = 0; this.sky.photo = null;
    const change = this.vrai !== r, avait = !!etaitSoir;
    if (change) this.repit = 4;
    if (!r && this.vrai) { this.vrai.retirer(); this.vrai.tisser(this.character.object, false); }
    this.vrai = r; if (!r) for (const m of this.landmarks.values()) m.marchandises?.(null);
    if (r) { r.appliquer(l.id, this.hm.height(...l.position), [l.borne.position[0], this.hm.height(...l.borne.position) + 2.4, l.borne.position[1]]); r.tisser(this.character.object, true); }
    if (r && !this.horizon) { this.horizon = villeLointaine(this.hm, this.level === 'haute'); this.scene.add(this.horizon); }
    if (this.horizon) this.horizon.visible = !!r && !this.city.nature.horizon.sauf?.includes(l.id);
    this.sky.realiste = !!r; this.veg.ecorces(r ?? undefined); this.habiller();
    if (r) r.relever(this.renderer, this.scene, this.veg.group, ...l.position); else this.sky.alentours = null;
    if (r && this.soirVoulu && photos) {
      const { group, decor, trees } = this.landmarks.get(l)!, soir = decor!.soir!, [lx, lz] = l.position, pres = (x: number, z: number) => Math.hypot(x - lx, z - lz) < 85;
      if (soir.faces) releverFaces(this.renderer, this.scene, group, soir.faces, this.level === 'haute' ? 2048 : 1024);
      this.sky.photo = photos.ciel; soirU.uFlou.value = photos.flou;
      if (!this.soirs.has(l.id)) this.soirs.set(l.id, new Soir(group, soir, this.level, photos, { hauteur: (x, z) => this.hm.height(x, z), lampadaires: this.town.lampadaires.filter(([x, , z]) => pres(x, z)), arbres: trees }, pack));
      this.soir = this.soirs.get(l.id)!; this.soir.poser(this.dehors, r.sols(['paveBleu', 'paveJaune', 'dalleQuai', 'dalleOcre', 'paveGris', 'granit', 'paveRose', 'dallePale', 'dalle', 'tomette', 'carrelage', 'bitume', 'opus', 'piste', 'damier']), r.vitres, r.mer);
    }
    if ((change || avait !== !!this.soir) && this.input.touch) this.resize();
    laine.value = this.soir ? 1 : 0; this.habiller(); this.eclairer(l);
    if (this.contact) this.contact.enabled = !!r && !this.soir && !this.sansContact;
    if (r) { this.fige++; try { await r.chauffer(this.renderer, this.scene, this.cam, this.sky.ciel, !this.composer); } finally { this.fige--; } }
  }
  /** La salle ouverte du lieu prend ses matières et sa lumière, et le visiteur avec elle. */
  private eclairer(l: Place) {
    this.clarte?.rendre(); const c = this.clarte = this.clartes.get(l) ?? null; if (!c) return;
    c.habiller(this.vrai?.version ?? ((m) => m), this.renderer.toneMappingExposure); c.accueillir(this.character.object); c.salle.group.visible = true;
  }
  /** Du fond de la salle, la ville, les arbres et la montagne sont derrière les murs : on ne les dessine plus. */
  private masquer(on: boolean) {
    if (on === !!this.caches) return;
    if (on) this.caches = [this.town.group, this.veg.group, this.maquis?.group, this.roches, this.horizon].filter((o): o is THREE.Object3D => !!o?.visible);
    for (const o of this.caches!) o.visible = !on; if (!on) this.caches = null;
  }
  private horizon?: THREE.Object3D; private roches?: THREE.Object3D; private maquis?: ReturnType<typeof garrigue>;
  /** Taille permise à un arbuste sauvage : rien sur les terrasses, les routes et le sentier, des touffes basses dans le pré du belvédère. */
  /** Distance au bord de la promenade la plus proche, nulle dedans. */
  private horsZones(x: number, z: number) {
    let m = 1e9; for (const l of this.city.lieux) { const [x0, z0, x1, z1] = l.zone, s = Math.sin(l.cap), c = Math.cos(l.cap), dx = x - l.position[0], dz = z - l.position[1], u = dx * c - dz * s, v = dx * s + dz * c; m = Math.min(m, Math.hypot(Math.max(0, x0 - u, u - x1), Math.max(0, z0 - v, v - z1))); } return m;
  }
  private retenue(x: number, z: number) {
    for (const m of this.landmarks.values()) if (m.blocked(x, z, 3)) return 0;
    return smoothstep(4, 16, this.horsZones(x, z)) * smoothstep(3, 9, this.hm.distToRoad(x, z));
  }
  private placeGarrigue(x: number, z: number) {
    if (this.hm.distToRoad(x, z) < 3 || this.hm.urban(x, z) > 0.3 || this.town.blocked(x, z, 1.5)) return 0;
    const sc = this.city.lieux.find((l) => l.id === 'santa-cruz'); if (!sc) { if (z < 150 && x < 85) return 0; for (const m of this.landmarks.values()) if (m.blocked(x, z, 2)) return 0; const e = this.horsZones(x, z); const p = this.hm.slope(x, z);
      // Loin des promenades : rien sur les plateaux, que l'on ne voit pas d'en bas, et des versants plus clairsemés.
      if (e > 38 && p < 0.35 || e > 90 && hash2(x, z, 88) > (e > 220 ? 0.3 : 0.5)) return 0; return e <= 0.5 ? (p > 0.95 ? 2 : 0) : e < 4 ? 0.8 : 3; }
    const u = x - sc.position[0], v = z - sc.position[1], m0 = (a: number, c: number) => (a > -21.5 && a < 39 && c > -37.5 && c < 20) || (a > -35 && a < 39 && c > 11 && c < 37) || (a > -40 && a < 11 && c > 81 && c < 119);
    for (const [l, m] of this.landmarks) if (l !== sc && m.blocked(x, z, 2)) return 0;
    if (m0(u, v)) return 0;
    if (u > -38 && u < 34 && v < 84 && v > 34) return this.hm.distToRoad(x, z) < 4.5 ? 0.7 : 1.5;
    return 3;
  }
  /** Accorde l'exposition, et la salle visitée, au mode affiché. */
  private habiller() {
    this.vrai?.interieur(this.dedans?.salle.group ?? null); this.dedans?.salle.habiller?.(this.vrai?.version ?? ((m) => m));
    this.renderer.toneMapping = this.vrai ? THREE.CustomToneMapping : THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = this.vrai && !this.dedans ? (this.soir ? (this.sky.avecPhoto ? 0.72 : 1.16) : 1.38) : 1.55;
  }

  /** Ombres serrées autour du visiteur, ou étendues à toute la ville vue du ciel. */
  private ombres() {
    const q = LEVELS[this.level];
    if (this.ui.screen === 'carte') this.sky.setShadow(q.shadow, 380, 700); else this.sky.setShadow(q.shadow, q.shadowHalf);
  }

  private resize() {
    const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio, LEVELS[this.level].ratio) * this.echelle * (this.vrai && this.input.touch ? (this.soir ? 0.8 : 0.9) : 1); // un peu moins de points sur téléphone, contre bien plus de détail par point
    this.renderer.setPixelRatio(r); this.renderer.setSize(w, h, false);
    this.composer?.setPixelRatio(r); this.composer?.setSize(w, h);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    if (this.ui.screen === 'carte') this.aerien.cadrer(w, h, this.ui.marges());
  }

  /** Ouvre la carte de la ville, ou reprend la visite en cours. */
  start() {
    this.save.commence = true; store(this.save);
    if (this.save.son) this.ambiance.activer(true);
    if (this.lieu) this.resume(); else this.ouvrirCarte();
  }

  changerLook(l: Game['save']['look']) { this.save.look = l; store(this.save); if (this.character) { this.clarte?.rendre(); this.character.setLook(l); this.follow.regard = this.character.regard; this.vrai?.tisser(this.character.object, true); this.clarte?.accueillir(this.character.object); } }
  /** Avant d'ouvrir une autre ville : la progression est déjà enregistrée, le monde s'arrête. */
  quitter() { this.renderer.setAnimationLoop(null); this.ambiance.pause(true); }

  /** Change de lieu depuis la carte. */
  voyager(l: Place) {
    if (this.passage) return;
    if (l === this.lieu) { this.resume(); return; }
    return this.fondu(() => { this.poser(l); this.ui.show('jeu'); return Promise.race([this.pret, new Promise<void>((f) => setTimeout(f, 3000))]); });
  }

  /** Installe le visiteur à l'entrée d'un lieu, face au monument et près de sa borne. */
  poser(l: Place) {
    if (this.dedans) { this.dedans.salle.group.visible = false; this.dedans.salle.rendre?.(); this.vrai?.interieur(null, this.dedans.salle.group); this.dedans = null; this.sky.setIndoor(null); this.habiller(); }
    this.dehors.visible = true;
    this.lieu = l; this.plafond = 1; if (!this.input.touch && this.echelle < 1) { this.echelle = 1; this.resize(); } this.horloge();
    this.solidifier(l); this.enSalle = false; this.masquer(false); this.eclairer(l);
    // Derrière le rideau, inutile de dessiner le lieu à moitié prêt : sur téléphone, cette image perdue figeait l'arrivée plusieurs secondes.
    this.fige++; let rendu = false; const degeler = () => { if (!rendu) { rendu = true; this.fige--; } };
    this.pret = this.graphisme().finally(degeler); setTimeout(degeler, 2800);
    this.aerien.vol = 0; this.sky.setHaze(); this.ombres();
    const { position: [bx, bz], cap } = l.borne, [px, pz] = l.position, sn = Math.sin(cap), cs = Math.cos(cap);
    const k = (px - bx) * cs - (pz - bz) * sn > 0 ? 2.2 : -2.2, x = bx + sn * 4.6 + cs * k, z = bz + cs * 4.6 - sn * k;
    this.limiter();
    const a = l.arrivee, vers = a ? a.cap : cap + Math.PI;
    if (a) this.character.teleport(a.position[0], this.hm.height(px, pz) + a.hauteur + 0.15, a.position[1], vers); else this.character.teleport(x, this.hm.height(x, z) + 0.15, z, vers);
    this.follow.reset(vers);
    this.ui.banner(l.nom, l.sousTitre);
    if (!this.save.visites.includes(l.id)) { this.save.visites.push(l.id); store(this.save); }
  }

  /** Les collisions d'un monument ne servent qu'une fois sur place. */
  private solidifier(l: Place) {
    if (this.solides.has(l)) return;
    this.solides.add(l);
    addTrimesh(this.world, this.landmarks.get(l)!.vertices);
  }

  /** Les caisses en circulation arrêtent le visiteur et la caméra. */
  private rames() {
    const r = this.lieu && this.landmarks.get(this.lieu)?.rame;
    if (!r) return;
    this.caisses ??= r.caisses.map((c) => { const corps = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()); this.world.createCollider(RAPIER.ColliderDesc.cuboid(c.l + 0.2, 1.65, 1.3).setCollisionGroups(GROUPS.decor), corps); return corps; });
    r.caisses.forEach((c, i) => { const q = this.caisses![i]; q.setTranslation({ x: c.x, y: c.visible ? c.y + 1.7 : -500, z: c.z }, true); q.setRotation({ x: 0, y: Math.sin(c.cap / 2), z: 0, w: Math.cos(c.cap / 2) }, true); });
  }

  private portesSignalees(l: Place) { const i = this.interieurs[l.id], o = this.landmarks.get(l)!.portes; return i ? (i.signalees ?? [0]).map((k) => o[k]) : []; }
  /** Panneau « Entrer » devant la porte la plus proche, à pied et au sol seulement. */
  private signaler() {
    const l = this.lieu;
    if (l && !this.entrees.has(l)) { const r = this.portesSignalees(l).map((o) => new RepereEntree(o)); this.entrees.set(l, r); r.forEach((x) => this.dehors.add(x.objet)); }
    const p = this.character.position, titre = this.ui.titreVisible;
    for (const [k, r] of this.entrees) for (const x of r) { x.objet.visible = k === l && !r.some((y) => y.loin(p) < x.loin(p)) && this.ui.screen === 'jeu' && this.aerien.vol < 0.35; if (x.objet.visible) x.animer(this.calm ? 0 : this.elapsed, this.cam, p, titre); }
  }

  private salle(id: string) {
    let s = this.salles.get(id);
    if (!s) {
      s = this.interieurs[id].faire(this.mats);
      s.group.visible = false;
      this.salles.set(id, s); this.scene.add(s.group);
      addTrimesh(this.world, s.vertices);
    }
    return s;
  }

  /** Un appui bref envoie le visiteur vers le point touché, dans la limite du lieu. */
  private viser(px: number, py: number) {
    if (this.driving || this.passage) return;
    const o = this.cam.position, d = new THREE.Vector3((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2, 0.5).unproject(this.cam).sub(o).normalize();
    const hit = this.world.castRay(new RAPIER.Ray(o, d), 90, true, undefined, GROUPS.camera);
    if (!hit) return;
    const p = this.character.position;
    let x = o.x + d.x * hit.timeOfImpact, z = o.z + d.z * hit.timeOfImpact;
    if (this.character.limite) [x, z] = this.character.limite(x, z);
    const reste = Math.hypot(x - p.x, z - p.z);
    if (reste < 0.5) return;
    this.but = { x, z, reste, bloque: 0 };
    const y = this.dedans ? o.y + d.y * hit.timeOfImpact : Math.max(this.hm.height(x, z), o.y + d.y * hit.timeOfImpact);
    this.cible.position.set(x, Math.min(y, p.y + 2.5) + 0.06, z); this.cible.visible = true;
    this.ui.finDemo();
  }

  /** Remplace le joystick tant qu'un but est fixé ; s'arrête à l'arrivée, devant un obstacle ou dès qu'on reprend la main. */
  private guider(dt: number) {
    const b = this.but;
    if (b && (this.ui.screen !== 'jeu' || !this.input.enabled || Math.hypot(this.input.moveX, this.input.moveY) > 0.1)) this.but = null;
    this.cible.visible = !!this.but;
    if (!this.but || !b) return;
    const p = this.character.position, dx = b.x - p.x, dz = b.z - p.z, l = Math.hypot(dx, dz), s = Math.sin(this.follow.yaw), c = Math.cos(this.follow.yaw);
    b.bloque = l < b.reste - 0.02 ? 0 : b.bloque + dt; b.reste = Math.min(b.reste, l);
    if (l < 0.35 || b.bloque > 0.6) { this.but = null; this.cible.visible = false; return; }
    const f = Math.min(1, l / 0.9);
    this.input.moveY = ((s * dx + c * dz) / l) * f; this.input.moveX = ((-c * dx + s * dz) / l) * f; this.input.run = l > 14;
    if (l > 2.5 && Math.abs(wrapAngle(Math.atan2(dx, dz) - this.follow.yaw)) < 2.4) this.follow.suivre(Math.atan2(dx, dz), dt);
    this.cible.scale.setScalar(1 + Math.sin(this.elapsed * 6) * 0.12);
  }

  /** Ce que l'on entend ici : l'eau proche, la nuit, ou le silence de la salle de prière. */
  private ecouter(dt: number) {
    const p = this.focus(), id = this.lieu?.id, eaux: Record<string, [number, number, number]> = { 'el-ourit': [230, 112, 1], 'mechouar': [0, 89, 0.22], 'grande-mosquee': [0, -82, 0.18], 'front-de-mer': [185, -112, 0.3] };
    const e = id ? eaux[id] : undefined, milieu = this.dedans ? (this.dedans.lieu.id === 'beni-add' ? 'grotte' : 'silence') : this.enSalle && this.ui.screen !== 'accueil' ? 'silence' : this.ui.screen === 'accueil' ? 'silence' : 'dehors';
    const r = milieu === 'dehors' && this.ui.screen === 'jeu' && this.lieu ? this.landmarks.get(this.lieu)?.rame : undefined;
    const loin = r ? Math.min(1e3, ...r.caisses.filter((k) => k.visible).map((k) => Math.hypot(k.x - p.x, k.z - p.z))) : 1e3;
    if (r && r.coups !== this.coups) { this.coups = r.coups; this.ambiance.cloche(1 / (1 + (loin / 22) ** 2)); }
    this.ambiance.update(dt, this.elapsed, { rame: r ? Math.min(1, r.elan) / (1 + (loin / 13) ** 2) : 0, eau: e ? Math.hypot(p.x - e[0], p.z - e[1]) : 1e3, debit: e?.[2] ?? 0, nuit: this.sky.night, milieu });
  }

  /** Coins de la zone de promenade, en coordonnées monde. */
  private coins(l: Place): Vec2[] {
    const [x0, z0, x1, z1] = l.zone, s = Math.sin(l.cap), c = Math.cos(l.cap);
    return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [l.position[0] + x * c + z * s, l.position[1] - x * s + z * c]);
  }
  private limiter() {
    const l = this.lieu;
    if (!l || this.dedans) { this.character.limite = null; return; }
    const [x0, z0, x1, z1] = l.zone, [px, pz] = l.position, s = Math.sin(l.cap), c = Math.cos(l.cap);
    const rame = this.landmarks.get(l)?.rame;
    this.character.sol = (x, z) => this.hm.height(x, z);
    this.character.limite = (x, z) => {
      const dx = x - px, dz = z - pz, u = clamp(dx * c - dz * s, x0, x1), v = clamp(dx * s + dz * c, z0, z1), wx = px + u * c + v * s, wz = pz - u * s + v * c;
      return rame ? rame.pousser(wx, wz) : [wx, wz];
    };
  }

  private resume() {
    if (!this.lieu) return; // on choisit d'abord un lieu
    const carte = this.ui.screen === 'carte';
    this.input.release(); this.input.enabled = true; this.ui.show('jeu');
    if (carte) this.quitterCiel();
  }

  private capActeur() { return this.driving && this.car ? this.car.yaw : this.character.yaw; }

  /** Vue aérienne : la caméra s'élève au-dessus de la ville, chaque lieu porte son nom. */
  private ouvrirCarte() {
    this.ui.places(this.save.visites, this.lieu?.id ?? null);
    this.open('carte');
    if (this.dedans) { this.dehors.visible = true; this.dedans.salle.group.visible = false; this.sky.setIndoor(null); this.aerien.vol = 1; }
    this.sky.setHaze(1600, 11000);
    this.aerien.cadrer(innerWidth, innerHeight, this.ui.marges());
    this.ombres();
  }
  private quitterCiel() {
    this.sky.setHaze();
    if (this.dedans) { this.dehors.visible = false; this.dedans.salle.group.visible = true; this.sky.setIndoor(this.dedans.salle.air); this.aerien.vol = 0; }
    this.ombres();
  }

  /** Place à l'écran le nom des lieux. */
  private etiquettes() {
    const v = new THREE.Vector3(), ecran = (x: number, y: number, z: number) => { v.set(x, y, z).project(this.cam); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight }; };
    this.ui.etiquettes(this.city.lieux.map((l) => ({ id: l.id, ...ecran(l.position[0], this.landmarks.get(l)!.focus.y, l.position[1]) })), this.aerien.vol);
  }

  private open(s: 'carte' | 'menu') {
    this.input.enabled = false; this.input.release();
    this.ui.show(s);
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private action(a: Action) {
    const s = this.ui.screen;
    if (s === 'chargement' || s === 'accueil') return;
    if (a === 'menu') { if (s === 'jeu') this.open('menu'); else this.resume(); }
    else if (a === 'carte') {
      if (s === 'carte') this.resume();
      else if (s === 'jeu' && !this.passage) this.ouvrirCarte();
    } else if (s !== 'jeu') return;
    else if (this.passage) return;
    else if (a === 'interagir' && !this.driving && this.dedans && this.surSeuil() >= 0) void this.sortir(this.surSeuil());
    else if (a === 'interagir' && !this.driving && !this.dedans && this.lieu && this.surSeuil() >= 0) void this.entrer(this.lieu, this.surSeuil());
    else if (a === 'interagir' && this.affiche && !this.driving) {
      this.input.enabled = false; this.input.release();
      this.ui.fiche(this.affiche);
      if (document.pointerLockElement) document.exitPointerLock();
    } else if (a === 'voiture') this.toggleCar();
  }

  private toggleCar() {
    if (!this.car) return;
    if (this.driving) {
      if (Math.abs(this.car.speed) > 4) return;
      const p = this.car.exitSpot();
      this.driving = false;
      this.character.setActive(true);
      this.character.teleport(p.x, Math.max(p.y - 0.75, this.hm.height(p.x, p.z)), p.z, this.car.yaw);
    } else if (!this.dedans && this.character.position.distanceTo(this.car.position) < 4.2) {
      this.car.upright();
      this.driving = true;
      this.character.setActive(false);
    }
  }

  /** Rang de la porte de scène intérieure devant laquelle se tient le personnage, ou -1. */
  private surSeuil() {
    const p = this.character.position;
    const points = this.dedans ? this.dedans.salle.seuils.map((s) => s.sortie) : this.lieu && this.lieu.id in this.interieurs ? this.landmarks.get(this.lieu)!.portes.map((o) => o.position) : [];
    let rang = -1, d = this.dedans ? 2.6 : 3.4;
    points.forEach((q, i) => { const e = p.distanceTo(q); if (e < d) { d = e; rang = i; } });
    return rang;
  }

  private async fondu(change: () => void | Promise<void>) {
    this.passage = true;
    this.input.enabled = false; this.input.release();
    await this.ui.fade(true);
    await change();
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    await this.ui.fade(false);
    this.passage = false;
    if (this.ui.screen === 'jeu') this.input.enabled = true;
  }

  entrer(lieu: Place, porte = 0) {
    return this.fondu(() => {
      const salle = this.salle(lieu.id), s = salle.seuils[porte];
      this.dedans = { salle, lieu, porte };
      this.limiter();
      this.dehors.visible = false; salle.group.visible = true; this.habiller();
      this.sky.setIndoor(salle.air);
      this.character.teleport(s.arrivee.x, s.arrivee.y, s.arrivee.z, s.cap);
      this.follow.reset(s.cap);
      this.ui.banner(salle.titre, salle.note);
    });
  }

  sortir(porte = this.dedans!.porte) {
    const { salle, lieu } = this.dedans!, o = this.landmarks.get(lieu)!.portes[porte];
    return this.fondu(() => {
      this.dedans = null;
      this.limiter();
      this.dehors.visible = true; salle.rendre?.(); this.vrai?.interieur(null, salle.group); salle.group.visible = false; this.habiller();
      this.sky.setIndoor(null);
      this.character.teleport(o.position.x + Math.sin(o.cap) * 1.6, o.position.y + 0.1, o.position.z + Math.cos(o.cap) * 1.6, o.cap);
      this.follow.reset(o.cap);
    });
  }

  /** Position à montrer sur la carte : la porte du lieu quand on est à l'intérieur. */
  private lieuCarte() { return this.dedans ? this.landmarks.get(this.dedans.lieu)!.portes[this.dedans.porte].position : this.focus(); }

  focus() { return this.driving && this.car ? this.car.position : this.character.position; }

  private frame(now: number) {
    // 60 images par seconde suffisent, et la 3D se repose derrière l'accueil, la fiche ou le menu.
    const accueil = this.ui.screen === 'accueil', pose = accueil || (this.input.touch && this.ui.screen !== 'jeu' && this.ui.screen !== 'carte');
    if (now - this.last < (pose ? 200 : 13)) return;
    const raw = Math.max(0, (now - this.last) / 1000), dt = Math.min(0.1, raw), q = LEVELS[this.level];
    this.last = now;
    const playing = this.ui.screen === 'jeu', ciel = this.ui.screen === 'carte';
    // La carte du pays couvre tout l'écran : seuls les sons finissent de s'éteindre.
    if (accueil || this.fige) { this.ecouter(dt); return; }
    if (raw < 1) this.adapt(raw, playing);
    this.elapsed += dt;
    wind.value = this.elapsed;
    if (playing) {
      if (this.avantSoir === null) this.hour = (this.hour + dt / 60) % 24; // une heure par minute
      this.input.poll();
      this.guider(dt);
      this.acc += dt;
      while (this.acc >= STEP) { this.tick(); this.acc -= STEP; }
    }
    const alpha = this.acc / STEP, p = this.focus();
    this.character.render(alpha, playing ? dt : 0);
    this.car?.render(alpha, this.sky.night, this.driving);
    this.character.object.visible = !this.driving;
    if (playing || ciel) {
      const car = this.driving ? this.car : undefined;
      if (playing || !this.dedans) this.follow.update(dt, this.input, (car ?? this.character).object.position, car ? { yaw: car.yaw, speed: car.speed } : null, (x, z) => (this.dedans ? -1e9 : this.hm.height(x, z)));
      this.aerien.appliquer(this.cam, dt, ciel, this.calm);
      if (ciel) this.etiquettes(); else this.hud(this.lieuCarte());
    }
    this.veg.update(new THREE.Vector3(p.x, 0, p.z), q.detail, q.view, ciel || this.aerien.vol > 0.35);
    // Vue du ciel toujours en plein jour, pour rester lisible.
    if (this.soir) this.soir.actif = !ciel && !this.dedans; if (ciel) this.soir?.regler(12, p);
    const soir = !ciel && !this.dedans && this.soir ? this.soir.regler(this.hour, this.character.object.position, this.sky.tour, this.elapsed, this.cam) : null; this.sky.soir = soir?.couchant ?? 0;
    this.sky.update(ciel ? clamp(this.hour, 9.5, 15.5) : this.hour, ciel ? this.aerien.regard : p, this.elapsed);
    this.town.setNight(Math.max(this.sky.night, (soir?.lampes ?? 0) * 0.6));
    this.mats.lampe.emissiveIntensity = this.dedans ? 2.2 : 0.25 + Math.max(this.sky.night, (soir?.lampes ?? 0) * 1.6) * 2.6;
    this.mats.chute.map!.offset.y = this.elapsed * 0.55;
    this.mats.eau.bumpMap!.offset.set(this.elapsed * 0.012, this.elapsed * 0.03);
    this.mats.mer.bumpMap!.offset.set(this.elapsed * 0.02, this.elapsed * 0.035);
    this.mats.bassin.bumpMap!.offset.set(this.elapsed * 0.01, -this.elapsed * 0.02);
    const ici = this.lieu && this.landmarks.get(this.lieu);
    if (!this.dedans) for (const l of this.landmarks.values()) l.anime?.(this.elapsed, l === ici ? this.character.position : null);
    this.rames();
    if (!this.dedans && !ciel && this.vrai) { this.vrai.suivre(this.cam); this.sky.alentours = this.vrai.refleter(this.pmrem, this.scene, this.hour, this.sky.dir, this.sky.ciel); }
    this.signaler();
    this.ecouter(dt);
    const haut = ciel || this.aerien.vol > 0.35;
    for (const [l, m] of this.landmarks) m.group.visible = haut || l.repere || l === this.lieu || Math.hypot(l.position[0] - p.x, l.position[1] - p.z) < q.monuments;
    for (const [l, c] of this.clartes) c.salle.group.visible = haut || l === this.lieu && c.salle.versLe(p);
    if (this.clarte) {
      const k = this.clarte.suivre(p); if (k > 0.95 && !this.enSalle) { this.enSalle = true; this.ui.banner(this.clarte.salle.titre, this.clarte.salle.note); } else if (k < 0.05) this.enSalle = false;
      this.masquer(!haut && this.clarte.salle.part(this.cam.position) > 0.8);
    }
    if (this.maquis?.group.visible) this.maquis.suivre(haut ? this.cam.position : p);
    for (const [l, m] of this.landmarks) for (const d of m.proches ?? []) { const e = Math.hypot(d.x - p.x, d.z - p.z); if (d.objet.visible = l === this.lieu && !haut && e < d.portee) d.suivre?.(e); }
    // Au couchant arrêté, sur téléphone, les ombres du décor ne changent pas : on ne les redessine qu'après quelques pas, sans à-coup régulier.
    const fixes = !!soir && this.input.touch && this.avantSoir !== null;
    this.character.ombre = !fixes;
    if (fixes ? this.ombreEn.distanceToSquared(p) > 64 : this.image++ % (soir ? (this.input.touch || this.character.speed > 0.05 ? Math.max(2, q.shadowEvery) : 4) : q.shadowEvery) === 0) { this.renderer.shadowMap.needsUpdate = true; this.ombreEn.copy(p); }
    if (!fixes) this.ombreEn.set(1e9, 0, 0);
    // La profondeur n'est lissée que si les ombres de contact la lisent.
    if (this.composer) { for (const t of [this.composer.renderTarget1, this.composer.renderTarget2]) t.resolveDepthBuffer = !!this.contact?.enabled; this.composer.render(dt); } else this.renderer.render(this.scene, this.cam);
  }

  private tick() {
    if (!this.driving) {
      this.character.step(STEP, this.input, this.follow.yaw);
      this.distance += this.character.speed * STEP;
    }
    this.car?.drive(STEP, this.driving ? this.input : undefined);
    this.world.step();
    this.car?.afterStep(STEP);
    // Filet de sécurité si un acteur passe sous le terrain.
    const c = this.character.position, k = this.car?.position;
    if (!this.dedans && this.lieu?.plancher !== undefined && !this.passage && this.character.position.y < this.hm.height(...this.lieu.position) + this.lieu.plancher) this.poser(this.lieu);
    if (this.dedans) { if (c.y < this.dedans.salle.seuils[0].arrivee.y - 25) { const s = this.dedans.salle.seuils[this.dedans.porte]; this.character.teleport(s.arrivee.x, s.arrivee.y, s.arrivee.z, s.cap); } }
    else if (!this.driving && c.y < this.hm.height(c.x, c.z) - 3) this.character.teleport(c.x, this.hm.height(c.x, c.z) + 0.5, c.z);
    if (this.car && k && k.y < this.hm.height(k.x, k.z) - 3) this.car.teleport(k.x, this.hm.height(k.x, k.z) + 0.3, k.z, this.car.yaw);
    if (this.distance > 25) this.ui.hideHelp();
  }

  private hud(p: THREE.Vector3) {
    this.affiche = !this.dedans && this.bornes.proche(p) === this.lieu ? this.lieu : null;
    const list = [];
    if (this.driving && this.car) { if (Math.abs(this.car.speed) < 4) list.push({ a: 'voiture', touche: 'F', texte: 'Descendre' }); }
    else {
      if (this.passage) { /* rien pendant le fondu */ }
      else if (this.surSeuil() >= 0) list.push({ a: 'interagir', touche: 'E', texte: this.dedans ? this.dedans.salle.seuils[this.surSeuil()].texte ?? 'Sortir' : this.interieurs[this.lieu!.id].invite });
      else if (this.affiche) list.push({ a: 'interagir', touche: 'E', texte: 'Lire l’affiche' });
      else if (this.character.butee < 1.5) list.push({ a: 'carte', touche: 'M', texte: 'Aller dans un autre lieu' });
      if (this.car && !this.dedans && p.distanceTo(this.car.position) < 4.2) list.push({ a: 'voiture', touche: 'F', texte: 'Monter en voiture' });
    }
    this.ui.prompts(list);
    this.ui.speed(this.driving && this.car ? Math.abs(this.car.speed) * 3.6 : null);
    this.ui.drawMini(p.x, p.z, this.follow.yaw, this.capActeur(), this.driving || !this.car ? null : [this.car.position.x, this.car.position.z], this.driving ? 0.55 : 1.3, this.lieu && !this.dedans ? this.coins(this.lieu) : null, this.lieu && !this.dedans ? this.lieu.borne.position : null, this.lieu && !this.dedans ? this.portesSignalees(this.lieu).map((o): Vec2 => [o.position.x, o.position.z]) : []);
  }

  /** Réduit la qualité si l'affichage ralentit durablement. */
  private adapt(dt: number, playing: boolean) {
    this.fps += (1 / Math.max(dt, 0.004) - this.fps) * 0.04;
    if (!playing || (this.repit -= dt) > 0) return;
    // Les ombres de contact sont l'effet le plus lourd : elles partent les premières.
    if (this.contact?.enabled) {
      this.lourd = this.fps < 54 ? this.lourd + dt : 0;
      if (this.lourd > 1.5) { this.contact.enabled = false; this.sansContact = true; this.repit = 3; return; }
    }
    // Téléphone : la netteté s'ajuste d'abord, par petites touches, avant de changer de niveau.
    if (this.input.touch && (this.depuis += dt) > 1.5) {
      const e = this.fps < 34 ? Math.max(0.6, this.echelle - 0.1) : this.fps < 48 ? Math.min(this.echelle, Math.max(0.75, this.echelle - 0.1)) : this.fps > 56 ? Math.min(this.plafond, this.echelle + 0.05) : this.echelle;
      this.depuis = 0;
      if (e < this.echelle) this.plafond = e;
      if (e !== this.echelle) { this.echelle = e; this.resize(); }
    }
    // Ordinateur, le soir : même ajustement, plus discret, pour garder tous les effets.
    if (!this.input.touch && this.soir && (this.depuis += dt) > 1.2) {
      const e = this.fps < 50 ? Math.max(0.7, this.echelle - 0.1) : this.fps > 58 ? Math.min(this.plafond, this.echelle + 0.05) : this.echelle;
      this.depuis = 0; if (e < this.echelle) this.plafond = e; if (e !== this.echelle) { this.echelle = e; this.resize(); }
    }
    if (this.level === 'basse') return;
    this.slow = this.fps < (this.input.touch ? 28 : 40) ? this.slow + dt : 0;
    if (this.slow > 4) this.setLevel(lower(this.level));
  }
}
