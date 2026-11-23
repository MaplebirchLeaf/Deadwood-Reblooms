import type Finance from '../../Finance';
import type { FactoryState } from '../Industry/Industry';

export type BusinessProject = 'shop' | 'orchard' | 'factory';

export default class Funding {
  public constructor(private readonly finance: Finance) {}

  public get factories(): FactoryState[] {
    return this.finance.industry.owned.filter(factory => factory.wage_arrears === 0);
  }

  public get projects(): { id: BusinessProject; eligible: boolean }[] {
    const { core } = this.finance;
    const robin = core.get('Romance')?.robin;
    const orchard = core.get('Countryside')?.orchard;
    return [
      { id: 'shop', eligible: !!robin?.available && robin.state.shop_stage !== 'none' },
      { id: 'orchard', eligible: !!orchard?.partnership.state.agreed && (orchard.state.sales_income > 0 || orchard.state.contracts_completed > 0) },
      { id: 'factory', eligible: this.factories.length > 0 }
    ];
  }

  public credit(project: BusinessProject, amount: number, site?: number): boolean {
    if (!Number.isSafeInteger(amount) || amount <= 0 || V.replayScene || V.statFreeze || V.frozenValues || !this.projects.some(item => item.id === project && item.eligible)) return false;
    const { core } = this.finance;
    if (project === 'shop') {
      const robin = core.get('Romance')!.robin;
      return robin.shop.partnership.borrow(amount, !robin.state.shop);
    }
    if (project === 'orchard') return core.get('Countryside')!.orchard.partnership.borrow(amount);
    const factory = this.factories.find(item => item.site === site);
    if (!factory) return false;
    const funding = this.finance.state.bank.factory_funding;
    const restricted = this.restricted(factory) + amount;
    if (![factory.cash + amount, restricted].every(Number.isSafeInteger)) return false;
    factory.cash += amount;
    funding[factory.site] = { amount: restricted, spent: factory.spent };
    return true;
  }

  public restricted(factory: FactoryState): number {
    const funding = this.finance.state.bank.factory_funding[factory.site];
    return funding ? Math.max(0, funding.amount - Math.max(0, factory.spent - funding.spent)) : 0;
  }
}
