import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Écrit le service worker avec la liste exacte des fichiers publiés : le jeu s'ouvre ensuite sans connexion. */
function horsConnexion(): Plugin {
  return {
    name: 'hors-connexion', apply: 'build',
    generateBundle(_o, bundle) {
      const publics = readdirSync('public', { withFileTypes: true }).filter((f) => f.isFile()).map((f) => f.name) /* les photos de matières ne se chargent qu'à la demande */, fichiers = [...Object.keys(bundle).filter((f) => f !== 'index.html'), ...publics].sort();
      const h = createHash('sha256').update(JSON.stringify(Object.keys(bundle).sort()));
      for (const f of ['index.html', ...publics.map((p) => `public/${p}`), 'src/sw.js']) h.update(readFileSync(f));
      const source = readFileSync('src/sw.js', 'utf8').replace('__VERSION__', h.digest('hex').slice(0, 12)).replace('[/* __FICHIERS__ */]', JSON.stringify(['./', ...fichiers]));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  base: './',
  server: { port: 5173, strictPort: true },
  plugins: [horsConnexion()],
  build: {
    chunkSizeWarningLimit: 6000,
    // Les bibliothèques changent rarement : à part, elles ne sont pas retéléchargées à chaque mise à jour du jeu.
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'physique', test: /rapier3d/ }, { name: 'three', test: /node_modules[\\/]three/ }] } } },
  },
});
