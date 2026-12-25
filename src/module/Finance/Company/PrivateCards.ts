import Holdem, { DEFAULT_HOLDEM_STATE, type HoldemState } from '../../Finance/Casino/Holdem';
import defaults from '../Defaults';
import type Finance from '../../Finance';

export const privateCardsPassage = 'Deadwood Reblooms Company Cards';

export interface PrivateCardsState {
  active: boolean;
  closed: boolean;
  day: number;
  mode: 'play' | 'watch';
  hands: number;
  bank_payment: boolean;
  table?: HoldemState;
}

/** 贝利家的四位固定客人共用扑克规则，筹码、座位与结束状态独立于赌场。 */
export default class PrivateCards extends Holdem {
  public constructor(private readonly finance: Finance) {
    super(finance.core);
  }

  public override get state(): HoldemState {
    return (V.Finance.company.avery.cards.table ??= clone(DEFAULT_HOLDEM_STATE));
  }

  public override get watching(): boolean {
    return V.Finance.company.avery.cards.mode === 'watch';
  }

  protected override get names(): string[] {
    return [...(this.watching ? [] : ['player']), 'Avery', 'Bailey', 'Leighton', 'Quinn'];
  }

  protected override get feeCap(): number {
    return 0;
  }

  protected override get refill(): boolean {
    return false;
  }

  public override get tableSize(): number {
    return this.names.length;
  }

  public override get funds(): number {
    const bank = V.Finance.bank;
    return Math.max(V.money, bank.opened && bank.debit_card ? bank.balance : 0);
  }

  public get present(): boolean {
    return (
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues &&
      !V.possessed &&
      V.combat !== 1 &&
      ['Avery', 'Bailey', 'Leighton', 'Quinn'].every((name, index) => V.NPCList?.[index]?.fullDescription === name)
    );
  }

  public override get available(): boolean {
    return this.present && V.Finance.company.avery.cards.active && [privateCardsPassage, 'Avery Cards 6'].includes(this.finance.core.passage.title) && V.exposed <= 0 && V.stress < V.stressmax;
  }

  public override get canAct(): boolean {
    return super.canAct && !window.pcAreArmsBound('any');
  }

  public override get canDeal(): boolean {
    return super.canDeal && V.Finance.company.avery.cards.hands < 1 && (this.watching || !window.pcAreArmsBound('any'));
  }

  public enter(): boolean {
    const { cards } = V.Finance.company.avery;
    if (!this.present || this.finance.core.passage.title !== 'Avery Cards 6') return false;
    if (cards.active) return true;
    if (cards.closed && cards.day === Math.floor(Time.days)) return false;
    Object.assign(cards, clone(defaults.company.avery.cards), { table: clone(DEFAULT_HOLDEM_STATE), active: true, day: Math.floor(Time.days) });
    return true;
  }

  public override join(amount: number): boolean {
    if ((!this.watching && window.pcAreArmsBound('any')) || !super.join(amount)) return false;
    this.state.button = this.names.indexOf('Bailey') - 1;
    if (this.watching) return true;
    const bank = V.Finance.bank;
    const bankPayment = bank.opened && bank.debit_card && bank.balance >= amount && (bank.payment_method === 'debit' || V.money < amount);
    if (bankPayment && this.finance.payFromBankPennies(amount) !== 'ok') {
      Object.assign(this.state, clone(DEFAULT_HOLDEM_STATE));
      return false;
    }
    V.Finance.company.avery.cards.bank_payment = bankPayment;
    this.finance.core.SugarCube.Wikifier.wikifyEval(`<<money -${amount} 'privateCards' {recordOnly: ${bankPayment}}>>`);
    return true;
  }

  public override deal(): boolean {
    if (!super.deal()) return false;
    V.Finance.company.avery.cards.hands++;
    return true;
  }

  protected override record(stake: number, payout: number): void {
    this.finance.core.get('Finance')?.casino.record('holdem', stake, payout, '', 'private');
  }

  /** 中断与主动离席均只兑回一次，旁观者没有买入，也不会领取桌上的钱。 */
  public close(): boolean {
    const { cards } = V.Finance.company.avery;
    if (!cards.active || V.replayScene || V.statFreeze || V.frozenValues) return false;
    const amount = this.watching ? 0 : super.cashOut();
    if (amount > 0) {
      if (cards.bank_payment) this.finance.creditBankPennies(amount);
      this.finance.core.SugarCube.Wikifier.wikifyEval(`<<money ${amount} 'privateCards' {recordOnly: ${cards.bank_payment}}>>`);
    }
    cards.active = false;
    cards.closed = true;
    cards.day = Math.floor(Time.days);
    this.finance.refresh();
    return true;
  }
}
