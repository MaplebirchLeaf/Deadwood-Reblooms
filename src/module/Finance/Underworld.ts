import { pressure as terms } from '@/module/Finance/Rules';
import Finance from '../Finance';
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
  raid_checked_day: number;
  raid_cooldown_day: number;
  raid: { site: number; from: string } | null;
  last_raid: { response: Response; day: number; from: string } | null;
  stopped_until: Record<number, number>;
}

export default class Underworld {
  public readonly terms = terms.underworld;

  public constructor(private readonly finance: Finance) {}

  private get night(): number {
    return Finance.day - Number(Time.hour < 4);
  }

  public get evasion(): number {
    return Math.max(window.currentSkillValue('maths'), window.currentSkillValue('skulduggery'));
  }

  public get contacts(): boolean {
    return V.smuggler_pub_known === 1 && (C.npc.Wren.love >= 20 || C.npc.Landry.love >= 20);
  }

  public get atPub(): boolean {
    return this.finance.eventAvailable && ['Smuggler Pub', 'Smuggler Pub Wren', pub].includes(V.passage) && (Time.hour >= 22 || Time.hour < 4);
  }

  public get sites() {
    const { underworld } = V.Finance;
    if (!this.atPub || !this.contacts || underworld.active_job || underworld.raid || this.night <= underworld.last_night) return [];
    return this.finance.industry.owned.filter(site => Finance.day >= site.ready_day && site.lines.length > Number(!!site.order || !!site.laboratory.job) && Industry.capacity(site) > 0);
  }

  public accept(site: number, kind: Freight): boolean {
    if (V.passage !== pub || !Object.hasOwn(this.terms.jobs, kind) || !this.sites.some(factory => factory.site === site)) return false;
    const now = Time.date;
    const dawn = new DateTime(now.year, now.month, now.day, 6);
    V.Finance.underworld.last_night = this.night;
    V.Finance.underworld.active_job = { site, kind, due: (Time.hour >= 22 ? dawn.addDays(1) : dawn).timeStamp };
    this.changeHeat(this.terms.jobs[kind].heat);
    return true;
  }

  public cool(): void {
    this.changeHeat(-this.terms.daily_cooling);
  }

  public changeHeat(amount: number): void {
    V.Finance.underworld.heat = Math.clamp(V.Finance.underworld.heat + amount, 0, 100);
  }

  public settle(): void {
    const { underworld } = V.Finance;
    const job = underworld.active_job;
    if (!job || Time.date.timeStamp < job.due) return;
    underworld.active_job = null;
    const factory = V.Finance.industry.factories[job.site];
    const pay = factory?.owned ? this.terms.jobs[job.kind].pay : 0;
    const secondsPerDay = TimeConstants.secondsPerDay;
    const day = Math.floor(job.due / secondsPerDay) - Math.floor(Time.startDate.timeStamp / secondsPerDay);
    underworld.last_job = { site: job.site, pay, day };
    if (!pay) return;
    underworld.cash += pay;
    window.statChange.money(pay, 'deadwoodRebloomsNightFreight', { recordOnly: true });
  }

  public get canHold(): boolean {
    return this.finance.eventAvailable && this.contacts && this.finance.industry.owned.length > 0 && (V.Finance.company.office || this.finance.company.executive);
  }

  public hold(amount: number): boolean {
    if (!this.canHold || !Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(V.Finance.underworld.cash + amount)) return false;
    V.Finance.underworld.cash += amount;
    return true;
  }

  public collect(): boolean {
    const { underworld } = V.Finance;
    if (!this.atPub || V.passage !== pub || underworld.cash <= 0) return false;
    V.money = Finance.cashOnHand + underworld.cash;
    underworld.cash = 0;
    return true;
  }

  public get canAccount(): boolean {
    const { company } = this.finance;
    return (
      this.finance.eventAvailable &&
      !V.Finance.underworld.raid &&
      company.open &&
      (V.Finance.company.office || company.executive) &&
      ['Deadwood Reblooms Company Office', 'Deadwood Reblooms Company Operations'].includes(V.passage)
    );
  }

  public account(pounds: number): boolean {
    const amount = Finance.toPennies(pounds);
    if (!this.canAccount || !amount || amount > Math.min(V.Finance.underworld.cash, this.terms.accounting_cap)) return false;
    const net = Math.floor((amount * (100 - this.terms.accounting_fee_percent)) / 100);
    if (net <= 0) return false;
    V.Finance.underworld.cash -= amount;
    V.Finance.company.operations.cash += net;
    this.changeHeat(this.terms.accounting_heat);
    return true;
  }

  public inspect(site: number | undefined): void {
    const state = V.Finance.underworld;
    const today = Finance.day;
    if (!this.finance.eventAvailable || !Time.betweenHours(8, 18) || state.raid || today < state.raid_cooldown_day || today === state.raid_checked_day || state.heat < this.terms.raid_heat) return;
    const factory = site === undefined ? this.finance.industry.owned[0] : V.Finance.industry.factories[site];
    if (!factory?.owned) return;
    state.raid_checked_day = today;
    if (maplebirch.get('DeadwoodReblooms')!.random.int(1, 100) > state.heat - 30) return;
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
    const { underworld } = V.Finance;
    const raid = underworld.raid;
    if (!raid || !this.finance.eventAvailable) return false;
    if (response === 'mickey' || V.passage !== inspection) return false;
    if (response === 'ledger') {
      const skill = this.evasion;
      if (skill < this.terms.ledger_skill) return false;
      const end = Time.date.timeStamp + 45 * 60;
      this.wiki('<<pass 45>>');
      if (!this.finance.eventAvailable || V.passage !== inspection || underworld.raid !== raid || Time.date.timeStamp < end) return false;
      if (maplebirch.get('DeadwoodReblooms')!.random.int(0, 999) >= skill) response = 'fine';
    }
    if (response === 'quinn' && !this.finance.politics.cover()) return false;
    if (response === 'avery') {
      if (!this.avery) return false;
      this.wiki(`<<npcincr Avery love ${-this.terms.avery_favour}>>`);
    }
    if (response === 'fine') {
      if (!this.finance.payCashOrDebit(this.terms.fine, 'deadwoodRebloomsInspection')) this.finance.collection.add(this.terms.fine, 'inspection', Finance.day);
      underworld.stopped_until[raid.site] = Finance.day + this.terms.stop_days;
      this.finance.recognition.award('business', 'factory-inspection', -80, 0);
      underworld.heat = 0;
    } else this.changeHeat(-40);
    underworld.last_raid = { response, day: Finance.day, from: raid.from };
    underworld.raid = null;
    return true;
  }

  private wiki(source: string): void {
    this.finance.core.SugarCube.Wikifier.wikifyEval(source);
  }
}
