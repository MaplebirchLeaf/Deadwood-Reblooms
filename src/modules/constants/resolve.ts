import type { MedicineState } from '../Resolve/Medicine';
import type { Serving } from '../Resolve/Nutrition';

export interface NutritionState {
  satiety: number;
  hydration: number;
  low_time?: { satiety: number; hydration: number };
  lunch_day: number;
  cafe_day: number;
  orphanage_meal: boolean;
  soup_kitchen_day: number;
  doorstep_days: { domus: number; danube: number };
  servings?: Serving[];
}

export interface ResolveState {
  sanity: number;
  mood: number;
  recovery: { day: number; spent: number; shaken: boolean; comebacks: number };
  cooldown_until: number;
  mirror: boolean;
  insight: number;
  episode: { passage: string; mood: number; needs_effects?: boolean } | null;
  nutrition: NutritionState;
  medicine: MedicineState;
}
