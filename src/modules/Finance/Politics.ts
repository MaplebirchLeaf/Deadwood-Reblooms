import terms from '../../assets/finance/pressure.json';
import Finance from '../Finance';
import Remy from '../Romance/Remy';
import Industry from './Industry/Industry';

type RuralChoice = 'alex' | 'remy' | 'settlement';
type RuralCustomer = 'ALF' | 'RMY';
const townOffice = 'Deadwood Reblooms Quinn Office';
const ruralTalk = 'Deadwood Reblooms Rural Supply';

export interface PoliticsState {
  quinn_stage: 'idle' | 'contribution' | 'request' | 'closed';
  quinn_origin: string | null;
  quinn_next_day: number;
  quinn_favours: number;
  quinn_leverage: 'none' | 'held' | 'used';
  quinn_hostile: boolean;
  rural_clash_state: {
    origin: string | null;
    resolution: RuralChoice | null;
    until: number;
    bond: number;
    cut_off: RuralCustomer | null;
  };
}

export default class Politics {
  public readonly terms = terms.politics;

  public constructor(private readonly finance: Finance) {}

  public get state(): PoliticsState {
    return this.finance.state.politics;
  }

  private get prominent(): boolean {
    const { company, realEstate } = this.finance;
    return company.executive || company.shareholders.controller || (realEstate.canVisit('lakeside') && (realEstate.state.management.lakeside?.rest_day ?? -1) >= 0);
  }

  public get civicOpen(): boolean {
    return !this.state.quinn_hostile || Time.hour >= 11;
  }

  public get quinnOpen(): boolean {
    return this.finance.eventAvailable && this.finance.open && ['', 'active'].includes(C.npc.Quinn?.state);
  }

  public get summons(): boolean {
    return this.quinnOpen && this.prominent && this.state.quinn_stage !== 'closed' && Finance.day >= this.state.quinn_next_day;
  }

  public meet(): boolean {
    if (!this.summons || !['Town Hall Wait', 'High Street'].includes(V.passage)) return false;
    this.state.quinn_origin = V.passage;
    if (this.state.quinn_stage === 'idle') this.state.quinn_stage = 'contribution';
    return true;
  }

  public get negotiates(): boolean {
    return Math.max(window.currentSkillValue('maths'), window.currentSkillValue('english')) >= this.terms.negotiation_skill;
  }

  public contribute(choice: 'pay' | 'negotiate' | 'refuse'): boolean {
    if (V.passage !== townOffice || !this.summons || this.state.quinn_stage !== 'contribution') return false;
    if (choice === 'refuse') {
      this.state.quinn_hostile = true;
      this.state.quinn_stage = 'closed';
      this.changeLove('Quinn', -12);
      return true;
    }
    if (choice === 'negotiate' && !this.negotiates) return false;
    const amount = choice === 'negotiate' ? this.terms.negotiated_contribution : this.terms.contribution;
    if (!this.finance.payCashOrDebit(amount, 'deadwoodCivicContribution')) return false;
    this.state.quinn_stage = 'request';
    this.state.quinn_next_day = Finance.day + 1;
    this.state.quinn_favours++;
    this.changeLove('Quinn', 6);
    return true;
  }

  public answer(keepCopy: boolean): boolean {
    if (V.passage !== townOffice || !this.summons || this.state.quinn_stage !== 'request') return false;
    this.state.quinn_stage = 'closed';
    if (keepCopy) this.state.quinn_leverage = 'held';
    else {
      this.state.quinn_favours++;
      this.changeLove('Quinn', 10);
    }
    return true;
  }

  public get canCover(): boolean {
    return this.finance.eventAvailable && C.npc.Quinn?.state === 'active' && (this.state.quinn_favours > 0 || this.state.quinn_leverage === 'held');
  }

  public cover(): boolean {
    if (!this.canCover) return false;
    if (this.state.quinn_leverage === 'held') {
      this.state.quinn_leverage = 'used';
      this.changeLove('Quinn', -12);
    } else this.state.quinn_favours--;
    return true;
  }

  public deferCollection(): boolean {
    const debt = this.finance.state.collection;
    if (V.passage !== 'Deadwood Reblooms Financial Debt' || !debt.amount || !this.cover()) return false;
    debt.due_day = Math.max(Finance.day, debt.due_day) + this.terms.collection_days;
    this.finance.collection.evade();
    return true;
  }

  public get ruralReady(): boolean {
    const { core, industry, realEstate } = this.finance;
    const farm = core.get('Countryside')?.orchard;
    const remy = core.get('Romance')?.remy;
    return (
      this.finance.eventAvailable &&
      !!farm?.partnership.state.agreed &&
      !farm.farmInterrupted &&
      V.farm_stage >= 12 &&
      C.npc.Alex?.state === 'active' &&
      !!industry.owned.length &&
      (realEstate.owns('sluice') || remy?.stage === 'partner' || remy?.stage === 'close')
    );
  }

  public beginRural(): boolean {
    if (!this.ruralReady || this.state.rural_clash_state.resolution || (V.passage !== 'Farm Cottage' && !this.remyAtSchool)) return false;
    this.state.rural_clash_state.origin = V.passage;
    return true;
  }

  public get remyAtSchool(): boolean {
    return V.passage === 'Riding School' && this.finance.eventAvailable && Remy.atSchool;
  }

  public get canMediate(): boolean {
    const { company, realEstate, industry } = this.finance;
    return (company.executive || company.shareholders.controller) && realEstate.canVisit('sluice') && industry.owned.length >= 3 && this.negotiates;
  }

  public get detour() {
    return this.finance.industry.owned.find(site => Finance.day >= site.ready_day && Industry.capacity(site) > 0 && site.cash >= this.terms.rural.detour_cost);
  }

  public settleRural(choice: RuralChoice): boolean {
    const record = this.state.rural_clash_state;
    const terms = this.terms.rural;
    if (V.passage !== ruralTalk || !record.origin || record.resolution || !this.ruralReady) return false;
    if (choice === 'alex') {
      const site = this.detour;
      if (!site) return false;
      site.cash -= terms.detour_cost;
      site.spent += terms.detour_cost;
    } else if (choice === 'settlement') {
      if (!this.canMediate || !this.finance.payCashOrDebit(terms.bond, 'deadwoodRuralBond')) return false;
      record.bond = terms.bond;
    } else this.finance.industry.owned[0].cash += terms.remy_advance;
    record.resolution = choice;
    record.until = Finance.day + terms.days;
    this.changeLove('Alex', choice === 'alex' ? 16 : choice === 'remy' ? -16 : -4);
    this.changeLove('Remy', choice === 'remy' ? 12 : choice === 'alex' ? -14 : -4);
    return true;
  }

  public get farmReserve(): number {
    const record = this.state.rural_clash_state;
    return record.resolution === 'remy' && Finance.day <= record.until ? this.terms.rural.dividend_reserve : 0;
  }

  public supplyAllowed(customer: string, day = Finance.day): boolean {
    const record = this.state.rural_clash_state;
    if (record.resolution !== 'settlement' || (customer !== 'ALF' && customer !== 'RMY')) return true;
    return record.cut_off !== customer && day % 2 === Number(customer === 'RMY');
  }

  public ruralDefault(customer: string): void {
    const record = this.state.rural_clash_state;
    if (record.resolution === 'settlement' && !record.cut_off && (customer === 'ALF' || customer === 'RMY')) record.cut_off = customer;
  }

  public advance(day: number): void {
    const record = this.state.rural_clash_state;
    if (!record.bond || day < record.until) return;
    const bond = record.bond;
    record.bond = 0;
    if (this.finance.state.bank.opened) this.finance.creditBankPennies(bond);
    else this.finance.core.SugarCube.Wikifier.wikifyEval(`<<money ${bond} 'deadwoodRuralBond'>>`);
  }

  private changeLove(npc: 'Quinn' | 'Alex' | 'Remy', amount: number): void {
    this.finance.core.SugarCube.Wikifier.wikifyEval(`<<npcincr ${npc} love ${amount}>>`);
  }
}
