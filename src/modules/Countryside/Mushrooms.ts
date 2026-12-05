import config from '../../assets/countryside/mushrooms.json';
import type Countryside from '../Countryside';
import type { MushroomState } from '../constants/countryside';
import templates from '../StateTemplates';
import Beds from './Beds';

export default class Mushrooms extends Beds<'mushroom'> {
  public constructor(countryside: Countryside) {
    super(countryside, config, 'mushroom', 'Deadwood Reblooms Mushroom Beds');
  }

  public get state(): MushroomState {
    return (V.Countryside.mushrooms ??= clone(templates.Countryside.mushrooms));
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
