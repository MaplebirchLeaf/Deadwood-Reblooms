import data from '../../../assets/finance/property/gardens.json';
import type { LocalizedText } from '../../DeadwoodReblooms/Dialogue';
import type { Season } from '../../Countryside/Beds';

type PropertyWith<Feature extends PropertyKey> = {
  [Id in keyof typeof data]: Feature extends keyof (typeof data)[Id] ? Id : never;
}[keyof typeof data];

interface GardenLayout {
  plots: number;
  quality: number;
  size: 'small' | 'medium';
  trees?: { plots: number; initial_trees: string[] };
  berries?: number;
  mushrooms?: boolean;
  description?: LocalizedText;
}

export type BerryGarden = PropertyWith<'berries'> | 'lakeside_greenhouse';
export type TreeGarden = PropertyWith<'trees'>;

interface BerryLayout {
  plots: number;
  passage: string;
  property: string;
  facility?: 'greenhouse';
  winter_yield_season?: Season;
}

export default class Gardens {
  public static readonly config: Partial<Record<string, GardenLayout>> & Record<keyof typeof data, GardenLayout> = data as Record<keyof typeof data, GardenLayout>;

  public static passage(layout: GardenLayout): string {
    return layout.description ? 'Deadwood Reblooms Property Garden' : 'Deadwood Reblooms Property Outdoor';
  }

  public static readonly berries = {
    ...Object.fromEntries(Object.entries(Gardens.config).flatMap(([id, layout]) => (layout?.berries ? [[id, { plots: layout.berries, passage: Gardens.passage(layout), property: id }]] : []))),
    lakeside_greenhouse: {
      plots: data.lakeside.greenhouse.plots,
      winter_yield_season: data.lakeside.greenhouse.winter_yield_season as Season,
      property: 'lakeside',
      facility: 'greenhouse',
      passage: 'Deadwood Reblooms Property Greenhouse'
    }
  } as Record<BerryGarden, BerryLayout>;
}
