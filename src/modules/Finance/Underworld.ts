import terms from '../../assets/finance/pressure.json';
import Finance from '../Finance';
import Random from '../DeadwoodReblooms/Random';
import Industry from './Industry/Industry';

type Freight = keyof typeof terms.underworld.jobs;
type Response = 'ledger' | 'mickey' | 'avery' | 'quinn' | 'fine';
const pub = 'Deadwood Reblooms Underworld';
const inspection = 'Deadwood Reblooms Factory Inspection';

export interface UnderworldState {
  heat: number;
  cash: number;
  active_job: { site: number; kind: Freight; due: number } | null;
  last_night: number;
  last_job: { site: number; pay: number; day: number } | null;
  jobs_done: number;
  laundered_total: number;
  raid_checked_day: number;
  raid_cooldown_day: number;
  raid: { site: number; from: string } | null;
  last_raid: { response: Response; day: number; from: string } | null;
  stopped_until: Record<number, number>;
}

export default class Underworld {
  public readonly terms = terms.underworld;

  public constructor(private readonly finance: Finance) {}

  public get state(): UnderworldState {
    return this.finance.state.underworld;
  }

  private get night(): number {
    return Finance.day - Number(Time.hour < 4);
  }

  public get contacts(): boolean {
    const street = this.finance.core.get('StreetLife');
    return !!street && V.smuggler_pub_known === 1 && (street.reputation >= 20 || street.heist.contacts.wrenTier > 0 || street.heist.contacts.landryTier > 0);
  }

  public get atPub(): boolean {
    const street = this.finance.core.get('StreetLife');
    return this.finance.eventAvailable && !!street?.smugglerPub.present && (Time.hour >= 22 || Time.hour < 4);
  }

  public get sites() {
    if (!this.atPub || !this.contacts || this.state.active_job || this.state.raid || this.night <= this.state.last_night) return [];
    return this.finance.industry.owned.filter(site => Finance.day >= site.ready_day && site.lines.length > Number(!!site.order || !!site.laboratory.job) && Industry.capacity(site) > 0);
  }

  public accept(site: number, kind: Freight): boolean {
    if (V.passage !== pub || !Object.hasOwn(this.terms.jobs, kind) || !this.sites.some(factory => factory.site === site)) return false;
    const now = Time.date;
    const dawn = new DateTime(now.year, now.month, now.day, 6);
    this.state.last_night = this.night;
    this.state.active_job = { site, kind, due: (Time.hour >= 22 ? dawn.addDays(1) : dawn).timeStamp };
    const help = this.finance.core.get('Romance')?.wren.trusts(100) ? 2 : 0;
    this.changeHeat(Math.max(1, this.terms.jobs[kind].heat - help));
    return true;
  }

  public cool(): void {
    this.changeHeat(-this.terms.daily_cooling);
  }

  public changeHeat(amount: number): void {
    this.state.heat = Math.clamp(this.state.heat + amount, 0, 100);
  }

  public settle(): void {
    const job = this.state.active_job;
    if (!job || Time.date.timeStamp < job.due) return;
    this.state.active_job = null;
    const factory = this.finance.state.industry.factories[job.site];
    const pay = factory?.owned ? this.terms.jobs[job.kind].pay : 0;
    const secondsPerDay = TimeConstants.secondsPerDay;
    const day = Math.floor(job.due / secondsPerDay) - Math.floor(Time.startDate.timeStamp / secondsPerDay);
    this.state.last_job = { site: job.site, pay, day };
    if (!pay) return;
    this.state.cash += pay;
    this.state.jobs_done++;
    window.statChange.money(pay, 'deadwoodNightFreight', { recordOnly: true });
  }

  public get canHold(): boolean {
    return this.finance.eventAvailable && this.contacts && this.finance.industry.owned.length > 0 && (this.finance.company.state.office || this.finance.company.executive);
  }

  public hold(amount: number): boolean {
    if (!this.canHold || !Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(this.state.cash + amount)) return false;
    this.state.cash += amount;
    return true;
  }

  public collect(): boolean {
    if (!this.atPub || V.passage !== pub || this.state.cash <= 0) return false;
    V.money = Finance.cashOnHand + this.state.cash;
    this.state.cash = 0;
    return true;
  }

  public get canAccount(): boolean {
    const { company } = this.finance;
    return (
      this.finance.eventAvailable &&
      !this.state.raid &&
      company.open &&
      (company.state.office || company.executive) &&
      ['Deadwood Reblooms Company Office', 'Deadwood Reblooms Company Operations'].includes(V.passage)
    );
  }

  public account(pounds: number): boolean {
    const amount = Finance.toPennies(pounds);
    if (!this.canAccount || !amount || amount > Math.min(this.state.cash, this.terms.accounting_cap)) return false;
    const net = Math.floor((amount * (100 - this.terms.accounting_fee_percent)) / 100);
    if (net <= 0) return false;
    this.state.cash -= amount;
    this.state.laundered_total += net;
    this.finance.company.operations.state.cash += net;
    this.changeHeat(this.terms.accounting_heat);
    return true;
  }

  public inspect(site: number | undefined): void {
    const state = this.state;
    const today = Finance.day;
    if (!this.finance.eventAvailable || !Time.betweenHours(8, 18) || state.raid || today < state.raid_cooldown_day || today === state.raid_checked_day || state.heat < this.terms.raid_heat) return;
    const factory = site === undefined ? this.finance.industry.owned[0] : this.finance.state.industry.factories[site];
    if (!factory?.owned) return;
    state.raid_checked_day = today;
    if (Random.current.roll(1, 100) > state.heat - 30) return;
    state.raid = { site: factory.site, from: V.passage };
    state.raid_cooldown_day = today + this.terms.raid_cooldown;
  }

  public get avery(): boolean {
    const shares = this.finance.company.shareholders;
    return (
      (shares.director || shares.controller) &&
      C.npc.Avery?.init === 1 &&
      C.npc.Avery.state === 'active' &&
      !V.avery_injury &&
      !['fallen', 'kicked'].includes(V.avery_fate) &&
      C.npc.Avery.love >= this.terms.avery_favour
    );
  }

  public resolve(response: Response): boolean {
    const raid = this.state.raid;
    if (!raid || !this.finance.eventAvailable) return false;
    const mickey = V.passage === 'Deadwood Reblooms Street Mickey' && this.finance.core.get('StreetLife')?.heist.mickeyAvailable;
    if (response === 'mickey' ? !mickey : V.passage !== inspection) return false;
    if (response === 'ledger') {
      const skill = Math.max(window.currentSkillValue('maths'), window.currentSkillValue('skulduggery'));
      if (skill < this.terms.ledger_skill) return false;
      const end = Time.date.timeStamp + 45 * 60;
      this.wiki('<<pass 45>>');
      if (!this.finance.eventAvailable || V.passage !== inspection || this.state.raid !== raid || Time.date.timeStamp < end) return false;
      if (Random.current.roll(0, 999) >= skill) response = 'fine';
    }
    if (response === 'mickey' && !this.finance.payCashOrDebit(this.terms.mickey_fee, 'deadwoodInspection')) return false;
    if (response === 'quinn' && !this.finance.politics.cover()) return false;
    if (response === 'avery') {
      if (!this.avery) return false;
      this.wiki(`<<npcincr Avery love ${-this.terms.avery_favour}>>`);
    }
    if (response === 'fine') {
      if (!this.finance.payCashOrDebit(this.terms.fine, 'deadwoodInspection')) this.finance.collection.add(this.terms.fine, 'inspection', Finance.day);
      this.state.stopped_until[raid.site] = Finance.day + this.terms.stop_days;
      this.finance.recognition.award('business', 'factory-inspection', -80, 0);
      this.state.heat = 0;
    } else this.changeHeat(-40);
    this.state.last_raid = { response, day: Finance.day, from: raid.from };
    this.state.raid = null;
    return true;
  }

  private wiki(source: string): void {
    this.finance.core.SugarCube.Wikifier.wikifyEval(source);
  }
}
