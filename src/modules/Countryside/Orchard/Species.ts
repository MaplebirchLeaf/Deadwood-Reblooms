import data from '../../../assets/countryside/orchard/trees.json';
import rules from '../../../assets/countryside/orchard/rules.json';

export type OrchardSpecies = keyof typeof data;
export type OrchardFruit = OrchardSpecies | 'blood_lemon';

interface OrchardSpeciesData {
  name: string[];
  seedSource: 'pick' | 'garden' | 'shop' | 'alex';
  seedPrice?: number;
  yieldMultiplier: number;
  saplingDays: number;
  matureDays: number;
  fruitSeasons: string[];
  bloodMoonFruit?: OrchardFruit;
  images: Record<'seedling' | 'sapling' | 'mature', string>;
}

/** 树种配置集中管理，食品键沿用原版。界面、采收和贴图均读取这张表。 */
export const species = data as Record<OrchardSpecies, OrchardSpeciesData>;
export const fruitTypes = [...Object.keys(species), 'blood_lemon'] as OrchardFruit[];
export const harvestTiers = rules.harvestTiers;
export const soilMultipliers = rules.soilMultipliers;
export const offSeasonYieldMultiplier = rules.offSeasonYieldMultiplier;
export const orchardSites = rules.sites;
export const clearingStepMinutes = rules.clearingStepMinutes;
export const fruitingDays = rules.fruitingDays;
export const harvestBatches = rules.harvestBatches;
export const moistureDays = rules.moistureDays;
export const fertiliserDays = rules.fertiliserDays;
