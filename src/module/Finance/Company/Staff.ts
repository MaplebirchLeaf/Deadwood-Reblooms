import type Company from './Company';
import Securities from '../Market/Securities';

type Role = 'accountant' | 'sales';

export interface CompanyStaffState {
  selected: Role;
  collection: boolean;
  accountant: { employed: boolean; pay_day: number; arrears: number; unpaid_since: number; quit: boolean };
  sales: { employed: boolean; pay_day: number; arrears: number; unpaid_since: number; quit: boolean };
}

export default class CompanyStaff {
  public readonly roles = ['accountant', 'sales'] as const;

  public constructor(private readonly company: Company) {}

  public get key(): string {
    return `deadwood_reblooms_company_${V.Finance.company.staff.selected}`;
  }

  public get employed(): boolean {
    return this.roles.some(role => V.Finance.company.staff[role].employed);
  }

  public get arrears(): number {
    return V.Finance.company.staff.accountant.arrears + V.Finance.company.staff.sales.arrears;
  }

  public get working(): boolean {
    return V.Finance.company.office && (this.company.finance.testing || (V.Finance.company.rent_arrears === 0 && V.Finance.collection.amount === 0));
  }

  public get accountant(): boolean {
    return this.working && V.Finance.company.staff.accountant.employed && V.Finance.company.staff.accountant.arrears === 0;
  }

  public get sales(): boolean {
    return this.working && V.Finance.company.staff.sales.employed && V.Finance.company.staff.sales.arrears === 0;
  }

  public employ(role: Role, enabled: boolean): boolean {
    const { company } = V.Finance;
    if (!this.roles.includes(role) || typeof enabled !== 'boolean' || !this.company.available || !this.company.open || !company.office) return false;
    const staff = company.staff[role];
    if (staff.employed === enabled || (enabled && (!this.company.dealing || !V.per_npc?.[`deadwood_reblooms_company_${role}`]))) return false;
    const paid = staff.arrears + this.company.terms.staff[role].weekly_wage;
    if (this.company.finance.payFromBankPennies(paid) !== 'ok') return false;
    this.company.board.dividends.office(paid);
    Object.assign(staff, { employed: enabled, pay_day: enabled ? Math.floor(Time.days) + 7 : -1, arrears: 0, unpaid_since: -1, quit: false });
    if (!enabled && role === 'accountant') company.staff.collection = false;
    return true;
  }

  public pay(): boolean {
    const { staff } = V.Finance.company;
    const paid = this.arrears;
    if (!this.company.available || !this.company.open || paid <= 0 || this.company.finance.payFromBankPennies(paid) !== 'ok') return false;
    this.company.board.dividends.office(paid);
    staff.accountant.arrears = staff.sales.arrears = 0;
    staff.accountant.unpaid_since = staff.sales.unpaid_since = -1;
    return true;
  }

  public advance(day: number): void {
    const { company } = V.Finance;
    for (const role of this.roles) {
      const staff = company.staff[role];
      if (!staff.employed) continue;
      while (staff.pay_day <= day) {
        if (staff.unpaid_since >= 0 && staff.pay_day >= staff.unpaid_since + 14) {
          staff.employed = false;
          staff.quit = true;
          staff.pay_day = -1;
          if (role === 'accountant') company.staff.collection = false;
          break;
        }
        const due = staff.arrears + this.company.terms.staff[role].weekly_wage;
        const paid = this.company.operations.collectOffice(due, day);
        staff.arrears = due - paid;
        this.company.board.dividends.office(paid);
        if (staff.arrears > 0 && staff.unpaid_since < 0) staff.unpaid_since = staff.pay_day;
        if (staff.arrears === 0) staff.unpaid_since = -1;
        staff.pay_day += 7;
      }
    }
    const contract = this.company.disputed;
    if (this.accountant && company.staff.collection && Securities.tradingDay(day) && contract?.stage === 'disputed') {
      contract.stage = 'waiting';
      contract.pay_day = day + this.company.terms.reminder_days;
    }
  }
}
