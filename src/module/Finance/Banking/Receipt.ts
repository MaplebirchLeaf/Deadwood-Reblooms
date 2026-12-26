import type Finance from '../../Finance';
import type { FinanceState } from '../../Finance';

export default class Receipt {
  public constructor(private readonly finance: Finance) {}

  public sync(loaded: boolean): void {
    if (!V.passage.startsWith('Deadwood Reblooms Financial Centre')) return;
    const panel = document.getElementById('deadwood-reblooms-finance-result')?.parentElement?.querySelector<HTMLElement>('[id^="deadwood-reblooms-finance-"][id$="-panel"]');
    if (!panel) return;
    const { SugarCube } = this.finance.core;
    if (!loaded) {
      const entry = SugarCube.State.current!.variables.Finance as FinanceState;
      const { bank, brokerage, market } = V.Finance;
      entry.account_receipt = { bank: clone(bank), brokerage: clone(brokerage), cash: V.money, market_seed: market.seed };
    }
    panel.replaceChildren(SugarCube.Wikifier.wikifyEval(`<<${panel.id}>>`));
    if (panel.id === 'deadwood-reblooms-finance-exchange-trade-panel')
      SugarCube.Wikifier.wikifyEval("<<run Dynamic.render('deadwood-reblooms-finance-order-holding', 'deadwood-reblooms-finance-trade-actions')>>");
  }

  public restore(): void {
    const receipt = V.Finance.account_receipt;
    if (!receipt) return;
    delete V.Finance.account_receipt;
    V.Finance.bank = receipt.bank;
    V.Finance.brokerage = receipt.brokerage;
    V.money = receipt.cash;
    V.Finance.market.seed = receipt.market_seed;
    this.finance.refresh(true);
  }
}
