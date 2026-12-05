import config from '../../assets/countryside/mushrooms.json';
import type Countryside from '../Countryside';
import type { BedState, MushroomState } from '../constants/countryside';
import templates from '../StateTemplates';
import Beds from './Beds';

const forestPlots = { eden: 'Eden Plots', wolf: 'Wolf Cave Plots' } as const;
type ForestSite = keyof typeof forestPlots;

export abstract class MushroomBed extends Beds<'mushroom'> {
  protected constructor(countryside: Countryside, key: string, passage: string) {
    super(countryside, config, key, passage);
  }

  protected get saved(): MushroomState {
    return (V.Countryside.mushrooms ??= clone(templates.Countryside.mushrooms));
  }

  public get canStart(): boolean {
    return this.atBeds && this.state.plots[0] === null && this.countryside.inventory.available('mushroom') >= 1;
  }

  public start(): boolean {
    if (!this.canStart || !this.sow(0, 'mushroom')) return false;
    V.foodstuff.mushroom.amount--;
    return true;
  }

  public harvest(): boolean {
    const crop = this.pick(0);
    if (!crop) return false;
    const stock = (V.foodstuff.mushroom ??= { amount: 0 });
    stock.amount += crop.amount;
    return true;
  }
}

class ForestMushroomBed extends MushroomBed {
  public constructor(
    countryside: Countryside,
    private readonly site: ForestSite
  ) {
    super(countryside, `${site}-mushroom`, forestPlots[site]);
  }

  public get state(): BedState<'mushroom'> {
    return (this.saved[this.site] ??= clone(templates.Countryside.mushrooms[this.site]));
  }

  public get available(): boolean {
    return !!V.Countryside && !!V.plots?.[this.site]?.length;
  }

  public override get canWork(): boolean {
    return (
      this.available &&
      Weather.dayState !== 'night' &&
      V.stress < V.stressmax &&
      !window.pcAreArmsBound('both') &&
      !V.combat &&
      !V.possessed &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues &&
      !V.eventforced &&
      !V.nextPassage &&
      !V.nextPassageCheck
    );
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
  public readonly eden = new ForestMushroomBed(this.countryside, 'eden');
  public readonly wolf = new ForestMushroomBed(this.countryside, 'wolf');

  public constructor(countryside: Countryside) {
    super(countryside, 'mushroom', 'Deadwood Reblooms Mushroom Beds');
  }

  public override preInit(): void {
    super.preInit();
    this.eden.preInit();
    this.wolf.preInit();
  }

  public get state(): MushroomState {
    return this.saved;
  }

  private get woodlandOpen(): boolean {
    return !!V.Countryside && V.farm?.woodland >= 1;
  }

  public get available(): boolean {
    return this.woodlandOpen && this.state.learned;
  }

  public get canAsk(): boolean {
    if (this.countryside.core.passage.title !== 'Farm Upgrades' || !this.woodlandOpen || !this.farmWorkOpen || !this.state.found || this.state.learned) return false;
    const alex = C.npc.Alex;
    const work = V.farm_work?.alex;
    return alex?.init === 1 && alex.state === 'active' && (work === 'admin' || (work === 'clearing' && V.farm_stage === 12));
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
