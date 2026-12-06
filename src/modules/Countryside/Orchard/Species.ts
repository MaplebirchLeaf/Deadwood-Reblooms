import data from '../../../assets/countryside/orchard/trees.json';
import rules from '../../../assets/countryside/orchard/rules.json';
import Gardens, { type TreeGarden } from '../../Finance/Property/Gardens';

export type OrchardSpecies = keyof typeof data;
export type OrchardFruit = OrchardSpecies | 'blood_lemon';

interface OrchardSpeciesData {
  name: string[];
  seed_source: 'fruit' | 'alex';
  yield_multiplier: number;
  sapling_days: number;
  mature_days: number;
  plant_seasons: string[];
  fruit_seasons: string[];
  blood_moon_fruit?: OrchardFruit;
  images: Record<'seedling' | 'sapling' | 'mature', string>;
}

/** 果树、种源和贴图共用食品目录的 ID。 */
export const species = data as Record<OrchardSpecies, OrchardSpeciesData>;
export const fruit_types = [...Object.keys(species), 'blood_lemon'] as OrchardFruit[];

interface OrchardLayout {
  plots: number;
  initial_plots: number;
  clearing_minutes: number;
  initial_trees: string[];
  home_passage?: string;
}

const home_orchards = Object.fromEntries<OrchardLayout>(
  Object.entries(Gardens.config).flatMap<[string, OrchardLayout]>(([id, layout]) => {
    if (!layout?.trees) return [];
    return [[id, { ...layout.trees, initial_plots: layout.trees.plots, clearing_minutes: 0, home_passage: Gardens.passage(layout) }]];
  })
) as Record<TreeGarden, OrchardLayout>;

export const orchard_sites: Record<keyof typeof rules.sites | TreeGarden, OrchardLayout> = {
  ...rules.sites,
  farm: { ...rules.sites.farm, plots: Object.keys(species).length },
  ...home_orchards
};
export const { harvest_tiers, soil_multipliers, off_season_yield_multiplier, clearing_step_minutes, fruiting_days, harvest_batches, moisture_days, fertiliser_days } = rules;
