import config from '../../assets/countryside/berries.json';
import type Countryside from '../Countryside';
import type { Berry, BerryState } from '../constants/countryside';
import templates from '../StateTemplates';
import Beds from './Beds';

export default class Berries extends Beds<Berry> {
  public constructor(countryside: Countryside) {
    super(countryside, config, 'berry', 'Deadwood Reblooms Berry Patch');
  }

  public get state(): BerryState {
    return (V.Countryside.berries ??= clone(templates.Countryside.berries));
  }

  public get available(): boolean {
    return !!V.Countryside?.orchard && this.countryside.orchard.available('farm');
  }

  public discover(type: string): boolean {
    const berry = type as Berry;
    if (!V.Countryside || V.replayScene || V.statFreeze || !Object.hasOwn(this.config.crops, berry) || this.state.known.includes(berry)) return false;
    this.state.known.push(berry);
    return true;
  }

  public plant(index: number, type: Berry): boolean {
    return this.available && this.state.known.includes(type) && this.sow(index, type);
  }

  public harvest(index: number): boolean {
    const crop = this.pick(index);
    if (!crop) return false;
    this.state.crate[crop.type] = (this.state.crate[crop.type] ?? 0) + crop.amount;
    return true;
  }

  public remove(index: number): boolean {
    if (!this.atBeds) return false;
    this.advance();
    const plant = this.state.plots[index];
    if (!plant || plant.ripe) return false;
    this.state.plots[index] = null;
    return true;
  }

  public move(type: Berry, toCrate: boolean, limit = Infinity): number {
    if (!this.atBeds || !Object.hasOwn(this.config.crops, type) || !setup.foodstuff[type] || (limit !== Infinity && (!Number.isSafeInteger(limit) || limit < 1))) return 0;
    const stored = this.state.crate[type] ?? 0;
    const count = Math.min(limit, toCrate ? Math.floor(this.countryside.inventory.available(type)) : stored);
    if (!(count > 0)) return 0;
    const item = (V.foodstuff[type] ??= { amount: 0 });
    item.amount += toCrate ? -count : count;
    this.state.crate[type] = stored + (toCrate ? count : -count);
    return count;
  }
}
