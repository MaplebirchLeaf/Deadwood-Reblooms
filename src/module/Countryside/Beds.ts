import type Countryside from '../Countryside';

export interface BedPlant<Crop extends string> {
  type: Crop;
  growth_left: number;
  water: number;
  ripe: number;
}

export interface BedState<Crop extends string> {
  day: number;
  plots: (BedPlant<Crop> | null)[];
}

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

interface BedConfig<Crop extends string> {
  water_days: number;
  farm_irrigation?: boolean;
  covered?: boolean;
  winter_yield_season?: Season;
  crops: Record<Crop, { growth_days: number; regrowth_days: number; harvest_yield: Record<Season, number> }>;
}

export default abstract class Beds<Crop extends string> {
  protected constructor(
    protected readonly countryside: Countryside,
    public readonly config: BedConfig<Crop>,
    private readonly passage: string,
    private readonly property?: string
  ) {}

  public abstract get state(): BedState<Crop>;
  public abstract get available(): boolean;

  protected observe(key: string, beds: Beds<Crop>[]): void {
    const { dynamic } = this.countryside.core;
    const advance = () => {
      if (!V.Countryside || !V.alexFarm) return;
      for (const bed of beds) bed.advance();
    };
    dynamic.Time.add('onDay', `deadwood-reblooms-${key}-growth`, { exact: true, action: advance });
    dynamic.Weather.add(`deadwood-reblooms-${key}-rain`, { precip: 'rain', onEnter: advance });
  }

  protected get workOpen(): boolean {
    return this.countryside.canTend() && !V.possessed && !V.nextPassage && !V.nextPassageCheck && !V.eventforced;
  }

  protected get gardenWorkOpen(): boolean {
    return V.combat !== 1 && V.exposed <= 0 && this.workOpen;
  }

  protected get farmWorkOpen(): boolean {
    return this.gardenWorkOpen && !this.countryside.orchard.farmInterrupted;
  }

  public get canWork(): boolean {
    return this.available && this.farmWorkOpen;
  }

  protected get atBeds(): boolean {
    return this.countryside.core.passage.title === this.passage && this.canWork;
  }

  private get watered(): boolean {
    return (!this.config.covered && Weather.precipitation === 'rain') || (!!this.config.farm_irrigation && this.countryside.orchard.irrigated) || this.staffed(Time.date);
  }

  private staffed(date: DateTime): boolean {
    return !!this.property && (this.countryside.core.get('Finance')?.realEstate.staff.canTend(this.property, date) ?? false);
  }

  public advance(today = Math.floor(Time.date.timeStamp / 86400)): void {
    if (V.replayScene || V.statFreeze || V.frozenValues || !this.available) return;
    const state = this.state;
    const irrigation_since = this.config.farm_irrigation ? this.countryside.orchard.state.irrigation_since : -1;
    if (state.plots.every(plant => plant === null)) {
      state.day = today;
      return;
    }
    if (state.day < 0) state.day = today;
    if (state.day > today) return;
    while (state.day < today) {
      const midnight = (state.day + 1) * 86400;
      const yesterday = new window.DateTime(midnight).addHours(-12);
      const irrigated = (irrigation_since >= 0 && irrigation_since < midnight) || this.staffed(yesterday);
      const season = Time.getSeason(yesterday) as Season;
      const harvest_season = season === 'winter' ? (this.config.winter_yield_season ?? season) : season;
      for (const plant of state.plots) {
        if (!plant) continue;
        if (irrigated) plant.water = this.config.water_days;
        if (!plant.water) continue;
        plant.water--;
        // 收成留在地里，采完才开始长下一批。
        if (!plant.ripe && --plant.growth_left === 0) plant.ripe = this.countryside.yield(this.config.crops[plant.type].harvest_yield[harvest_season]);
      }
      state.day++;
    }
    if (today === Math.floor(Time.date.timeStamp / 86400) && this.watered) {
      for (const plant of state.plots) if (plant) plant.water = this.config.water_days;
    }
  }

  protected sow(index: number, type: Crop, mulch = false): boolean {
    if (!this.atBeds || this.state.plots[index] !== null || !setup.foodstuff[type]) return false;
    this.advance();
    this.state.plots[index] = { type, growth_left: this.config.crops[type].growth_days, water: mulch || this.watered ? this.config.water_days : 0, ripe: 0 };
    return true;
  }

  public water(index: number): boolean {
    if (!this.atBeds) return false;
    this.advance();
    const plant = this.state.plots[index];
    if (!plant || plant.water || plant.ripe) return false;
    plant.water = this.config.water_days;
    return true;
  }

  protected pick(index: number): { type: Crop; amount: number } | null {
    if (!this.atBeds) return null;
    this.advance();
    return this.collect(index);
  }

  protected collect(index: number): { type: Crop; amount: number } | null {
    const plant = this.state.plots[index];
    if (!plant?.ripe) return null;
    const crop = { type: plant.type, amount: plant.ripe };
    plant.ripe = 0;
    plant.growth_left = this.config.crops[plant.type].regrowth_days;
    return crop;
  }
}
