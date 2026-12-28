import { beniAdd } from './beni-add';
import { elOurit } from './el-ourit';
import { grandeMosquee } from './grande-mosquee';
import { lallaSetti } from './lalla-setti';
import { mansourah } from './mansourah';
import { mechouar } from './mechouar';
import { sidiBoumediene } from './sidi-boumediene';
import type { LandmarkFactory } from './types';

/** Un monument par identifiant de lieu. */
export const LANDMARKS: Record<string, LandmarkFactory> = {
  mansourah, 'grande-mosquee': grandeMosquee, mechouar, 'sidi-boumediene': sidiBoumediene, 'lalla-setti': lallaSetti, 'el-ourit': elOurit, 'beni-add': beniAdd,
};
