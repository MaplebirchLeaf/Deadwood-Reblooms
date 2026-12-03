import type { OrchardContract } from '../../constants/countryside';
import { fruitTypes, type OrchardFruit } from './Species';
import type Orchard from '../Orchard';
import trade from '../../../assets/countryside/orchard/trade.json';

export default class Contracts {
  public readonly quantities: readonly number[] = trade.contractQuantities;

  public constructor(private readonly orchard: Orchard) {}

  public get fruit(): OrchardFruit[] {
    return this.orchard.state.known.filter(type => typeof setup.foodstuff[type]?.shop?.sell_price === 'number');
  }

  public get available(): boolean {
    const state = this.orchard.state;
    return (
      this.orchard.market.receiving && !this.orchard.freight.cargo && state.farm_contract?.status !== 'pending' && (state.contract_day < 0 || Time.days - state.contract_day >= trade.orderInterval)
    );
  }

  public quote(type: OrchardFruit, amount: number): { price: number; bond: number } | null {
    if (!fruitTypes.includes(type) || !this.quantities.includes(amount)) return null;
    const nativePrice = setup.foodstuff[type]?.shop?.sell_price;
    if (typeof nativePrice !== 'number' || !Number.isFinite(nativePrice) || nativePrice <= 0) return null;
    const price = Math.max(1, Math.floor(nativePrice * trade.contractPriceMultiplier));
    return { price, bond: Math.ceil(price * amount * trade.contractBondRate) };
  }

  /** 长单锁定单价，押金由玩家实际支付，不预支可反复领走的货款。 */
  public accept(type: OrchardFruit, amount: number): boolean {
    const quote = this.quote(type, amount);
    if (!this.available || !this.fruit.includes(type) || !quote || !(this.orchard.core.get('Finance')?.canPay(quote.bond, 'orchard') ?? V.money >= quote.bond)) return false;
    this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<money ${-quote.bond} 'orchard'>>`);
    this.orchard.state.farm_contract = { type, amount, ...quote, deadline: Time.days + trade.contractDays, status: 'pending' };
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

  public settle(contract: OrchardContract, amount: number, payment: number, refund: number, payout = 0): void {
    contract.status = 'fulfilled';
    if (amount > 0) this.orchard.market.record(contract.type, amount, payment, 'farm');
    if (refund + payout > 0) this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<money ${refund + payout} 'orchard'>>`);
    if (amount === contract.amount) {
      this.orchard.state.contracts_completed++;
      this.orchard.core.get('Finance')?.recognition.award('business', 'orchard-contract', 3);
      this.orchard.core.SugarCube.Wikifier.wikifyEval('<<npcincr Alex love 2>>');
    }
  }

  public expire(day: number): void {
    const contract = this.orchard.state.farm_contract;
    if (contract?.status === 'pending' && day > contract.deadline) {
      contract.status = 'failed';
      this.orchard.core.SugarCube.Wikifier.wikifyEval('<<npcincr Alex love -2>>');
    }
  }
}
