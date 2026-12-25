import type Company from '../Company';
import Industry, { type FactoryState } from '../../Industry/Industry';
import Orders, { type Programme } from './Orders';

type Account = number | 'company';

export interface OperationsState {
  cash: number;
  automatic: boolean;
  reservation: string | null;
  programme: Programme | null;
  transfer: { day: number; from: Account; to: Account; amount: number } | null;
  arrears_paid: number;
}

export default class Operations {
  public readonly orders: Orders;

  public constructor(private readonly company: Company) {
    this.orders = new Orders(company);
  }

  public get available(): boolean {
    const { board, working, staff } = this.company;
    return board.listed && working && staff.accountant && V.passage === 'Deadwood Reblooms Company Operations';
  }

  public get ledger() {
    const { finance, board, staff } = this.company;
    const state = V.Finance.company;
    const factories = finance.industry.owned;
    const invoices = factories.flatMap(factory => factory.invoices);
    const waiting = this.company.contracts.reduce((sum, item) => sum + (['disputed', 'waiting'].includes(item.stage) ? item.due : 0), 0);
    return {
      listed: board.listed,
      capital: state.board.capital,
      company_cash: state.operations.cash,
      cash: factories.reduce((sum, factory) => sum + factory.cash, 0),
      receivables:
        Math.max(0, waiting) +
        invoices.reduce((sum, invoice) => sum + Math.max(0, invoice.order.total), 0) +
        factories.reduce((sum, factory) => sum + factory.laboratory.invoices.reduce((total, invoice) => total + invoice.total, 0), 0),
      refunds: invoices.reduce((sum, invoice) => sum + Math.max(0, -invoice.order.total), 0),
      factory_arrears: factories.reduce((sum, factory) => sum + factory.wage_arrears + factory.overhead_arrears, 0),
      office_arrears: state.rent_arrears + staff.arrears,
      factory_week: factories.reduce((sum, factory) => sum + Industry.dailyCost(factory) * 7, 0),
      office_week: state.office ? this.company.terms.weekly_rent + staff.roles.reduce((sum, role) => sum + (state.staff[role].employed ? this.company.terms.staff[role].weekly_wage : 0), 0) : 0
    };
  }

  public get budget(): number {
    const { finance } = this.company;
    return V.Finance.company.board.capital + V.Finance.company.operations.cash + finance.industry.owned.reduce((sum, plant) => sum + finance.industry.transferable(plant), 0);
  }

  public spend(amount: number): boolean {
    const { company } = V.Finance;
    const { board, finance, staff } = this.company;
    if (!board.listed || !staff.accountant || !this.company.working || amount <= 0 || !Number.isSafeInteger(amount) || this.budget < amount) return false;
    const funding = Math.min(amount, company.board.capital);
    company.board.capital -= funding;
    amount -= funding;
    const cash = Math.min(amount, company.operations.cash);
    company.operations.cash -= cash;
    amount -= cash;
    for (const plant of finance.industry.owned) {
      if (!amount) break;
      const moved = Math.min(amount, finance.industry.transferable(plant));
      plant.cash -= moved;
      amount -= moved;
    }
    return true;
  }

  public get arrears() {
    if (!this.available) return;
    const { factory_arrears: total, company_cash, capital } = this.ledger;
    if (total <= 0 || total > company_cash + capital) return;
    const operating = Math.min(total, company_cash);
    return { total, operating, capital: total - operating };
  }

  private get accountant(): boolean {
    const { executive } = this.company;
    const state = V.Finance.company;
    return executive && state.office && state.staff.accountant.employed && V.Finance.collection.amount === 0;
  }

  public automate(enabled: boolean): boolean {
    if (!this.company.executive || !this.company.working || V.passage !== 'Deadwood Reblooms Company Operations' || (enabled && !this.company.staff.accountant)) return false;
    V.Finance.company.operations.automatic = enabled;
    return true;
  }

  public collectOffice(amount: number, day: number): number {
    const { operations } = V.Finance.company;
    if (!operations.automatic) return this.company.finance.collectBankPennies(amount, day);
    if (!this.accountant) return 0;
    const paid = Math.min(operations.cash, amount);
    operations.cash -= paid;
    return paid;
  }

  /** 只从超过留存线的厂房调出周转金。欠薪与账单优先于补足日常周转。 */
  public advance(day: number): void {
    if (V.Finance.company.operations.automatic && this.accountant) this.balance();
    if (V.Finance.company.operations.reservation) this.orders.startReserved(day);
  }

  private balance(): void {
    const { operations } = V.Finance.company;
    const { industry } = this.company.finance;
    const { office_week, office_arrears } = this.ledger;
    const office = office_week + office_arrears;
    const target = (factory: FactoryState) => industry.workingFunds(factory);
    const factories = industry.owned;
    const sites = factories.map(factory => ({ factory, gap: target(factory) - factory.cash }));
    let needed = Math.max(0, office + sites.reduce((sum, { gap }) => sum + Math.max(0, gap), 0) - operations.cash);
    for (const { factory, gap } of sites) {
      if (needed === 0) break;
      const moved = Math.min(needed, Math.max(0, -gap));
      factory.cash -= moved;
      operations.cash += moved;
      needed -= moved;
    }
    for (const factory of factories) {
      const arrears = factory.wage_arrears + factory.overhead_arrears;
      if (!arrears || arrears > operations.cash - office) continue;
      operations.cash -= arrears;
      industry.clearArrears(factory);
      operations.arrears_paid += arrears;
    }
    for (const factory of factories) {
      const moved = Math.min(Math.max(0, target(factory) - factory.cash), Math.max(0, operations.cash - office));
      factory.cash += moved;
      operations.cash -= moved;
    }
  }

  public clear(amount: number, operating: number): boolean {
    const { company } = V.Finance;
    const payment = this.arrears;
    if (!payment || payment.total !== amount || payment.operating !== operating) return false;
    company.operations.cash -= payment.operating;
    company.board.capital -= payment.capital;
    const { industry } = this.company.finance;
    for (const factory of industry.owned) {
      if (factory.wage_arrears + factory.overhead_arrears > 0) industry.clearArrears(factory);
    }
    company.operations.arrears_paid += payment.total;
    return true;
  }

  public transfer(from: Account, to: Account, pounds: number): boolean {
    const { operations } = V.Finance.company;
    if (!this.available || from === to) return false;
    const { industry } = this.company.finance;
    const factories = industry.owned;
    const source = from === 'company' ? operations : factories.find(factory => factory.site === from);
    const destination = to === 'company' ? operations : factories.find(factory => factory.site === to);
    const amount = Math.round(pounds * 100);
    if (!source || !destination || !Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(destination.cash + amount)) return false;
    if (from === 'company') {
      const subscription = Math.min(V.Finance.company.board.capital, Math.max(0, amount - source.cash));
      if (amount > source.cash + subscription) return false;
      V.Finance.company.board.capital -= subscription;
      source.cash += subscription;
    }
    const available = 'site' in source ? industry.transferable(source) : source.cash;
    if (amount > available) return false;
    source.cash -= amount;
    destination.cash += amount;
    operations.transfer = { day: Math.floor(Time.days), from, to, amount };
    return true;
  }
}
