# DZHome

Visite de l'Algérie en 3D dans le navigateur. Première ville : Tlemcen, sept lieux que l'on visite à pied. On passe de l'un à l'autre en le choisissant sur la carte (touche `M`).

```powershell
npm.cmd install
npm.cmd run dev      # http://localhost:5173
npm.cmd test         # relief, contenu, sauvegarde
npm.cmd run e2e      # parcours complet dans Edge
npm.cmd run build    # version à publier dans dist/
```

## Ajouter un lieu

1. Décrire le lieu dans `src/data/cities/<ville>.ts` (position, textes, sources).
2. Créer son modèle dans `src/landmarks/<id>.ts` avec les outils de `kit.ts`.
3. L'enregistrer dans `src/landmarks/index.ts`.

Repères du monde : 1 unité = 1 m, x vers l'est, z vers le sud.

## En ligne

Chaque envoi sur la branche `main` publie le jeu sur https://brzomar.github.io/DZHome/ (GitHub Actions).
