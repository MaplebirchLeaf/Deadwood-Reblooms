import { donations as rules } from '../Rules';
import type Donations from './Donations';

export type AidFund = 'temple' | 'hospital' | 'orphanage';
type ReliefService = 'tables' | 'steps';

export interface AidState {
  ordered_at: number | null;
  followed: boolean;
  rest_day?: number;
  visit_week?: number;
  rent_used?: boolean;
  priority?: 'food' | 'blankets' | null;
  service?: ReliefService | null;
  service_day?: number;
}

const { projects, kitchen: shifts } = rules;

export default class DonationAid {
  public constructor(private readonly donations: Donations) {}

  public state(fund: AidFund): AidState {
    return this.donations.state.aid[fund];
  }

  public available(fund: AidFund, kitchen = false): boolean {
    const project = projects[fund];
    const npc = C.npc[kitchen ? 'River' : project.npc];
    if (
      !npc ||
      (npc.init === 1 && npc.state !== 'active') ||
      Time.hour < (kitchen ? shifts.opens : project.opens) ||
      Time.hour >= (kitchen ? shifts.closes : project.closes) ||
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
    return this.available(fund, kitchen) && Time.hour * 60 + Time.minute + minutes <= (kitchen ? shifts.closes : projects[fund].closes) * 60;
  }

  public shift(place: ReliefService): number {
    const minutes = shifts[place];
    return !this.state('temple').service && this.donations.ready('temple') && (this.donations.testing || this.free('temple', minutes, true)) ? minutes : 0;
  }

  public serve(place: ReliefService): number {
    const minutes = this.shift(place);
    if (!minutes || V.passage !== 'Deadwood Reblooms Temple Donation Service') return 0;
    const state = this.state('temple');
    state.service = place;
    state.service_day = Math.floor(Time.days);
    this.donations.follow('temple');
    return minutes;
  }

  public get harperRevisit(): boolean {
    return (
      V.passage === "Doctor Harper's Office" &&
      Time.weekDay === 6 &&
      V.daily.harperVisit === 1 &&
      V.harper.appointments.status === 'weekly' &&
      window.Memories.Harper.has('firstAppointment') &&
      !V.combat &&
      !V.possessed &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues
    );
  }

  public get canMonitor(): boolean {
    return this.donations.pending('hospital') && (this.harperRevisit || this.free('hospital', 5));
  }

  public canVisit(fund: 'temple' | 'hospital'): boolean {
    return this.donations.sponsor(fund) && this.state(fund).visit_week !== this.donations.week && this.free(fund, 20);
  }

  public get canRest(): boolean {
    return this.donations.sponsor('temple') && this.state('temple').rest_day !== Math.floor(Time.days) && this.free('temple', 30);
  }

  public get canDelay(): boolean {
    return (
      this.donations.sponsor('orphanage') &&
      !this.state('orphanage').rent_used &&
      !this.donations.finance.orphanage.pcFree &&
      !V.bailey.rent.safehouseRefusals &&
      V.bailey.rent.daysUntilDue >= 0 &&
      V.bailey.rent.daysUntilDue <= 7 &&
      this.free('orphanage', 5)
    );
  }
}
