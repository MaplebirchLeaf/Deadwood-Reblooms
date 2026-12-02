export interface TempleChoirState {
  joined: boolean;
  singing: number;
  practice_day: number;
  service_day: number;
  lead: boolean;
  services: number;
  practices: number;
  exercise: string;
  bonus: number;
  performance_day: number;
  performance: {
    venue: 'pub' | 'park' | 'banquet';
    source: string;
    day?: number;
    banquet_day: number;
    round: number;
    score: number;
    attention: number;
    last: 'clear' | 'unsteady' | 'lost' | 'interrupted' | 'dusk' | '';
    tips: number;
    done: boolean;
  } | null;
  shift: {
    mass: string;
    round: number;
    score: number;
    result: string;
    bonus: number;
    done: boolean;
    robin_steadied?: boolean;
    robin_effect?: 'steady' | 'duet' | '';
  } | null;
}

export const DEFAULT_TEMPLE_CHOIR_STATE: TempleChoirState = {
  joined: false,
  singing: 0,
  practice_day: -1,
  service_day: -1,
  lead: false,
  services: 0,
  practices: 0,
  exercise: '',
  bonus: 0,
  performance_day: -1,
  performance: null,
  shift: null
};
