import { earn } from '../../Achievements';
import type Company from '../Company';
import Industry, { type FactoryState, type Order, type Product } from '../../Industry/Industry';

type Stage = 'production' | 'invoice' | 'paid' | 'cancelled' | 'unpaid';
interface Leg {
  site: number;
  id: number;
  product: Product;
  stage: Stage;
  amount: number;
}

export interface Programme {
  id: string;
  signed_day: number;
  deadline: number;
  legs: Leg[];
}

interface Quote {
  factory: FactoryState;
  order: Order;
}

export default class Orders {
  public constructor(private readonly company: Company) {}

  public get active(): boolean {
    return this.company.state.operations.programme?.legs.some(leg => leg.stage === 'production' || leg.stage === 'invoice') ?? false;
  }

  public get plans() {
    return this.company.operations.available && !this.company.operations.state.reservation ? this.quotes(Math.floor(Time.days)) : [];
  }

  private quotes(day: number, start = day + 1) {
    const { finance, terms, staff } = this.company;
    const current = this.company.state.operations.programme;
    if (!this.company.executive || !staff.accountant || !staff.sales || this.active || (current && day < current.signed_day + terms.supply_programme.interval)) return [];
    const factories = finance.industry.owned;
    return terms.supply_programme.projects.flatMap(project => {
      const deadline = day + terms.supply_programme.delivery_days;
      const sites = finance.industry.terms.sites;
      const jobs = sites.flatMap((site): Quote[] => {
        const id = site.programme_line as Product;
        const product = finance.industry.terms.products.find(item => item.id === id);
        const factory = factories.find(factory => factory.site === site.id);
        const batches = project.batches[id];
        if (!product || !batches || !factory || !factory.lines.includes(id) || factory.ready_day > day || factory.issue || !factory.manager || !Industry.capacity(factory)) return [];
        const order: Order = {
          id: factory.next_id,
          product: id,
          customer: project.customer,
          batches,
          materials: product.materials * batches,
          total: product.price * batches,
          deadline,
          outcome: 'paid',
          progress: 0
        };
        const estimate = finance.industry.estimate(order, factory, start);
        if (!estimate || estimate.profit <= 0 || factory.cash < order.materials + finance.industry.reserve(factory, estimate.days)) return [];
        return [{ factory, order }];
      });
      const busy = jobs.some(({ factory }) => factory.order || factory.laboratory.job);
      const margin = jobs.reduce((sum, { order }) => sum + order.total - order.materials, 0);
      const { factory_week, office_week } = this.company.operations.ledger;
      const days = Math.floor((70 * margin) / (factory_week + office_week)) / 10;
      return jobs.length === sites.length ? [{ id: project.id, customer: project.customer, deadline, jobs, busy, margin, days }] : [];
    });
  }

  public assign(id: string, deadline: number): boolean {
    const plan = this.plans.find(item => item.id === id);
    if (!plan || plan.deadline !== deadline) return false;
    if (plan.busy) {
      this.company.operations.state.reservation = id;
      return true;
    }
    return this.place(plan);
  }

  public startReserved(day: number): void {
    const { operations } = this.company;
    const plan = this.quotes(day, day).find(p => p.id === operations.state.reservation);
    if (plan?.busy) return;
    operations.state.reservation = null;
    if (plan) this.place(plan);
    else this.company.state.result = 'operations-unavailable';
  }

  private place(plan: { id: string; deadline: number; jobs: Quote[] }): boolean {
    const industry = this.company.finance.industry;
    this.company.state.operations.programme = {
      id: plan.id,
      signed_day: plan.deadline - this.company.terms.supply_programme.delivery_days,
      deadline: plan.deadline,
      legs: plan.jobs.map(({ factory, order }) => ({ site: factory.site, id: order.id, product: order.product, stage: 'production', amount: order.total }))
    };
    for (const { factory, order } of plan.jobs) {
      factory.next_id++;
      industry.accept(factory, order);
    }
    return true;
  }

  public record(factory: FactoryState, order: Order, stage: Exclude<Stage, 'production'>): void {
    const programme = this.company.state.operations.programme;
    const leg = programme?.legs.find(item => item.site === factory.site);
    if (!programme || leg?.id !== order.id || leg.stage !== (stage === 'invoice' || stage === 'cancelled' ? 'production' : 'invoice')) return;
    leg.stage = stage;
    leg.amount = stage === 'invoice' || stage === 'paid' ? order.total : 0;
    if (stage === 'paid' && programme.legs.every(item => item.stage === 'paid')) earn(this.company.finance.core, 'Deadwood Reblooms Open for Business');
  }

  public leg(site: number): Leg | undefined {
    return this.company.state.operations.programme?.legs.find(leg => leg.site === site);
  }

  public uses(site: number): boolean {
    const leg = this.leg(site);
    return leg?.stage === 'production' || leg?.stage === 'invoice';
  }
}
