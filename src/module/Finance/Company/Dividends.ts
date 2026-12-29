import type Company from './Company';

type Motion = 'retain' | 'dividend' | 'half';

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

  public get cashResult(): number {
    const { industry, company } = V.Finance;
    const contract = company.contract;
    const advance = contract?.stage === 'production' ? contract.advance : Math.max(0, -(contract?.due ?? 0));
    return industry.factories.reduce((sum, factory) => sum + factory.earned - factory.spent, 0) - V.Finance.company.board.distribution.office_paid - advance;
  }

  public start(): void {
    V.Finance.company.board.distribution.opening_net ??= this.cashResult;
  }

  public office(amount: number): void {
    if (this.company.board.listed) this.start();
    V.Finance.company.board.distribution.office_paid += amount;
  }

  public get next(): number {
    const { board } = this.company;
    return (V.Finance.company.board.distribution.minutes?.day ?? V.Finance.company.board.appointment_day ?? Math.floor(Time.days)) + board.terms.meeting_interval;
  }

  public get canMeet(): boolean {
    const { executive, working, staff } = this.company;
    return executive && working && staff.accountant && Math.floor(Time.days) >= this.next;
  }

  public get quote() {
    const { distribution } = V.Finance.company.board;
    const { board, finance, operations } = this.company;
    const { factory_arrears, office_arrears, office_week } = operations.ledger;
    const sites = finance.industry.owned.map(factory => {
      const reserve = finance.industry.workingFunds(factory);
      return { factory, reserve, surplus: factory.cash - reserve };
    });
    const settled = distribution.opening_net === null ? 0 : this.cashResult - distribution.opening_net;
    const retained = settled - distribution.paid;
    const reserve = sites.reduce((sum, site) => sum + site.reserve, office_week);
    const liquid = sites.reduce((sum, site) => sum + site.surplus, V.Finance.company.operations.cash - office_week);
    const covered = sites.length > 0 && sites.every(site => site.surplus >= 0) && liquid >= 0 && factory_arrears === 0 && office_arrears === 0;
    const shares = board.shares;
    const per_share = covered ? Math.max(0, Math.floor(Math.min(retained, liquid) / shares.total)) : 0;
    return { sites, settled, retained, reserve, office_week, covered, shares, per_share, total: per_share * shares.total };
  }

  public vote(motion: Motion, meeting: number): boolean {
    const { operations } = V.Finance.company;
    const { distribution } = V.Finance.company.board;
    if (V.passage !== 'Deadwood Reblooms Company Boardroom' || !this.canMeet || meeting !== this.next || !['retain', 'half', 'dividend'].includes(motion)) return false;
    this.start();
    const { brokerage } = V.Finance;
    const quote = this.quote;
    const day = Math.floor(Time.days);
    const fund = motion === 'retain' || quote.retained >= quote.shares.total;
    const per_share = motion === 'half' ? Math.floor(quote.per_share / 2) : quote.per_share;
    const trust = motion === 'retain' || per_share > 0;
    if (motion !== 'retain' && fund && trust) {
      const { shares, sites } = quote;
      const total = shares.total * per_share;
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
      if (!brokerage.opened || ![brokerage.cash + player, brokerage.dividends + player, distribution.paid + total].every(Number.isSafeInteger)) return false;

      const officeShortfall = Math.max(0, quote.office_week - operations.cash);
      const central = Math.min(total, Math.max(0, operations.cash - quote.office_week));
      operations.cash += officeShortfall - central;
      let remaining = total + officeShortfall - central;
      for (const { factory, surplus } of sites) {
        const paid = Math.min(surplus, remaining);
        factory.cash -= paid;
        remaining -= paid;
      }
      brokerage.cash += player;
      brokerage.dividends += player;
      distribution.paid += total;
      distribution.last_payment = receipt;
      if (player > 0) this.company.finance.notify?.({ day, topic: 'dividend', data: { amount: player, company: true } });
    }
    distribution.minutes = { day, motion, fund, trust };
    return true;
  }
}
