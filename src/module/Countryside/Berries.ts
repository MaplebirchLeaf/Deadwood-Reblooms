import config from '@/assets/Countryside/berries.json';
import type Countryside from '../Countryside';
import Gardens, { type BerryGarden } from '../Finance/Property/Gardens';
import Beds, { type Season, type BedState } from './Beds';

export type Berry = keyof typeof config.crops;

export interface BerryBedState extends BedState<Berry> {
  selected: number;
  cleared: number[];
}

export interface BerryState extends BerryBedState {
  known: Berry[];
  gardens: Record<BerryGarden, BerryBedState>;
}

export abstract class BerryBed extends Beds<Berry> {
  declare public readonly config: typeof config;
  public abstract get state(): BerryBedState;

  protected constructor(
    countryside: Countryside,
    public readonly garden?: BerryGarden
  ) {
    const layout = garden ? Gardens.berries[garden] : undefined;
    super(
      countryside,
      layout ? { ...config, farm_irrigation: false, covered: !!layout.facility, winter_yield_season: layout.winter_yield_season as Season | undefined } : config,
      layout?.passage ?? 'Deadwood Reblooms Berry Patch',
      layout?.property
    );
  }

  protected get saved(): BerryState {
    return V.Countryside.berries;
  }

  public get known(): Berry[] {
    return this.saved.known;
  }

  public get learned(): boolean {
    return V.Countryside?.knowledge.includes('berries');
  }

  public get seeds(): Berry[] {
    const { season } = Time;
    const open = (this.garden && Gardens.berries[this.garden].facility) || this.config.plant_seasons.includes(season);
    return this.known.filter(type => {
      const crop = this.config.crops[type];
      return 'plant_seasons' in crop ? crop.plant_seasons.includes(season) : open;
    });
  }

  public cleared(index: number): boolean {
    return !!this.state.plots[index] || this.state.cleared.includes(index);
  }

  public get nextPlot(): number {
    return this.state.plots.findIndex((_, index) => !this.cleared(index));
  }

  public clear(index: number): boolean {
    if (!this.atBeds || index < 0 || index !== this.nextPlot) return false;
    this.state.cleared.push(index);
    return true;
  }

  public plant(index: number, type: Berry): boolean {
    return this.cleared(index) && this.seeds.includes(type) && this.sow(index, type);
  }

  public remove(index: number): boolean {
    if (!this.atBeds) return false;
    this.advance();
    const plant = this.state.plots[index];
    if (!plant || plant.ripe) return false;
    if (!this.state.cleared.includes(index)) this.state.cleared.push(index);
    this.state.plots[index] = null;
    return true;
  }

  public harvest(index: number): boolean {
    const crop = this.pick(index);
    if (!crop) return false;
    const { core } = this.countryside;
    core.SugarCube.Wikifier.wikifyEval(`<<tending_give '${crop.type}' ${crop.amount}>>`);
    core.get('MoreTransformations')?.shrine.fulfil('harvest');
    return true;
  }
}

class GardenBerries extends BerryBed {
  public constructor(
    countryside: Countryside,
    private readonly site: BerryGarden
  ) {
    super(countryside, site);
  }

  public get state(): BerryBedState {
    return this.saved.gardens[this.site];
  }

  public get available(): boolean {
    const estate = this.countryside.core.get('Finance')?.realEstate;
    const { property, facility } = Gardens.berries[this.site];
    if (!this.learned || !estate) return false;
    return facility ? estate.facilitiesAt(property).some(room => room.id === facility) : estate.canVisit(property);
  }

  public override get canWork(): boolean {
    return this.available && this.gardenWorkOpen && this.countryside.core.get('Finance')?.realEstate.current?.id === Gardens.berries[this.site].property;
  }
}

export default class Berries extends BerryBed {
  public readonly gardens = Object.fromEntries<BerryBed>((Object.keys(Gardens.berries) as BerryGarden[]).map(site => [site, new GardenBerries(this.countryside, site)])) as Record<
    BerryGarden,
    BerryBed
  >;

  public constructor(countryside: Countryside) {
    super(countryside);
  }

  public preInit(): void {
    // 农场浆果随果园逐日生长，先采收再算下一天。住宅花园仍按原来的日程。
    this.observe('berries', Object.values(this.gardens));
  }

  public gather(): Partial<Record<Berry, number>> {
    const kept: Partial<Record<Berry, number>> = {};
    for (const index of this.state.plots.keys()) {
      const crop = this.collect(index);
      if (crop) kept[crop.type] = (kept[crop.type] ?? 0) + crop.amount;
    }
    for (const [type, amount] of Object.entries(kept)) this.countryside.core.SugarCube.Wikifier.wikifyEval(`<<tending_give '${type}' ${amount}>>`);
    return kept;
  }

  public get state(): BerryState {
    return this.saved;
  }

  public get available(): boolean {
    return this.learned && (this.countryside.orchard.available('farm') || V.alexFarm.upgrades.woodland >= 1);
  }

  public discover(type: string): boolean {
    const berry = type as Berry;
    if (!V.Countryside || V.replayScene || V.statFreeze || !Object.hasOwn(this.config.crops, berry) || this.known.includes(berry)) return false;
    this.known.push(berry);
    return true;
  }
}
