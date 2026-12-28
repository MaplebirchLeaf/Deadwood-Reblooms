import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/Countryside.yaml';
import achievements from '@/assets/Countryside/achievements.json';
import convertCountryside from '@/migrations/Countryside';
import Gardens from './Finance/Property/Gardens';
import Apiary, { type ApiaryGarden, type ApiaryState } from './Countryside/Apiary';
import Berries, { type BerryState } from './Countryside/Berries';
import CafeSupply, { type CafeOrder } from './Countryside/CafeSupply';
import Debug from './Countryside/Debug';
import Inventory from './Countryside/Inventory';
import Lessons, { type Subject } from './Countryside/Lessons';
import Mushrooms, { type MushroomState } from './Countryside/Mushrooms';
import Orchard, { type OrchardSite, type OrchardState } from './Countryside/Orchard';
import { orchard_sites } from './Countryside/Orchard/Species';

export interface CountrysideState {
  study: Partial<Record<Subject, number>>;
  knowledge: Subject[];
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
  public readonly lessons = new Lessons(this);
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
    berries.plots = Array(Object.keys(this.berries.config.crops).length).fill(null);
    this.mushrooms = new Mushrooms(this);
  }

  public preInit(): void {
    const { core, defaults } = this;
    core.on(':variable', source => {
      if (source === 'backComp') convertCountryside();
      core.utils.fill(V, { Countryside: defaults });
      this.orchard.growth.expand();
    });
    this.orchard.preInit();
    // 农场浆果随果园逐日采收，住宅浆果和各处菌床才在这里推进。
    const { mushrooms } = this;
    const beds = [...Object.values(this.berries.gardens), mushrooms, mushrooms.eden, mushrooms.wolf, mushrooms.lakeside];
    const grow = () => {
      if (!V.Countryside || !V.alexFarm) return;
      for (const bed of beds) bed.advance();
    };
    core.dynamic.Time.add('onDay', 'deadwood-reblooms-beds-growth', { exact: true, action: grow });
    core.dynamic.Weather.add('deadwood-reblooms-beds-rain', { precip: 'rain', onEnter: grow });
    for (const { id, ...config } of achievements) {
      if (id === 'Deadwood Reblooms Orchard Supply' && !core.get('Romance')) continue;
      core.tool.patch.feats.add(id, config);
    }
    this.debug.register();
  }

  // 田园的基础产量对应原版默认的五倍收成。成熟时结算，采收时不再计算。
  public yield(amount: number): number {
    const bonus = V.backgroundTraits.includes('greenthumb') ? 1.2 : 1;
    return Math.max(1, Math.trunc(amount * bonus * (V.settings.tendingYieldModifier / 5)));
  }

  public get sluiceOpen(): boolean {
    return (
      V.alexFarm.stage >= 12 &&
      V.alexFarm.upgrades.irrigatedFields >= 9 &&
      !this.orchard.farmInterrupted &&
      !V.combat &&
      !V.possessed &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues &&
      !V.eventforced &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !isPregnancyEnding() &&
      Weather.dayState !== 'night' &&
      !['storm', 'thunderstorm'].includes(Weather.name)
    );
  }

  public get alexHere(): boolean {
    if (V.worn.face.type.includes('gag')) return false;
    if (V.passage === 'Farm Upgrades') return this.orchard.atDesk;
    if (C.npc.Alex.init !== 1 || C.npc.Alex.state !== 'active') return false;
    const job = V.alexFarm.workday?.alexTask;
    return (V.passage === 'Farm Work' && job === 'relax') || (V.passage === 'Farm Woodland' && job === 'woodland');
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
