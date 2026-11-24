import type { MedicineState } from '../Resolve/Medicine';
import type { Serving } from '../Resolve/Nutrition';

export interface NutritionState {
  satiety: number;
  hydration: number;
  low_time?: { satiety: number; hydration: number };
  lunch_day: number;
  cafe_day: number;
  servings?: Serving[];
}

export const NUTRITION_CAPACITY = { satiety: 16 * 3600, hydration: 12 * 3600 };

export interface ResolveState {
  sanity: number;
  mood: number;
  recovery: { day: number; spent: number };
  cooldown_until: number;
  mirror: boolean;
  insight: number;
  episode: { passage: string; mood: number; needs_effects?: boolean } | null;
  nutrition: NutritionState;
  medicine: MedicineState;
}

export const defaults: ResolveState = {
  sanity: 1000,
  mood: 0,
  recovery: { day: -1, spent: 0 },
  cooldown_until: 0,
  mirror: false,
  insight: -1,
  episode: null,
  nutrition: { ...NUTRITION_CAPACITY, lunch_day: -1, cafe_day: -1 },
  medicine: { uses: {}, notices: [], review: { day: -1, shared: false, pending: false } }
};
