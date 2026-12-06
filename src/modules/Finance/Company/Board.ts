import type Company from './Company';
import Securities, { type Security } from '../Market/Securities';
import Dividends, { type DividendState } from './Dividends';
import Industry from '../Industry/Industry';

export interface BoardState {
  listed_day: number | null;
  capital: number;
  next_meeting_day: number;
  appointment_day: number | null;
  minutes: { day: number; fund: boolean; trust: boolean } | null;
  distribution: DividendState;
}

/** 本企业的股东名册与董事会。发行资金专用于企业支出。 */
export default class Board {
  public readonly dividends: Dividends;

  public constructor(private readonly company: Company) {
    this.dividends = new Dividends(company);
  }

  public get state(): BoardState {
    return V.Finance.company.board;
  }

  public get terms() {
    return this.company.terms.listing;
  }

  public get listed(): boolean {
    return this.state.listed_day != null;
  }

  public get shares() {
    const { symbol, founder_shares, fund_shares, trust_shares, float_shares } = this.terms;
    const bought = this.listed ? Securities.settled(V.Finance, symbol, Math.floor(Time.days)) : 0;
    return { founder: founder_shares, fund: fund_shares, trust: trust_shares, bought, public: float_shares - bought, total: founder_shares + fund_shares + trust_shares + float_shares };
  }

  public get security(): Security | undefined {
    const name = V.Finance.company.name;
    if (!this.listed || !name) return;
    const { symbol, initial_price, float_shares, volatility } = this.terms;
    return { symbol, name, initialPrice: initial_price, totalShares: this.shares.total, listedShares: float_shares, volatility, weeklyDividendRate: 0, issuer: true };
  }

  public get proceeds(): number {
    const { fund_shares, trust_shares, float_shares, initial_price } = this.terms;
    return (fund_shares + trust_shares + float_shares) * initial_price;
  }

  public get paidOrders(): number {
    return this.company.finance.industry.owned.reduce((sum, factory) => sum + Object.values(factory.paid ?? {}).reduce((count, paid) => count + paid, 0), 0);
  }

  public get eligible(): boolean {
    const { company } = this;
    return !!company.state.name && company.state.office && company.staff.accountant && company.finance.state.brokerage.opened && this.paidOrders >= 1;
  }

  public list(): boolean {
    const { company } = this;
    if (V.passage !== 'Deadwood Reblooms Company Listing' || this.listed || !this.eligible || !company.working || !company.finance.open) return false;
    const day = Math.floor(Time.days);
    company.finance.market.advance(day);
    if (company.finance.payFromBankPennies(this.terms.fee) !== 'ok') return false;
    this.state.listed_day = day;
    this.state.capital = this.proceeds;
    this.state.next_meeting_day = Securities.nextTradingDay(day);
    this.dividends.start();
    company.finance.market.advance(day);
    return true;
  }

  public get canMeet(): boolean {
    return this.listed && this.state.appointment_day === null && this.company.working && Math.floor(Time.days) >= this.state.next_meeting_day;
  }

  public get candidate() {
    const { finance, staff } = this.company;
    const { bank, collection } = finance.state;
    const day = Math.floor(Time.days);
    const factories = finance.industry.owned.filter(factory => factory.ready_day <= day && factory.lines.length > 0 && Industry.capacity(factory) > 0).length;
    const employees = staff.accountant && staff.sales;
    const credit = bank.loan_missed_payments === 0 && bank.credit_missed_payments === 0 && collection.amount === 0 && (finance.realEstate.mortgage.current?.arrears ?? 0) === 0;
    return { factories, employees, credit, ready: factories >= 3 && employees && credit && this.paidOrders >= this.terms.paid_orders };
  }

  public appoint(): boolean {
    if (V.passage !== 'Deadwood Reblooms Company Boardroom' || !this.canMeet || !this.candidate.ready) return false;
    const day = Math.floor(Time.days);
    this.state.minutes = { day, fund: true, trust: true };
    this.state.next_meeting_day = day + this.terms.meeting_interval;
    this.state.appointment_day = day;
    return true;
  }
}
