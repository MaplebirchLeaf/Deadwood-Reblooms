import type Finance from '../../Finance';
import { fruit_types, type OrchardFruit } from './Species';
import type Orchard from '../Orchard';
import trade from '@/assets/Countryside/orchard/trade.json';

export interface OrchardSale {
  day: number;
  source?: 'farm' | 'shop' | 'market' | 'haul';
  type: OrchardFruit;
  amount: number;
  income: number;
}

export default class Market {
  private static readonly produce = { truffles: 'truffle', eggs: 'chicken_egg', milk: 'bottle_of_milk', cream: 'cream' };
  public readonly haulFee = trade.haul_fee;
  public readonly minutes = trade.delivery_minutes;

  public constructor(private readonly orchard: Orchard) {}

  /** 农舍冰箱只存原版余货。出售时按十分钟后仍在冰箱里的数量入账。 */
  public get surplus(): number {
    if (V.passage !== 'Farm Stock' || !this.orchard.partnership.state.agreed) return 0;
    if (V.alexFarm.stage < 7 || V.alexFarm.assault.daysUntilNext === undefined || C.npc.Alex.init !== 1 || this.orchard.farmInterrupted) return 0;
    if (V.nextPassage || V.nextPassageCheck || V.eventforced || V.combat || V.possessed || V.statFreeze || V.replayScene || V.frozenValues) return 0;

    let total = 0;
    for (const [key, type] of Object.entries(Market.produce)) {
      const amount = Math.floor(V.alexFarm.stock[key] || 0);
      if (!amount) continue;
      const price = setup.foodstuff[type]?.shop?.sell_price;
      if (!price) return 0;
      total += amount * price;
    }
    return total;
  }

  public sellSurplus(): void {
    if (!this.orchard.partnership.receive(this.surplus)) return;
    for (const key of Object.keys(Market.produce)) V.alexFarm.stock[key] = 0;
  }

  public get available(): boolean {
    return (
      !V.statFreeze &&
      !V.replayScene &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      V.combat !== 1 &&
      !V.worn.face.type.includes('gag') &&
      !window.pcAreArmsBound('both') &&
      (this.orchard.available('farm') || this.orchard.available('temple') || this.orchard.available('shrine'))
    );
  }

  public get canMeetRegular(): boolean {
    return V.location === 'market' && Time.hour < 21 && Time.dayState !== 'night' && this.available && this.orchard.state.regular_day !== Time.days;
  }

  public get regularStock() {
    const displayed = this.stock().filter(item => item.spare >= 5 && V.foodstuff[item.type].marketStall !== false);
    const preferred = displayed.find(item => item.type === this.orchard.state.regular_favourite);
    return this.orchard.state.regular_visits >= 3 && preferred ? [preferred] : displayed;
  }

  public sellRegular(type: OrchardFruit): boolean {
    const state = this.orchard.state;
    if (this.orchard.core.passage.title !== 'Deadwood Reblooms Orchard Regular' || !this.canMeetRegular || !V.per_npc?.deadwood_orchard_regular) return false;
    const item = this.regularStock.find(item => item.type === type);
    if (!item) return false;
    const income = item.retail * 5;
    V.foodstuff[type].amount -= 5;
    state.regular_day = Time.days;
    state.regular_visits++;
    state.regular_favourite ??= type;
    this.record(type, 5, income, 'market');
    return true;
  }

  public record(type: OrchardFruit, amount: number, income: number, source: NonNullable<OrchardSale['source']>, day = Time.days): void {
    const state = this.orchard.state;
    if (source !== 'haul') this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<money ${income} '${source}'>>`);
    state.sales_income += income;
    state.sales.push({ day, source, type, amount, income });
    if (state.sales.length > trade.ledger_entries) state.sales.shift();
  }

  /** 直接读取原版食品库存，野外采摘与果园收成都可交货。 */
  public stock(day = Time.days) {
    return fruit_types.flatMap(type => {
      const balance = this.orchard.inventory.balance(type, day);
      const price = setup.foodstuff[type]?.shop?.sell_price;
      if ((!balance.amount && !balance.reserve && !balance.promised) || typeof price !== 'number' || !Number.isFinite(price) || price <= 0) return [];
      return [{ type, retail: Math.round(price), price: Math.max(1, Math.floor(price * trade.bulk_price_multiplier)), ...balance }];
    });
  }

  public get receiving(): boolean {
    return (
      ['Deadwood Reblooms Orchard Trade', 'Deadwood Reblooms Orchard Farm Contract'].includes(this.orchard.core.passage.title) &&
      V.location === 'alex_farm' &&
      this.orchard.state.site === 'farm' &&
      this.orchard.available('farm') &&
      this.orchard.canWork &&
      this.orchard.atDesk
    );
  }

  public remaining(day = Time.days): number {
    return Math.max(0, trade.bulk_daily_limit - (this.orchard.state.sold_day === day ? this.orchard.state.sold_today : 0));
  }

  /** 每日收购量有限，只交付超出保留数量的库存，不自动卖掉玩家的水果。 */
  public deliver(type: OrchardFruit, amount: number): boolean {
    const state = this.orchard.state;
    if (!this.receiving || !Number.isSafeInteger(amount) || amount < 1 || amount > this.remaining()) return false;
    const item = this.stock().find(item => item.type === type);
    if (!item || amount > item.spare) return false;
    const income = item.price * amount;
    if (!Number.isSafeInteger(income)) return false;
    V.foodstuff[type].amount -= amount;

    if (state.sold_day !== Time.days) {
      state.sold_day = Time.days;
      state.sold_today = 0;
    }
    state.sold_today += amount;
    this.record(type, amount, income, 'farm');
    if (state.alex_delivery_day !== Time.days) {
      state.alex_delivery_day = Time.days;
      this.orchard.core.SugarCube.Wikifier.wikifyEval('<<npcincr Alex love 1>>');
    }
    return true;
  }

  /** 早班运走可售余量，扣下当趟运费后再把余款存进银行。 */
  public haul(day: number, finance: Finance, wine?: { ingredient: string; amount: number }): { amount: number; income: number } | undefined {
    const state = this.orchard.state;
    let remaining = this.remaining(day);
    const cargo = this.stock(day)
      .filter(item => item.type !== 'blood_lemon' && item.spare > 0)
      .sort((a, b) => b.price - a.price)
      .flatMap(item => {
        const spare = item.spare - (item.type === wine?.ingredient ? wine.amount : 0);
        const amount = Math.max(0, Math.min(spare, remaining));
        remaining -= amount;
        return amount > 0 ? [{ ...item, amount }] : [];
      });
    const income = cargo.reduce((total, item) => total + item.amount * item.price, 0) - this.haulFee;
    if (!(income > 0)) return;
    if (state.sold_day !== day) {
      state.sold_day = day;
      state.sold_today = 0;
    }
    for (const item of cargo) {
      V.foodstuff[item.type].amount -= item.amount;
      state.sold_today += item.amount;
      this.record(item.type, item.amount, item.price * item.amount, 'haul', day);
    }
    finance.creditBankPennies(income);
    state.haul_expenses += this.haulFee;
    return { amount: cargo.reduce((total, item) => total + item.amount, 0), income };
  }
}
