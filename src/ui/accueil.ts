import { hash2 } from '../core/math';
import type { Save } from '../core/save';
import { CONTOUR } from '../data/algerie';
import type { City } from '../data/types';
import type { Look } from '../player/character';
import { preparerInstallation } from './installer';

const el = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
/** Projection : 50 unités par degré de latitude, longitudes resserrées comme au centre du pays. */
const L = 912, H = 907, carte = (lon: number, lat: number): [number, number] => [(lon + 8.68) * 44.15, (37.1 - lat) * 50];
const PAS = 41;

/** Étoile à huit branches du zellige ; ses pointes touchent celles des voisines. */
const etoile = (x: number, y: number, r: number) => `M${Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8, k = i % 2 ? r * 0.765 : r; return `${(x + Math.cos(a) * k).toFixed(1)} ${(y + Math.sin(a) * k).toFixed(1)}`; }).join('L')}Z`;

/** Teintes du nord au sud : Tell, hauts plateaux, Sahara, puis les roches du Hoggar. */
function teinte(x: number, y: number) {
  const lat = 37.1 - y / 50 + (hash2(x, y, 3) - 0.5) * 1.5, k = hash2(x, y, 7), choix = (t: string[]) => t[Math.floor(k * t.length)];
  const [hx, hy] = carte(5.8, 23.2);
  if (Math.hypot(x - hx, y - hy) < 105 + k * 45) return choix(['#a8482c', '#8f3b28', '#bf6238']);
  if (lat > 35) return choix(['#2f8f78', '#1f6f68', '#4ba58a']);
  if (lat > 32.8) return choix(['#8aa865', '#c9a44c', '#5f9672']);
  return choix(['#e39a3b', '#d98534', '#e8ab55', '#cf7436']);
}

function mosaique() {
  const lots = new Map<string, string>();
  for (let j = 0; j * PAS < H + PAS; j++) for (let i = 0; i * PAS < L + PAS; i++) { const x = i * PAS, y = j * PAS, t = teinte(x, y); lots.set(t, (lots.get(t) ?? '') + etoile(x, y, PAS / 2)); }
  const pays = `M${CONTOUR.map(([a, b]) => carte(a, b).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;
  return `<svg viewBox="0 0 ${L} ${H}" aria-hidden="true"><defs><clipPath id="pays"><path d="${pays}"/></clipPath><linearGradient id="fond" x2="0" y2="1"><stop stop-color="#d5e6d2"/><stop offset=".25" stop-color="#f4e6c3"/><stop offset="1" stop-color="#f2d29b"/></linearGradient></defs>
    <g clip-path="url(#pays)"><rect width="${L}" height="${H}" fill="url(#fond)"/><g stroke="#fbf3df" stroke-width="2">${[...lots].map(([t, d]) => `<path fill="${t}" d="${d}"/>`).join('')}</g></g>
    <path d="${pays}" fill="none" stroke="#fbf3df" stroke-width="7" stroke-linejoin="round"/></svg>`;
}

/** Page d'accueil : la carte du pays, où l'on touche la ville à visiter. */
export class Accueil {
  constructor(private villes: City[], private lire: () => Save, ev: { ville(id: string): void; look(l: Look): void }) {
    el('#carte-pays').innerHTML = `<div class="mosaique">${mosaique()}</div>${villes.map((v) => {
      const [x, y] = carte(v.carte.lon, v.carte.lat), [dx, dy] = v.carte.etiquette;
      return `<button class="ville ${-dy > Math.abs(dx) ? 'haut' : 'gauche'}" data-ville="${v.id}" style="left:${((x / L) * 100).toFixed(2)}%;top:${((y / H) * 100).toFixed(2)}%;--dx:${dx}px;--dy:${dy}px">
        <svg class="fil" aria-hidden="true"><path d="M0 0L${dx} ${dy}"/><path class="point" d="${etoile(0, 0, 11)}"/></svg><strong>${v.nom}</strong><em></em></button>`;
    }).join('')}`;
    el('#carte-pays').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ville]'); if (b && !el('#accueil').classList.contains('en-route')) ev.ville(b.dataset.ville!); });
    el<HTMLInputElement>(`input[value=${lire().look}]`).checked = true;
    document.querySelectorAll<HTMLInputElement>('input[name=look]').forEach((i) => i.addEventListener('change', () => ev.look(i.value as Look)));
    preparerInstallation([el('.installer')], el('#aide-iphone'));
    this.revenir();
  }

  /** Remet la carte entière, avec les visites à jour. */
  revenir() {
    const { visites } = this.lire();
    for (const v of this.villes) { const n = v.lieux.filter((l) => visites.includes(l.id)).length; el(`[data-ville=${v.id}] em`).textContent = n ? `${n} sur ${v.lieux.length} visités` : `${v.lieux.length} lieux à voir`; }
    const a = el('#accueil');
    a.classList.remove('en-route', 'direct'); a.removeAttribute('aria-busy'); el('#chargement').hidden = true; el('.accueil-texte').inert = el('#carte-pays').inert = false;
  }

  /** Zoome sur la ville choisie pendant que son monde se construit ; `direct` : déjà zoomé. */
  partir(ville: City, direct = false) {
    const a = el('#accueil'), [x, y] = carte(ville.carte.lon, ville.carte.lat);
    el('.mosaique').style.transformOrigin = `${(x / L) * 100}% ${(y / H) * 100}%`;
    a.classList.toggle('direct', direct); a.classList.add('en-route'); a.setAttribute('aria-busy', 'true');
    el('#direction').textContent = `En route vers ${ville.nom}`;
    el('#chargement').hidden = false; el('.accueil-texte').inert = el('#carte-pays').inert = true;
  }

  echec(message: string) { el('#chargement').hidden = false; el('#chargement').innerHTML = '<p class="erreur"></p>'; el('.erreur').textContent = message; }
}
