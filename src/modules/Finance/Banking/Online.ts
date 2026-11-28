import type Finance from '../../Finance';
import type { FinanceResult, FinanceState } from '../../Finance';

export default class Online {
  public constructor(private readonly finance: Finance) {}

  public transfer(to: string, pounds: number): FinanceResult | 'phone-unavailable' {
    const pence = Math.round(pounds * 100);
    if ((to !== 'bank' && to !== 'brokerage') || !Number.isSafeInteger(pence) || pence <= 0 || pence / 100 !== pounds) return 'invalid-amount';
    const { core } = this.finance;
    const entry = core.SugarCube.State.current?.variables.Finance as FinanceState | undefined;
    if (!entry || !core.get('Equipment')?.phone.ready || V.frozenValues) return 'phone-unavailable';
    const result = to === 'bank' ? this.finance.transferFromBrokerage(pounds) : this.finance.transferToBrokerage(pounds);
    if (result === 'ok') this.finance.refresh('phone');
    return result;
  }

  public sync(source: 'counter' | 'phone' | 'load'): void {
    const { SugarCube } = this.finance.core;
    const counter = V.passage.startsWith('Deadwood Reblooms Financial Centre') ? document.getElementById('deadwood-reblooms-finance-result')?.parentElement : null;
    const panel = counter?.querySelector<HTMLElement>('[id^="deadwood-reblooms-finance-"][id$="-panel"]');
    if (source !== 'load' && (panel || source === 'phone')) {
      const entry = SugarCube.State.current?.variables.Finance as FinanceState | undefined;
      const { bank, brokerage, market } = V.Finance;
      if (entry) {
        // 柜台在当前页面开户、存取现金或买卖股票。手机单独转账只涉及两个余额和账户档位。
        entry.account_receipt = panel
          ? { bank: clone(bank), brokerage: clone(brokerage), cash: V.money, market_seed: market.seed }
          : { bank: { balance: bank.balance, peak_balance: bank.peak_balance, account_tier: bank.account_tier }, brokerage: { cash: brokerage.cash } };
      }
    }
    if (panel && source !== 'counter') panel.replaceChildren(SugarCube.Wikifier.wikifyEval(`<<${panel.id}>>`));
  }

  /** 存档从段落入口重演。剧情结算后再还原这页的回执，避免再次扣款。 */
  public restore(): void {
    const receipt = V.Finance?.account_receipt;
    if (!receipt) return;
    delete V.Finance.account_receipt;
    Object.assign(V.Finance.bank, receipt.bank);
    Object.assign(V.Finance.brokerage, receipt.brokerage);
    if (receipt.cash !== undefined) V.money = receipt.cash;
    if (receipt.market_seed !== undefined) V.Finance.market.seed = receipt.market_seed;
    this.finance.refresh('load');
  }
}
