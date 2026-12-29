/** Fenêtre de partage : QR code, envoi par le téléphone, copie du lien. S'ouvre depuis tout bouton [data-partager]. */
const ADRESSE = 'https://brzomar.github.io/DZHome/'; // la même que public/qr.svg

export function preparerPartage() {
  const boite = document.querySelector<HTMLDialogElement>('#partage')!, envoyer = boite.querySelector<HTMLElement>('.envoyer')!, copier = boite.querySelector<HTMLElement>('.copier')!;
  let minuterie = 0;
  document.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-partager]') && !boite.open) { copier.textContent = 'Copier le lien'; boite.querySelector<HTMLElement>('.aide-iphone')!.hidden = true; boite.showModal(); } });
  boite.addEventListener('click', (e) => { if (e.target === boite || (e.target as Element).closest('.fermer-partage')) boite.close(); });
  // Le jeu écoute aussi le clavier : Échap ne doit fermer que cette fenêtre.
  boite.addEventListener('keydown', (e) => e.stopPropagation());
  envoyer.hidden = !navigator.share;
  envoyer.addEventListener('click', () => { navigator.share({ title: 'DZHome, l’Algérie en 3D', text: 'Visitez l’Algérie à pied, en 3D.', url: ADRESSE }).catch(() => { /* envoi annulé */ }); });
  copier.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(ADRESSE); copier.textContent = 'Lien copié'; }
    catch { copier.textContent = 'brzomar.github.io/DZHome'; } // copie refusée : on montre l'adresse
    clearTimeout(minuterie); minuterie = window.setTimeout(() => { copier.textContent = 'Copier le lien'; }, 4000);
  });
}
