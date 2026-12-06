import Finance, { type FinanceResult } from '../../Finance';
import Random from '../../DeadwoodReblooms/Random';
import terms from '../../../assets/finance/property/rentals.json';
import type RealEstate from './RealEstate';

class Rental {
  public readonly terms = terms;

  public constructor(
    private readonly estate: RealEstate,
    private readonly finance: Finance
  ) {}

  public base(id: string): number {
    const property = this.estate.config(id);
    return property ? Math.floor((property.price * property.weekly_rent_percent) / 100) : 0;
  }

  public weekly(id: string): number {
    const base = this.base(id);
    if (!base) return 0;
    const management = this.estate.managementFor(id);
    return Math.floor((base * (1 + (management.renovation * terms.renovation_rent_bonus_percent) / 100) * management.condition) / 100);
  }

  public start(id: string): boolean {
    if (!this.estate.canVisit(id) || this.estate.config(id)?.tenure || this.estate.residents.occupants(id).length > 0) return false;
    const management = this.estate.managementFor(id);
    if (management.rental_issue?.type === 'arrears' || management.auction_day !== null || management.condition < terms.minimum_condition) return false;
    if (this.estate.rural.home(id)) this.estate.residents.relocate(id);
    management.rented = true;
    this.estate.dismiss(id);
    management.vacancy_until = Finance.day + terms.vacancy_days;
    management.rental_issue = null;
    management.lease_end_day = null;
    return true;
  }

  public notice(id: string): boolean {
    const management = this.estate.managementFor(id);
    if (!this.estate.owns(id) || !management.rented || management.lease_end_day !== null) return false;
    management.lease_end_day = Finance.day + 7;
    return true;
  }

  public tenant(id: string): string {
    return `deadwood_property_tenant_${id}`;
  }

  /** 退租、房况过低或产权转移时，欠款仍由原租客结清。 */
  public close(id: string): void {
    const management = this.estate.managementFor(id);
    management.rented = false;
    management.lease_end_day = null;
    if (management.rental_issue?.type === 'arrears') return;
    management.rental_issue = null;
    delete V.per_npc?.[this.tenant(id)];
  }

  public damage(id: string): number {
    const property = this.estate.config(id);
    return property ? Math.ceil(property.price * terms.repair_price_rate) : 0;
  }

  public due(id: string, day = Finance.day): number {
    const issue = this.estate.managementFor(id).rental_issue;
    const cover = issue?.type === 'leak' ? issue.cover : null;
    return this.damage(id) - this.finance.insurance.benefit('rental', id, cover, day);
  }

  public repair(id: string, day = Finance.day): FinanceResult | 'unavailable' {
    const management = this.estate.managementFor(id);
    const issue = management.rental_issue;
    if (issue?.type !== 'leak' || !this.estate.owns(id) || !management.rented || this.estate.isFrozen(id)) return 'unavailable';
    const result = this.finance.payFromBankPennies(this.due(id, day), false, day);
    if (result !== 'ok') return result;
    this.finance.insurance.claim('rental', id, issue.cover, day);
    management.condition = Math.min(100, management.condition + terms.neglected_condition_loss);
    management.rental_issue = null;
    return 'ok';
  }

  public collect(id: string, choice: 'wait' | 'negotiate', day = Finance.day): boolean {
    const management = this.estate.managementFor(id);
    const issue = management.rental_issue;
    if (issue?.type !== 'arrears') return false;
    if (choice === 'wait' && day - issue.day < 7) return false;
    if (!['wait', 'negotiate'].includes(choice)) return false;
    const payment = Math.floor(issue.rent * (choice === 'negotiate' ? terms.arrears_negotiation_rate : 1));
    this.credit(id, payment);
    management.rental_issue = null;
    if (!management.rented) delete V.per_npc?.[this.tenant(id)];
    return true;
  }

  private credit(id: string, rent: number): void {
    if (this.estate.isFrozen(id)) this.estate.mortgage.applySeizedRent(rent);
    else this.finance.creditBankPennies(rent);
  }

  public settle(id: string, day: number): void {
    const management = this.estate.managementFor(id);
    if (day >= management.next_settlement_day) {
      const upkeep = this.estate.maintenanceCost(id);
      if (management.rented && day >= management.vacancy_until && management.condition >= terms.minimum_condition) {
        let rent = Math.max(0, this.weekly(id) - upkeep);
        if (!management.rental_issue && Random.current.roll(1, 100) <= terms.issue_chance) {
          management.rental_issue = Random.current.roll(0, 1) ? { type: 'leak', rent, day, cover: this.finance.insurance.record('rental', id, this.damage(id), day) } : { type: 'arrears', rent, day };
        }
        const issue = management.rental_issue;
        if (issue?.type === 'leak') {
          rent = Math.floor(rent * terms.leak_rent_multiplier);
          management.condition = Math.max(0, management.condition - terms.neglected_condition_loss);
        } else if (issue?.type === 'arrears' && issue.day === day) {
          // 只扣欠租当周，后续租金照常入账。
          rent = 0;
        }
        this.credit(id, rent);
        management.condition = Math.max(0, management.condition - terms.condition_loss_per_week);
        if (management.condition < terms.minimum_condition) this.close(id);
      } else if (this.finance.collectBankPennies(upkeep, day) < upkeep) {
        management.condition = Math.max(0, management.condition - terms.condition_loss_per_week);
      }
      this.service(id, day);
      management.next_settlement_day = day + 7;
    }
    if (management.lease_end_day !== null && day >= management.lease_end_day) this.close(id);
  }

  public get manager() {
    const npc = V.per_npc?.deadwood_property_manager;
    return npc?.property_employed ? npc : null;
  }

  /** 一名管理员承接多处房源，签约前先结清旧日期，不补做未受雇期间的工作。 */
  public employ(enabled: boolean): boolean {
    const npc = V.per_npc?.deadwood_property_manager;
    if (this.finance.core.passage.title !== 'Deadwood Reblooms Property Manager' || !npc) return false;
    this.finance.advance();
    if (enabled && (!this.estate.properties.some(property => this.estate.owns(property.id)) || !V.Finance.bank.debit_card)) return false;
    npc.property_employed = enabled;
    if (!enabled) for (const property of Object.values(this.estate.state.management)) property.managed = false;
    return true;
  }

  public manage(id: string, enabled: boolean): boolean {
    this.finance.advance();
    if (
      !this.estate.owns(id) ||
      this.estate.config(id)?.tenure ||
      (enabled && (!this.manager || this.estate.restoring(id) || this.estate.isFrozen(id) || this.estate.managementFor(id).auction_day !== null))
    )
      return false;
    this.estate.managementFor(id).managed = enabled;
    return true;
  }

  public fee(id: string): number {
    return Math.max(terms.management_minimum_pennies, Math.ceil(this.weekly(id) * terms.management_fee_rate));
  }

  /** 周结算后执行已委托的工作，全部使用当时的存款，不透支、不自动续租或装修。 */
  private service(id: string, day: number): void {
    const management = this.estate.managementFor(id);
    if (!management.managed || management.management_report?.day === day || this.estate.isFrozen(id) || management.auction_day !== null) return;
    const fee = this.fee(id);
    const report = { day, fee: 0, repairs: 0, recovered: 0, blocked: false };
    management.management_report = report;
    if (!this.manager || this.finance.payFromBankPennies(fee, false, day) !== 'ok') {
      report.blocked = true;
      return;
    }
    report.fee = fee;
    const issue = management.rental_issue;
    if (issue?.type === 'leak') {
      const cost = this.due(id, day);
      if (this.repair(id, day) === 'ok') report.repairs += cost;
      else report.blocked = true;
    } else if (issue?.type === 'arrears' && day - issue.day >= 7 && this.collect(id, 'wait', day)) report.recovered = issue.rent;
    if (management.condition <= terms.repair_condition) {
      const cost = this.estate.repairCost(id);
      if (this.estate.repair(id, day) === 'ok') report.repairs += cost;
      else report.blocked = true;
    }
  }
}

export default Rental;
