/** Installation sur l'écran d'accueil et fonctionnement hors connexion. */
interface Invite extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
let invite: Invite | null = null;

const installee = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as { standalone?: boolean }).standalone === true;
const iphone = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

export function preparerInstallation(boutons: HTMLElement[]) {
  const maj = () => { for (const b of boutons) b.hidden = installee() || !(invite || iphone()); };
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invite = e as Invite; maj(); });
  addEventListener('appinstalled', () => { invite = null; for (const b of boutons) b.hidden = true; });
  for (const b of boutons) b.addEventListener('click', async () => {
    if (invite) { const i = invite; invite = null; await i.prompt(); await i.userChoice; maj(); }
    else { const aide = b.parentElement!.querySelector<HTMLElement>('.aide-iphone')!; aide.hidden = !aide.hidden; } // iPhone : seul le menu de Safari peut installer
  });
  maj();
}

export function horsConnexion() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* le jeu marche aussi sans */ }); });
}
