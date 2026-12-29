import '@fontsource/reem-kufi/latin-500.css';
import '@fontsource-variable/figtree';
import './ui/style.css';
import './ui/accueil.css';
import type { Game } from './core/game';
import { load, store } from './core/save';
import { VILLES } from './data/cities';
import { Accueil } from './ui/accueil';
import { horsConnexion } from './ui/installer';
import { preparerPartage } from './ui/partage';

horsConnexion();
preparerPartage();
// La carte du pays s'affiche tout de suite ; la 3D se télécharge derrière et n'est construite que pour la ville choisie.
const moteur = import('./core/game');
moteur.catch(() => { /* signalé au moment d'ouvrir une ville */ });
let game: Game | null = null;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

const accueil = new Accueil(VILLES, load, {
  ville: (id) => void ouvrir(id),
  look: (l) => { if (game) game.changerLook(l); else store({ ...load(), look: l }); },
});

async function ouvrir(id: string, direct = false) {
  const ville = VILLES.find((v) => v.id === id)!;
  if (game?.city === ville) { game.start(); return; }
  if (game) game.quitter(); // enregistre avant de changer de monde
  store({ ...load(), ville: id });
  accueil.partir(ville, direct);
  if (game) { sessionStorage.setItem('dzhome-suite', id); await pause(900); location.reload(); return; }
  await pause(direct ? 0 : 500);
  let monde;
  try {
    const { Game } = await moteur;
    monde = game = new Game(ville, document.querySelector<HTMLCanvasElement>('#vue')!, () => accueil.revenir());
  } catch (e) { console.error(e); accueil.echec('Votre appareil n’a pas pu ouvrir la vue 3D. Vérifiez votre connexion, activez l’accélération matérielle ou essayez un navigateur récent, puis rechargez la page.'); return; }
  if (import.meta.env.DEV) (window as unknown as { __dz: Game }).__dz = monde;
  try { await monde.init(); } catch (e) { console.error(e); accueil.echec('Le monde n’a pas pu se charger. Rechargez la page pour réessayer.'); }
}

// Après un changement de ville, la nouvelle s'ouvre sans repasser par la carte.
const suite = sessionStorage.getItem('dzhome-suite');
sessionStorage.removeItem('dzhome-suite');
if (VILLES.some((v) => v.id === suite)) void ouvrir(suite!, true);
else if (matchMedia('(hover: hover)').matches) document.querySelector<HTMLElement>(`[data-ville="${load().ville}"]`)?.focus({ preventScroll: true });
