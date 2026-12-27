import type Orchard from '../Orchard';
import trade from '@/assets/Countryside/orchard/trade.json';
import { orchard_sites } from './Species';
import type { OrchardSite } from '../Orchard';

const apricot = 'deadwood_reblooms_apricot';
const apricotBatch = 3;

export default class Shop {
  public constructor(private readonly orchard: Orchard) {}

  public get open(): boolean {
    return (
      V.location === 'deadwood_reblooms_robin_shop' &&
      !!this.orchard.core.get('Romance')?.robin.shop.present &&
      V.Romance.robin.shop &&
      Time.hour >= 9 &&
      Time.hour < 21 &&
      this.orchard.market.available
    );
  }

  public get canOrder(): boolean {
    return this.open && this.status !== 'pending' && (this.orchard.state.order_day < 0 || Time.days - this.orchard.state.order_day >= trade.order_interval);
  }

  public get status(): 'pending' | 'fulfilled' | 'cancelled' | 'late' | null {
    const order = this.orchard.state.order;
    return order?.status === 'pending' && Time.days > order.deadline ? 'late' : (order?.status ?? null);
  }

  public get quantity(): number {
    return this.orchard.state.orders_completed ? Math.max(1, Math.floor(trade.repeat_quantity * (Time.season === 'winter' ? trade.winter_order_multiplier : 1))) : trade.trial_quantity;
  }

  public order(type: 'lemon' | 'orange'): boolean {
    if (!this.canOrder || !['lemon', 'orange'].includes(type)) return false;
    const price = setup.foodstuff[type]?.shop?.sell_price;
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) return false;
    this.orchard.state.order = {
      type,
      amount: this.quantity,
      price: Math.max(1, Math.floor(price * trade.bulk_price_multiplier)),
      deadline: Time.days + trade.order_days,
      status: 'pending'
    };
    this.orchard.state.order_day = Time.days;
    return true;
  }

  public deliver(): boolean {
    const state = this.orchard.state;
    const order = state.order;
    const shop = this.orchard.core.get('Romance')?.robin.shop;
    if (!this.open || !shop || !order || this.status !== 'pending') return false;
    if (this.orchard.inventory.forOrder(order) < order.amount) return false;
    const income = order.price * order.amount;
    if (!shop.spend(income / 100)) return false;
    V.foodstuff[order.type].amount -= order.amount;
    order.status = 'fulfilled';
    state.orders_completed++;
    state.last_supply_day = Time.days;
    state.restock_credit = trade.restock_discount;
    this.orchard.market.record(order.type, order.amount, income, 'shop');
    const mod = this.orchard.core.get('DeadwoodReblooms')!;
    if (!mod.debug.testing('Countryside') && (Object.keys(orchard_sites) as OrchardSite[]).some(site => state[site].some(tree => tree?.species === order.type && tree.harvests > 0))) {
      mod.earn('Deadwood Reblooms Orchard Supply');
    }
    this.orchard.core.SugarCube.Wikifier.wikifyEval('<<npcincr Robin love 1>>');
    return true;
  }

  public extraSales(today = Time.days): number {
    const day = this.orchard.state.last_supply_day;
    return day >= 0 && day <= today && today - day <= trade.order_interval ? trade.fresh_supply_weekly_sales : 0;
  }

  public get canShare(): boolean {
    if (this.orchard.core.passage.title !== 'Deadwood Reblooms Orchard Robin Order' || !this.open || (Time.hour === 20 && Time.minute >= 55) || this.orchard.state.apricot_servings > 0) return false;
    const { amount, reserve } = this.orchard.inventory.balance(apricot);
    return amount - reserve >= apricotBatch;
  }

  public get shortage(): number {
    const contract = this.orchard.state.farm_contract;
    if (!contract || !this.orchard.inventory.orders(apricot).includes(contract)) return 0;
    return Math.max(0, contract.amount - this.orchard.inventory.forOrder(contract) + apricotBatch);
  }

  public share(): boolean {
    if (!this.canShare || V.nextPassage || V.nextPassageCheck || V.eventforced) return false;
    V.foodstuff[apricot].amount -= apricotBatch;
    this.orchard.state.apricot_servings = apricotBatch;
    this.orchard.state.apricot_credit ??= 'ask';
    return true;
  }
}
