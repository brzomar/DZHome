import { fbm, lerp, smoothstep } from '../core/math';
import type { Relief } from '../data/types';

const SOL = 40, MER = 4;
const bosse = (x: number, z: number, cx: number, cz: number, r: number) => Math.exp(-(((x - cx) ** 2 + (z - cz) ** 2) / (r * r)));

/** Bord de la falaise (z) : droit devant le Front de mer, puis la baie s'ouvre de chaque côté. */
const cote = (x: number) => -90 - Math.abs(fbm(x / 60, 2.2, 3, 61)) * 3 - smoothstep(440, 2700, x) * 1100 - smoothstep(-330, -1500, x) * 480;

/** Oran : un plateau au-dessus du port, la mer au nord et le Murdjadjo à l'ouest. */
export const reliefOran: Relief = {
  sol: SOL, mer: MER,
  hauteur: (x, z) => {
    const loin = smoothstep(300, 800, Math.hypot(x - 30, z - 60)), ouest = smoothstep(-150, -190, x);
    const plaine = SOL + (fbm(x / 420, z / 420, 4, 3) * 16 + fbm(x / 90, z / 90, 3, 9) * 2) * loin + smoothstep(900, 3600, z) * (90 + fbm(x / 900, z / 900, 4, 57) * 160);
    // Le quartier des arènes est au pied de la montagne, à plat.
    const pied = smoothstep(70, 130, Math.hypot(x + 185, z - 302));
    const bord = cote(x), k = smoothstep(bord - 24, bord, z);
    // Au loin, la montagne descend vers la mer au lieu de tomber à pic.
    const murdjadjo = (bosse(x, z, -232, 80, 75) * 92 + bosse(x, z, -215, -20, 50) * 50) * smoothstep(-142, -182, x)
      + smoothstep(-300, -1000, x) * (0.06 + 0.94 * smoothstep(bord - 10, bord + 620, z)) * (170 + fbm(x / 380, z / 380, 4, 41) * 110) + bosse(x, z, -330, 190, 110) * 60 + fbm(x / 34, z / 34, 4, 33) * 9 * ouest;
    // Au large, le cap qui ferme la baie de Mers el-Kébir.
    const cap = (bosse(x, z, -2450, -1150, 420) * 250 + bosse(x, z, -2000, -1500, 260) * 130) * (1 + fbm(x / 260, z / 260, 4, 71) * 0.5) * smoothstep(-900, -1400, x);
    return Math.max(lerp(MER - 6 - smoothstep(20, 420, bord - 24 - z) * 45, plaine + murdjadjo * pied, k), cap > 14 ? MER + cap - 14 : -1e3);
  },
  pinede: (x, z) => x < -150 - smoothstep(195, 235, z) * 130 && z < 420,
};
