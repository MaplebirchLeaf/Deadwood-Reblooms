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

  public drink(): void {
    if (!this.drinkable || !this.inventory.stock) return;
    this.inventory.stock--;
    // 只有亲自猎食才积累转化进度。
    this.forms.vampire.blood += 300;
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

  public available(source: 'hospital' | 'farm'): boolean {
    if (this.inventory.stock >= 3 || this.inventory[source] === this.forms.day) return false;
    if (source === 'farm') return this.sty && (maplebirch.get('Countryside')?.inventory.available('apple') ?? V.foodstuff.apple.amount) > 0;
    return this.open && V.money >= this.price;
  }

  public collect(source: 'hospital' | 'farm'): boolean {
    if (!this.available(source)) return false;
    this.inventory[source] = this.forms.day;
    this.inventory.stock++;
    return true;
  }
}
