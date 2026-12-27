import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/Countryside.yaml';
import achievements from '@/assets/Countryside/achievements.json';
import convertOrchard from '@/migrations/Countryside';
import Gardens from './Finance/Property/Gardens';
import Apiary, { type ApiaryGarden, type ApiaryState } from './Countryside/Apiary';
import Berries, { type BerryState } from './Countryside/Berries';
import CafeSupply, { type CafeOrder } from './Countryside/CafeSupply';
import Debug from './Countryside/Debug';
import Inventory from './Countryside/Inventory';
import Mushrooms, { type MushroomState } from './Countryside/Mushrooms';
import Orchard, { type OrchardSite, type OrchardState } from './Countryside/Orchard';
import { orchard_sites } from './Countryside/Orchard/Species';

export interface CountrysideState {
  orchard: OrchardState;
  berries: BerryState;
  blueberries?: { day: number; amount: number; seeds: boolean };
  mushrooms: MushroomState;
  apiary?: ApiaryState;
  home_apiaries: Partial<Record<ApiaryGarden, ApiaryState>>;
  cafe_order?: CafeOrder;
}

export default class Countryside implements Module {
  public readonly defaults: CountrysideState;
  public readonly inventory = new Inventory();
  public readonly orchard: Orchard;
  public readonly berries: Berries;
  public readonly mushrooms: Mushrooms;
  public readonly apiary = new Apiary(this);
  public readonly homeApiaries = { lakeside: new Apiary(this, 'lakeside'), sluice: new Apiary(this, 'sluice') };
  public readonly cafe = new CafeSupply(this);
  public readonly debug = new Debug(this);

  public constructor(public readonly core: typeof maplebirch) {
    this.defaults = core.yaml.load(yaml) as CountrysideState;
    const { orchard, berries } = this.defaults;
    Object.assign(orchard, { soil: {}, unlocked: {}, clearing: {} });
    for (const site of Object.keys(orchard_sites) as OrchardSite[]) {
      orchard[site] = Array(orchard_sites[site].plots).fill(null);
      orchard.soil[site] = [];
      orchard.unlocked[site] = false;
      orchard.clearing[site] = [];
    }
    berries.gardens = Object.fromEntries(
      Object.entries(Gardens.berries).map(([site, { plots }]) => [site, { day: -1, selected: 0, cleared: Array.from({ length: plots }, (_, i) => i), plots: Array(plots).fill(null) }])
    ) as typeof berries.gardens;
    this.orchard = new Orchard(this);
    this.berries = new Berries(this);
    this.mushrooms = new Mushrooms(this);
  }

  public preInit(): void {
    const { core, defaults } = this;
    core.on(':variable', source => {
      core.utils.fill(V, { Countryside: defaults });
      if (source === 'backComp') convertOrchard(V.Countryside.orchard);
      this.orchard.growth.expand();
    });
    this.orchard.preInit();
    this.berries.preInit();
    this.mushrooms.preInit();
    for (const { id, ...config } of achievements) core.tool.patch.feats.add(id, config);
    const mod = core.get('DeadwoodReblooms')!;
    core.dynamic.State.add('append', 'deadwood-reblooms-countryside-feats', {
      cond: () => !V.statFreeze && !V.frozenValues && !V.replayScene && !!V.feats?.currentSave && !mod.debug.testing('Countryside'),
      action: () => {
        if (this.orchard.state.orders_completed >= 8 && this.apiary.skilled && this.orchard.winery.skilled) mod.earn('Deadwood Reblooms From Blossom to Bottle');
      }
    });
    this.debug.register();
  }

  public canTend(dayState: string = Weather.dayState): boolean {
    return dayState !== 'night' && V.stress < V.stressmax && !window.pcAreArmsBound('both') && !V.replayScene && !V.statFreeze && !V.frozenValues;
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Countryside: Countryside;
  }
}
