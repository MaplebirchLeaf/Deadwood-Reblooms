import { earn } from './Achievements';
import { pressure as terms } from '@/module/Finance/Rules';
import Finance from '../Finance';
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

  private get prominent(): boolean {
    const { company, realEstate } = this.finance;
    return company.executive || company.shareholders.controller || (realEstate.canVisit('lakeside') && (V.Finance.real_estate.management.lakeside?.rest_day ?? -1) >= 0);
  }

  public get civicOpen(): boolean {
    return !V.Finance.politics.quinn_hostile || Time.hour >= 11;
  }

  public get quinnOpen(): boolean {
    return this.finance.eventAvailable && this.finance.open && ['', 'active'].includes(C.npc.Quinn?.state);
  }

  public get summons(): boolean {
    return this.quinnOpen && this.prominent && V.Finance.politics.quinn_stage !== 'closed' && Finance.day >= V.Finance.politics.quinn_next_day;
  }

  public meet(): boolean {
    const { politics } = V.Finance;
    if (!this.summons || !['Town Hall Wait', 'High Street'].includes(V.passage)) return false;
    politics.quinn_origin = V.passage;
    if (politics.quinn_stage === 'idle') politics.quinn_stage = 'contribution';
    return true;
  }

  public get negotiates(): boolean {
    return Math.max(window.currentSkillValue('maths'), window.currentSkillValue('english')) >= this.terms.negotiation_skill;
  }

  public contribute(choice: 'pay' | 'negotiate' | 'refuse'): boolean {
    const { politics } = V.Finance;
    if (V.passage !== townOffice || !this.summons || politics.quinn_stage !== 'contribution') return false;
    if (choice === 'refuse') {
      politics.quinn_hostile = true;
      politics.quinn_stage = 'closed';
      this.changeLove('Quinn', -12);
      return true;
    }
    if (choice === 'negotiate' && !this.negotiates) return false;
    const amount = choice === 'negotiate' ? this.terms.negotiated_contribution : this.terms.contribution;
    if (!this.finance.payCashOrDebit(amount, 'deadwoodRebloomsCivicContribution')) return false;
    politics.quinn_stage = 'request';
    politics.quinn_next_day = Finance.day + 1;
    politics.quinn_favours++;
    this.changeLove('Quinn', 6);
    return true;
  }

  public answer(keepCopy: boolean): boolean {
    const { politics } = V.Finance;
    if (V.passage !== townOffice || !this.summons || politics.quinn_stage !== 'request') return false;
    politics.quinn_stage = 'closed';
    if (keepCopy) politics.quinn_leverage = 'held';
    else {
      politics.quinn_favours++;
      this.changeLove('Quinn', 10);
    }
    return true;
  }

  public get hasPull(): boolean {
    return V.Finance.politics.quinn_favours > 0 || V.Finance.politics.quinn_leverage === 'held';
  }

  public get canCover(): boolean {
    return this.hasPull && this.finance.eventAvailable && C.npc.Quinn?.state === 'active';
  }

  public cover(): boolean {
    const { politics } = V.Finance;
    if (!this.canCover) return false;
    if (politics.quinn_leverage === 'held') {
      politics.quinn_leverage = 'used';
      earn(this.finance.core, 'Deadwood Reblooms Carbon Copy');
      this.changeLove('Quinn', -12);
    } else politics.quinn_favours--;
    return true;
  }

  public deferCollection(): boolean {
    const debt = V.Finance.collection;
    if (V.passage !== 'Deadwood Reblooms Financial Debt' || !debt.amount || !this.cover()) return false;
    debt.due_day = Math.max(Finance.day, debt.due_day) + this.terms.collection_days;
    this.finance.collection.evade();
    return true;
  }

  public get ruralReady(): boolean {
    const { industry, realEstate } = this.finance;
    if (!this.finance.eventAvailable || V.alexFarm.stage < 12 || C.npc.Alex.state !== 'active' || !realEstate.owns('sluice') || !industry.owned.length) return false;
    if (V.passage === 'Riding School') return industry.laboratory.remyAvailable;
    return V.passage === 'Farm Cottage' && !realEstate.rural.farmBusy && Time.betweenHours(6, 21) && ['admin', 'relax'].includes(V.alexFarm.workday.alexTask) && !V.worn.face.type.includes('gag');
  }

  public get canMediate(): boolean {
    const { company, realEstate, industry } = this.finance;
    return (company.executive || company.shareholders.controller) && realEstate.canVisit('sluice') && industry.owned.length >= 3 && this.negotiates;
  }

  public get leverage(): boolean {
    const { clues } = V.Finance.company.ascension;
    return clues.includes('bailey') || clues.includes('freight');
  }

  public get detour() {
    return this.finance.industry.owned.find(site => Finance.day >= site.ready_day && Industry.capacity(site) > 0 && site.cash >= this.terms.rural.detour_cost);
  }

  public settleRural(choice: RuralChoice): boolean {
    const record = V.Finance.politics.rural_clash_state;
    const terms = this.terms.rural;
    if (V.passage !== ruralTalk || !record.origin || record.resolution) return false;
    if (choice === 'alex') {
      const site = this.detour;
      if (!site) return false;
      site.cash -= terms.detour_cost;
      site.spent += terms.detour_cost;
    } else if (choice === 'settlement') {
      if (!this.canMediate) return false;
      if (this.leverage) earn(this.finance.core, 'Deadwood Reblooms Off the Books');
      else {
        if (!this.finance.payCashOrDebit(terms.bond, 'deadwoodRebloomsRuralBond')) return false;
        record.bond = terms.bond;
      }
    } else this.finance.industry.owned[0].cash += terms.remy_advance;
    record.resolution = choice;
    record.until = Finance.day + terms.days;
    this.changeLove('Alex', choice === 'alex' ? 16 : choice === 'remy' ? -16 : -4);
    this.changeLove('Remy', choice === 'remy' ? 12 : choice === 'alex' ? -14 : -4);
    return true;
  }

  public supplyAllowed(customer: string, day = Finance.day): boolean {
    const record = V.Finance.politics.rural_clash_state;
    if (record.resolution !== 'settlement' || (customer !== 'ALF' && customer !== 'RMY')) return true;
    return record.cut_off ? record.cut_off !== customer : day % 2 === Number(customer === 'RMY');
  }

  public ruralDefault(customer: string): void {
    const record = V.Finance.politics.rural_clash_state;
    if (record.resolution === 'settlement' && !record.cut_off && (customer === 'ALF' || customer === 'RMY')) record.cut_off = customer;
  }

  public advance(day: number): void {
    const record = V.Finance.politics.rural_clash_state;
    if (!record.bond || day < record.until) return;
    const bond = record.bond;
    record.bond = 0;
    if (V.Finance.bank.opened) this.finance.creditBankPennies(bond);
    else this.finance.core.SugarCube.Wikifier.wikifyEval(`<<money ${bond} 'deadwoodRebloomsRuralBond'>>`);
  }

  private changeLove(npc: 'Quinn' | 'Alex' | 'Remy', amount: number): void {
    this.finance.core.SugarCube.Wikifier.wikifyEval(`<<npcincr ${npc} love ${amount}>>`);
  }
}
