import type { LostLambState } from './kylar/lost-lamb';

export interface KylarState {
  stay_invited: boolean;
  bath_day: number;
  bath_encounter: boolean;
  game_day: number;
  tea_day: number;
  notes_day: number;
  notes_repaired: boolean;
  night_day: number;
  night_scene: string;
  yard_day: number;
  sketch_day: number;
  yard_intimacy: number;
  sketch_response: '' | 'wait' | 'praise' | 'draw' | 'leave';
  prison_day: number;
  stalk_day: number;
  manor_moment_day: number;
  manor_visits: number;
  kitchen_cook_day: number;
  sketch_model_day: number;
  lost_lamb: LostLambState;
}
