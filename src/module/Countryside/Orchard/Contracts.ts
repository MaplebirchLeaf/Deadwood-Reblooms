import { fruit_types, type OrchardFruit } from './Species';
import type Orchard from '../Orchard';
import type { Shipment } from './Freight';
import trade from '@/assets/Countryside/orchard/trade.json';

export interface OrchardContract {
  type: OrchardFruit;
  amount: number;
  price: number;
  bond: number;
  deadline: number;
  status: 'pending' | 'fulfilled' | 'failed';
  freight?: Shipment;
  receipt?: { accepted: number; payment: number; refund: number; cut?: number };
}

export default class Contracts {
  public readonly quantities: readonly number[] = trade.contract_quantities;

  public constructor(private readonly orchard: Orchard) {}

  public get fruit(): OrchardFruit[] {
    const { known, vines } = this.orchard.state;
    return [...known, ...(Object.keys(vines) as OrchardFruit[])].filter(type => typeof setup.foodstuff[type]?.shop?.sell_price === 'number');
  }

  public get available(): boolean {
    const state = this.orchard.state;
    return (
      this.orchard.market.receiving && !state.farm_contract?.freight && state.farm_contract?.status !== 'pending' && (state.contract_day < 0 || Time.days - state.contract_day >= trade.order_interval)
    );
  }

  public quote(type: OrchardFruit, amount: number): { price: number; bond: number } | null {
    if (!fruit_types.includes(type) || !this.quantities.includes(amount)) return null;
    const nativePrice = setup.foodstuff[type]?.shop?.sell_price;
    if (typeof nativePrice !== 'number' || !Number.isFinite(nativePrice) || nativePrice <= 0) return null;
    const price = Math.max(1, Math.floor(nativePrice * trade.contract_price_multiplier));
    return { price, bond: Math.ceil(price * amount * trade.contract_bond_rate) };
  }

  /** 长单锁定单价，押金由玩家实际支付，不预支可反复领走的货款。 */
  public accept(type: OrchardFruit, amount: number): boolean {
    const quote = this.quote(type, amount);
    if (!this.available || !this.fruit.includes(type) || !quote || !(this.orchard.core.get('Finance')?.payment.canPay(quote.bond, 'orchard') ?? V.money >= quote.bond)) return false;
    this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<money ${-quote.bond} 'orchard'>>`);
    this.orchard.state.farm_contract = { type, amount, ...quote, deadline: Time.days + trade.contract_days, status: 'pending' };
    this.orchard.state.contract_day = Time.days;
    return true;
  }

  public deliver(): boolean {
    const contract = this.orchard.state.farm_contract;
    if (!this.orchard.market.receiving || !contract || contract.freight || contract.status !== 'pending' || Time.days > contract.deadline) return false;
    if (!this.orchard.inventory.take(contract)) return false;
    this.settle(contract, contract.amount, contract.price * contract.amount, contract.bond);
    return true;
  }

  public receipt(order: Pick<OrchardContract, 'amount' | 'price' | 'bond'>, damaged: number, share = 0) {
    const accepted = order.amount - damaged;
    const value = order.price * accepted;
    // 同伙只分实收运费。途中停用街头，仍按装车时谈妥的比例结算。
    const delivery = Math.floor(value / 10);
    const cut = Math.floor((delivery * share) / 100);
    const refund = Math.floor((order.bond * accepted) / order.amount);
    return { accepted, payment: value + delivery - cut, refund, ...(cut ? { cut } : {}) };
  }

  public sign(day: number, id: number): boolean {
    const { farm_contract: order, contract_day } = this.orchard.state;
    if (!order?.freight || contract_day !== day || order.freight.vehicle !== id || !this.orchard.freight.receiving(10)) return false;
    const start = Time.date.timeStamp;
    this.orchard.core.SugarCube.Wikifier.wikifyEval('<<pass 10>>');
    if (Time.date.timeStamp !== start + 600 || order !== this.orchard.state.farm_contract || order.freight?.vehicle !== id || !this.orchard.freight.receiving()) return false;
    order.receipt = this.receipt(order, order.freight.damaged, order.freight.share);
    const { accepted, payment, refund, cut } = order.receipt;
    delete order.freight;
    this.settle(order, accepted, payment, refund);
    const street = this.orchard.core.get('StreetLife');
    if (payment) street?.missing.open();
    if (street && cut) {
      street.crew.grow();
      if (accepted === order.amount) street.reputation++;
    }
    return true;
  }

  private settle(contract: OrchardContract, accepted: number, payment: number, refund: number): void {
    contract.status = 'fulfilled';
    if (accepted) this.orchard.market.record(contract.type, accepted, payment, 'farm');
    if (refund) this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<money ${refund} 'orchard'>>`);
    if (accepted !== contract.amount) return;
    this.orchard.state.contracts_completed++;
    this.orchard.core.SugarCube.Wikifier.wikifyEval('<<npcincr Alex love 2>>');
    this.orchard.core.get('Finance')?.recognition.award('business', 'orchard-contract', 3);
  }

  public expire(day: number): void {
    const contract = this.orchard.state.farm_contract;
    if (contract?.status === 'pending' && day > contract.deadline) {
      contract.status = 'failed';
      this.orchard.core.SugarCube.Wikifier.wikifyEval('<<npcincr Alex love -2>>');
    }
  }
}
