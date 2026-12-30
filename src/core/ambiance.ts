import { clamp, damp } from './math';

export interface Ecoute {
  /** Mètres jusqu'à l'eau la plus proche, et force de cette eau (cascade 1, fontaine 0,3). */
  eau: number; debit: number;
  /** Roulement du tramway proche, de 0 à 1. */
  rame: number;
  /** De 0 (jour) à 1 (nuit). */
  nuit: number;
  milieu: 'dehors' | 'grotte' | 'silence';
}

/** Sons d'ambiance entièrement synthétisés : aucun fichier à télécharger. */
export class Ambiance {
  actif = false;
  private ctx?: AudioContext;
  private sortie!: GainNode; private vent!: GainNode; private eau!: GainNode; private grave!: GainNode; private echo!: GainNode;
  private souffle!: BiquadFilterNode;
  private g = { vent: 0, eau: 0, grave: 0 };
  private prochain = 0;

  /** À appeler depuis un appui : les navigateurs refusent le son autrement. */
  activer(on: boolean) {
    this.actif = on;
    if (on && !this.ctx) this.creer();
    if (!this.ctx) return;
    void this.ctx.resume();
    this.sortie.gain.setTargetAtTime(on ? 0.8 : 0, this.ctx.currentTime, 0.3);
  }
  /** Coupe tout quand la page passe à l'arrière-plan. */
  pause(cachee: boolean) { if (this.ctx) void (cachee || !this.actif ? this.ctx.suspend() : this.ctx.resume()); }

  private creer() {
    const c = this.ctx = new AudioContext(), n = c.sampleRate * 4, bruit = c.createBuffer(1, n, c.sampleRate), d = bruit.getChannelData(0);
    let b = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.25 + b * 2.4; }
    for (let i = 0; i < 4000; i++) { const t = i / 4000; d[i] = d[i] * t + d[n - 4000 + i] * (1 - t); } // boucle sans claquement
    this.sortie = c.createGain(); this.sortie.gain.value = 0; this.sortie.connect(c.destination);
    const voie = (type: BiquadFilterType, f: number, q: number, vitesse: number) => {
      const s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain();
      s.buffer = bruit; s.loop = true; s.loopEnd = (n - 4000) / c.sampleRate; s.playbackRate.value = vitesse; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0;
      s.connect(k).connect(g).connect(this.sortie); s.start();
      return { k, g };
    };
    const v = voie('bandpass', 320, 0.7, 0.7); this.vent = v.g; this.souffle = v.k;
    this.eau = voie('lowpass', 2600, 0.3, 1.25).g; this.grave = voie('lowpass', 130, 0.4, 0.5).g;
    // Réverbération légère de la grotte.
    this.echo = c.createGain(); const r = c.createDelay(1), f = c.createGain(); r.delayTime.value = 0.27; f.gain.value = 0.45;
    this.echo.connect(this.sortie); this.echo.connect(r); r.connect(f).connect(r); r.connect(this.sortie);
  }

  update(dt: number, t: number, e: Ecoute) {
    const c = this.ctx;
    if (!c || !this.actif || c.state !== 'running') return;
    const dehors = e.milieu === 'dehors' ? 1 : 0, rafale = 0.6 + 0.25 * Math.sin(t * 0.31) + 0.15 * Math.sin(t * 0.83 + 2);
    const vers = (k: 'vent' | 'eau' | 'grave', but: number, n: GainNode) => { this.g[k] = damp(this.g[k], but, 1.6, dt); n.gain.value = this.g[k]; };
    vers('vent', dehors * rafale * 0.16, this.vent); this.souffle.frequency.value = 240 + rafale * 260;
    vers('eau', dehors * e.debit * 0.55 / (1 + (e.eau / 16) ** 2), this.eau);
    vers('grave', e.milieu === 'grotte' ? 0.3 : e.rame * 0.75, this.grave);
    if (t < this.prochain) return;
    if (e.milieu === 'grotte') { this.goutte(c); this.prochain = t + 0.7 + Math.random() * 2.6; }
    else if (dehors && e.nuit < 0.4) { this.oiseau(c); this.prochain = t + 1.2 + Math.random() * 4.5; }
    else if (dehors) { this.grillon(c); this.prochain = t + 0.55 + Math.random() * 0.5; }
  }

  private note(c: AudioContext, f0: number, f1: number, debut: number, duree: number, force: number, vers: AudioNode) {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + debut;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + duree);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(force, t + Math.min(0.012, duree / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(vers); o.start(t); o.stop(t + duree + 0.02);
    o.onended = () => { o.disconnect(); g.disconnect(); };
  }
  /** Deux coups de cloche du tramway, plus ou moins proches. */
  cloche(force: number) {
    const c = this.ctx;
    if (!c || !this.actif || c.state !== 'running') return;
    for (const d of [0, 0.32]) for (const [f, g] of [[1180, 0.1], [2360, 0.045], [3190, 0.03]]) this.note(c, f, f * 0.995, d, 0.7, g * force, this.sortie);
  }
  private oiseau(c: AudioContext) {
    const p = c.createStereoPanner(), f = 2300 + Math.random() * 1900, n = 2 + Math.floor(Math.random() * 5), k = 0.012 + Math.random() * 0.03;
    p.pan.value = clamp(Math.random() * 2 - 1, -0.8, 0.8); p.connect(this.sortie);
    for (let i = 0; i < n; i++) this.note(c, f * (1 + Math.random() * 0.25), f * (0.8 + Math.random() * 0.5), i * (0.1 + Math.random() * 0.05), 0.07 + Math.random() * 0.05, k, p);
    setTimeout(() => p.disconnect(), 2000);
  }
  private grillon(c: AudioContext) { for (let i = 0; i < 3; i++) this.note(c, 4300, 4250, i * 0.045, 0.035, 0.012, this.sortie); }
  private goutte(c: AudioContext) { const f = 700 + Math.random() * 900; this.note(c, f, f * 1.9, 0, 0.09, 0.05 + Math.random() * 0.05, this.echo); }
}
