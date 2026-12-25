import type Company from './Company';
import Securities from '../Market/Securities';
import CompanyEvents from '../Market/CompanyEvents';

type Policy = 'income' | 'reserve' | 'expansion';

export interface ShareholdersState {
  board: boolean;
  treasury: number;
  policy: Policy;
  next_meeting_day: number;
  last_dividend_day: number;
  last_dom_day: number;
  minutes: { day: number; held: number; total: number; policy: Policy; passed: boolean } | null;
  placement_used: boolean;
  offer: { shares: number; price: number; total: number; expires: number } | null;
  transferred: number;
  project_spent: number;
  funded_stages: number[];
  project: { stage: number; funded_day: number; remaining: number; cost_per_point: number; points: number } | null;
}

export default class Shareholders {
  public readonly terms;

  public constructor(private readonly company: Company) {
    this.terms = company.terms.governance;
  }

  public get held(): number {
    return this.company.finance.market.settled('AVY');
  }

  public get controller(): boolean {
    return this.held > V.Finance.market.shares.AVY.total / 2;
  }

  public get director(): boolean {
    return V.Finance.company.shareholders.board && this.company.share >= this.terms.board_share;
  }

  public get available(): boolean {
    return this.inOffice && this.company.available && V.Finance.brokerage.opened && V.Finance.collection.amount === 0;
  }

  public get inOffice(): boolean {
    return (
      this.company.finance.testing || (this.company.open && C.npc.Avery?.state === 'active' && !V.avery_injury && V.avery_mansion?.schedule !== 'away' && !['fallen', 'kicked'].includes(V.avery_fate))
    );
  }

  public get canMeet(): boolean {
    return this.available && this.company.share >= this.terms.meeting_share && Math.floor(Time.days) >= V.Finance.company.shareholders.next_meeting_day;
  }

  public get canSubscribe(): boolean {
    const { shareholders } = V.Finance.company;
    return this.available && this.company.share >= this.terms.meeting_share && !!shareholders.minutes?.passed && Math.floor(Time.days) < shareholders.next_meeting_day && !shareholders.placement_used;
  }

  public get placementPrice(): number {
    return Math.ceil(V.Finance.market.prices.AVY * this.terms.placement_premium);
  }

  public get canNegotiate(): boolean {
    const stock = V.Finance.market.shares.AVY;
    return (
      this.available && this.director && V.Finance.company.completed >= this.company.terms.partner_contracts && (V.Finance.brokerage.holdings.AVY ?? 0) <= stock.total / 2 && stock.total > stock.listed
    );
  }

  public get towerStage() {
    return V.avery_mansion && V.avery_tower && !['fallen', 'kicked', 'saved', 'ascended'].includes(V.avery_fate)
      ? this.terms.tower_stages.find(stage => stage.stage === V.avery_tower.stage && V.avery_tower.progress < stage.limit)
      : null;
  }

  public get outstanding() {
    if (!V.avery_mansion || !V.avery_tower || V.avery_fate) return;
    const { stage, progress } = V.avery_tower;
    const missed = this.terms.tower_stages.find(part => !V.Finance.company.shareholders.funded_stages.includes(part.stage) && (part.stage < stage || (part.stage === stage && progress >= part.limit)));
    if (missed) return { stage: missed.stage, price: Math.round(missed.budget * (1 + this.terms.bridge_rate)) };
  }

  public cover(): boolean {
    const { shareholders } = V.Finance.company;
    const debt = this.outstanding;
    if (!debt || !this.available || (!this.director && !this.controller) || shareholders.treasury < debt.price) return false;
    shareholders.treasury -= debt.price;
    shareholders.project_spent += debt.price;
    shareholders.funded_stages.push(debt.stage);
    return true;
  }

  public get canFund(): boolean {
    const { shareholders } = V.Finance.company;
    const stage = this.towerStage;
    return this.available && (this.director || this.controller) && !!stage && !shareholders.project && !shareholders.funded_stages.includes(stage.stage) && shareholders.treasury >= stage.budget;
  }

  public meeting(policy: Policy): boolean {
    const { shareholders } = V.Finance.company;
    if (!this.canMeet || !['income', 'reserve', 'expansion'].includes(policy)) return false;
    this.company.finance.market.advance(Math.floor(Time.days));
    if (!this.canMeet) return false;
    const day = Math.floor(Time.days);
    const passed = this.controller || policy !== 'income' || (!shareholders.project && !this.towerStage);
    shareholders.minutes = { day, held: this.held, total: V.Finance.market.shares.AVY.total, policy, passed };
    shareholders.next_meeting_day = day + this.terms.meeting_interval;
    if (passed) {
      shareholders.policy = policy;
      shareholders.placement_used = false;
      if (this.company.share >= this.terms.board_share && V.Finance.company.completed >= this.company.terms.partner_contracts) shareholders.board = true;
    }
    this.company.finance.recognition.award('social', 'shareholder-meeting', 3);
    return true;
  }

  public subscribe(pounds: number, expectedPrice: number): boolean {
    const stock = V.Finance.market.shares.AVY;
    const { shareholders } = V.Finance.company;
    const budget = Math.round(pounds * 100);
    if (!this.canSubscribe || !Number.isFinite(pounds) || !Number.isSafeInteger(budget) || budget <= 0 || expectedPrice !== this.placementPrice) return false;
    const shares = Math.floor(budget / expectedPrice);
    const cost = shares * expectedPrice;
    const finance = this.company.finance;
    const brokerage = V.Finance.brokerage;
    if (
      shares < 1 ||
      shares > Math.floor(stock.total * this.terms.placement_limit) ||
      ![
        cost,
        stock.total + shares,
        stock.listed + shares,
        shareholders.treasury + cost + (shareholders.project?.remaining ?? 0),
        (brokerage.holdings.AVY ?? 0) + shares,
        (brokerage.costs.AVY ?? 0) + cost
      ].every(Number.isSafeInteger)
    )
      return false;
    if (finance.payFromBankPennies(cost) !== 'ok') return false;
    stock.total += shares;
    stock.listed += shares;
    shareholders.treasury += cost;
    shareholders.placement_used = true;
    this.acquire(shares, cost);
    CompanyEvents.record(V.Finance.market, 'AVY', 'share_issue', 0, Math.floor(Time.days), shares);
    finance.recognition.award('business', 'company-placement', 5);
    return true;
  }

  public negotiate(): boolean {
    const stock = V.Finance.market.shares.AVY;
    if (!this.canNegotiate) return false;
    const shares = Math.min(stock.total - stock.listed, Math.max(1, Math.floor(stock.total * this.terms.transfer_block)), Math.floor(stock.total / 2) + 1 - (V.Finance.brokerage.holdings.AVY ?? 0));
    const price = Math.ceil(V.Finance.market.prices.AVY * this.terms.transfer_premium);
    if (shares <= 0 || !Number.isSafeInteger(shares * price)) return false;
    V.Finance.company.shareholders.offer = { shares, price, total: stock.total, expires: Math.floor(Time.days) + this.terms.offer_days };
    return true;
  }

  public accept(): boolean {
    const stock = V.Finance.market.shares.AVY;
    const { shareholders } = V.Finance.company;
    const offer = shareholders.offer;
    if (!this.canNegotiate || !offer || Math.floor(Time.days) > offer.expires || offer.total !== stock.total || offer.shares > stock.total - stock.listed) return false;
    const cost = offer.shares * offer.price;
    const finance = this.company.finance;
    if (
      offer.shares > Math.floor(stock.total / 2) + 1 - (V.Finance.brokerage.holdings.AVY ?? 0) ||
      ![cost, shareholders.transferred + offer.shares, (V.Finance.brokerage.holdings.AVY ?? 0) + offer.shares, (V.Finance.brokerage.costs.AVY ?? 0) + cost].every(Number.isSafeInteger) ||
      finance.payFromBankPennies(cost) !== 'ok'
    )
      return false;
    stock.listed += offer.shares;
    shareholders.transferred += offer.shares;
    this.acquire(offer.shares, cost);
    shareholders.offer = null;
    finance.recognition.award('business', 'company-transfer', 5);
    return true;
  }

  private acquire(shares: number, cost: number): void {
    const finance = this.company.finance;
    const day = Math.floor(Time.days);
    Securities.acquire(V.Finance, 'AVY', shares, cost, day);
    finance.market.resetSeed();
  }

  public fund(rush = false): boolean {
    const { shareholders } = V.Finance.company;
    if (!this.canFund) return false;
    const stage = this.towerStage!;
    const extra = rush ? Math.round(stage.budget * this.terms.rush_rate) : 0;
    if (shareholders.treasury < stage.budget + extra) return false;
    shareholders.treasury -= stage.budget + extra;
    shareholders.project_spent += stage.budget;
    if (rush) shareholders.project = { stage: stage.stage, funded_day: Math.floor(Time.days), remaining: extra, cost_per_point: extra / stage.points, points: stage.points };
    shareholders.funded_stages.push(stage.stage);
    return true;
  }

  public advance(day: number): void {
    const { shareholders } = V.Finance.company;
    if (V.replayScene || V.statFreeze || !Number.isInteger(day) || day > Math.floor(Time.days)) return;
    const project = shareholders.project;
    if (!project || day <= project.funded_day) return;
    const stage = this.terms.tower_stages.find(item => item.stage === project.stage)!;
    if (!V.avery_tower || ['fallen', 'kicked', 'saved', 'ascended'].includes(V.avery_fate) || V.avery_tower.stage !== project.stage || V.avery_tower.progress >= stage.limit || project.points <= 0) {
      shareholders.treasury += project.remaining;
      shareholders.project = null;
      return;
    }
    if (!Securities.tradingDay(day)) return;
    const points = Math.min(1, project.points, stage.limit - V.avery_tower.progress);
    const cost = Math.ceil(project.cost_per_point * points);
    if (cost > project.remaining) return;
    project.remaining -= cost;
    project.points -= points;
    shareholders.project_spent += cost;
    V.avery_tower.progress += points;
    if (V.avery_tower.progress >= stage.limit || project.points <= 0) {
      shareholders.treasury += project.remaining;
      shareholders.project = null;
    }
  }

  public dividend(day: number): number {
    const { shareholders } = V.Finance.company;
    if (V.replayScene || V.statFreeze) return 1;
    const rate = shareholders.policy === 'income' ? 1 : shareholders.policy === 'reserve' ? this.terms.retained_rate : 0;
    if (!Number.isInteger(day) || day <= shareholders.last_dividend_day || day > Math.floor(Time.days)) return rate;
    const finance = this.company.finance;
    const security = finance.market.catalog.find(item => item.symbol === 'AVY');
    const retained = Math.floor(V.Finance.market.shares.AVY.total * V.Finance.market.prices.AVY * (security?.weekly_dividend_rate ?? 0) * (1 - rate));
    if (!Number.isSafeInteger(shareholders.treasury + retained + (shareholders.project?.remaining ?? 0))) return 1;
    shareholders.treasury += retained;
    shareholders.last_dividend_day = day;
    return rate;
  }
}
