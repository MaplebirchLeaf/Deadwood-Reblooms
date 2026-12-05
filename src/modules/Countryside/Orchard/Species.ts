import data from '../../../assets/countryside/orchard/trees.json';
import rules from '../../../assets/countryside/orchard/rules.json';

export type OrchardSpecies = keyof typeof data;
export type OrchardFruit = OrchardSpecies | 'blood_lemon';

interface OrchardSpeciesData {
  name: string[];
  seed_source: 'fruit' | 'alex';
  yield_multiplier: number;
  sapling_days: number;
  mature_days: number;
  fruit_seasons: string[];
  blood_moon_fruit?: OrchardFruit;
  images: Record<'seedling' | 'sapling' | 'mature', string>;
}

/** 果树、种源和贴图共用食品目录的 ID。 */
export const species = data as Record<OrchardSpecies, OrchardSpeciesData>;
export const fruit_types = [...Object.keys(species), 'blood_lemon'] as OrchardFruit[];
export const orchard_sites = { ...rules.sites, farm: { ...rules.sites.farm, plots: Object.keys(species).length } };
export const { harvest_tiers, soil_multipliers, off_season_yield_multiplier, clearing_step_minutes, fruiting_days, harvest_batches, moisture_days, fertiliser_days } = rules;
