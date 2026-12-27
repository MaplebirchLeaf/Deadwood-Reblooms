import config from '@/assets/Countryside/mushrooms.json';
import type Countryside from '../Countryside';
import Gardens from '../Finance/Property/Gardens';
import Beds, { type BedState } from './Beds';

export interface MushroomState extends BedState<'mushroom'> {
  found: boolean;
  learned: boolean;
  eden: BedState<'mushroom'>;
  wolf: BedState<'mushroom'>;
  lakeside: BedState<'mushroom'>;
}

const woodlandPlots = { eden: 'Eden Plots', wolf: 'Wolf Cave Plots', lakeside: Gardens.passage(Gardens.config.lakeside) } as const;
export type WoodlandSite = keyof typeof woodlandPlots;

export abstract class MushroomBed extends Beds<'mushroom'> {
  protected constructor(countryside: Countryside, passage: string, property?: string) {
    super(countryside, config, passage, property);
  }

  protected get saved(): MushroomState {
    return V.Countryside.mushrooms;
  }

  public get skilled(): boolean {
    return V.Countryside?.mushrooms.learned === true;
  }

  public harvestYield(amount: number): number {
    return amount + Number(amount > 0 && this.skilled);
  }

  public get mulch(): boolean {
    return Time.season === 'winter';
  }

  public get canStart(): boolean {
    return this.atBeds && this.state.plots[0] === null && this.countryside.inventory.available('mushroom') >= 1;
  }

  public start(): boolean {
    if (!this.canStart || !this.sow(0, 'mushroom', this.mulch)) return false;
    V.foodstuff.mushroom.amount--;
    return true;
  }

  public harvest(): boolean {
    const crop = this.pick(0);
    if (!crop) return false;
    const stock = (V.foodstuff.mushroom ??= { amount: 0 });
    stock.amount += this.harvestYield(crop.amount);
    return true;
  }
}

class WoodlandMushroomBed extends MushroomBed {
  public constructor(
    countryside: Countryside,
    private readonly site: WoodlandSite
  ) {
    super(countryside, woodlandPlots[site], site === 'lakeside' ? site : undefined);
  }

  public get state(): BedState<'mushroom'> {
    return this.saved[this.site];
  }

  public get available(): boolean {
    if (!V.Countryside) return false;
    if (this.site === 'lakeside') return this.countryside.core.get('Finance')?.realEstate.canVisit(this.site) ?? false;
    return !!V.plots?.[this.site]?.length;
  }

  public override get canWork(): boolean {
    return this.available && !V.combat && this.workOpen && (this.site !== 'lakeside' || this.countryside.core.get('Finance')?.realEstate.current?.id === this.site);
  }

  public get canFillBarrel(): boolean {
    return this.site === 'eden' && this.atBeds && V.edenshrooms < 4 && !!this.state.plots[0]?.ripe;
  }

  public fillBarrel(): boolean {
    if (!this.canFillBarrel || !this.pick(0)) return false;
    V.edenshrooms++;
    return true;
  }
}

export default class Mushrooms extends MushroomBed {
  public readonly eden = new WoodlandMushroomBed(this.countryside, 'eden');
  public readonly wolf = new WoodlandMushroomBed(this.countryside, 'wolf');
  public readonly lakeside = new WoodlandMushroomBed(this.countryside, 'lakeside');

  public constructor(countryside: Countryside) {
    super(countryside, 'Deadwood Reblooms Mushroom Beds');
  }

  public preInit(): void {
    this.observe('mushrooms', [this.eden, this.wolf, this.lakeside]);
  }

  public get state(): MushroomState {
    return this.saved;
  }

  private get woodlandOpen(): boolean {
    return !!V.Countryside && V.alexFarm?.upgrades?.woodland >= 1;
  }

  public get available(): boolean {
    return this.woodlandOpen && this.skilled;
  }

  public get canAsk(): boolean {
    if (this.countryside.core.passage.title !== 'Farm Upgrades' || !this.woodlandOpen || this.skilled) return false;
    return this.gardenWorkOpen && this.countryside.orchard.atDesk && (this.state.found || this.countryside.inventory.available('mushroom') >= 1);
  }

  public discover(): boolean {
    if (V.replayScene || V.statFreeze || !V.Countryside || this.state.found) return false;
    this.state.found = true;
    return true;
  }

  public learn(): boolean {
    if (!this.canAsk) return false;
    this.state.learned = true;
    return true;
  }
}
