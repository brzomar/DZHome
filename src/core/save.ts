import type { Look } from '../player/character';

export type QualityChoice = 'auto' | 'basse' | 'moyenne' | 'haute';
export interface Save {
  version: 1;
  look: Look;
  qualite: QualityChoice;
  sensibilite: number;
  /** Ville où reprendre la visite. */
  ville: string;
  visites: string[];
  commence: boolean;
  son: boolean;
  /** Le visiteur préfère le graphisme classique, plus léger. Les anciennes sauvegardes notaient « realiste: false » sans qu'il ait choisi : elles ne comptent pas. */
  classique: boolean;
}
export const KEY = 'dzhome';
export const defaults = (): Save => ({ version: 1, look: 'femme', qualite: 'auto', sensibilite: 1, ville: 'tlemcen', visites: [], commence: false, son: false, classique: false });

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
      qualite: (['auto', 'basse', 'moyenne', 'haute'] as const).find((q) => q === v.qualite) ?? 'auto',
      sensibilite: typeof v.sensibilite === 'number' && v.sensibilite >= 0.3 && v.sensibilite <= 2.5 ? v.sensibilite : 1,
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
