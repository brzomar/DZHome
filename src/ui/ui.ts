import { preparerInstallation } from './installer';
import type { City, Place, Vec2 } from '../data/types';
import type { QualityChoice, Save } from '../core/save';
import type { Heightmap } from '../world/heightmap';
import type { Look } from '../player/character';

const el = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
export type Screen = 'chargement' | 'accueil' | 'jeu' | 'fiche' | 'carte' | 'menu';

export interface UIEvents {
  start(): void;
  look(l: Look): void;
  close(): void;
  action(a: 'interagir' | 'voiture' | 'carte' | 'menu'): void;
  quality(q: QualityChoice): void;
  sensitivity(v: number): void;
  hour(h: number): void;
  son(on: boolean): void;
  /** Ville choisie à l'accueil ou sur la carte. */
  ville(id: string): void;
  /** Lieu choisi sur la carte. */
  voyager(id: string): void;
  /** Déplacement en pixels, facteur de zoom ou recadrage de la vue aérienne. */
  vue(v: { dx?: number; dy?: number; zoom?: number; cadrer?: boolean }): void;
  home(): void;
}

const LOZENGE = '<svg class="losange" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l4.5 5.6L22 12l-5.500 5.400L12 23l-4.500-5.600L2 12l5.500-5.400z"/></svg>';

export class UI {
  screen: Screen = 'chargement';
  readonly touchParts: { pad: HTMLElement; knob: HTMLElement; buttons: Record<string, HTMLElement> };
  private mapImage!: HTMLCanvasElement;
  private mini: CanvasRenderingContext2D;
  private bannerTimer = 0;
  private pret = false; private attendu = false;
  private readonly debut: string;
  private lastFocus: HTMLElement | null = null;

  constructor(private city: City, villes: City[], private ev: UIEvents, save: Save, private touch: boolean, suite: boolean) {
    this.attendu = suite;
    document.title = `DZHome, ${city.nom} en 3D`; el('#vue').setAttribute('aria-label', `Vue 3D de ${city.nom}`); document.documentElement.dataset.ville = city.id;
    this.debut = save.commence ? 'Continuer' : 'Commencer';
    document.body.classList.toggle('tactile', touch);
    el('#ui').innerHTML = `
    <section id="accueil" class="ecran" aria-labelledby="titre">
      <div class="accueil-corps">
        <h1 id="titre">${city.nom}</h1>
        <p class="accroche">${city.accroche}</p>
        <div id="depart">
          <fieldset class="choix"><legend>Votre ville</legend>
            ${villes.map((v) => `<label><input type="radio" name="ville" value="${v.id}"${v === city ? ' checked' : ''}><span>${v.nom}</span></label>`).join('')}
          </fieldset>
          <fieldset class="choix"><legend>Votre personnage</legend>
            <label><input type="radio" name="look" value="femme"><span>Femme</span></label>
            <label><input type="radio" name="look" value="homme"><span>Homme</span></label>
          </fieldset>
          <button id="commencer" class="principal">${this.debut}</button>
          <button class="installer discret" hidden>Installer l’application</button>
          <p id="aide-iphone" hidden>Dans Safari, touchez « Partager », puis « Sur l’écran d’accueil ».</p>
          <div id="chargement" role="status"><span class="barre"><i></i></span><span id="etape">Préparation du monde</span></div>
        </div>
      </div>
    </section>

    <div id="hud" hidden>
      <div id="banniere" aria-live="polite"><strong></strong><span></span></div>
      <button id="mini" aria-label="Changer de lieu"><canvas width="360" height="360"></canvas><b>N</b><span><kbd>M</kbd>Changer de lieu</span></button>
      <div id="vitesse" hidden><strong>0</strong> km/h</div>
      <div id="invites" aria-live="polite"></div>
      <p id="aide"></p>
      <button id="btn-son" class="rond" aria-label="Sons d’ambiance" aria-pressed="${save.son}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path class="onde" d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/><path class="croix" d="M16 9.500l5 5M21 9.500l-5 5"/></svg></button>
      <button id="btn-menu" class="rond" aria-label="Menu"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
      <div id="tactile">
        <div id="pad" class="demo"><b></b><b></b><b></b><b></b><i></i><span>Glissez pour marcher,<br>ou touchez le sol</span></div>
        <div id="boutons">
          <button data-b="frein">Frein</button><button data-b="gaz">Gaz</button>
        </div>
      </div>
    </div>

    <aside id="fiche" class="ecran" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="fiche-titre" hidden></aside>

    <section id="carte" class="ecran" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="carte-titre" hidden>
      <div class="carte-zone" aria-hidden="true"></div>
      <div id="etiquettes" aria-hidden="true">${city.lieux.map((l) => `<button tabindex="-1" data-id="${l.id}">${LOZENGE}<strong>${l.nom}</strong></button>`).join('')}</div>
      <div class="carte-panneau"><h2 id="carte-titre">Où voulez-vous aller ?</h2><ol id="lieux" aria-label="Lieux à visiter"></ol><div class="villes">${villes.filter((v) => v !== city).map((v) => `<button data-ville="${v.id}">Visiter ${v.nom}</button>`).join('')}</div></div>
      <button class="fermer">Fermer</button>
      <div class="carte-outils"><button data-zoom="0.75" aria-label="Zoomer">+</button><button data-zoom="1.33" aria-label="Dézoomer">−</button><button data-cadrer>Tout voir</button></div>
    </section>

    <div id="fondu" aria-hidden="true"></div>

    <section id="menu" class="ecran" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="menu-titre" hidden>
      <div class="menu-corps">
        <h2 id="menu-titre">Pause</h2>
        <button class="principal fermer">Reprendre</button>
        <label>Heure de la journée <output id="heure-val"></output><input id="heure" type="range" min="0" max="23.9" step="0.1"></label>
        <label>Sensibilité de la caméra<input id="sens" type="range" min="0.3" max="2.5" step="0.1"></label>
        <label>Qualité graphique<select id="qualite"><option value="auto">Automatique</option><option value="basse">Basse</option><option value="moyenne">Moyenne</option><option value="haute">Haute</option></select></label>
        <dl class="touches"><div><dt>Marcher</dt><dd>ZQSD ou flèches</dd></div><div><dt>Courir</dt><dd>Maj</dd></div>${city.depart.voiture ? '<div><dt>Frein à main</dt><dd>Espace</dd></div><div><dt>Voiture</dt><dd>F</dd></div>' : ''}<div><dt>Lire l’affiche, entrer</dt><dd>E</dd></div><div><dt>Changer de lieu</dt><dd>M</dd></div></dl>
        <button id="retour" class="discret">Retour à l’accueil</button>
      </div>
    </section>`;

    this.mini = el<HTMLCanvasElement>('#mini canvas').getContext('2d')!;
    el<HTMLInputElement>(`input[value=${save.look}]`).checked = true;
    document.querySelectorAll<HTMLInputElement>('input[name=look]').forEach((i) => i.addEventListener('change', () => ev.look(i.value as Look)));
    document.querySelectorAll<HTMLInputElement>('input[name=ville]').forEach((i) => i.addEventListener('change', () => ev.ville(i.value)));
    document.querySelectorAll<HTMLElement>('button[data-ville]').forEach((b) => b.addEventListener('click', () => ev.ville(b.dataset.ville!)));
    // Un appui avant la fin du chargement est retenu : la visite commence dès que tout est prêt.
    el('#commencer').addEventListener('click', () => { if (this.pret) ev.start(); else { this.attendu = true; el('#commencer').setAttribute('aria-busy', 'true'); el('#commencer').textContent = 'Encore un instant…'; } });
    el('#btn-son').addEventListener('click', () => { const on = el('#btn-son').getAttribute('aria-pressed') !== 'true'; el('#btn-son').setAttribute('aria-pressed', String(on)); ev.son(on); });
    preparerInstallation([el('.installer')], el('#aide-iphone'));
    document.querySelectorAll('.fermer').forEach((b) => b.addEventListener('click', () => ev.close()));
    el('#mini').addEventListener('click', () => ev.action('carte'));
    el('#btn-menu').addEventListener('click', () => ev.action('menu'));
    el('#retour').addEventListener('click', () => ev.home());
    const q = el<HTMLSelectElement>('#qualite'); q.value = save.qualite; q.addEventListener('change', () => ev.quality(q.value as QualityChoice));
    const s = el<HTMLInputElement>('#sens'); s.value = String(save.sensibilite); s.addEventListener('input', () => ev.sensitivity(+s.value));
    const h = el<HTMLInputElement>('#heure'); h.addEventListener('input', () => { ev.hour(+h.value); this.setHour(+h.value); });
    el('#invites').addEventListener('click', (e) => { const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a; if (a) ev.action(a as 'interagir'); });
    // Garde le clavier à l'intérieur du panneau ouvert.
    addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !['fiche', 'carte', 'menu'].includes(this.screen)) return;
      const f = [...el(`#${this.screen}`).querySelectorAll<HTMLElement>('button, a[href], input, select')].filter((x) => x.tabIndex >= 0 && x.offsetParent), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); }
    });
    if (suite) { el('#commencer').setAttribute('aria-busy', 'true'); el('#commencer').textContent = 'Encore un instant…'; }
    this.brancherVue();
    const b = (n: string) => el(`[data-b=${n}]`);
    this.touchParts = { pad: el('#pad'), knob: el('#pad i'), buttons: { frein: b('frein'), gaz: b('gaz') } };
    el('#aide').textContent = touch ? 'Glissez sur la vue pour regarder autour' : 'ZQSD pour marcher, Maj pour courir, M pour changer de lieu';
    if (touch) this.hideHelp();
  }

  /** Fondu au noir entre l'extérieur et une scène intérieure. */
  fade(on: boolean) { el('#fondu').classList.toggle('visible', on); return new Promise<void>((r) => setTimeout(r, 380)); }

  /** Liste des lieux de la ville ; un clic y emmène. */
  places(visites: string[], ici: string | null) {
    el('#carte').classList.toggle('premier', !ici);
    el('#lieux').innerHTML = this.city.lieux.map((l) => {
      const vu = visites.includes(l.id);
      return `<li class="${vu ? 'vu' : ''}"><button data-id="${l.id}"${l.id === ici ? ' aria-current="location"' : ''}>${LOZENGE}<strong>${l.nom}</strong><em>${l.id === ici ? 'Vous êtes ici' : vu ? 'Visité' : 'À découvrir'}</em><span>${l.sousTitre}</span></button></li>`;
    }).join('');
    el('#lieux').onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-id]'); if (b) this.ev.voyager(b.dataset.id!); };
    document.querySelectorAll<HTMLElement>('#etiquettes [data-id]').forEach((b) => b.classList.toggle('choisi', b.dataset.id === ici));
  }

  /** Souris, tactile et boutons de la vue aérienne. */
  private brancherVue() {
    // On glisse aussi bien depuis le terrain que depuis un repère : au-delà de 6 px, ce n'est plus un clic.
    const doigts = new Map<number, { x: number; y: number }>(), surfaces = [el('.carte-zone'), el('#etiquettes')];
    let trajet = 0;
    const bouge = (e: PointerEvent) => {
      const p = doigts.get(e.pointerId);
      if (!p) return;
      const n = doigts.size, autre = [...doigts].find(([id]) => id !== e.pointerId)?.[1];
      const v: { dx: number; dy: number; zoom?: number } = { dx: (e.clientX - p.x) / n, dy: (e.clientY - p.y) / n };
      if (autre) v.zoom = Math.hypot(p.x - autre.x, p.y - autre.y) / Math.max(20, Math.hypot(e.clientX - autre.x, e.clientY - autre.y));
      const avant = trajet;
      trajet += Math.hypot(e.clientX - p.x, e.clientY - p.y);
      if (avant <= 6 && trajet > 6) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.ev.vue(v);
    };
    for (const s of surfaces) {
      s.addEventListener('pointerdown', (e) => { if (!doigts.size) trajet = 0; doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
      s.addEventListener('pointermove', bouge);
    }
    for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, (e) => doigts.delete(e.pointerId));
    el('#carte').addEventListener('wheel', (e) => { if (!(e.target as HTMLElement).closest('.carte-panneau')) { e.preventDefault(); this.ev.vue({ zoom: Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * 0.0013) }); } }, { passive: false });
    el('.carte-outils').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) this.ev.vue(b.dataset.zoom ? { zoom: +b.dataset.zoom } : { cadrer: true }); });
    el('#etiquettes').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-id]'); if (b && trajet <= 6) this.ev.voyager(b.dataset.id!); });
  }

  /** Place occupée par le panneau autour de la vue aérienne. */
  marges() {
    const r = el('.carte-panneau').getBoundingClientRect(), bas = r.top > innerHeight * 0.3, petit = innerHeight < 480;
    return bas ? { haut: 90, droite: 72, bas: innerHeight - r.top + 80, gauche: 72 } : { haut: petit ? 60 : 110, droite: petit ? 80 : 110, bas: petit ? 40 : 90, gauche: r.right + (petit ? 60 : 110) };
  }

  /** Suit la caméra : noms des lieux. */
  etiquettes(lieux: { id: string; x: number; y: number }[], visible: number) {
    const box = el('#etiquettes');
    box.style.opacity = String(Math.max(0, visible * 3 - 2));
    const pris: [number, number, number, number][] = lieux.map((l) => [l.x, l.y, 12, 24]);
    // Décalage qui garde un texte de demi-largeur w dans l'écran.
    const bord = (x: number, w: number) => (x > 0 && x < innerWidth ? Math.min(innerWidth - w - 6, Math.max(w + 6, x)) - x : 0);
    for (const l of [...lieux].sort((a, b) => a.y - b.y)) {
      const b = box.querySelector<HTMLElement>(`[data-id=${l.id}]`)!, t = b.querySelector('strong')!, w = t.offsetWidth / 2, h = t.offsetHeight, au = bord(l.x, w);
      const libre = ([dx, dy]: number[]) => !pris.some(([x, y, pw, ph]) => Math.abs(x - l.x - dx) < pw + w + 4 && Math.abs(y - (l.y + dy)) < (ph + h) / 2);
      const haut = -18 - h / 2, cote = w + 18, [dx, dy] = [[au, haut], [au, -haut], [cote, 0], [-cote, 0], [au, haut - h], [au, h - haut], [au, haut - 2 * h], [au, 2 * h - haut]].find((c) => libre(c) && l.x + c[0] - w > 0 && l.x + c[0] + w < innerWidth) ?? [au, haut];
      pris.push([l.x + dx, l.y + dy, w, h]);
      b.style.transform = `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px)`; t.style.top = `${dy}px`; t.style.left = `${dx}px`;
    }
  }

  progress(p: number, label: string) { el('.barre i').style.transform = `scaleX(${p})`; el('#etape').textContent = label; }
  ready() {
    this.pret = true;
    el('#chargement').hidden = true; this.show('accueil');
    const b = el('#commencer'); b.removeAttribute('aria-busy'); b.textContent = this.debut;
    if (!this.touch) b.focus({ preventScroll: true });
    if (this.attendu) this.ev.start();
  }
  /** Le visiteur a compris comment marcher. */
  finDemo() {
    if (!el('#pad').classList.contains('demo')) return;
    el('#pad').classList.remove('demo');
    // Sur téléphone, une aide à la fois : regarder ne s'explique qu'une fois la marche comprise.
    if (this.touch) { el('#banniere').classList.remove('visible'); el('#aide').classList.remove('parti'); setTimeout(() => this.hideHelp(), 6000); }
  }
  fail(msg: string) { el('#commencer').hidden = true; el('#chargement').innerHTML = `<p class="erreur">${msg}</p>`; }

  show(s: Screen) {
    const was = this.screen;
    this.screen = s;
    for (const id of ['fiche', 'carte', 'menu']) el(`#${id}`).hidden = s !== id;
    el('#accueil').hidden = s !== 'accueil' && s !== 'chargement';
    el('#hud').hidden = s === 'accueil' || s === 'chargement';
    el('#hud').inert = s !== 'jeu';
    document.body.dataset.ecran = s;
    if (['fiche', 'carte', 'menu'].includes(s)) { if (was === 'jeu') this.lastFocus = document.activeElement as HTMLElement; if (this.touch) el(`#${s}`).focus({ preventScroll: true }); else el(s === 'carte' ? '#lieux button' : `#${s} button`).focus({ preventScroll: true }); }
    else if (s === 'jeu') { this.lastFocus?.blur?.(); (document.activeElement as HTMLElement | null)?.blur?.(); }
  }

  setHour(h: number) { el<HTMLInputElement>('#heure').value = String(h); const m = Math.floor((h % 1) * 60); el('#heure-val').textContent = `${Math.floor(h)} h ${String(m).padStart(2, '0')}`; }
  setStartLabel(t: string) { el('#commencer').textContent = t; }

  banner(title: string, sub: string) {
    const b = el('#banniere');
    b.querySelector('strong')!.textContent = title; b.querySelector('span')!.textContent = sub;
    b.classList.remove('visible'); void b.offsetWidth; b.classList.add('visible');
    clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => b.classList.remove('visible'), 5200);
  }

  private promptKey = '';
  prompts(list: { a: string; touche: string; texte: string }[]) {
    const k = JSON.stringify(list);
    if (k === this.promptKey) return;
    this.promptKey = k;
    el('#invites').innerHTML = list.map((p) => `<button data-a="${p.a}" tabindex="-1"><kbd>${p.touche}</kbd>${p.texte}</button>`).join('');
  }

  speed(kmh: number | null) {
    const v = el('#vitesse');
    v.hidden = kmh === null; document.body.classList.toggle('au-volant', kmh !== null);
    if (kmh !== null) v.firstElementChild!.textContent = String(Math.round(kmh));
  }
  hideHelp() { el('#aide').classList.add('parti'); }

  fiche(p: Place) {
    const f = el('#fiche');
    f.innerHTML = `
      <button class="fermer" aria-label="Fermer la fiche"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <div class="fiche-defile" tabindex="-1">
        <header><h2 id="fiche-titre">${p.nom}</h2><p>${p.sousTitre}</p></header>
        <p class="resume">${p.resume}</p>
        <ul class="chiffres">${p.chiffres.map((c) => `<li><strong>${c.valeur}</strong><span>${c.libelle}</span></li>`).join('')}</ul>
        ${p.histoire.map((h) => `<p>${h}</p>`).join('')}
        <ol class="reperes">${p.reperes.map((r) => `<li>${LOZENGE}<time>${r.date}</time><span>${r.texte}</span></li>`).join('')}</ol>
        <h3>À observer</h3><p>${p.observer}</p>
        <h3>Préparer sa visite</h3><p>${p.pratique}</p>
        <footer><h3>Sources</h3><ul>${p.sources.map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.titre}</a></li>`).join('')}</ul>
        <p>Reconstitution stylisée, qui n’est pas un relevé exact du monument.</p></footer>
      </div>`;
    f.querySelector('.fermer')!.addEventListener('click', () => this.ev.close());
    this.show('fiche');
  }

  /** Fond de carte ombré, calculé une seule fois à partir du relief. */
  buildMap(hm: Heightmap, plans: Vec2[][], maisons: Vec2[][] = []) {
    const s = this.touch ? 0.4 : 0.75, w = hm.halfX * 2 * s, h = hm.halfZ * 2 * s, c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d')!, img = x.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const wx = i / s - hm.halfX, wz = j / s - hm.halfZ, e = hm.height(wx, wz);
      const sh = (hm.height(wx + 8, wz) - hm.height(wx - 8, wz) + hm.height(wx, wz + 8) - hm.height(wx, wz - 8)) * 4.2;
      const k = Math.min(1, Math.max(0, (e - 30) / 160)), o = (j * w + i) * 4;
      img.data[o] = 34 + k * 50 + sh; img.data[o + 1] = 70 + k * 30 + sh; img.data[o + 2] = 72 + k * 12 + sh; img.data[o + 3] = 255;
      if (hm.city.relief.mer !== undefined && e < hm.city.relief.mer) { img.data[o] = 38; img.data[o + 1] = 104; img.data[o + 2] = 140; }
    }
    x.putImageData(img, 0, 0);
    const path = (p: Vec2[]) => { x.beginPath(); p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo']((a + hm.halfX) * s, (b + hm.halfZ) * s)); };
    x.fillStyle = 'rgb(214 205 184 / .5)';
    for (const p of maisons) { path(p); x.fill(); }
    x.lineJoin = x.lineCap = 'round';
    for (const { road, pts } of hm.roads) { path(pts); x.lineWidth = road.largeur * s + (road.sol === 'pave' ? 1 : 3); x.strokeStyle = road.sol === 'terre' ? '#c7a77a' : '#f0ece0'; x.stroke(); }
    for (const p of plans) { path(p); x.closePath(); x.lineWidth = 2.5; x.strokeStyle = '#e8b86a'; x.stroke(); }
    this.mapImage = c;
  }

  private arrow(c: CanvasRenderingContext2D, x: number, y: number, a: number, r: number) {
    c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.72, r * 0.8); c.lineTo(0, r * 0.42); c.lineTo(-r * 0.72, r * 0.8); c.closePath();
    c.fillStyle = '#fff'; c.strokeStyle = '#0e2f33'; c.lineWidth = r * 0.22; c.stroke(); c.fill(); c.restore();
  }

  drawMini(px: number, pz: number, camYaw: number, yaw: number, car: Vec2 | null, scale: number, zone: Vec2[] | null, borne: Vec2 | null) {
    const c = this.mini, S = 360, [w, d] = this.city.taille;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#1c4648'; c.fillRect(0, 0, S, S);
    const rot = camYaw - Math.PI;
    c.translate(S / 2, S * 0.6); c.rotate(rot); c.scale(scale, scale); c.translate(-px, -pz);
    c.drawImage(this.mapImage, -w / 2, -d / 2, w, d);
    c.setTransform(1, 0, 0, 1, 0, 0);
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const at = (x: number, z: number, edge: boolean): Vec2 => {
      const dx = (x - px) * scale, dz = (z - pz) * scale;
      let sx = dx * cs - dz * sn, sy = dx * sn + dz * cs + S * 0.1;
      const l = Math.hypot(sx, sy), m = S / 2 - 24; if (edge && l > m) { sx *= m / l; sy *= m / l; }
      return [sx + S / 2, sy + S / 2];
    };
    // Tout ce qui est hors du lieu est assombri.
    if (zone) {
      const contour = () => zone.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...at(...p, false)));
      c.beginPath(); c.rect(0, 0, S, S); contour(); c.closePath(); c.fillStyle = 'rgb(9 28 31 / .62)'; c.fill('evenodd');
      c.beginPath(); contour(); c.closePath(); c.lineWidth = 4; c.strokeStyle = '#5fb596'; c.stroke();
    }
    // Borne d'information du lieu : pastille blanche marquée d'un « i ».
    c.font = '700 17px "Figtree Variable", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (borne) { const [x, y] = at(...borne, false); c.beginPath(); c.arc(x, y, 11, 0, 7); c.fillStyle = '#fff'; c.fill(); c.fillStyle = '#0e2f33'; c.fillText('i', x, y + 1); }
    if (car) { const [x, y] = at(...car, true); c.beginPath(); c.arc(x, y, 9, 0, 7); c.fillStyle = '#5fb596'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); }
    this.arrow(c, S / 2, S * 0.6, rot - yaw + Math.PI, 17);
    const [nx, ny] = [Math.sin(rot) * 1, -Math.cos(rot)];
    const b = el('#mini b'); b.style.transform = `translate(-50%, -50%) translate(${nx * 74}px, ${ny * 74}px)`;
  }
}
