import { beniAdd } from './beni-add';
import { elOurit } from './el-ourit';
import { grandeMosquee } from './grande-mosquee';
import { lallaSetti } from './lalla-setti';
import { mansourah } from './mansourah';
import { mechouar } from './mechouar';
import { sidiBoumediene } from './sidi-boumediene';
import { arenes } from './oran/arenes';
import { bastille } from './oran/bastille';
import { discoMaghreb } from './oran/disco-maghreb';
import { frontDeMer } from './oran/front-de-mer';
import { place1erNovembre } from './oran/place';
import { sacreCoeur } from './oran/sacre-coeur';
import { santaCruz } from './oran/santa-cruz';
import type { LandmarkFactory } from './types';

/** Un monument par identifiant de lieu. */
export const LANDMARKS: Record<string, LandmarkFactory> = {
  mansourah, 'grande-mosquee': grandeMosquee, mechouar, 'sidi-boumediene': sidiBoumediene, 'lalla-setti': lallaSetti, 'el-ourit': elOurit, 'beni-add': beniAdd,
  'santa-cruz': santaCruz, 'front-de-mer': frontDeMer, 'place-1er-novembre': place1erNovembre, arenes, 'disco-maghreb': discoMaghreb, 'la-bastille': bastille, 'sacre-coeur': sacreCoeur,
};
