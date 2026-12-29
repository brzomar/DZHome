import '@fontsource/reem-kufi/latin-500.css';
import '@fontsource-variable/figtree';
import './ui/style.css';
import { Game } from './core/game';
import { horsConnexion } from './ui/installer';
import { VILLES } from './data/cities';
import { load } from './core/save';

horsConnexion();
const canvas = document.querySelector<HTMLCanvasElement>('#vue')!;
try {
  const ville = load().ville, game = new Game(VILLES.find((v) => v.id === ville) ?? VILLES[0], canvas);
  if (import.meta.env.DEV) (window as unknown as { __dz: Game }).__dz = game;
  game.init().catch((e) => { console.error(e); game.ui.fail('Le monde n’a pas pu se charger. Rechargez la page pour réessayer.'); });
} catch (e) {
  console.error(e);
  document.querySelector('#ui')!.innerHTML = '<p style="padding:2rem;max-width:34rem">Votre navigateur ne peut pas afficher la 3D. Activez l’accélération matérielle ou essayez un navigateur récent, puis rechargez la page.</p>';
}
