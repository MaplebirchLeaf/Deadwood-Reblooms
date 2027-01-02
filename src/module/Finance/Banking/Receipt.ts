import defaults from '../Defaults';
import type Finance from '../../Finance';
import type { FinanceState } from '../../Finance';

export default class Receipt {
  public constructor(private readonly finance: Finance) {}

  public sync(source: 'counter' | 'phone' | 'load'): void {
    const panel =
      V.passage.startsWith('Deadwood Reblooms Financial Centre') &&
      document.getElementById('deadwood-reblooms-finance-result')?.parentElement?.querySelector<HTMLElement>('[id^="deadwood-reblooms-finance-"][id$="-panel"]');
    const { SugarCube } = this.finance.core;
    if (source !== 'load' && (panel || source === 'phone')) {
      // 在旧快照上首次转账时，金融模块可能尚未启用。
      const entry = (SugarCube.State.current!.variables.Finance ??= clone(defaults)) as FinanceState;
      const { bank, brokerage, market } = V.Finance;
      // 手机转账只覆盖转入转出的余额，保留所在段落重演的其他结算。
      entry.account_receipt = panel
        ? { bank: clone(bank), brokerage: clone(brokerage), cash: V.money, market_seed: market.seed }
        : { bank: { balance: bank.balance, peak_balance: bank.peak_balance, account_tier: bank.account_tier }, brokerage: { cash: brokerage.cash } };
    }
    if (!panel) return;
    panel.replaceChildren(SugarCube.Wikifier.wikifyEval(`<<${panel.id}>>`));
    if (panel.id === 'deadwood-reblooms-finance-exchange-trade-panel')
      SugarCube.Wikifier.wikifyEval("<<run Dynamic.render('deadwood-reblooms-finance-order-holding', 'deadwood-reblooms-finance-trade-actions')>>");
  }

  public restore(): void {
    const receipt = V.Finance.account_receipt;
    if (!receipt) return;
    delete V.Finance.account_receipt;
    if ('cash' in receipt) {
      V.Finance.bank = receipt.bank;
      V.Finance.brokerage = receipt.brokerage;
      V.money = receipt.cash;
      V.Finance.market.seed = receipt.market_seed;
    } else {
      Object.assign(V.Finance.bank, receipt.bank);
      V.Finance.brokerage.cash = receipt.brokerage.cash;
    }
    this.finance.refresh('load');
  }
}
