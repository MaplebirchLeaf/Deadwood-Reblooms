import { pressure as terms } from '@/module/Finance/Rules';
import Finance from '../Finance';
import CompanyEvents from './Market/CompanyEvents';

type Source = 'letter' | 'old_guard' | 'shareholder';
type Evidence = 'wanted' | 'exhibitionism' | 'sex' | 'prostitution' | 'casino' | 'freight';
type Response = 'pay' | 'landry' | 'quinn' | 'avery' | 'public';

const notice = 'Deadwood Reblooms Private Notice';
const centre = 'Deadwood Reblooms Financial Centre';
const office = 'Deadwood Reblooms Company Office';
const boardroom = 'Deadwood Reblooms Company Boardroom';
const home = 'Deadwood Reblooms Property Home';
const school = "Head's Office";
const alley = 'Industrial Alleyways';
const landry = 'Pub Landry';

interface Threat {
  source: Source;
  evidence: Evidence;
  fee: number;
  origin: string;
  read_at: string;
  property: string | null;
  school: boolean;
}

export interface ScandalState {
  cooldown_day: number;
  active_threat: Threat | null;
  paid_count: number;
  resolved_tags: (Source | `public:${Evidence}`)[];
  last: { response: Response; day: number; return_to: string; market: boolean; school: boolean } | null;
}

export default class Scandal {
  private readonly terms = terms.scandal;

  constructor(private readonly finance: Finance) {}

  private get president(): boolean {
    return !!this.finance.core.get('LifeSimulation') && V.LifeSimulation?.school?.role === 'president';
  }

  private get prominent(): boolean {
    const { company } = this.finance;
    return company.executive || company.shareholders.director || company.shareholders.controller || this.president;
  }

  private get source(): Source | undefined {
    const { company, realEstate } = this.finance;
    switch (V.passage) {
      case office:
        if (V.Finance.company.office) return 'letter';
        break;
      case home: {
        const property = realEstate.current;
        if (property && realEstate.canVisit(property.id)) return 'letter';
        break;
      }
      case school:
        if (this.president) return 'letter';
        break;
      case alley:
        if (Time.hour >= 18 || Time.hour < 4) return 'old_guard';
        break;
      case boardroom:
        if (company.board.listed && company.working) return 'shareholder';
        break;
    }
  }

  private evidence(source: Source): Evidence | undefined {
    const { underworld } = this.finance;
    const { casino, underworld: freight } = V.Finance;
    const inquiry = this.finance.core.get('StreetLife')?.inquiry;
    const { fame } = V;
    const publicBody = (fame?.exhibitionism ?? 0) >= this.terms.public_fame;
    const evidence: [Evidence, boolean][] = [
      ['wanted', !!inquiry?.poster && Object.keys(inquiry.reports).length > 0],
      ['freight', !!(freight.active_job || freight.last_job) && freight.heat >= underworld.terms.raid_heat],
      ['casino', (casino?.cheating_caught ?? 0) > 0],
      ['exhibitionism', publicBody],
      ['sex', (fame?.sex ?? 0) >= this.terms.public_fame],
      ['prostitution', (fame?.prostitution ?? 0) >= this.terms.public_fame]
    ];
    return evidence.find(([key, exposed]) => exposed && (source !== 'old_guard' || ['freight', 'casino', 'wanted'].includes(key)) && !V.Finance.scandal.resolved_tags.includes(`public:${key}`))?.[0];
  }

  private fee(evidence?: Evidence): number {
    const { realEstate, industry, company } = this.finance;
    const state = V.Finance;
    const shares = Object.entries(state.brokerage.holdings).reduce((value, [symbol, count]) => value + count * (state.market.prices[symbol] ?? 0), 0);
    const founder = company.board.listed ? company.board.shares.founder * (state.market.prices[company.board.terms.symbol] ?? 0) : 0;
    const property = realEstate.properties.reduce((value, item) => value + (realEstate.owns(item.id) ? item.price : 0), 0);
    const factories = industry.owned.reduce((value, item) => value + item.purchase_price, 0);
    const debts = state.bank.loan_debt + state.bank.credit_debt + state.collection.amount + (realEstate.mortgage.current?.outstanding ?? 0);
    const assets = Finance.cashOnHand + state.bank.balance + state.brokerage.cash + shares + founder + property + factories - debts;
    const demand = evidence === 'wanted' ? (this.finance.core.get('StreetLife')?.raids.demand ?? 0) : 0;
    const base = Math.max(this.terms.minimum_fee, demand, Math.floor((assets * this.terms.asset_percent) / 100));
    return Math.min(this.terms.maximum_fee, Math.floor((base * (100 + V.Finance.scandal.paid_count * this.terms.repeat_percent)) / 100));
  }

  public offer(): Threat | null {
    if (!this.finance.eventAvailable) return null;
    const state = V.Finance.scandal;
    if (state.active_threat) {
      const { origin, property } = state.active_threat;
      return V.passage === centre || (V.passage === origin && (!property || this.finance.realEstate.current?.id === property)) ? state.active_threat : null;
    }
    if (Finance.day < state.cooldown_day || !this.prominent) return null;
    const source = this.source;
    if (!source || state.resolved_tags.includes(source)) return null;
    const evidence = this.evidence(source);
    if (!evidence) return null;
    const property = V.passage === home ? (this.finance.realEstate.current?.id ?? null) : null;
    state.cooldown_day = Finance.day + this.terms.cooldown_days;
    state.active_threat = { source, evidence, fee: this.fee(evidence), origin: V.passage, read_at: V.passage, property, school: this.president };
    return state.active_threat;
  }

  public get streetFee(): number {
    return Math.ceil(((V.Finance.scandal.active_threat?.fee ?? 0) * this.terms.street_percent) / 100);
  }

  public get receptionFee(): number {
    return this.fee();
  }

  // 记者在门口要价，不占用正在处理的勒索信。
  public reception(response: 'pay' | 'public'): boolean {
    const { reign } = V.Finance.company.ascension;
    if (!reign.photograph) return false;
    if (response === 'pay') {
      if (!this.pay(this.receptionFee)) return false;
    } else {
      this.publish('reception', this.president);
    }
    V.Finance.scandal.cooldown_day = Finance.day + this.terms.cooldown_days;
    reign.photograph = '';
    reign.alert = 0;
    return true;
  }

  private pay(fee: number): boolean {
    if (!this.finance.payCashOrDebit(fee, 'privateNotice')) return false;
    V.Finance.scandal.paid_count++;
    return true;
  }

  public get landry(): boolean {
    return this.finance.eventAvailable && !!V.Finance.scandal.active_threat && V.passage === landry && C.npc.Landry.love >= this.terms.landry_favour;
  }

  public get returnPassage(): string {
    const threat = V.Finance.scandal.active_threat;
    if (threat) {
      if (threat.read_at === home && (!threat.property || this.finance.realEstate.current?.id !== threat.property)) return centre;
      if (threat.read_at === office && !V.Finance.company.office) return centre;
      if (threat.read_at === boardroom && !this.finance.company.working) return centre;
      return threat.read_at;
    }
    return V.Finance.scandal.last?.return_to ?? centre;
  }

  public resolve(response: Response): boolean {
    const state = V.Finance.scandal;
    const threat = state.active_threat;
    if (!threat || !this.finance.eventAvailable) return false;
    const street = response === 'landry';
    if (street ? !this.landry : V.passage !== notice) return false;

    const returns = street ? V.passage : this.returnPassage;
    if (response === 'pay') {
      if (!this.pay(threat.fee)) return false;
    } else if (street) {
      if (!this.finance.payCashOrDebit(this.streetFee, 'privateNotice')) return false;
      this.finance.core.SugarCube.Wikifier.wikifyEval(`<<npcincr Landry love ${-this.terms.landry_favour}>>`);
      this.finance.underworld.changeHeat(this.terms.street_heat);
    } else if (response === 'quinn') {
      if (!this.finance.politics.cover()) return false;
    } else if (response === 'avery') {
      if (!this.finance.underworld.avery) return false;
      this.finance.core.SugarCube.Wikifier.wikifyEval(`<<npcincr Avery love ${-this.finance.underworld.terms.avery_favour}>>`);
    }

    const publicNotice = response === 'public';
    state.active_threat = null;
    state.cooldown_day = Finance.day + this.terms.cooldown_days;
    state.resolved_tags.push(threat.source);
    const market = publicNotice && this.publish(threat.source, threat.school, threat.evidence);
    state.last = { response, day: Finance.day, return_to: returns, market, school: publicNotice && threat.school };
    return true;
  }

  private publish(source: Source | 'reception', school: boolean, evidence?: Evidence): boolean {
    const { company, recognition } = this.finance;
    const state = V.Finance;
    // 记者曝光不算玩家抢先公开，不解锁「抢个头条」。
    if (evidence) state.scandal.resolved_tags.push(`public:${evidence}`);
    recognition.award('good', `public-notice-${source}`, -this.terms.fame_loss, 0);
    if (school && C.npc.Leighton?.init === 1 && C.npc.Leighton.state === 'active') {
      this.finance.core.SugarCube.Wikifier.wikifyEval(`<<npcincr Leighton love ${-this.terms.school_trust_loss}>>`);
    }
    const symbol = company.board.security?.symbol ?? (company.shareholders.director || company.shareholders.controller ? 'AVY' : undefined);
    if (!symbol) return false;
    const market = state.market;
    const moves = (market.pending_farm_moves ??= {});
    moves[symbol] = (moves[symbol] ?? 0) - this.terms.market_loss;
    CompanyEvents.record(market, symbol, 'public_notice', -this.terms.market_loss).applied_day = null;
    return true;
  }
}
