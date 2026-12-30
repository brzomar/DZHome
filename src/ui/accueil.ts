import relief from '../assets/relief-symboles.webp';
import type { Save } from '../core/save';
import { CONTOUR } from '../data/algerie';
import type { City } from '../data/types';
import type { Look } from '../player/character';
import { preparerInstallation } from './installer';

const el = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
/** Projection : 50 unités par degré de latitude, longitudes resserrées comme au centre du pays. */
const L = 912, H = 907, carte = (lon: number, lat: number): [number, number] => [(lon + 8.68) * 44.15, (37.1 - lat) * 50];

/** Le pays : l'Atlas en relief réel et, au sud, sept symboles d'Algérie sculptés dans le sol (scripts/relief.mjs puis relief-symboles.mjs). */
function paysage() {
  const pays = `M${CONTOUR.map(([a, b]) => carte(a, b).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;
  return `<svg viewBox="0 0 ${L} ${H}" aria-hidden="true"><path d="${pays}" fill="#d9a65a"/><image href="${relief}" width="${L}" height="${H}"/><path d="${pays}" fill="none" stroke="#fbf3df" stroke-width="7" stroke-linejoin="round"/></svg>`;
}

/** Page d'accueil : la carte du pays, où l'on touche la ville à visiter. */
export class Accueil {
  constructor(private villes: City[], private lire: () => Save, ev: { ville(id: string): void; look(l: Look): void }) {
    el('#carte-pays').innerHTML = `<div class="relief">${paysage()}</div>${villes.map((v) => {
      const [x, y] = carte(v.carte.lon, v.carte.lat), [dx, dy] = v.carte.etiquette;
      return `<button class="ville ${-dy > Math.abs(dx) ? 'haut' : 'gauche'}" data-ville="${v.id}" style="left:${((x / L) * 100).toFixed(2)}%;top:${((y / H) * 100).toFixed(2)}%;--dx:${dx}px;--dy:${dy}px">
        <svg class="fil" aria-hidden="true"><path d="M0 0L${dx} ${dy}"/><circle class="point" r="7"/></svg><strong>${v.nom}</strong><em></em></button>`;
    }).join('')}`;
    el('#carte-pays').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ville]'); if (b && !el('#accueil').classList.contains('en-route')) ev.ville(b.dataset.ville!); });
    el<HTMLInputElement>(`input[value=${lire().look}]`).checked = true;
    document.querySelectorAll<HTMLInputElement>('input[name=look]').forEach((i) => i.addEventListener('change', () => ev.look(i.value as Look)));
    preparerInstallation([...document.querySelectorAll<HTMLElement>('.installer')]);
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
    el('.relief').style.transformOrigin = `${(x / L) * 100}% ${(y / H) * 100}%`;
    a.classList.toggle('direct', direct); a.classList.add('en-route'); a.setAttribute('aria-busy', 'true');
    el('#direction').textContent = `En route vers ${ville.nom}`;
    el('#chargement').hidden = false; el('.accueil-texte').inert = el('#carte-pays').inert = true;
  }

  echec(message: string) { el('#chargement').hidden = false; el('#chargement').innerHTML = '<p class="erreur"></p>'; el('.erreur').textContent = message; }
}
