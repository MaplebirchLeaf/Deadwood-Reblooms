import { insurance as terms } from '../Rules';
import Finance, { type FinanceResult } from '../../Finance';

type Product = keyof typeof terms.products;
type Result = FinanceResult | 'unavailable' | 'covered' | 'known-risk' | 'insufficient-factory';

interface Policy {
  start_day: number;
  end_day: number;
  paid: number;
}

export interface InsuranceState {
  policies: Record<string, Policy[]>;
}

export default class Insurance {
  public readonly terms = terms;

  public constructor(private readonly finance: Finance) {}

  private get atDesk(): boolean {
    return V.passage === 'Deadwood Reblooms Insurance Office' && this.finance.open && !V.replayScene && !V.statFreeze && !V.frozenValues;
  }

  public get summary() {
    const today = Finance.day;
    const policies = Object.entries(V.Finance.insurance.policies).flatMap(([id, periods]) => {
      const [product, subject] = id.split(':');
      return periods.filter(period => today < period.end_day).map(period => ({ product, subject, ...period }));
    });
    const active = policies.filter(policy => policy.start_day <= today);
    return { policies, active: active.length, upcoming: policies.length - active.length, nextExpiry: active.length ? Math.min(...active.map(policy => policy.end_day)) : undefined };
  }

  public periods(product: Product, subject: string): Policy[] {
    const periods = V.Finance.insurance.policies[`${product}:${subject}`] ?? [];
    return periods.filter(policy => Finance.day < policy.end_day + terms.report_days);
  }

  public premium(product: Product, subject: string): number {
    if (product === 'rental') return Math.ceil((this.finance.realEstate.rental.damage(subject) * terms.products.rental.premium_rate) / 100);
    return terms.products[product].premium;
  }

  public status(product: Product, subject: string): Result {
    const latest = this.periods(product, subject).at(-1);
    const today = Finance.day;
    if (latest && today < latest.end_day - terms.renewal_days) return 'covered';
    const renewing = latest && today < latest.end_day;
    if (product === 'medical') return !renewing && this.finance.medical.hasCondition ? 'known-risk' : 'ok';
    if (product === 'rental') {
      const estate = this.finance.realEstate;
      if (!estate.owns(subject) || estate.config(subject)?.tenure || estate.isFrozen(subject)) return 'unavailable';
      const property = estate.managementFor(subject);
      if (property.auction_day !== null) return 'unavailable';
      return !renewing && property.rental_issue?.type === 'leak' ? 'known-risk' : 'ok';
    }
    const factory = V.Finance.industry.factories[Number(subject)];
    if (!factory?.owned || today < factory.ready_day) return 'unavailable';
    return !renewing && (factory.rush || factory.issue) ? 'known-risk' : 'ok';
  }

  public buy(product: Product, subject: string): Result {
    if (!this.atDesk) return 'unavailable';
    const status = this.status(product, subject);
    if (status !== 'ok') return status;
    const premium = this.premium(product, subject);
    if (product === 'factory') {
      const factory = V.Finance.industry.factories[Number(subject)];
      if (factory.cash < premium) return 'insufficient-factory';
      factory.cash -= premium;
      factory.spent += premium;
    } else {
      const result = this.finance.payFromBankPennies(premium);
      if (result !== 'ok') return result;
    }
    const periods = this.periods(product, subject);
    const latest = periods.at(-1);
    const start_day = latest && Finance.day < latest.end_day ? latest.end_day : Finance.day + terms.waiting_days;
    periods.push({ start_day, end_day: start_day + terms.term_days, paid: 0 });
    V.Finance.insurance.policies[`${product}:${subject}`] = periods;
    return 'ok';
  }

  public cancel(product: Product, subject: string): boolean {
    const periods = this.periods(product, subject);
    const policy = periods.at(-1);
    if (!this.atDesk || !policy || Finance.day >= policy.start_day) return false;
    const premium = this.premium(product, subject);
    if (product === 'factory') {
      const factory = V.Finance.industry.factories[Number(subject)];
      if (!factory.owned) return false;
      factory.cash += premium;
      factory.spent -= premium;
    } else this.finance.creditBankPennies(premium);
    periods.pop();
    if (periods.length) V.Finance.insurance.policies[`${product}:${subject}`] = periods;
    else this.close(product, subject);
    return true;
  }

  public close(product: Product, subject: string): void {
    delete V.Finance.insurance.policies[`${product}:${subject}`];
  }

  // 按出事当天的保单报价。只有付款成功或客户确定赖账时才扣减额度。
  public quote(product: Product, subject: string, cost: number, occurred: number | null, day = Finance.day) {
    const policy =
      occurred === null
        ? undefined
        : V.Finance.insurance.policies[`${product}:${subject}`]?.find(period => period.start_day <= occurred && occurred < period.end_day && day < period.end_day + terms.report_days);
    const { percent, limit } = terms.products[product];
    const covered = policy ? Math.min(Math.floor((cost * percent) / 100), limit - policy.paid) : 0;
    return {
      due: cost - covered,
      settle() {
        if (policy) policy.paid += covered;
        return covered;
      }
    };
  }
}
