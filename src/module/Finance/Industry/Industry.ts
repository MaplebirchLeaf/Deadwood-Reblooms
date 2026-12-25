import { earn } from '../Achievements';
import { factory } from '../Defaults';
import { industry as terms, laboratory as laboratoryTerms } from '../Rules';
import Securities from '../Market/Securities';
import Laboratory, { type LaboratoryState, type DistributionState } from './Laboratory';
import type Finance from '../../Finance';

export type Product = 'packaging' | 'crates' | 'metalwork';

export interface Order {
  id: number;
  product: Product;
  customer: string;
  batches: number;
  materials: number;
  total: number;
  deadline: number;
  outcome: 'paid' | 'late' | 'default';
  progress: number;
  contacted?: boolean;
}

export interface FactoryReport {
  day: number;
  event: 'paid' | 'default' | 'late' | 'overdue' | 'cancelled' | 'delivered' | 'refunded' | 'resigned';
  seen: boolean;
  amount: number;
  customer: string;
  insurance_paid?: number;
}

export interface FactoryState {
  site: number;
  owned: 'old' | 'new' | 'lease' | null;
  inspected: boolean;
  purchase_price: number;
  pressure_day: number;
  worry_day: number;
  lunch_day: number;
  ready_day: number;
  last_day: number;
  offer_week: number;
  next_id: number;
  cash: number;
  workers: number;
  lines: Product[];
  line_limit: number;
  rush: boolean;
  morale: number;
  wage_arrears: number;
  unpaid_days: number;
  overhead_arrears: number;
  manager: boolean;
  security: boolean;
  automatic: boolean;
  reserve: number;
  maximum_order: number;
  offers: Order[];
  order: Order | null;
  invoices: { order: Order; pay_day: number; insured_day: number | null }[];
  issue: {
    type: 'machine' | 'injury' | 'shipment' | 'protection' | 'haul';
    cost: number;
    day: number;
    seen: boolean;
    origin?: 'routine' | 'rush' | 'retaliation';
  } | null;
  earned: number;
  spent: number;
  delivered: number;
  supplied?: Record<string, number>;
  paid?: Record<string, number>;
  unpaid_customers?: string[];
  defaults: number;
  laboratory: LaboratoryState;
  report: FactoryReport | null;
  reports?: FactoryReport[];
}

export interface IndustryState {
  worked: boolean;
  selected: number;
  purchase_week: number;
  distribution: DistributionState;
  factories: FactoryState[];
  decision: 'pay' | 'refuse' | 'haul' | 'decline' | 'sell' | 'return' | null;
  result: string | null;
}

export default class Industry {
  public readonly terms = terms;

  public readonly laboratory: Laboratory;

  public constructor(private readonly finance: Finance) {
    this.laboratory = new Laboratory(finance, this);
  }

  public get current(): FactoryState {
    return V.Finance.industry.factories[V.Finance.industry.selected];
  }

  public get owned(): FactoryState[] {
    return V.Finance.industry.factories.filter(factory => factory.owned && factory.owned !== 'lease');
  }

  public get purchasePrice(): { old: number; new: number } {
    const multiplier = terms.sites[V.Finance.industry.selected].multiplier;
    return { old: Math.round(terms.purchase.old * multiplier), new: Math.round(terms.purchase.new * multiplier) };
  }

  public get saleProceeds(): number {
    const state = this.current;
    return (
      (state.owned === 'lease' ? terms.lease.deposit : Math.floor(state.purchase_price * terms.risks.resale)) +
      state.cash -
      state.wage_arrears -
      state.overhead_arrears -
      state.workers * terms.wage * 3 -
      Math.ceil((state.order?.total ?? 0) * terms.risks.cancellation)
    );
  }

  public get available(): boolean {
    return this.finance.testing || (V.id > 0 && V.combat !== 1 && !V.replayScene && !V.statFreeze && !V.possessed && V.exposed <= 0 && V.stress < V.stressmax);
  }

  public get open(): boolean {
    return this.finance.testing || (Time.hour >= 8 && Time.hour < 18);
  }

  public get ready(): boolean {
    return !!this.current.owned && Math.floor(Time.days) >= this.current.ready_day;
  }

  public get dailyCost(): number {
    return Industry.dailyCost(this.current);
  }

  public get dailyCosts(): number[] {
    return V.Finance.industry.factories.map(Industry.dailyCost);
  }

  public get capacity(): number {
    return Industry.capacity(this.current);
  }

  public get reputation(): number {
    return Math.clamp(Math.floor((Number(V.fame?.business) || 0) / 400), 0, 5);
  }

  private static wages(state: FactoryState): number {
    return Math.ceil(state.workers * terms.wage * (state.rush ? 1.5 : 1)) + (state.manager ? terms.manager_wage : 0) + (state.laboratory.technician ? laboratoryTerms.technician_wage : 0);
  }

  private static overhead(state: FactoryState): number {
    return Math.round(terms.overhead * terms.sites[state.site].multiplier) + (state.security ? terms.security_fee : 0);
  }

  public static dailyCost(state: FactoryState): number {
    return Industry.wages(state) + Industry.overhead(state);
  }

  public static capacity(state: FactoryState, day = Math.floor(Time.days)): number {
    const underworld = V.Finance?.underworld;
    // 单产线厂房要共用装卸位。多产线厂房预留一处后仍能处理原来的订单。
    const bayOccupied = underworld?.active_job?.site === state.site && state.lines.length < 2;
    const stopped = (underworld?.stopped_until[state.site] ?? -1) > day;
    return bayOccupied || stopped || state.workers < 2 || state.morale < 20 || state.wage_arrears > 0 || state.overhead_arrears > 0 || (state.issue && state.issue.type !== 'haul')
      ? 0
      : Math.floor(state.workers * (state.rush ? 1.5 : 1));
  }

  public report(state: FactoryState, report: Omit<FactoryReport, 'seen'>): void {
    const pending = (state.reports ??= []);
    if (state.report && !state.report.seen) pending.push(state.report);
    // 只保留待读通知，普通回款不能挤掉同日的坏账或离职。长期未查看时限制积压。
    if (pending.length > 12) {
      const routine = pending.findIndex(item => !['default', 'resigned', 'overdue'].includes(item.event));
      pending.splice(routine < 0 ? 0 : routine, 1);
    }
    state.report = { ...report, seen: false };
  }

  public produce(order: Order, batches: number): void {
    order.progress = Math.min(order.batches, order.progress + batches);
  }

  public static deliveryValue(order: Pick<Order, 'total' | 'deadline'>, day: number): number {
    return Math.round(order.total * Math.clamp(1 - (day - order.deadline) * 0.05, 0.5, 1));
  }

  public estimate(
    order: Pick<Order, 'batches' | 'progress' | 'total' | 'materials' | 'deadline'>,
    state = this.current,
    start = Math.floor(Time.days) + 1
  ): { days: number; cost: number; total: number; profit: number } | null {
    const capacity = Industry.capacity(state);
    if (!capacity) return null;
    let work = Math.ceil((order.batches - order.progress) / capacity);
    let finish = start - 1;
    while (work > 0) {
      finish++;
      if (Securities.tradingDay(finish)) work--;
    }
    const total = Industry.deliveryValue(order, finish);
    // 按约定交货后两天回款估算，不读取尚未发生的拖欠或坏账结果。
    const days = Math.max(1, finish - start + 3);
    const cost = days * Industry.dailyCost(state);
    return { days, cost, total, profit: total - order.materials - cost };
  }

  public acquire(mode: 'old' | 'new' | 'lease', product: Product, second?: Product, corporate = false): boolean {
    const { board, operations } = this.finance.company;
    const plant = this.current;
    const lines = mode === 'new' ? [product, second] : [product];
    if (
      !this.available ||
      !this.open ||
      plant.owned ||
      !['old', 'new', 'lease'].includes(mode) ||
      V.Finance.collection.amount > 0 ||
      new Set(lines).size !== lines.length ||
      lines.some(line => !terms.products.some(item => item.id === line))
    )
      return false;
    const lease = mode === 'lease';
    if (lease && (plant.site !== 0 || board.listed || !V.Finance.industry.worked)) return false;
    const price = mode === 'lease' ? terms.lease.deposit : this.purchasePrice[mode];
    if (corporate ? !operations.spend(price) : this.finance.payFromBankPennies(price) !== 'ok') return false;
    const day = Math.floor(Time.days);
    Object.assign(plant, {
      owned: mode,
      purchase_price: lease ? 0 : price,
      pressure_day: day + terms.risks.cooldown,
      ready_day: day + (mode === 'old' ? terms.purchase.old_days : mode === 'new' ? terms.purchase.new_days : 0),
      last_day: day,
      offer_week: -1,
      lines,
      line_limit: mode === 'new' ? terms.maximum_lines : 1,
      workers: mode === 'new' ? 0 : 3,
      wage_arrears: mode === 'old' ? terms.purchase.old_arrears : 0
    });
    if (lease) this.offers(plant, day);
    return true;
  }

  public fund(pounds: number, withdraw = false): boolean {
    const amount = Math.round(pounds * 100);
    if (!this.available || !this.current.owned || !Number.isSafeInteger(amount) || amount <= 0 || !V.Finance.bank.debit_card) return false;
    if (withdraw) {
      if (this.finance.company.board.listed || this.current.cash - this.finance.bank.loan.restricted(this.current) < amount || !Number.isSafeInteger(V.Finance.bank.balance + amount)) return false;
      this.current.cash -= amount;
      this.finance.creditBankPennies(amount);
    } else {
      if (!Number.isSafeInteger(this.current.cash + amount) || this.finance.payFromBankPennies(amount) !== 'ok') return false;
      this.current.cash += amount;
    }
    return true;
  }

  public reserve(state: FactoryState, days = 1, working = state.reserve): number {
    const contract = V.Finance.company.contract;
    let refund = 0;
    if (contract?.site === state.site) {
      if (contract.stage === 'production') refund = contract.advance;
      else if (contract.stage === 'invoice') refund = Math.max(0, -contract.due);
    }
    const costs = working + Industry.dailyCost(state) * days + state.wage_arrears + state.overhead_arrears + (state.issue?.cost ?? 0);
    return Math.max(costs, this.finance.bank.loan.restricted(state)) + refund;
  }

  public quotes(plant: FactoryState, day = Math.floor(Time.days) + 1) {
    return plant.offers
      .filter(
        order => plant.lines.includes(order.product) && this.finance.politics.supplyAllowed(order.customer, day) && (!plant.maximum_order || order.total <= plant.maximum_order) && order.deadline > day
      )
      .map(order => {
        const estimate = this.estimate(order, plant, day);
        const needed = order.materials + Math.max(estimate?.cost ?? 0, Industry.dailyCost(plant) * 3);
        return { order, estimate, needed };
      });
  }

  public workingFunds(plant: FactoryState): number {
    const daily = Industry.dailyCost(plant);
    const weekly = daily * this.finance.company.board.terms.dividend_reserve_days;
    const batches = terms.reserve_batches * terms.sites[plant.site].multiplier;
    const materials = Math.max(0, ...terms.products.filter(p => plant.lines.includes(p.id as Product)).map(p => p.materials * batches));
    const quotes = this.quotes(plant, Math.floor(Time.days) + 1).filter(q => q.estimate && q.estimate.profit > 0);
    // 常规单可能跨周末或等待其他厂交货。每五个班预留两天，交货后还要等两天回款。
    const shifts = Math.ceil(batches / Math.max(2, plant.workers));
    const days = shifts + 2 * Math.ceil(shifts / 5) + 2;
    const next = Math.max(...quotes.map(q => q.needed), materials + daily * days);
    return this.reserve(plant, 0, Math.max(terms.reserve, plant.reserve) + Math.max(weekly, next));
  }

  public transferable(state: FactoryState): number {
    return Math.max(0, state.cash - this.workingFunds(state));
  }

  public configure(workers: number, rush: boolean, automatic: boolean, reserve: number, maximum: number): boolean {
    const state = this.current;
    if (
      !this.available ||
      !this.open ||
      !this.ready ||
      !Number.isInteger(workers) ||
      workers < 0 ||
      workers > terms.sites[state.site].workers ||
      typeof rush !== 'boolean' ||
      typeof automatic !== 'boolean' ||
      (automatic && !state.manager)
    )
      return false;
    if (![reserve, maximum].every(amount => Number.isSafeInteger(amount) && amount >= 0) || (workers < state.workers && state.wage_arrears > 0)) return false;
    const severance = Math.max(0, state.workers - workers) * terms.wage * 3;
    if (severance > state.cash) return false;
    state.cash -= severance;
    state.spent += severance;
    Object.assign(state, { workers, rush, automatic, reserve, maximum_order: maximum });
    return true;
  }

  public upgrade(product: Product | 'space' | 'manager'): boolean {
    const state = this.current;
    if (!this.available || !this.open || !this.ready || state.wage_arrears > 0 || state.overhead_arrears > 0 || state.issue || state.order || state.laboratory.job) return false;
    const cost = product === 'space' ? terms.expansion_cost : product === 'manager' ? terms.manager_fee : terms.line_cost;
    if (state.cash < cost || (state.owned === 'lease' && product !== 'manager')) return false;
    if (product === 'space') {
      if (state.line_limit >= terms.maximum_lines) return false;
      state.line_limit++;
      state.ready_day = Math.floor(Time.days) + 5;
    } else if (product === 'manager') {
      if (state.manager) return false;
      state.manager = true;
    } else {
      if (!terms.products.some(item => item.id === product) || state.lines.includes(product) || state.lines.length + Number(state.laboratory.installed) >= state.line_limit) return false;
      state.lines.push(product);
      state.ready_day = Math.floor(Time.days) + 2;
    }
    state.cash -= cost;
    state.spent += cost;
    return true;
  }

  public take(id: number): boolean {
    const state = this.current;
    const order = state.offers.find(item => item.id === id);
    if (
      !this.available ||
      !this.open ||
      !this.ready ||
      state.order ||
      V.Finance.company.operations.reservation ||
      state.laboratory.job ||
      !order ||
      !this.finance.politics.supplyAllowed(order.customer) ||
      !state.lines.includes(order.product) ||
      order.deadline <= Math.floor(Time.days) ||
      this.capacity === 0 ||
      state.cash < order.materials
    )
      return false;
    this.accept(state, order);
    return true;
  }

  public accept(state: FactoryState, order: Order): void {
    state.cash -= order.materials;
    state.spent += order.materials;
    state.order = order;
    state.offers = state.offers.filter(item => item.id !== order.id);
  }

  public deliver(): boolean {
    const order = this.current.order;
    if (!this.available || !this.open || !order || order.progress < order.batches) return false;
    this.dispatch(this.current, Math.floor(Time.days));
    return true;
  }

  private dispatch(state: FactoryState, day: number): void {
    const order = state.order!;
    order.total = Industry.deliveryValue(order, day);
    this.finance.company.dispatch(state, order, day);
    const contract = V.Finance.company.contract;
    const companyInvoice = contract?.site === state.site && contract.id === order.id;
    const payDay = companyInvoice ? contract.pay_day : day + (order.outcome === 'late' ? 7 : 2);
    const insured_day = companyInvoice || order.customer === 'AVY' || order.customer === 'RDS' ? null : day;
    state.invoices.push({ order, pay_day: payDay, insured_day });
    this.finance.company.operations.orders.record(state, order, 'invoice');
    state.delivered++;
    if (day <= order.deadline) {
      const supplied = (state.supplied ??= {});
      supplied[order.customer] = (supplied[order.customer] ?? 0) + 1;
    }
    const publicOrder = Object.hasOwn(this.finance.donations.rules.projects, order.customer);
    this.finance.recognition.award('business', publicOrder ? `public-delivery-${order.customer}` : 'factory-delivery', publicOrder ? 15 : 5, publicOrder ? 28 : 7, day);
    this.report(state, { day, event: 'delivered', amount: order.total, customer: order.customer });
    state.order = null;
  }

  public get canAssist(): boolean {
    return this.current.issue?.type === 'machine' && (this.finance.testing || (!window.pcAreArmsBound('both') && window.currentSkillValue('science') >= terms.risks.repair_science));
  }

  public bill(assist = false) {
    const { site, issue } = this.current;
    if (!issue) return;
    const cost = assist ? Math.floor(issue.cost * terms.risks.parts_rate) : issue.cost;
    return this.finance.insurance.quote('factory', String(site), cost, issue.origin === 'routine' ? issue.day : null);
  }

  public resolve(choice: 'arrears' | 'repair' | 'compensate' | 'replace' | 'cancel' | 'pay' | 'refuse' | 'haul' | 'decline', assist = false): boolean {
    const state = this.current;
    if (!this.available || !this.open || !state.owned) return false;
    const issue = state.issue;
    if (choice === 'pay' || choice === 'refuse' || choice === 'haul' || choice === 'decline') {
      if (
        !issue ||
        (issue.type === 'haul' && Math.floor(Time.days) > issue.day + 2) ||
        (issue.type === 'protection' ? !['pay', 'refuse'].includes(choice) : issue.type !== 'haul' || !['haul', 'decline'].includes(choice))
      )
        return false;
      if (choice === 'pay') {
        if (state.cash < issue.cost) return false;
        state.cash -= issue.cost;
        state.spent += issue.cost;
      } else if (choice === 'haul') {
        state.cash += terms.risks.haul_fee;
        state.earned += terms.risks.haul_fee;
      }
      state.issue =
        choice === 'refuse' && maplebirch.get('DeadwoodReblooms')!.random.int(1, 100) <= 40
          ? { type: 'machine', cost: terms.risks.damage, day: Math.floor(Time.days), seen: false, origin: 'retaliation' }
          : null;
      state.pressure_day = Math.floor(Time.days) + terms.risks.cooldown;
      V.Finance.industry.decision = choice;
      return true;
    }
    if (choice === 'cancel') {
      if (!state.order) return false;
      const order = state.order;
      const penalty = Math.ceil(order.total * terms.risks.cancellation);
      const refund = this.finance.company.cancellationRefund;
      if (state.cash < penalty + refund) return false;
      state.cash -= penalty + refund;
      state.spent += penalty;
      this.finance.company.cancel(state, order);
      this.finance.company.operations.orders.record(state, order, 'cancelled');
      this.finance.recognition.award('business', 'factory-cancellation', -3);
      this.report(state, { day: Math.floor(Time.days), event: 'cancelled', amount: order.materials, customer: order.customer });
      state.order = null;
      if (state.issue?.type === 'shipment') state.issue = null;
      return true;
    }
    if (assist && (choice !== 'repair' || !this.canAssist)) return false;
    if (choice !== 'arrears' && (!issue || { machine: 'repair', injury: 'compensate', shipment: 'replace', protection: 'pay', haul: 'haul' }[issue.type] !== choice)) return false;
    const bill = choice === 'arrears' ? undefined : this.bill(assist);
    const cost = bill?.due ?? state.wage_arrears + state.overhead_arrears;
    if (cost <= 0 || state.cash < cost) return false;
    state.cash -= cost;
    if (!bill) {
      this.clearArrears(state);
    } else {
      state.spent += cost;
      const paid = bill.settle();
      if (assist && paid > 0) earn(this.finance.core, 'Deadwood Reblooms Covered');
      if (issue?.type === 'injury') state.morale = Math.clamp(state.morale + 5, 0, 100);
      state.issue = null;
    }
    return true;
  }

  public clearArrears(state: FactoryState): void {
    state.spent += state.wage_arrears + state.overhead_arrears;
    state.wage_arrears = state.overhead_arrears = 0;
    state.unpaid_days = 0;
    state.morale = Math.clamp(state.morale + 8, 0, 100);
  }

  public secure(enabled: boolean): boolean {
    const state = this.current;
    if (!this.available || !this.open || !this.ready || typeof enabled !== 'boolean' || state.security === enabled) return false;
    if (enabled && (state.wage_arrears > 0 || state.overhead_arrears > 0 || state.cash < terms.security_fee)) return false;
    state.security = enabled;
    return true;
  }

  public liquidate(): boolean {
    const state = this.current;
    const { board, operations } = this.finance.company;
    if (
      !this.available ||
      !this.open ||
      !state.owned ||
      V.Finance.underworld.active_job?.site === state.site ||
      V.Finance.underworld.raid?.site === state.site ||
      state.issue ||
      state.laboratory.job ||
      state.laboratory.raw.phial > 0 ||
      state.laboratory.raw.flower > 0 ||
      state.laboratory.batches.length > 0 ||
      state.laboratory.invoices.length > 0 ||
      this.finance.company.contracts.some(contract => contract.site === state.site) ||
      (state.owned === 'lease' && (state.invoices.length > 0 || state.order)) ||
      operations.orders.uses(state.site) ||
      this.finance.bank.loan.restricted(state) > 0 ||
      this.saleProceeds < 0
    )
      return false;
    const leased = state.owned === 'lease';
    const proceeds = this.saleProceeds;
    const balance = board.listed ? V.Finance.company.operations.cash : V.Finance.bank.balance;
    if (!Number.isSafeInteger(balance + proceeds)) return false;
    if (board.listed) board.dividends.start();
    state.spent += state.wage_arrears + state.overhead_arrears + state.workers * terms.wage * 3 + Math.ceil((state.order?.total ?? 0) * terms.risks.cancellation);
    if (board.listed) V.Finance.company.operations.cash += proceeds;
    else this.finance.creditBankPennies(proceeds);
    this.finance.insurance.close('factory', String(state.site));
    Object.assign(state, {
      owned: null,
      paid: {},
      supplied: {},
      unpaid_customers: [],
      unpaid_days: 0,
      offer_week: -1,
      purchase_price: 0,
      cash: 0,
      workers: 0,
      wage_arrears: 0,
      overhead_arrears: 0,
      lines: [],
      line_limit: 1,
      rush: false,
      morale: 60,
      manager: false,
      security: false,
      automatic: false,
      offers: [],
      order: null,
      invoices: [],
      issue: null,
      report: null,
      reports: [],
      laboratory: structuredClone(factory.laboratory)
    });
    V.Finance.industry.decision = leased ? 'return' : 'sell';
    return true;
  }

  public advance(day: number): void {
    if (V.replayScene || V.statFreeze || !Number.isInteger(day) || day > Math.floor(Time.days)) return;
    const factories = V.Finance.industry.factories.filter(plant => plant.owned);
    if (!factories.length) return;
    const first = Math.min(...factories.map(factory => factory.last_day)) + 1;
    for (let current = first; current <= day; current++) {
      for (const state of factories) {
        if (current > state.last_day) this.advanceFactory(state, current);
      }
    }
  }

  private advanceFactory(state: FactoryState, current: number): void {
    state.last_day = current;
    if (state.issue?.type === 'haul' && current > state.issue.day + 2) state.issue = null;
    for (const invoice of state.invoices.filter(item => item.pay_day <= current)) {
      const { order } = invoice;
      if (this.finance.company.settle(state, order, current)) {
        const contract = V.Finance.company.contract;
        // 应退预付不足时逐日重试，不能清掉发票，也不能把退款记为客户回款。
        if (contract?.site === state.site && contract.id === order.id && contract.due < 0) invoice.pay_day = contract.pay_day;
        continue;
      }
      let insurance_paid = 0;
      if (order.outcome === 'default') {
        state.defaults++;
        this.finance.politics.ruralDefault(order.customer);
        const customers = (state.unpaid_customers ??= []);
        if (!customers.includes(order.customer)) customers.push(order.customer);
        insurance_paid = this.finance.insurance.quote('factory', String(state.site), order.total, invoice.insured_day, current).settle();
        state.cash += insurance_paid;
        earn(this.finance.core, 'Deadwood Reblooms Unpaid Invoice');
      } else {
        state.cash += order.total;
        state.earned += order.total;
        const paid = (state.paid ??= {});
        paid[order.customer] = (paid[order.customer] ?? 0) + 1;
        if (Object.hasOwn(this.finance.donations.rules.projects, order.customer)) earn(this.finance.core, 'Deadwood Reblooms Give and Take');
      }
      this.report(state, { day: current, event: order.outcome, amount: order.total, customer: order.customer, ...(insurance_paid > 0 ? { insurance_paid } : {}) });
      this.finance.company.operations.orders.record(state, order, order.outcome === 'default' ? 'unpaid' : 'paid');
    }
    state.invoices = state.invoices.filter(item => item.pay_day > current);
    // 普通订单与加工间的到期货款都先到账，再支付今天的工资与厂房费用。
    this.laboratory.advance(state, current, 0);
    if (state.wage_arrears === 0) state.unpaid_days = 0;
    const wages = Industry.wages(state);
    const paid = Math.min(Math.max(0, state.cash), wages);
    state.cash -= paid;
    state.spent += paid;
    state.wage_arrears += wages - paid;
    state.unpaid_days = state.wage_arrears > 0 ? state.unpaid_days + 1 : 0;
    if (state.unpaid_days >= 14 && (state.workers > 0 || state.manager || state.laboratory.technician)) {
      state.workers = 0;
      state.manager = state.automatic = state.laboratory.technician = false;
      state.laboratory.automatic = null;
      this.report(state, { day: current, event: 'resigned', amount: state.wage_arrears, customer: '' });
    }
    const bills = Industry.overhead(state);
    const overhead = Math.min(Math.max(0, state.cash), bills);
    state.cash -= overhead;
    state.spent += overhead;
    state.overhead_arrears += bills - overhead;
    state.morale = Math.clamp(state.morale + (state.wage_arrears > 0 ? -5 : state.rush ? -2 : 1), 0, 100);
    if (current < state.ready_day) return;
    const week = Math.floor(current / 7);
    if (state.offer_week !== week) {
      this.offers(state, current);
      if (
        !state.issue &&
        state.workers >= 2 &&
        current >= state.pressure_day &&
        maplebirch.get('DeadwoodReblooms')!.random.int(1, 100) <= (state.security && state.overhead_arrears === 0 ? terms.risks.guarded_pressure_chance : terms.risks.pressure_chance)
      ) {
        const type = maplebirch.get('DeadwoodReblooms')!.random.int(0, 1) === 0 ? 'protection' : 'haul';
        state.issue = { type, cost: type === 'protection' ? terms.risks.protection : 0, day: current, seen: false };
        state.pressure_day = current + terms.risks.cooldown;
      }
    }
    const capacity = Securities.tradingDay(current) ? Industry.capacity(state, current) : 0;
    if (V.Finance.company.operations.reservation && !state.order && !state.laboratory.job) return;
    if (this.laboratory.advance(state, current, capacity) || !capacity) return;
    if (state.automatic && state.manager && !state.order) {
      const order = this.quotes(state, current)
        .filter(q => q.estimate && q.estimate.profit > 0 && state.cash >= state.reserve + q.needed)
        .sort((a, b) => b.estimate!.profit / b.estimate!.days - a.estimate!.profit / a.estimate!.days)[0]?.order;
      if (order) this.accept(state, order);
    }
    if (!state.order) return;
    if (state.order.progress >= state.order.batches) {
      if (state.automatic && state.manager) this.dispatch(state, current);
      return;
    }
    if (!state.issue && maplebirch.get('DeadwoodReblooms')!.random.int(1, 100) <= (state.rush ? terms.rush_event_chance : state.owned === 'new' ? terms.new_event_chance : terms.event_chance)) {
      const type = (['machine', 'injury', 'shipment'] as const)[maplebirch.get('DeadwoodReblooms')!.random.int(0, 2)];
      const cost = type === 'machine' ? terms.risks.machine : type === 'injury' ? terms.risks.injury : Math.ceil(state.order.materials * 0.25);
      state.issue = { type, cost, day: current, seen: false, origin: state.rush ? 'rush' : 'routine' };
      return;
    }
    this.produce(state.order, capacity);
    if (state.automatic && state.manager && state.order.progress >= state.order.batches) this.dispatch(state, current);
  }

  public contacts(id: number, site = this.current.site, week = this.current.offer_week): string[] {
    const state = this.current;
    const order = state.offers.find(item => item.id === id);
    const product = terms.products.find(item => item.id === order?.product);
    if (
      !this.available ||
      !this.open ||
      !this.ready ||
      V.nextPassage ||
      V.nextPassageCheck ||
      state.site !== site ||
      state.offer_week !== week ||
      week !== Math.floor(Time.days / 7) ||
      state.order ||
      !order ||
      order.contacted ||
      order.deadline <= Math.floor(Time.days) ||
      !state.lines.includes(order.product) ||
      !product?.customers.includes(order.customer)
    )
      return [];
    return product.customers.filter(
      symbol =>
        symbol !== order.customer &&
        this.finance.politics.supplyAllowed(symbol) &&
        (state.paid?.[symbol] ?? 0) >= 3 &&
        this.finance.market.catalog.some(item => item.symbol === symbol) &&
        symbol !== 'RDS' &&
        (symbol !== 'AVY' || V.avery_fate === 'ascended') &&
        (symbol !== 'OBC' || !(V.chef_state >= 7 && V.chef_state < 9 && Number(V.chef_rework) <= 30))
    );
  }

  public contact(id: number, customer: string, site: number, week: number): boolean {
    if (!this.contacts(id, site, week).includes(customer)) return false;
    const state = this.current;
    const index = state.offers.findIndex(item => item.id === id);
    const previous = state.offers[index];
    const product = terms.products.find(item => item.id === previous.product)!;
    // 只替换本份询价，保留交期，报价和付款风险沿用普通订单，联系不等于签约。
    state.offers[index] = { ...this.quote(state, product, Math.floor(Time.days), customer, id), deadline: previous.deadline, contacted: true };
    return true;
  }

  private quote(state: FactoryState, product: (typeof terms.products)[number], day: number, customer: string, id: number): Order {
    const season = Time.getSeason(new DateTime(Time.startDate).addDays(day));
    const index = ['winter', 'spring', 'summer', 'autumn'].indexOf(season);
    const batches = Math.clamp(
      Math.round((maplebirch.get('DeadwoodReblooms')!.random.int(6, 15) * product.seasons[Math.max(0, index)] * terms.sites[state.site].multiplier) / 100),
      3,
      customer === 'RDS' ? 5 : Math.round(24 * terms.sites[state.site].multiplier)
    );
    const roll = maplebirch.get('DeadwoodReblooms')!.random.int(1, 100);
    const reputation = this.reputation;
    const repeat = Math.min(3, state.paid?.[customer] ?? 0);
    const multiplier =
      (maplebirch.get('DeadwoodReblooms')!.random.int(1, 100) > 94 - reputation
        ? maplebirch.get('DeadwoodReblooms')!.random.int(150, 220)
        : maplebirch.get('DeadwoodReblooms')!.random.int(80, 120) + reputation) +
      repeat * 2;
    return {
      id,
      product: product.id as Product,
      customer,
      batches,
      materials: product.materials * batches,
      total: Math.round((product.price * (state.owned === 'lease' ? 1 - terms.lease.commission : 1) * batches * multiplier) / 100),
      deadline: day + maplebirch.get('DeadwoodReblooms')!.random.int(5, 10),
      outcome: roll <= 8 - reputation - repeat && customer !== 'RDS' ? 'default' : roll <= 25 - reputation - repeat * 2 ? 'late' : 'paid',
      progress: 0
    };
  }

  private offers(state: FactoryState, day: number): void {
    const season = Time.getSeason(new DateTime(Time.startDate).addDays(day));
    const index = ['winter', 'spring', 'summer', 'autumn'].indexOf(season);
    state.offers = terms.products.flatMap(product => {
      const customers = product.customers.filter(symbol => this.finance.market.catalog.some(item => item.symbol === symbol) && symbol !== 'RDS' && (symbol !== 'AVY' || V.avery_fate === 'ascended'));
      if (!customers.length || maplebirch.get('DeadwoodReblooms')!.random.int(1, 100) > product.seasons[Math.max(0, index)]) return [];
      const customer = customers[maplebirch.get('DeadwoodReblooms')!.random.int(0, customers.length - 1)];
      const quote = this.quote(state, product, day, customer, state.next_id++);
      if (state.lines.length !== 1 || state.lines[0] !== product.id || (state.paid?.[customer] ?? 0) < terms.repeat_after) return [quote];
      const repeat = this.quote(state, product, day, customer, state.next_id++);
      const batches = Math.ceil(quote.batches * terms.repeat_rate);
      return [quote, { ...repeat, batches, total: Math.round((repeat.total * batches) / repeat.batches), materials: batches * product.materials }];
    });
    // 四处机构轮流发出日常采购询价，每周只交给一处具备相应生产线的工厂。
    const week = Math.floor(day / 7);
    const fund = (['orphanage', 'temple', 'school', 'hospital'] as const)[((week % 4) + 4) % 4];
    const product = terms.products.find(item => item.id === (fund === 'orphanage' || fund === 'temple' ? 'crates' : 'metalwork'))!;
    const suppliers = this.owned.filter(factory => factory.ready_day <= day && factory.lines.includes(product.id as Product));
    if (
      (V.Finance.industry.purchase_week ?? -1) !== week &&
      this.finance.donations.customers.includes(fund) &&
      suppliers.length &&
      suppliers[((week % suppliers.length) + suppliers.length) % suppliers.length] === state
    ) {
      V.Finance.industry.purchase_week = week;
      const batches = 3;
      state.offers.push({
        id: state.next_id++,
        product: product.id as Product,
        customer: fund,
        batches,
        materials: product.materials * batches,
        total: product.local_price * batches,
        deadline: day + 10,
        outcome: maplebirch.get('DeadwoodReblooms')!.random.int(1, 100) <= (fund === 'orphanage' ? 20 : 8) ? 'late' : 'paid',
        progress: 0
      });
    }
    state.offer_week = Math.floor(day / 7);
  }
}
