import type Robin from '../Robin';

/** 每天最多处理三条鱼，避免在同一营业日无限重复售卖。 */
const DAILY_FISH_LIMIT = 3;

export default class RobinFishing {
  public constructor(private readonly robin: Robin) {}
  public get available(): boolean {
    if (!this.robin.available || V.statFreeze || V.replayScene || V.frozenValues) return false;
    const location = maplebirch.npc.Schedule.get('Robin').location;
    return (location === 'beach' && Time.season !== 'winter' && V.Romance.robin.lemonade >= 1 && V.Romance.robin.fish_grill) || (location === 'shop' && V.Romance.robin.shop);
  }

  public get canAddGrill(): boolean {
    return (
      this.robin.available &&
      !V.Romance.robin.fish_grill &&
      V.Romance.robin.lemonade >= 1 &&
      Time.season !== 'winter' &&
      maplebirch.npc.Schedule.get('Robin').location === 'beach' &&
      this.robin.affords(30)
    );
  }

  /** 购置烤架会扣除储备金并写入存档，因此保留为操作方法。 */
  public purchaseGrill(): boolean {
    if (!this.canAddGrill || !this.robin.spend(30)) return false;
    V.Romance.robin.fish_grill = true;
    return true;
  }

  public stock(type: string): number {
    if (!setup.fishing.lootTables.fish[type]?.cookable || !setup.foodstuff[type]?.shop?.sell_price) return 0;
    return maplebirch.get('Countryside')?.inventory.available(type) ?? V.foodstuff[type]?.amount ?? 0;
  }

  public get types(): string[] {
    return Object.keys(setup.fishing.lootTables.fish).filter(type => this.stock(type) > 0);
  }

  public get remaining(): number {
    return DAILY_FISH_LIMIT - (V.Romance.robin.fish_sold_day === Time.days ? V.Romance.robin.fish_sold_today : 0);
  }

  /** 玩家和罗宾平分净收入，报价和入账都用便士。 */
  public share(type: string, amount: number): number {
    return setup.foodstuff[type].shop!.sell_price! * amount;
  }

  public serve(sell: boolean): boolean {
    const state = V.Romance.robin;
    const type = state.fish_selection;
    const amount = sell ? state.fish_amount : 1;
    if (!this.available || !Number.isInteger(amount) || amount < 1 || amount > this.stock(type)) return false;
    if (sell) {
      if (!state.fish_cooked || amount > this.remaining) return false;
      const share = this.share(type, amount);
      if (V.location === 'deadwood_reblooms_robin_shop' && state.investment.agreed) {
        if (!this.robin.shop.partnership.receive(share)) return false;
      } else {
        state.reserve = (Math.round(state.reserve * 100) + share) / 100;
      }
      V.money += share;
      if (state.fish_sold_day !== Time.days) {
        state.fish_sold_day = Time.days;
        state.fish_sold_today = 0;
        state.fish_earnings_today = 0;
      }
      state.fish_sold_today += amount;
      state.fish_earnings_today = (Math.round(state.fish_earnings_today * 100) + share) / 100;
    }
    V.foodstuff[type].amount -= amount;
    state.fish_selection = '';
    state.fish_cooked = true;
    return true;
  }
}
