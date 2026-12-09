import terms from '../../assets/finance/pressure.json';
import Finance from '../Finance';
import CompanyEvents from './Market/CompanyEvents';

type Source = 'letter' | 'old_guard' | 'shareholder';
type Evidence = 'exhibitionism' | 'sex' | 'prostitution' | 'casino' | 'freight' | 'heist' | 'vow' | 'transformation';
type Response = 'pay' | 'landry' | 'mickey' | 'quinn' | 'avery' | 'public';

const notice = 'Deadwood Reblooms Private Notice';
const centre = 'Deadwood Reblooms Financial Centre';
const office = 'Deadwood Reblooms Company Office';
const boardroom = 'Deadwood Reblooms Company Boardroom';
const home = 'Deadwood Reblooms Property Home';
const school = "Head's Office";
const alley = 'Industrial Alleyways';
const landry = 'Pub Landry';
const mickey = 'Deadwood Reblooms Street Mickey';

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

  public get state(): ScandalState {
    return this.finance.state.scandal;
  }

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
        if (company.state.office) return 'letter';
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
    const { core, underworld } = this.finance;
    const heist = core.get('StreetLife')?.heist.state;
    const casino = core.get('LifeSimulation')?.casino.state;
    const vow = core.get('Romance')?.robin.temple.secret.state;
    const { fame } = V;
    const publicBody = (fame?.exhibitionism ?? 0) >= this.terms.public_fame;
    const wings = V.transformationParts?.raven?.wings;
    const evidence: [Evidence, boolean][] = [
      ['freight', underworld.state.heat >= underworld.terms.raid_heat],
      ['heist', heist?.identified === true || heist?.campaign?.aftermath.leads.includes('public_record') === true],
      ['casino', (casino?.cheating_caught ?? 0) > 0],
      ['vow', vow?.rite_done === true && (vow.followup === 'records' || vow.followup === 'complete')],
      ['transformation', publicBody && !!core.get('MoreTransformations') && (V.maplebirch?.transformation?.raven?.level ?? 0) >= 6 && typeof wings === 'string' && window.isPartEnabled(wings)],
      ['exhibitionism', publicBody],
      ['sex', (fame?.sex ?? 0) >= this.terms.public_fame],
      ['prostitution', (fame?.prostitution ?? 0) >= this.terms.public_fame]
    ];
    return evidence.find(([key, exposed]) => exposed && (source !== 'old_guard' || ['freight', 'heist', 'casino'].includes(key)) && !this.state.resolved_tags.includes(`public:${key}`))?.[0];
  }

  private get fee(): number {
    const { state, realEstate, industry, company } = this.finance;
    const shares = Object.entries(state.brokerage.holdings).reduce((value, [symbol, count]) => value + count * (state.market.prices[symbol] ?? 0), 0);
    const founder = company.board.listed ? company.board.shares.founder * (state.market.prices[company.board.terms.symbol] ?? 0) : 0;
    const property = realEstate.properties.reduce((value, item) => value + (realEstate.owns(item.id) ? item.price : 0), 0);
    const factories = industry.owned.reduce((value, item) => value + item.purchase_price, 0);
    const debts = state.bank.loan_debt + state.bank.credit_debt + state.collection.amount + (realEstate.mortgage.current?.outstanding ?? 0);
    const assets = Finance.cashOnHand + state.bank.balance + state.brokerage.cash + shares + founder + property + factories - debts;
    const base = Math.max(this.terms.minimum_fee, Math.floor((assets * this.terms.asset_percent) / 100));
    return Math.min(this.terms.maximum_fee, Math.floor((base * (100 + this.state.paid_count * this.terms.repeat_percent)) / 100));
  }

  public offer(): Threat | null {
    if (!this.finance.eventAvailable) return null;
    const state = this.state;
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
    state.active_threat = { source, evidence, fee: this.fee, origin: V.passage, read_at: V.passage, property, school: this.president };
    return state.active_threat;
  }

  public get streetFee(): number {
    const base = Math.ceil(((this.state.active_threat?.fee ?? 0) * this.terms.street_percent) / 100);
    const wren = this.finance.core.get('Romance')?.wren;
    if (wren?.trusts(180)) return Math.ceil(base * 0.5);
    if (wren?.trusts(100)) return Math.ceil(base * 0.7);
    return base;
  }

  public get streetContact(): 'landry' | 'mickey' | null {
    if (!this.finance.eventAvailable || !this.state.active_threat) return null;
    const heist = this.finance.core.get('StreetLife')?.heist;
    if (V.passage === landry && heist?.atLandry && heist.contacts.landryTier > 0 && C.npc.Landry.love >= this.terms.landry_favour) return 'landry';
    if (V.passage === mickey && heist?.mickeyAvailable && C.npc.Landry.love >= this.terms.landry_favour) return 'mickey';
    return null;
  }

  public get returnPassage(): string {
    const threat = this.state.active_threat;
    if (threat) {
      if (threat.read_at === home && (!threat.property || this.finance.realEstate.current?.id !== threat.property)) return centre;
      if (threat.read_at === office && !this.finance.company.state.office) return centre;
      if (threat.read_at === boardroom && !this.finance.company.working) return centre;
      return threat.read_at;
    }
    return this.state.last?.return_to ?? centre;
  }

  public resolve(response: Response): boolean {
    const state = this.state;
    const threat = state.active_threat;
    if (!threat || !this.finance.eventAvailable) return false;
    const street = response === 'landry' || response === 'mickey';
    if (street ? this.streetContact !== response : V.passage !== notice) return false;

    const returns = street ? V.passage : this.returnPassage;
    if (response === 'pay') {
      if (!this.finance.payCashOrDebit(threat.fee, 'deadwoodPrivateNotice')) return false;
      state.paid_count++;
    } else if (street) {
      if (!this.finance.payCashOrDebit(this.streetFee, 'deadwoodPrivateNotice')) return false;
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
    const market = publicNotice && this.publish(threat);
    state.last = { response, day: Finance.day, return_to: returns, market, school: publicNotice && threat.school };
    return true;
  }

  private publish(threat: Threat): boolean {
    const { company, recognition, state } = this.finance;
    this.state.resolved_tags.push(`public:${threat.evidence}`);
    recognition.award('good', `public-notice-${threat.source}`, -this.terms.fame_loss, 0);
    if (threat.school && C.npc.Leighton?.init === 1 && C.npc.Leighton.state === 'active') {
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
