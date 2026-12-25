import { earn } from '../Achievements';
import type Company from './Company';
import Securities, { type Security } from '../Market/Securities';
import Dividends, { type DividendState } from './Dividends';
import Industry from '../Industry/Industry';

export interface BoardState {
  listed_day: number | null;
  issue_price: number;
  capital: number;
  next_meeting_day: number;
  appointment_day: number | null;
  prior_default: boolean;
  minutes: { day: number; fund: boolean; trust: boolean } | null;
  distribution: DividendState;
}

/** 本企业的股东名册与董事会。发行资金专用于企业支出。 */
export default class Board {
  public readonly dividends: Dividends;

  public constructor(private readonly company: Company) {
    this.dividends = new Dividends(company);
  }

  public get terms() {
    return this.company.terms.listing;
  }

  public get listed(): boolean {
    return V.Finance.company.board.listed_day != null;
  }

  public get shares() {
    const { symbol, founder_shares, fund_shares, trust_shares, float_shares } = this.terms;
    const bought = this.listed ? Securities.settled(V.Finance, symbol, Math.floor(Time.days)) : 0;
    return { founder: founder_shares, fund: fund_shares, trust: trust_shares, bought, public: float_shares - bought, total: founder_shares + fund_shares + trust_shares + float_shares };
  }

  public get security(): Security | undefined {
    const name = V.Finance.company.name;
    if (!this.listed || !name) return;
    const { symbol, float_shares, volatility } = this.terms;
    return { symbol, name, initial_price: this.issuePrice, total_shares: this.shares.total, listed_shares: float_shares, volatility, weekly_dividend_rate: 0, issuer: true };
  }

  public get issuePrice(): number {
    const { company } = V.Finance;
    if (this.listed) return company.board.issue_price;
    const { industry } = this.company.finance;
    const assets = industry.owned.reduce((sum, p) => sum + p.purchase_price * this.terms.asset_rate - p.wage_arrears - p.overhead_arrears - this.company.finance.bank.loan.restricted(p), 0);
    const weeks = company.weeks;
    const first = weeks[0],
      last = weeks.at(-1);
    const profit = last && last.week > first.week ? (last.net - first.net) / (last.week - first.week) : 0;
    return Math.max(this.terms.initial_price, Math.floor((assets + profit * this.terms.profit_weeks - this.company.staff.arrears - company.rent_arrears) / this.shares.total));
  }

  public get proceeds(): number {
    const { fund_shares, trust_shares, float_shares } = this.terms;
    return (fund_shares + trust_shares + float_shares) * this.issuePrice;
  }

  public get paidOrders(): number {
    return this.company.finance.industry.owned.reduce((sum, factory) => sum + Object.values(factory.paid ?? {}).reduce((count, paid) => count + paid, 0), 0);
  }

  public get eligible(): boolean {
    const { company } = this;
    return (
      !!V.Finance.company.name &&
      V.Finance.company.office &&
      company.staff.accountant &&
      V.Finance.brokerage.opened &&
      !V.Finance.industry.factories.some(plant => plant.owned === 'lease') &&
      this.paidOrders >= 1
    );
  }

  public list(): boolean {
    const { board } = V.Finance.company;
    const { company } = this;
    if (V.passage !== 'Deadwood Reblooms Company Listing' || this.listed || !this.eligible || !company.working || !company.finance.open) return false;
    const day = Math.floor(Time.days);
    company.finance.market.advance(day);
    if (company.finance.payFromBankPennies(this.terms.fee) !== 'ok') return false;
    board.issue_price = this.issuePrice;
    board.listed_day = day;
    board.capital = this.proceeds;
    board.next_meeting_day = Securities.nextTradingDay(day);
    this.dividends.start();
    company.finance.market.advance(day);
    return true;
  }

  public get canMeet(): boolean {
    return this.listed && V.Finance.company.board.appointment_day === null && this.company.working && Math.floor(Time.days) >= V.Finance.company.board.next_meeting_day;
  }

  public get candidate() {
    const { finance, staff } = this.company;
    const { bank, collection } = V.Finance;
    const day = Math.floor(Time.days);
    const factories = finance.industry.owned.filter(factory => factory.ready_day <= day && factory.lines.length > 0 && Industry.capacity(factory) > 0).length;
    const employees = staff.accountant && staff.sales;
    const credit = bank.loan_missed_payments === 0 && bank.credit_missed_payments === 0 && collection.amount === 0 && (finance.realEstate.mortgage.current?.arrears ?? 0) === 0;
    const paidSites = finance.industry.owned.filter(plant => Object.values(plant.paid ?? {}).reduce((sum, n) => sum + n, 0) >= this.terms.paid_per_site).length;
    const required = finance.industry.terms.sites.length;
    return { factories, employees, credit, paidSites, required, ready: factories === required && employees && credit && paidSites === required };
  }

  public appoint(): boolean {
    const { board } = V.Finance.company;
    if (V.passage !== 'Deadwood Reblooms Company Boardroom' || !this.canMeet || !this.candidate.ready) return false;
    const day = Math.floor(Time.days);
    board.minutes = { day, fund: true, trust: true };
    board.next_meeting_day = day + this.terms.meeting_interval;
    board.appointment_day = day;
    if (board.prior_default) earn(this.company.finance.core, 'Deadwood Reblooms Too Big to Fail');
    return true;
  }
}
