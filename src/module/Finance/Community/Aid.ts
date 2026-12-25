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

const { projects } = rules;

export default class DonationAid {
  public constructor(private readonly donations: Donations) {}

  public state(fund: AidFund): AidState {
    return V.Finance.donations.aid[fund];
  }

  public available(fund: AidFund): boolean {
    const project = projects[fund];
    const npc = C.npc[project.npc];
    if (
      !npc ||
      (npc.init === 1 && npc.state !== 'active') ||
      Time.hour < project.opens ||
      Time.hour >= project.closes ||
      V.exposed > 0 ||
      V.stress >= V.stressmax ||
      V.combat ||
      V.possessed ||
      V.nextPassageCheck ||
      V.replayScene ||
      V.statFreeze ||
      isPregnancyEnding()
    )
      return false;
    if (fund === 'temple') return Time.dayState !== 'night' && !V.daily.jordan.leftAfterRitualReport && !(Time.weekDay === 1 && [11, 12].includes(Time.hour) && V.daily.massAttended !== 1);
    if (fund === 'hospital') return !Time.isWeekEnd() && V.trauma < V.traumamax * 0.9;
    return !V.Romance?.robin?.bailey_defeated;
  }

  private free(fund: AidFund, minutes: number): boolean {
    return this.available(fund) && Time.hour * 60 + Time.minute + minutes <= projects[fund].closes * 60;
  }

  public get canMonitor(): boolean {
    return this.donations.pending('hospital') && this.free('hospital', 5);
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
