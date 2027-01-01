import type MoreTransformations from '../../MoreTransformations';

export default class Bottles {
  public constructor(private readonly forms: MoreTransformations) {}

  private get inventory() {
    return V.MoreTransformations.vampire.bottles;
  }

  private get free(): boolean {
    return (
      this.forms.vampire.active &&
      !V.combat &&
      !V.possessed &&
      !V.eventforced &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.statFreeze &&
      !V.frozenValues &&
      !V.replayScene &&
      V.stress < V.stressmax &&
      !pcAreArmsBound('both')
    );
  }

  public get drinkable(): boolean {
    return this.free && this.forms.vampire.blood < 1000 && !V.dancing && this.forms.vampire.uncovered;
  }

  public consume(key: string): void {
    const vampire = this.forms.vampire;
    const amount = vampire.config.supplies[key];
    if (this.drinkable && amount > 0 && maplebirch.tool.patch.foodstuff.consume(key)) vampire.blood += amount;
  }

  public get open(): boolean {
    return this.free && (Time.hour >= 22 || Time.hour < 5) && V.exposed === 0;
  }

  private get shift(): number {
    return this.forms.day + Number(Time.hour >= 22);
  }

  public get locked(): boolean {
    return this.inventory.hospital === this.shift;
  }

  public get sty(): boolean {
    const { stage, workday } = V.alexFarm;
    return this.free && stage >= 7 && workday.pigsOut === 2 && workday.pigsFed >= 6 && !workday.pigsPanicking && !workday.pig.monster;
  }

  public available(source: 'hospital' | 'farm'): boolean {
    if (V.foodstuff.bottled_blood.amount >= 3) return false;
    const last = this.inventory[source];
    if (source === 'farm') return this.sty && (last < 0 || this.forms.day - last >= 7);
    return this.open && !this.locked;
  }

  public collect(source: 'hospital' | 'farm', success = true): boolean {
    if (!this.available(source)) return false;
    this.inventory[source] = source === 'farm' ? this.forms.day : this.shift;
    if (success) V.foodstuff.bottled_blood.amount++;
    return true;
  }
}
