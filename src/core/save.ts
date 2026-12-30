import type { Look } from '../player/character';

export interface Save {
  version: 1;
  look: Look;
  /** Ville où reprendre la visite. */
  ville: string;
  visites: string[];
  commence: boolean;
  son: boolean;
  /** Le visiteur préfère le graphisme classique, plus léger. Les anciennes sauvegardes notaient « realiste: false » sans qu'il ait choisi : elles ne comptent pas. */
  classique: boolean;
}
export const KEY = 'dzhome';
export const defaults = (): Save => ({ version: 1, look: 'femme', ville: 'tlemcen', visites: [], commence: false, son: false, classique: false });

/** Relit une sauvegarde en ignorant toute valeur invalide. */
export function parseSave(raw: string | null): Save {
  const d = defaults();
  if (!raw) return d;
  try {
    const v = JSON.parse(raw) as Partial<Save> | null;
    if (!v || v.version !== 1) return d;
    return {
      version: 1,
      look: (['femme', 'homme', 'garcon'] as const).find((l) => l === v.look) ?? 'femme',
      ville: typeof v.ville === 'string' ? v.ville : 'tlemcen',
      visites: Array.isArray(v.visites) ? [...new Set(v.visites.filter((x) => typeof x === 'string'))] : [],
      commence: v.commence === true,
      son: v.son === true,
      classique: v.classique === true,
    };
  } catch { return d; }
}
export function load(): Save { try { return parseSave(localStorage.getItem(KEY)); } catch { return defaults(); } }
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* navigation privée : on joue sans sauvegarde */ } }
