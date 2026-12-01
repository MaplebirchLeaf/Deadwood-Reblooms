import type Donations from './Donations';

export type AidFund = 'temple' | 'hospital' | 'orphanage';
type Terms = 'accounts' | 'delivery';
type ReliefService = 'tables' | 'steps';

export interface AidState {
  terms: Terms | null;
  ordered_at: number | null;
  replacement_at: number | null;
  accounts: 'read' | 'corrected' | null;
  equipment: 'accepted' | 'replaced' | null;
  signed_at: number | null;
  followed: boolean;
  privileges: boolean;
  privacy: boolean;
  privacy_asked: boolean;
  rest_day: number;
  visit_week: number;
  rent_used: boolean;
  priority: 'food' | 'blankets' | null;
  service?: ReliefService;
  service_day?: number;
}

const blank: AidState = {
  terms: null,
  ordered_at: null,
  replacement_at: null,
  accounts: null,
  equipment: null,
  signed_at: null,
  followed: false,
  privileges: false,
  privacy: false,
  privacy_asked: false,
  rest_day: -1,
  visit_week: -1,
  rent_used: false,
  priority: null
};
const projects = {
  temple: { name: 'Temple', npc: 'Jordan', days: 2, opens: 8, closes: 18, skill: 'maths' },
  hospital: { name: 'Hospital', npc: 'Harper', days: 3, opens: 9, closes: 17, skill: 'science' },
  orphanage: { name: 'Orphanage', npc: 'Bailey', days: 2, opens: 7, closes: 10, skill: 'housekeeping' }
} as const;
const serviceMinutes = { tables: 20, steps: 5 } as const;

/** 三处公共采购沿用募捐账目，人物交涉与物资描写由各自 Twee 处理。 */
export default class DonationAid {
  public static readonly defaults: Record<AidFund, AidState> = { temple: { ...blank }, hospital: { ...blank }, orphanage: { ...blank } };

  public constructor(private readonly donations: Donations) {}

  public state(fund: AidFund): AidState {
    const states = this.donations.state.aid;
    return (states[fund] ??= { ...blank });
  }

  public funded(fund: AidFund): boolean {
    return this.donations.projects.find(project => project.id === fund)!.funded;
  }

  public eligible(fund: AidFund): boolean {
    return this.donations.state.named[fund] >= 500000;
  }

  public due(fund: AidFund): number | null {
    const state = this.state(fund);
    if (state.ordered_at === null && state.replacement_at === null) return null;
    return Math.max(state.ordered_at === null ? 0 : state.ordered_at + projects[fund].days * 86400, state.replacement_at === null ? 0 : state.replacement_at + 86400);
  }

  public ready(fund: AidFund): boolean {
    const due = this.due(fund);
    return this.funded(fund) && due !== null && Time.date.timeStamp >= due;
  }

  public available(fund: AidFund, kitchen = false): boolean {
    const project = projects[fund];
    const npc = C.npc[kitchen ? 'River' : project.npc];
    if (
      !npc ||
      (npc.init === 1 && npc.state !== 'active') ||
      Time.hour < (kitchen ? 18 : project.opens) ||
      Time.hour >= (kitchen ? 21 : project.closes) ||
      V.exposed > 0 ||
      V.stress >= V.stressmax ||
      V.combat ||
      V.possessed ||
      V.nextPassageCheck ||
      V.replayScene ||
      V.statFreeze ||
      window.isPregnancyEnding()
    )
      return false;
    if (kitchen) return V.soup_kitchen_known === 1 && !V.nextPassage && !V.eventforced && !V.frozenValues;
    if (fund === 'temple') return Time.dayState !== 'night' && !V.daily.jordanMissing && !(Time.weekDay === 1 && [11, 12].includes(Time.hour) && V.daily.massAttended !== 1);
    if (fund === 'hospital') return !Time.isWeekEnd() && V.trauma < V.traumamax * 0.9;
    return !V.Romance?.robin?.bailey_defeated;
  }

  private free(fund: AidFund, minutes: number, kitchen = false): boolean {
    return this.available(fund, kitchen) && Time.hour * 60 + Time.minute + minutes <= (kitchen ? 21 : projects[fund].closes) * 60;
  }

  private scene(fund: AidFund, name: string): boolean {
    return V.passage === `Deadwood Reblooms ${projects[fund].name} Donation ${name}`;
  }

  private deliveryScene(fund: AidFund, step: 'Accounts' | 'Inspection' | 'Receipt'): boolean {
    if (fund === 'hospital') return ['Accounts', 'Inspection', 'Receipt'].some(name => this.scene(fund, name));
    return this.scene(fund, step);
  }

  public canMeet(fund: AidFund): boolean {
    return this.eligible(fund) && this.state(fund).terms === null && this.free(fund, 10);
  }

  public agree(fund: AidFund, terms: Terms): boolean {
    if (!this.scene(fund, 'Meeting') || !this.canMeet(fund) || !['accounts', 'delivery'].includes(terms)) return false;
    this.state(fund).terms = terms;
    return true;
  }

  public canAudit(fund: AidFund): boolean {
    const state = this.state(fund);
    return this.eligible(fund) && state.terms === 'accounts' && state.accounts === null && this.ready(fund) && this.free(fund, 10);
  }

  public audit(fund: AidFund, correct: boolean): boolean {
    if (!this.deliveryScene(fund, 'Accounts') || !this.canAudit(fund) || typeof correct !== 'boolean' || (correct && window.currentSkillValue('maths') < 400)) return false;
    this.state(fund).accounts = correct ? 'corrected' : 'read';
    return true;
  }

  public canInspect(fund: AidFund): boolean {
    const state = this.state(fund);
    if (fund === 'hospital' && state.terms === 'accounts' && state.accounts === null) return false;
    return this.eligible(fund) && state.terms !== null && state.equipment === null && this.ready(fund) && this.free(fund, 15, fund === 'temple');
  }

  public inspect(fund: AidFund, choice: 'accept' | 'replace'): boolean {
    if (!this.deliveryScene(fund, 'Inspection') || !this.canInspect(fund) || !['accept', 'replace'].includes(choice) || (choice === 'replace' && window.currentSkillValue(projects[fund].skill) < 400))
      return false;
    const state = this.state(fund);
    state.equipment = choice === 'replace' ? 'replaced' : 'accepted';
    if (choice === 'replace') state.replacement_at = Time.date.timeStamp;
    return true;
  }

  public canSign(fund: AidFund): boolean {
    const state = this.state(fund);
    return (
      this.eligible(fund) &&
      state.terms !== null &&
      (state.terms !== 'accounts' || state.accounts !== null) &&
      state.equipment !== null &&
      state.signed_at === null &&
      this.ready(fund) &&
      this.free(fund, 5, fund === 'temple')
    );
  }

  public sign(fund: AidFund): boolean {
    if (!this.deliveryScene(fund, 'Receipt') || !this.canSign(fund)) return false;
    this.state(fund).signed_at = Time.date.timeStamp;
    this.donations.reward(fund, 'signed');
    return true;
  }

  public get foodArrived(): boolean {
    const { ordered_at } = this.state('temple');
    return ordered_at !== null && Time.date.timeStamp >= ordered_at + projects.temple.days * 86400;
  }

  public shift(place: ReliefService): number {
    const minutes = serviceMinutes[place];
    return !this.state('temple').service && this.foodArrived && this.free('temple', minutes, true) ? minutes : 0;
  }

  public serve(place: ReliefService): number {
    const minutes = this.shift(place);
    if (!minutes || !this.scene('temple', 'Service')) return 0;
    const state = this.state('temple');
    state.service = place;
    state.service_day = Math.floor(Time.days);
    return minutes;
  }

  public get harperRevisit(): boolean {
    return (
      V.passage === "Doctor Harper's Office" &&
      Time.weekDay === 6 &&
      V.daily.harperVisit === 1 &&
      V.harper_appointments.enabled &&
      V.harper_appointments.hypnosis_intro &&
      !V.combat &&
      !V.possessed &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues
    );
  }

  public canFollow(fund: AidFund): boolean {
    const state = this.state(fund);
    return (
      state.signed_at !== null &&
      state.signed_at < new DateTime(Time.year, Time.month, Time.monthDay).timeStamp &&
      !state.followed &&
      ((fund === 'hospital' && this.harperRevisit) || this.free(fund, 5))
    );
  }

  public follow(fund: AidFund): boolean {
    if (!(this.scene(fund, 'Followup') || (fund === 'hospital' && this.harperRevisit)) || !this.canFollow(fund)) return false;
    this.state(fund).followed = true;
    this.donations.reward(fund, 'followed');
    return true;
  }

  public has(fund: AidFund): boolean {
    return this.eligible(fund) && this.state(fund).signed_at !== null && this.state(fund).privileges;
  }

  public canGrant(fund: AidFund): boolean {
    return this.eligible(fund) && this.state(fund).signed_at !== null && !this.state(fund).privileges && this.free(fund, 10);
  }

  public grant(fund: AidFund): boolean {
    if (!this.scene(fund, 'Privileges') || !this.canGrant(fund)) return false;
    this.state(fund).privileges = true;
    return true;
  }

  public get fee(): number {
    return this.has('hospital') ? 18750 : 25000;
  }

  private get week(): number {
    return Math.floor((new DateTime(Time.year, Time.month, Time.monthDay).timeStamp / 86400 - Time.weekDay + 1) / 7);
  }

  public canUse(fund: AidFund, action: 'rest' | 'visit' | 'delay'): boolean {
    if (!this.has(fund)) return false;
    const state = this.state(fund);
    if (action === 'rest') return fund === 'temple' && state.rest_day !== Math.floor(Time.days) && this.free(fund, 30);
    if (action === 'visit') return state.visit_week !== this.week && this.free(fund, 20);
    return fund === 'orphanage' && !state.rent_used && !this.donations.finance.orphanage.pcFree && V.rentTime >= 0 && V.rentTime <= 7 && this.free(fund, 5);
  }

  public use(fund: AidFund, action: 'rest' | 'visit' | 'delay'): boolean {
    if (!['rest', 'visit', 'delay'].includes(action) || !this.scene(fund, action === 'rest' ? 'Rest' : 'Privileges') || !this.canUse(fund, action)) return false;
    const state = this.state(fund);
    if (action === 'rest') state.rest_day = Math.floor(Time.days);
    else if (action === 'visit') state.visit_week = this.week;
    else {
      state.rent_used = true;
      V.rentTime += 7;
    }
    return true;
  }

  public get canPrivacy(): boolean {
    return (
      this.has('temple') &&
      !this.state('temple').privacy &&
      ['initiate', 'monk', 'priest'].includes(V.temple_rank) &&
      this.donations.finance.core.get('Breakthroughs') != null &&
      V.Breakthroughs?.traits.exhibitionism === true &&
      V.uncomfortable.nude === false &&
      this.free('temple', 5)
    );
  }

  public privacy(): boolean {
    if (!this.scene('temple', 'Privileges') || !this.canPrivacy || !this.state('temple').privacy_asked) return false;
    this.state('temple').privacy = true;
    return true;
  }
}
