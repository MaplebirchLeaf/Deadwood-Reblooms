import { DEFAULT_TEMPLE_CHOIR_STATE } from './temple/choir';
import { DEFAULT_TEMPLE_DUTIES_STATE } from './temple/duties';

/** 遗物调查归入根模块存档，不依赖罗宾或庄园路线。 */
export const DEFAULT_TEMPLE_STATE = {
  choir: DEFAULT_TEMPLE_CHOIR_STATE,
  duties: DEFAULT_TEMPLE_DUTIES_STATE,
  wraithVisitDay: -1,
  necklace: {
    returnedOnce: false,
    retaken: 0,
    advised: false,
    followedUp: false,
    reclaimed: false,
    clothed: false,
    known: false,
    prepared: false,
    attemptDay: -1,
    stage: '',
    aftercare: 'none',
    dreamChoice: '',
    confidants: [] as string[]
  }
};

export type TempleState = typeof DEFAULT_TEMPLE_STATE;
