import type Company from './Company';

type Motion = 'retain' | 'dividend';

interface Receipt {
  day: number;
  per_share: number;
  total: number;
  founder: number;
  bought: number;
  fund: number;
  trust: number;
  public: number;
}

export interface DividendState {
  opening_net: number | null;
  office_paid: number;
  paid: number;
  minutes: { day: number; motion: Motion; fund: boolean; trust: boolean } | null;
  last_payment: Receipt | null;
}

export default class Dividends {
  public constructor(private readonly company: Company) {}

  public get state(): DividendState {
    return this.company.board.state.distribution;
  }

  private get cashResult(): number {
    const { industry, company } = this.company.finance.state;
    const contract = company.contract;
    // 工厂转让后保留历史流水。能退还的客户预付款尚未赚到。
    const advance = contract?.stage === 'production' ? contract.advance : Math.max(0, -(contract?.due ?? 0));
    return industry.factories.reduce((sum, factory) => sum + factory.earned - factory.spent, 0) - this.state.office_paid - company.operations.travel_paid - advance;
  }

  public start(): void {
    this.state.opening_net ??= this.cashResult;
  }

  public office(amount: number): void {
    if (this.company.board.listed) {
      this.start();
      this.state.office_paid += amount;
    }
  }

  public get next(): number {
    const { board } = this.company;
    return (this.state.minutes?.day ?? board.state.appointment_day ?? Math.floor(Time.days)) + board.terms.meeting_interval;
  }

  public get canMeet(): boolean {
    const { executive, working, staff } = this.company;
    return executive && working && staff.accountant && Math.floor(Time.days) >= this.next;
  }

  public get quote() {
    const { board, finance, operations } = this.company;
    const { factory_arrears, office_arrears, office_week } = operations.ledger;
    const sites = finance.industry.owned.map(factory => {
      const working = Math.max(factory.reserve, finance.industry.terms.reserve);
      const reserve = finance.industry.reserve(factory, board.terms.dividend_reserve_days, working);
      return { factory, reserve, surplus: factory.cash - reserve };
    });
    const settled = this.state.opening_net === null ? 0 : this.cashResult - this.state.opening_net;
    const retained = settled - this.state.paid;
    const reserve = sites.reduce((sum, site) => sum + site.reserve, office_week);
    const liquid = sites.reduce((sum, site) => sum + site.surplus, operations.state.cash - office_week);
    const covered = sites.length > 0 && sites.every(site => site.surplus >= 0) && liquid >= 0 && factory_arrears === 0 && office_arrears === 0;
    const shares = board.shares;
    const per_share = covered ? Math.max(0, Math.floor(Math.min(retained, liquid) / shares.total)) : 0;
    return { sites, settled, retained, reserve, office_week, covered, shares, per_share, total: per_share * shares.total };
  }

  public vote(motion: Motion, meeting: number): boolean {
    if (V.passage !== 'Deadwood Reblooms Company Boardroom' || !this.canMeet || meeting !== this.next || (motion !== 'retain' && motion !== 'dividend')) return false;
    this.start();
    const { finance, operations } = this.company;
    const { brokerage } = finance.state;
    const quote = this.quote;
    const day = Math.floor(Time.days);
    const fund = motion === 'retain' || quote.retained >= quote.shares.total;
    const trust = motion === 'retain' || quote.total > 0;
    if (motion === 'dividend' && fund && trust) {
      const { shares, per_share, total, sites } = quote;
      const receipt: Receipt = {
        day,
        per_share,
        total,
        founder: shares.founder * per_share,
        bought: shares.bought * per_share,
        fund: shares.fund * per_share,
        trust: shares.trust * per_share,
        public: shares.public * per_share
      };
      const player = receipt.founder + receipt.bought;
      if (!brokerage.opened || ![brokerage.cash + player, brokerage.dividends + player, this.state.paid + total].every(Number.isSafeInteger)) return false;

      const officeShortfall = Math.max(0, quote.office_week - operations.state.cash);
      const central = Math.min(total, Math.max(0, operations.state.cash - quote.office_week));
      operations.state.cash += officeShortfall - central;
      let remaining = total + officeShortfall - central;
      for (const { factory, surplus } of sites) {
        const paid = Math.min(surplus, remaining);
        factory.cash -= paid;
        remaining -= paid;
      }
      brokerage.cash += player;
      brokerage.dividends += player;
      this.state.paid += total;
      this.state.last_payment = receipt;
    }
    this.state.minutes = { day, motion, fund, trust };
    return true;
  }
}
