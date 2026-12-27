import data from '@/assets/Countryside/orchard/trees.json';
import rules from '@/assets/Countryside/orchard/rules.json';
import Gardens, { type TreeGarden } from '../../Finance/Property/Gardens';

export interface OrchardTree {
  species: OrchardSpecies;
  growth: number;
  moisture: number;
  fertiliser: number;
  harvests: number;
  /** 成熟后的结果进度。缺水或枝头已满时暂停，结出一批后归零。 */
  fruiting: number;
  /** 最多保留三批收成。果实种类在结果时确定，采收不会再改写。 */
  fruit: { type: OrchardFruit; amount: number }[];
}

export interface OrchardSoil {
  base_quality: number;
  quality: number;
}

export type OrchardSpecies = keyof typeof data;
export const { trellis } = rules;
export type Grape = keyof typeof trellis.varieties;
export type OrchardFruit = OrchardSpecies | 'blood_lemon' | Grape;

interface OrchardSpeciesData {
  name: string[];
  seed_source: 'fruit' | 'alex' | 'regular';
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
export const fruit = {
  ...species,
  blood_lemon: { name: ['Blood lemon', '血柠'], fruit_seasons: species.lemon.fruit_seasons },
  red_grapes: { ...trellis.varieties.red_grapes, fruit_seasons: trellis.fruit_seasons },
  white_grapes: { ...trellis.varieties.white_grapes, fruit_seasons: trellis.fruit_seasons }
};
export const fruit_types = Object.keys(fruit) as OrchardFruit[];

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
