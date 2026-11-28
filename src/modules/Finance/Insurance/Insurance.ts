import terms from '../../../assets/finance/insurance.json';
import type Finance from '../../Finance';
import type { FinanceResult } from '../../Finance';
import Motor, { type MotorState } from './Motor';

export type InsuranceProduct = keyof typeof terms.products;

interface Policy {
  start_day: number;
  end_day: number;
  premium: number;
  excess: number;
  percent: number;
  limit: number;
  paid: number;
  last_claim_day: number | null;
  claimed_invoices?: number[];
}

interface PolicyEntry {
  kind: InsuranceProduct | keyof typeof terms.motor;
  subject: string;
  period: Pick<Policy, 'start_day' | 'end_day' | 'paid'>;
}

export interface InsuranceCover {
  policy: string;
  start_day: number;
  day: number;
  amount: number;
  invoice?: number;
}

export interface InsuranceState {
  policies: Record<string, Policy[]>;
  motor: MotorState;
  motor_vehicle: number | null;
}

type Result = FinanceResult | 'unavailable' | 'covered' | 'known-risk' | 'insufficient-factory';

export default class Insurance {
  public static readonly defaults: InsuranceState = { policies: {}, motor: {}, motor_vehicle: null };
  public readonly terms = terms;
  public readonly motor: Motor;

  public constructor(private readonly finance: Finance) {
    this.motor = new Motor(finance);
  }

  private get today(): number {
    return Math.floor(Time.days);
  }

  public get open(): boolean {
    return Time.weekDay >= 2 && Time.weekDay <= 6 && Time.hour >= 9 && Time.hour < 17;
  }

  private get atDesk(): boolean {
    return this.open && V.passage === 'Deadwood Reblooms Insurance Office' && !V.replayScene && !V.statFreeze && !V.frozenValues;
  }

  private get state(): InsuranceState {
    return V.Finance.insurance;
  }

  /** 报案期内保留待救援或已抵扣的旧保单，方便在续保后核对。 */
  public get summary() {
    const entries: PolicyEntry[] = [];
    const today = this.today;
    const transport = this.finance.core.get('Transport');
    const puncture = transport?.events.puncturePolicy;
    const add = (kind: PolicyEntry['kind'], subject: string, periods: readonly PolicyEntry['period'][]) => {
      for (const period of periods) {
        if (today < period.end_day || period === puncture || (kind === 'roadside' && period.paid > 0)) entries.push({ kind, subject, period });
      }
    };
    for (const [key, periods] of Object.entries(this.state.policies)) {
      const [kind, subject] = key.split(':');
      if (!Object.hasOwn(terms.products, kind)) continue;
      let name: string;
      if (kind === 'medical') name = lanSwitch('You', '本人');
      else if (kind === 'cargo' && subject === 'farm') name = lanSwitch('Alex’s farm', '艾利克斯的农场');
      else if (kind === 'rental') {
        const property = this.finance.realEstate.properties.find(home => home.id === subject);
        if (!property) continue;
        name = lanSwitch(property.name.EN, property.name.CN);
      } else {
        const site = this.finance.industry.terms.sites.find(site => String(site.id) === subject);
        if (!site) continue;
        name = this.finance.core.t(site.name);
      }
      add(kind as InsuranceProduct, name, periods);
    }
    if (transport) {
      for (const vehicle of this.motor.vehicles) {
        if (!this.state.motor[vehicle.id]) continue;
        const subject = transport.label(vehicle, true);
        for (const kind of this.motor.covers) add(kind, subject, this.motor.periods(vehicle, kind));
      }
    }
    const nextDate = ({ period }: PolicyEntry) => (period.start_day > today ? period.start_day : period.end_day);
    entries.sort((a, b) => Number(a.period.end_day <= today) - Number(b.period.end_day <= today) || nextDate(a) - nextDate(b));
    const active = entries.filter(({ period }) => period.start_day <= today && today < period.end_day);
    const upcoming = entries.filter(({ period }) => period.start_day > today);
    const incident = puncture && entries.find(entry => entry.period === puncture);
    return {
      policies: incident ? [incident, ...entries.filter(entry => entry !== incident)] : entries,
      puncture,
      active: active.length,
      upcoming: upcoming.length,
      nextExpiry: active[0]?.period.end_day,
      nextStart: upcoming[0]?.period.start_day
    };
  }

  private stored(product: InsuranceProduct, subject: string): readonly Policy[] {
    return this.state.policies[`${product}:${subject}`] ?? [];
  }

  public periods(product: InsuranceProduct, subject: string): readonly Policy[] {
    return this.stored(product, subject).filter(policy => this.today < policy.end_day + terms.report_days);
  }

  private factory(subject: string) {
    return V.Finance.industry.factories.find(site => String(site.site) === subject);
  }

  private usesFactory(product: InsuranceProduct, subject: string): boolean {
    return product === 'cargo' ? subject !== 'farm' : product === 'machine' || product === 'injury' || product === 'credit';
  }

  public plan(product: InsuranceProduct, subject: string) {
    return product === 'cargo' && subject === 'farm' ? terms.products.cargo.farm : terms.products[product];
  }

  public premium(product: InsuranceProduct, subject: string): number {
    const config = this.plan(product, subject);
    return config.premium || Math.ceil((this.finance.realEstate.rentalRepairCost(subject) * config.premium_rate) / 100);
  }

  public status(product: InsuranceProduct, subject: string): Result {
    const latest = this.periods(product, subject).at(-1);
    if (latest && (this.today < latest.start_day || this.today < latest.end_day - terms.renewal_days)) return 'covered';
    const renewing = latest !== undefined && this.today < latest.end_day;
    if (product === 'cargo' && subject === 'farm') {
      const orchard = this.finance.core.get('Countryside')?.orchard;
      if (!this.finance.core.get('Transport') || !V.Countryside?.orchard || !orchard?.available('farm')) return 'unavailable';
      return !renewing && orchard.freight.cargo?.damaged ? 'known-risk' : 'ok';
    }
    if (product === 'medical') {
      if (subject !== 'player') return 'unavailable';
      return !renewing && this.finance.medical.hasCondition ? 'known-risk' : 'ok';
    }
    if (product === 'rental') {
      const estate = this.finance.realEstate;
      if (!estate.owns(subject) || estate.isFrozen(subject)) return 'unavailable';
      const property = estate.managementFor(subject);
      if (!property.rented || property.auction_day !== null) return 'unavailable';
      return !renewing && property.rental_issue?.type === 'leak' ? 'known-risk' : 'ok';
    }
    const factory = this.factory(subject);
    if (!factory?.owned || this.today < factory.ready_day) return 'unavailable';
    if (renewing || product === 'credit') return 'ok';
    if (factory.rush) return 'known-risk';
    if (product === 'machine' && factory.issue) return 'known-risk';
    if (product === 'injury' && factory.issue?.type === 'injury') return 'known-risk';
    return product === 'cargo' && factory.issue?.type === 'shipment' ? 'known-risk' : 'ok';
  }

  public buy(product: InsuranceProduct, subject: string): Result {
    if (!this.atDesk) return 'unavailable';
    const status = this.status(product, subject);
    if (status !== 'ok') return status;
    const premium = this.premium(product, subject);
    if (this.usesFactory(product, subject)) {
      const factory = this.factory(subject);
      if (!factory?.owned) return 'unavailable';
      if (factory.cash < premium) return 'insufficient-factory';
      factory.cash -= premium;
      factory.spent += premium;
    } else {
      const result = this.finance.payFromBankPennies(premium);
      if (result !== 'ok') return result;
    }
    const periods = this.periods(product, subject);
    const latest = periods.at(-1);
    const start_day = latest && this.today < latest.end_day ? latest.end_day : this.today + terms.waiting_days;
    const { excess, percent, limit } = this.plan(product, subject);
    this.state.policies[`${product}:${subject}`] = [
      ...periods,
      {
        start_day,
        end_day: start_day + terms.term_days,
        premium,
        excess,
        percent,
        limit,
        paid: 0,
        last_claim_day: null
      }
    ];
    return 'ok';
  }

  public cancel(product: InsuranceProduct, subject: string): boolean {
    const periods = this.periods(product, subject);
    const policy = periods.at(-1);
    if (!this.atDesk || !policy || this.today >= policy.start_day) return false;
    if (this.usesFactory(product, subject)) {
      const factory = this.factory(subject);
      if (!factory?.owned) return false;
      factory.cash += policy.premium;
      factory.spent -= policy.premium;
    } else this.finance.creditBankPennies(policy.premium);
    this.state.policies[`${product}:${subject}`] = periods.slice(0, -1);
    return true;
  }

  public close(product: InsuranceProduct, subject: string): void {
    delete this.state.policies[`${product}:${subject}`];
  }

  public record(product: InsuranceProduct, subject: string, full: number, day: number, invoice?: number): InsuranceCover | null {
    if (!Number.isInteger(day) || day > this.today || !Number.isSafeInteger(full)) return null;
    if (product === 'credit' && (invoice === undefined || !Number.isSafeInteger(invoice) || invoice < 1)) return null;
    const policy = this.stored(product, subject).find(period => day >= period.start_day && day < period.end_day);
    if (!policy || full <= policy.excess) return null;
    const cover = { policy: `${product}:${subject}`, start_day: policy.start_day, day, amount: Math.floor(((full - policy.excess) * policy.percent) / 100) };
    return product === 'credit' ? { ...cover, invoice } : cover;
  }

  public benefit(product: InsuranceProduct, subject: string, cover: InsuranceCover | null | undefined, day = this.today): number {
    return this.payout(product, subject, cover, day)?.amount ?? 0;
  }

  public claim(product: InsuranceProduct, subject: string, cover: InsuranceCover | null | undefined, day = this.today): number {
    const payout = this.payout(product, subject, cover, day);
    if (!payout || payout.amount <= 0) return 0;
    const { policy, cover: loss, amount } = payout;
    policy.paid += amount;
    if (product === 'credit' && loss.invoice !== undefined) (policy.claimed_invoices ??= []).push(loss.invoice);
    else policy.last_claim_day = loss.day;
    return amount;
  }

  public medicalCost(full: number, day: number): number {
    return full - this.benefit('medical', 'player', this.record('medical', 'player', full, day));
  }

  public settleMedical(full: number, day: number): void {
    this.claim('medical', 'player', this.record('medical', 'player', full, day));
  }

  private payout(product: InsuranceProduct, subject: string, cover: InsuranceCover | null | undefined, day: number) {
    if (cover?.policy !== `${product}:${subject}` || day < cover.day || day > this.today) return;
    const policy = this.stored(product, subject).find(period => period.start_day === cover.start_day);
    if (!policy || day >= policy.end_day + terms.report_days) return;
    if (product === 'credit') {
      if (cover.invoice === undefined || policy.claimed_invoices?.includes(cover.invoice)) return;
    } else if (policy.last_claim_day !== null && (product === 'medical' || policy.last_claim_day >= cover.day)) return;
    return { policy, cover, amount: Math.max(0, Math.min(cover.amount, policy.limit - policy.paid)) };
  }
}
