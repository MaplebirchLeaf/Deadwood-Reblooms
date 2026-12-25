import { company as terms } from '@/module/Finance/Rules';
import type Finance from '../../Finance';
import Shareholders, { type ShareholdersState } from './Shareholders';
import CompanyStaff, { type CompanyStaffState } from './Staff';
import CompanyAvery, { type CompanyAveryState } from './Avery';
import CompanySuite, { type CompanySuiteState } from './Suite';
import CompanyAscension, { type CompanyAscensionState } from './Ascension';
import Board, { type BoardState } from './Board';
import Securities from '../Market/Securities';
import Operations, { type OperationsState } from './Operations';
import Industry, { type FactoryState, type Order } from '../Industry/Industry';

export interface CompanyState {
  name: string | null;
  office: boolean;
  rent_day: number;
  rent_arrears: number;
  last_day: number;
  completed: number;
  next_order_day: number;
  agreement: boolean;
  board: BoardState;
  operations: OperationsState;
  policy: 'standard' | 'volume' | 'price';
  review_day: number;
  result: string | null;
  staff: CompanyStaffState;
  shareholders: ShareholdersState;
  avery: CompanyAveryState;
  suite: CompanySuiteState;
  ascension: CompanyAscensionState;
  receivables: Contract[];
  weeks: { week: number; net: number }[];
  contract: {
    site: number;
    id: number;
    advance: number;
    due: number;
    pay_day: number;
    credit: boolean;
    stage: 'production' | 'invoice' | 'disputed' | 'waiting';
  } | null;
}

type Contract = NonNullable<CompanyState['contract']>;

export default class Company {
  public readonly terms = terms;
  public readonly shareholders = new Shareholders(this);
  public readonly board = new Board(this);
  public readonly operations = new Operations(this);
  public readonly staff = new CompanyStaff(this);
  public readonly avery: CompanyAvery;
  public readonly suite = new CompanySuite(this);
  public readonly ascension = new CompanyAscension(this);

  public constructor(public readonly finance: Finance) {
    this.avery = new CompanyAvery(this);
  }

  public get available(): boolean {
    return this.finance.testing || (V.id > 0 && this.canAct);
  }

  public get canAct(): boolean {
    return this.finance.testing || (V.combat !== 1 && !V.replayScene && !V.statFreeze && !V.possessed && V.exposed <= 0 && V.stress < V.stressmax && !window.pcAreArmsBound('both'));
  }

  public get open(): boolean {
    return this.finance.open;
  }

  public get dealing(): boolean {
    return this.available && this.open && this.staff.working;
  }

  public get working(): boolean {
    return this.finance.testing || (this.dealing && !V.frozenValues && !V.eventforced && !V.nextPassage && !V.nextPassageCheck);
  }

  public get executive(): boolean {
    return this.board.listed && V.Finance.company.board.appointment_day != null;
  }

  public get factories(): FactoryState[] {
    return this.finance.industry.owned.filter(
      factory =>
        Math.floor(Time.days) >= factory.ready_day &&
        Industry.capacity(factory) > 0 &&
        factory.lines.includes('metalwork') &&
        !factory.order &&
        !factory.laboratory.job &&
        !factory.issue &&
        factory.wage_arrears === 0 &&
        factory.overhead_arrears === 0
    );
  }

  public get share(): number {
    return this.finance.market.portfolio().voting;
  }

  public get eligible(): boolean {
    return this.dealing && V.Finance.company.completed >= terms.partner_contracts && this.factories.length > 0;
  }

  public get partner(): boolean {
    const { company } = V.Finance;
    return company.agreement && company.office && company.rent_arrears === 0 && V.Finance.collection.amount === 0;
  }

  public get meeting(): boolean {
    const avery = C.npc.Avery;
    return (
      this.dealing &&
      ((avery?.init === 1 && avery.state === 'active') || (avery?.init === 0 && avery.state === '' && this.eligible)) &&
      !V.avery_injury &&
      V.avery_mansion?.schedule !== 'away' &&
      !['fallen', 'kicked'].includes(V.avery_fate)
    );
  }

  public get quote() {
    const product = this.finance.industry.terms.products.find(item => item.id === 'metalwork')!;
    const policy = this.partner ? V.Finance.company.policy : 'standard';
    const boardPolicy = V.Finance.company.shareholders.policy;
    const batches = Math.round(
      (policy === 'price' ? terms.guaranteed_batches : terms.batches) *
        (policy === 'volume' ? terms.volume_multiplier : 1) *
        (this.partner && boardPolicy === 'expansion' ? terms.governance.supply_expansion_multiplier : 1)
    );
    const total = Math.round(product.price * batches * (policy === 'price' ? terms.price_multiplier : 1));
    // 采购政策只影响新签订单，不改已经约定的数量、货款或预付款。
    const advanceRate =
      policy === 'price' ? terms.guaranteed_advance : this.partner ? terms.partner_advance_rate + (boardPolicy === 'reserve' ? terms.governance.supply_reserve_advance : 0) : terms.advance_rate;
    return { batches, materials: product.materials * batches, total, advance: Math.floor(total * advanceRate), credit: Math.round(total * terms.credit_premium) };
  }

  public estimate(factory: FactoryState, quote: Company['quote']) {
    const today = Math.floor(Time.days);
    const deadline = today + terms.delivery_days;
    const production = this.finance.industry.estimate({ ...quote, progress: 0, deadline }, factory);
    if (!production) return;

    const finish = today + production.days - 2;
    const due = finish + terms.credit_days;
    const credit = Industry.deliveryValue({ total: quote.credit, deadline }, finish);
    const visit = Securities.tradingDay(due) ? due : Securities.nextTradingDay(due);
    const daily = Industry.dailyCost(factory);
    const plan = (day: number, total: number, advance = 0) => {
      const cost = daily * (day - today);
      return { day, payment: total - advance, cost, profit: total - quote.materials - cost };
    };
    const plans = {
      advance: plan(finish + 2, production.total, quote.advance),
      discount: plan(visit, Math.floor(credit * terms.settlement_rate)),
      demand: plan(visit + terms.reminder_days, credit),
      accountant: this.staff.accountant && V.Finance.company.staff.collection ? plan(Securities.nextTradingDay(due) + terms.reminder_days, credit) : null
    };
    return { finish, due, late: finish - deadline, plans };
  }

  public get contracts(): Contract[] {
    const { contract, receivables } = V.Finance.company;
    return contract ? [...receivables, contract] : [...receivables];
  }

  public get disputed() {
    return this.contracts.find(order => order.stage === 'disputed');
  }

  public get outstanding(): number {
    return this.contracts.reduce((sum, item) => sum + Math.max(0, item.due), 0);
  }

  private complete(contract: Contract): void {
    const { company } = V.Finance;
    if (contract === company.contract) company.contract = null;
    else company.receivables.splice(company.receivables.indexOf(contract), 1);
    company.completed++;
  }

  public get canOrder(): boolean {
    return (
      this.dealing &&
      !['fallen', 'kicked'].includes(V.avery_fate) &&
      !V.Finance.company.operations.reservation &&
      !this.contracts.some(item => item.stage === 'production' || item.due < 0) &&
      this.outstanding + this.quote.total - this.quote.advance <= terms.credit_limit &&
      Math.floor(Time.days) >= V.Finance.company.next_order_day &&
      this.factories.length > 0
    );
  }

  public get cancellationRefund(): number {
    const { company } = V.Finance;
    const factory = this.finance.industry.current;
    return company.contract?.stage === 'production' && company.contract.site === factory.site && company.contract.id === factory.order?.id ? company.contract.advance : 0;
  }

  public register(name: string): boolean {
    if (!this.available || !this.open || !this.finance.politics.civicOpen || V.Finance.company.name || typeof name !== 'string') return false;
    name = name.trim();
    if (!/^[\p{L}\p{N}][\p{L}\p{N} '’.-]{1,39}$/u.test(name) || this.finance.payFromBankPennies(terms.registration_fee) !== 'ok') return false;
    V.Finance.company.name = name;
    return true;
  }

  public lease(): boolean {
    const { company } = V.Finance;
    if (!this.available || !this.open || !company.name || company.office || V.Finance.collection.amount > 0) return false;
    if (this.finance.payFromBankPennies(terms.office_deposit + terms.weekly_rent) !== 'ok') return false;
    this.board.dividends.office(terms.weekly_rent);
    Object.assign(company, { office: true, rent_day: Math.floor(Time.days) + 7, last_day: Math.floor(Time.days), rent_arrears: 0 });
    return true;
  }

  public payRent(): boolean {
    const { company } = V.Finance;
    if (!this.available || !this.open || company.rent_arrears <= 0 || this.finance.payFromBankPennies(company.rent_arrears) !== 'ok') return false;
    this.board.dividends.office(company.rent_arrears);
    company.rent_arrears = 0;
    return true;
  }

  public close(): boolean {
    const { company } = V.Finance;
    if (
      !this.available ||
      !this.open ||
      !company.office ||
      this.contracts.length ||
      this.operations.orders.active ||
      this.staff.employed ||
      this.staff.arrears > 0 ||
      company.rent_arrears > terms.office_deposit
    )
      return false;
    const refund = terms.office_deposit - company.rent_arrears;
    if (!Number.isSafeInteger(V.Finance.bank.balance + refund)) return false;
    this.finance.creditBankPennies(refund);
    this.board.dividends.office(company.rent_arrears);
    Object.assign(company, { office: false, rent_day: -1, rent_arrears: 0, agreement: false, policy: 'standard' });
    return true;
  }

  public take(site: number, credit: boolean): boolean {
    const { company } = V.Finance;
    const factory = this.factories.find(item => item.site === site);
    if (!this.canOrder || !factory || typeof credit !== 'boolean') return false;
    const quote = this.quote;
    const advance = credit ? 0 : quote.advance;
    const total = credit ? quote.credit : quote.total;
    if (factory.cash + advance < quote.materials || !Number.isSafeInteger(factory.cash + advance)) return false;
    const day = Math.floor(Time.days);
    if (this.outstanding + total - advance > terms.credit_limit) return false;
    if (company.contract) company.receivables.push(company.contract);
    const id = factory.next_id++;
    factory.cash += advance - quote.materials;
    factory.earned += advance;
    factory.spent += quote.materials;
    factory.order = { id, product: 'metalwork', customer: 'AVY', batches: quote.batches, materials: quote.materials, total, deadline: day + terms.delivery_days, outcome: 'paid', progress: 0 };
    company.contract = { site, id, advance, due: total - advance, pay_day: -1, credit, stage: 'production' };
    company.next_order_day = day + (this.staff.sales ? terms.sales_cooldown : terms.order_cooldown);
    return true;
  }

  public dispatch(factory: FactoryState, order: Order, day: number): void {
    const contract = V.Finance.company.contract;
    if (!contract || contract.site !== factory.site || contract.id !== order.id || contract.stage !== 'production') return;
    contract.due = order.total - contract.advance;
    contract.pay_day = day + (contract.credit ? terms.credit_days : 2);
    contract.stage = 'invoice';
    order.total = contract.due;
  }

  public settle(factory: FactoryState, order: Order, day = Math.floor(Time.days)): boolean {
    const contract = this.contracts.find(item => item.site === factory.site && item.id === order.id);
    if (contract?.stage !== 'invoice') return false;
    // 迟交扣款可能超过尚未结算的尾款。只退出现有周转金，余款仍留在原发票中。
    if (contract.due < 0) {
      const refund = Math.min(Math.max(0, factory.cash), -contract.due);
      if (refund > 0) {
        factory.cash -= refund;
        factory.earned -= refund;
        contract.due += refund;
        order.total = contract.due;
        this.finance.industry.report(factory, { day, event: 'refunded', amount: refund, customer: 'AVY' });
      }
      if (contract.due === 0) {
        this.complete(contract);
      } else contract.pay_day = day + 1;
      return true;
    }
    if (contract.credit) {
      contract.stage = 'disputed';
      return true;
    }
    this.complete(contract);
    return false;
  }

  public cancel(factory: FactoryState, order: Order): void {
    const { company } = V.Finance;
    if (company.contract?.site === factory.site && company.contract.id === order.id) {
      factory.earned -= company.contract.advance;
      company.contract = null;
    }
  }

  public collect(discount: boolean): boolean {
    const contract = this.disputed;
    if (!this.available || !this.open || !contract || contract.stage !== 'disputed' || typeof discount !== 'boolean') return false;
    if (!discount) {
      contract.stage = 'waiting';
      contract.pay_day = Math.floor(Time.days) + terms.reminder_days;
      return true;
    }
    const factory = V.Finance.industry.factories[contract.site];
    const amount = Math.floor(contract.due * terms.settlement_rate);
    if (!Number.isSafeInteger(factory.cash + amount)) return false;
    factory.cash += amount;
    factory.earned += amount;
    factory.paid ??= {};
    factory.paid.AVY = (factory.paid.AVY ?? 0) + 1;
    this.finance.industry.report(factory, { day: Math.floor(Time.days), event: 'paid', amount, customer: 'AVY' });
    this.complete(contract);
    return true;
  }

  public agree(): boolean {
    const { company } = V.Finance;
    if (!this.eligible || company.agreement || !this.meeting) return false;
    company.agreement = true;
    company.review_day = Math.floor(Time.days);
    return true;
  }

  public review(policy: CompanyState['policy']): boolean {
    const { company } = V.Finance;
    if (!this.partner || !this.meeting || this.contracts.length || Math.floor(Time.days) < company.review_day || !['standard', 'volume', 'price'].includes(policy)) return false;
    company.policy = policy;
    company.review_day = Math.floor(Time.days) + 7;
    return true;
  }

  public advance(day: number): void {
    const state = V.Finance.company;
    if (V.replayScene || V.statFreeze || !Number.isInteger(day) || day > Math.floor(Time.days) || day <= state.last_day) return;
    const { dividends } = this.board;
    if (this.board.listed) dividends.start();
    this.finance.market.finishBefore(day);
    if (this.board.listed) this.operations.advance(day);
    else if (this.finance.industry.owned.length) {
      const week = Math.floor(day / 7);
      if (state.weeks.at(-1)?.week !== week) {
        state.weeks.push({ week, net: dividends.cashResult });
        state.weeks = state.weeks.filter(point => point.week >= week - 4);
      }
    }
    if (state.office) {
      while (state.rent_day <= day) {
        const due = state.rent_arrears + terms.weekly_rent;
        const paid = this.operations.collectOffice(due, day);
        state.rent_arrears = due - paid;
        dividends.office(paid);
        state.rent_day += 7;
      }
    }
    this.staff.advance(day);
    this.shareholders.advance(day);
    for (const contract of this.contracts) {
      if (contract.stage !== 'waiting' || day < contract.pay_day) continue;
      const factory = V.Finance.industry.factories[contract.site];
      if (Number.isSafeInteger(factory.cash + contract.due)) {
        factory.cash += contract.due;
        factory.earned += contract.due;
        factory.paid ??= {};
        factory.paid.AVY = (factory.paid.AVY ?? 0) + 1;
        this.finance.industry.report(factory, { day, event: 'paid', amount: contract.due, customer: 'AVY' });
        this.complete(contract);
      }
    }

    this.avery.advanceRelationship(day);
    state.last_day = day;
  }
}
