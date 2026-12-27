import { fruit_types, type OrchardFruit } from './Species';
import type Orchard from '../Orchard';
import trade from '@/assets/Countryside/orchard/trade.json';

export interface OrchardContract {
  type: OrchardFruit;
  amount: number;
  price: number;
  bond: number;
  deadline: number;
  status: 'pending' | 'fulfilled' | 'failed';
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
    return this.orchard.market.receiving && state.farm_contract?.status !== 'pending' && (state.contract_day < 0 || Time.days - state.contract_day >= trade.order_interval);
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
    if (!this.orchard.market.receiving || !contract || contract.status !== 'pending' || Time.days > contract.deadline) return false;
    if (!this.orchard.inventory.take(contract)) return false;
    this.orchard.state.contracts_completed++;
    this.orchard.market.record(contract.type, contract.amount, contract.price * contract.amount, 'farm');
    this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<money ${contract.bond} 'orchard'>><<npcincr Alex love 2>>`);
    this.orchard.core.get('Finance')?.recognition.award('business', 'orchard-contract', 3);
    return true;
  }

  public expire(day: number): void {
    const contract = this.orchard.state.farm_contract;
    if (contract?.status === 'pending' && day > contract.deadline) {
      contract.status = 'failed';
      this.orchard.core.SugarCube.Wikifier.wikifyEval('<<npcincr Alex love -2>>');
    }
  }
}
