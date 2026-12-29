import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'e2e', timeout: 90_000, workers: 2, fullyParallel: true,
  use: { channel: 'msedge', baseURL: 'http://localhost:5173', viewport: { width: 1280, height: 720 }, launchOptions: { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] } },
  webServer: [
    { command: 'npm.cmd run dev', url: 'http://localhost:5173', reuseExistingServer: true },
    // La version publiée, seule à fonctionner hors connexion.
    { command: 'npm.cmd run build && npm.cmd run preview -- --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: true },
  ],
});
