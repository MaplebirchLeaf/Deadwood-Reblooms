/** 私人合伙账使用便士。双方各占一半，借款和追加周转金不改变股比。 */
export interface PartnershipState {
  agreed: boolean;
  treasury: number;
  reserve: number;
  loans: { pc: number; partner: number };
  restricted: number;
  contributed: number;
  returned: number;
  income: number;
  expenses: number;
  dividends: number;
  partner_cash: number;
  next_settlement: number;
  report: { day: number; income: number; expenses: number; dividend: number } | null;
}

export default class RobinPartnership {
  public constructor(private readonly core: typeof maplebirch) {}

  private get active(): boolean {
    return V.Romance.robin.investment.agreed && !this.paused;
  }

  private get paused(): boolean {
    return !!(V.statFreeze || V.replayScene || V.frozenValues);
  }

  public agree(): boolean {
    if (V.Romance.robin.investment.agreed || V.statFreeze || V.replayScene || V.frozenValues) return false;
    V.Romance.robin.investment.agreed = true;
    V.Romance.robin.investment.next_settlement = Math.floor(Time.days) + 7;
    return true;
  }

  /** 出资只记为可归还的周转垫款，不能把借来的本金再当作利润分掉。 */
  public contribute(pounds: number): boolean {
    const amount = Math.round(pounds * 100);
    if (!this.active || !Number.isFinite(pounds) || !Number.isSafeInteger(amount) || amount <= 0 || V.money < amount) return false;
    if (![V.Romance.robin.investment.treasury + amount, V.Romance.robin.investment.loans.pc + amount, V.Romance.robin.investment.contributed + amount].every(Number.isSafeInteger)) return false;
    V.money -= amount;
    V.Romance.robin.investment.treasury += amount;
    V.Romance.robin.investment.loans.pc += amount;
    V.Romance.robin.investment.contributed += amount;
    return true;
  }

  public receive(amount: number): boolean {
    if (
      !this.active ||
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      !Number.isSafeInteger(V.Romance.robin.investment.treasury + amount) ||
      !Number.isSafeInteger(V.Romance.robin.investment.income + amount)
    )
      return false;
    V.Romance.robin.investment.treasury += amount;
    V.Romance.robin.investment.income += amount;
    return true;
  }

  /** 银行拨款记为玩家垫入的经营专款。 */
  public borrow(amount: number, startup = false): boolean {
    const state = V.Romance.robin.investment;
    if (this.paused || (!state.agreed && !startup) || !Number.isSafeInteger(amount) || amount <= 0) return false;
    if (![state.treasury + amount, state.loans.pc + amount, state.restricted + amount].every(Number.isSafeInteger)) return false;
    state.treasury += amount;
    state.loans.pc += amount;
    state.restricted += amount;
    return true;
  }

  public spend(amount: number, startup = false): boolean {
    const state = V.Romance.robin.investment;
    if (
      (startup ? this.paused || state.agreed || amount > state.restricted : !this.active) ||
      !Number.isSafeInteger(amount) ||
      amount < 0 ||
      state.treasury < amount ||
      !Number.isSafeInteger(state.expenses + amount)
    )
      return false;
    state.treasury -= amount;
    state.expenses += amount;
    state.restricted = Math.max(0, state.restricted - amount);
    return true;
  }

  public repay(partner = false): boolean {
    const key = partner ? 'partner' : 'pc';
    const state = V.Romance.robin.investment;
    const amount = Math.min(state.treasury - state.restricted, state.loans[key] - (partner ? 0 : state.restricted));
    if (!this.active || amount <= 0) return false;
    V.Romance.robin.investment.treasury -= amount;
    V.Romance.robin.investment.loans[key] -= amount;
    if (partner) V.Romance.robin.investment.partner_cash += amount;
    else {
      V.Romance.robin.investment.returned += amount;
      this.credit(amount);
    }
    return true;
  }

  /** 合伙人把已领到的分红垫回经营账，金额只在两个钱袋之间移动。 */
  public reinvest(): boolean {
    const amount = V.Romance.robin.investment.partner_cash;
    if (!this.active || amount <= 0 || !Number.isSafeInteger(V.Romance.robin.investment.treasury + amount) || !Number.isSafeInteger(V.Romance.robin.investment.loans.partner + amount)) return false;
    V.Romance.robin.investment.partner_cash = 0;
    V.Romance.robin.investment.treasury += amount;
    V.Romance.robin.investment.loans.partner += amount;
    return true;
  }

  public hold(pounds: number): boolean {
    const amount = Math.round(pounds * 100);
    if (!this.active || !Number.isFinite(pounds) || !Number.isSafeInteger(amount) || amount < 0) return false;
    V.Romance.robin.investment.reserve = amount;
    return true;
  }

  public dividend(additional = 0): number {
    return Math.floor(
      Math.max(0, V.Romance.robin.investment.treasury + additional - V.Romance.robin.investment.loans.pc - V.Romance.robin.investment.loans.partner - V.Romance.robin.investment.reserve) / 2
    );
  }

  /** 先留足垫款和约定的周转金，余款每周平分，避免把整笔营业收入当作个人收入。 */
  public settle(day = Math.floor(Time.days), committed = 0): void {
    if (!this.active || !Number.isInteger(day) || day > Math.floor(Time.days) || day < V.Romance.robin.investment.next_settlement) return;
    const state = V.Romance.robin.investment;
    const dividend = this.dividend(-Math.max(0, committed));
    state.treasury -= dividend * 2;
    state.dividends += dividend;
    state.partner_cash += dividend;
    state.report = { day, income: state.income, expenses: state.expenses, dividend };
    // 一次长跳时只分配实际已有的钱，不回放多期分红。
    state.next_settlement = day + 7;
    this.credit(dividend);
    this.collect();
  }

  private credit(amount: number): void {
    if (amount <= 0) return;
    const finance = this.core.get('Finance');
    if (finance && V.Finance.bank.opened) finance.creditBankPennies(amount);
    else V.money += amount;
  }
  /** 罗宾领取的分红或归还的垫款转回个人储备，不留在营业账里。 */
  public collect(): void {
    if (V.statFreeze || V.replayScene || V.frozenValues || V.Romance.robin.investment.partner_cash <= 0) return;
    V.Romance.robin.reserve += V.Romance.robin.investment.partner_cash / 100;
    V.Romance.robin.investment.partner_cash = 0;
  }
}
