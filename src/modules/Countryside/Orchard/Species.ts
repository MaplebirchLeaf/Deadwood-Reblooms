import data from '../../../assets/countryside/orchard/trees.json';
import rules from '../../../assets/countryside/orchard/rules.json';

export type OrchardSpecies = keyof typeof data;
export type OrchardFruit = OrchardSpecies | 'blood_lemon';

interface OrchardSpeciesData {
  name: string[];
  seedSource: 'fruit' | 'alex';
  yieldMultiplier: number;
  saplingDays: number;
  matureDays: number;
  fruitSeasons: string[];
  bloodMoonFruit?: OrchardFruit;
  images: Record<'seedling' | 'sapling' | 'mature', string>;
}

/** 果树、种源和贴图共用食品目录的 ID。 */
export const species = data as Record<OrchardSpecies, OrchardSpeciesData>;
export const fruitTypes = [...Object.keys(species), 'blood_lemon'] as OrchardFruit[];
export const harvestTiers = rules.harvestTiers;
export const soilMultipliers = rules.soilMultipliers;
export const offSeasonYieldMultiplier = rules.offSeasonYieldMultiplier;
export const orchardSites = { ...rules.sites, farm: { ...rules.sites.farm, plots: Object.keys(species).length } };
export const clearingStepMinutes = rules.clearingStepMinutes;
export const fruitingDays = rules.fruitingDays;
export const harvestBatches = rules.harvestBatches;
export const moistureDays = rules.moistureDays;
export const fertiliserDays = rules.fertiliserDays;
