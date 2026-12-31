import Payment from '../../Finance/Banking/Payment';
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
    return this.free && !Time.isWeekEnd() && Time.hour >= 9 && Time.hour * 60 + Time.minute <= 1015 && V.exposed === 0;
  }

  public readonly cost = 2400;

  public get price(): number {
    return Payment.price(this.cost, 'bribe');
  }

  public get sty(): boolean {
    const { stage, workday } = V.alexFarm;
    return this.free && stage >= 7 && workday.pigsOut === 2 && workday.pigsFed >= 6 && !workday.pigsPanicking && !workday.pig.monster;
  }

  public available(source: 'hospital' | 'farm' | 'cellar'): boolean {
    if (V.foodstuff.bottled_blood.amount >= 3 || this.inventory[source === 'farm' ? 'farm' : 'hospital'] === this.forms.day) return false;
    if (source === 'farm') return this.sty && (maplebirch.get('Countryside')?.inventory.available('apple') ?? V.foodstuff.apple.amount) > 0;
    return (source === 'cellar' ? this.free && V.passage === 'Deadwood Reblooms Vampire Cellar' : this.open) && V.money >= this.price;
  }

  public collect(source: 'hospital' | 'farm' | 'cellar'): boolean {
    if (!this.available(source)) return false;
    this.inventory[source === 'farm' ? 'farm' : 'hospital'] = this.forms.day;
    V.foodstuff.bottled_blood.amount++;
    return true;
  }
}
