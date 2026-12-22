import { donations as rules } from '../Rules';
import type Donations from './Donations';

export interface SchoolDonationState {
  ordered_at: number | null;
  followed: boolean;
  favour_used: boolean;
  practice_day: number;
  classroom?: 'lab' | 'photo' | null;
  classroom_note?: 'joint' | 'sydney' | null;
}

export default class SchoolDonations {
  public constructor(private readonly donations: Donations) {}

  public get state(): SchoolDonationState {
    return this.donations.state.school;
  }

  private get available(): boolean {
    return (
      Time.schoolDay &&
      Time.hour >= rules.projects.school.opens &&
      Time.hour < rules.projects.school.closes &&
      !['early', 'late', 'earlynoschool', 'latenoschool', 'daynoschool'].includes(V.schoolstate) &&
      (window.wearingSchoolOutfit?.() === true || ['fifth', 'afternoon'].includes(V.schoolstate)) &&
      !window.pcAreArmsBound('any') &&
      !V.worn.feet.type.includes('shackle') &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      !V.combat &&
      !V.possessed &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.replayScene &&
      !V.statFreeze &&
      !window.isPregnancyEnding()
    );
  }

  private fits(minutes: number): boolean {
    return this.available && Time.hour * 60 + Time.minute + minutes <= rules.projects.school.closes * 60;
  }

  public get canFavour(): boolean {
    return (
      this.donations.sponsor('school') &&
      !this.state.favour_used &&
      V.detention > 0 &&
      V.detention <= 10 &&
      V.daily.school.detentionAttended !== 1 &&
      V.headnodetention !== 1 &&
      C.npc.Leighton?.init === 1 &&
      C.npc.Leighton.state === 'active' &&
      V.pillory?.tenant?.special?.name !== 'Leighton' &&
      !V.daily.leighton.pcWastedTime &&
      this.fits(V.passage === 'Hallways' ? 6 : 5)
    );
  }

  public favour(): boolean {
    if (V.passage !== 'Deadwood Reblooms School Donation Review' || !this.canFavour) return false;
    this.state.favour_used = true;
    V.detention = 0;
    return true;
  }

  public get canPractice(): boolean {
    return this.donations.sponsor('school') && this.state.practice_day !== Math.floor(Time.days) && Time.hour >= 15 && this.fits(V.passage === 'School Library' ? 16 : 15);
  }

  public practice(subject: 'maths' | 'science'): boolean {
    if (V.passage !== 'Deadwood Reblooms School Donation Practice' || !this.canPractice || !['maths', 'science'].includes(subject)) return false;
    this.state.practice_day = Math.floor(Time.days);
    return true;
  }
}
