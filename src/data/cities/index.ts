import type { City } from '../types';
import { oran } from './oran';
import { tlemcen } from './tlemcen';

/** Villes que l'on peut visiter, dans l'ordre où elles sont proposées. */
export const VILLES: City[] = [tlemcen, oran];
