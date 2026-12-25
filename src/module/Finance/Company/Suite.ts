import type Company from './Company';

export interface CompanySuiteState {
  signed: boolean;
  notice_day: number | null;
  next_upkeep_day: number;
  arrears: number;
  visit_day: number;
  visit_topic: 'personal' | 'boundary' | 'work' | null;
}

export default class CompanySuite {
  public constructor(private readonly company: Company) {}

  public get eligible(): boolean {
    return V.avery_fate === 'ascended' && (this.company.shareholders.director || this.company.shareholders.controller);
  }

  public get occupied(): boolean {
    return this.company.finance.realEstate.owns('penthouse');
  }

  public get canSign(): boolean {
    return this.company.available && this.company.open && this.eligible && !this.occupied && V.Finance.company.suite.arrears === 0;
  }

  public get upkeep(): number {
    return this.company.finance.realEstate.maintenanceCost('penthouse');
  }

  public get canInvite(): boolean {
    const { company } = V.Finance;
    return (
      this.company.finance.realEstate.current?.id === 'penthouse' &&
      company.suite.notice_day === null &&
      this.company.shareholders.available &&
      !company.avery.business_only &&
      !['sleep', 'party_prepare', 'party', 'date'].includes(V.avery_mansion?.schedule) &&
      (V.dateCount?.Avery ?? 0) > 0 &&
      company.suite.visit_day !== Time.days
    );
  }

  public invite(): boolean {
    if (!this.canInvite) return false;
    V.Finance.company.suite.visit_day = Math.floor(Time.days);
    V.Finance.company.suite.visit_topic = null;
    return true;
  }

  public finishVisit(topic: NonNullable<CompanySuiteState['visit_topic']>): boolean {
    const { suite } = V.Finance.company;
    if (V.passage !== 'Deadwood Reblooms Company Suite Visit' || this.company.finance.realEstate.current?.id !== 'penthouse' || suite.visit_day !== Time.days || suite.visit_topic !== null)
      return false;
    suite.visit_topic = topic;
    return true;
  }

  public preInit(): void {
    const core = this.company.finance.core;
    core.on(':passagestart', () => this.sync(), 'Company suite');
    core.dynamic.State.add('gate', 'deadwood-reblooms-company-suite-expired', {
      forceExit: true,
      cond: () =>
        !!V.Finance?.company &&
        !V.replayScene &&
        !V.statFreeze &&
        V.combat !== 1 &&
        !V.possessed &&
        V.Finance.real_estate.visiting === 'penthouse' &&
        !this.occupied &&
        core.passage.title.startsWith('Deadwood Reblooms Property ') &&
        (V.location === 'deadwood_reblooms_home' || core.passage.title === 'Deadwood Reblooms Property Home'),
      output: 'deadwood-reblooms-company-suite-expired'
    });
  }

  public sign(): boolean {
    const { suite } = V.Finance.company;
    if (!this.canSign || !this.company.finance.realEstate.occupy('penthouse')) return false;
    suite.signed = true;
    suite.notice_day = null;
    suite.next_upkeep_day = Math.floor(Time.days) + 7;
    return true;
  }

  public pay(): boolean {
    const { suite } = V.Finance.company;
    if (!this.company.available || suite.arrears <= 0 || this.company.finance.payFromBankPennies(suite.arrears) !== 'ok') return false;
    suite.arrears = 0;
    this.sync();
    return true;
  }

  public sync(): void {
    if (!V.Finance?.company || V.replayScene || V.statFreeze || !this.occupied) return;
    const state = V.Finance.company.suite;
    const today = Math.floor(Time.days);
    if (!this.eligible && state.notice_day === null) state.notice_day = today;
    if (this.eligible && state.arrears === 0) state.notice_day = null;
    if (state.notice_day !== null && today >= state.notice_day + 7) this.revoke();
  }

  public advance(day: number): void {
    if (!V.Finance?.company || V.replayScene || V.statFreeze || !this.occupied || !Number.isInteger(day) || day > Math.floor(Time.days)) return;
    const state = V.Finance.company.suite;
    while (state.next_upkeep_day >= 0 && state.next_upkeep_day <= day && (state.notice_day === null || state.next_upkeep_day < state.notice_day + 7)) {
      const due = state.arrears + this.upkeep;
      state.arrears = due - this.company.finance.collectBankPennies(due, state.next_upkeep_day);
      if (state.arrears > 0 && state.notice_day === null) state.notice_day = state.next_upkeep_day;
      state.next_upkeep_day += 7;
    }
    if (this.eligible && state.arrears === 0) state.notice_day = null;
    if (state.notice_day !== null && day >= state.notice_day + 7) this.revoke();
  }

  private revoke(): void {
    this.company.finance.realEstate.vacate('penthouse');
    V.Finance.company.suite.next_upkeep_day = -1;
  }
}
