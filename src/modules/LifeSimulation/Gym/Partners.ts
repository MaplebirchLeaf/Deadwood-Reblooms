import Random from '../../DeadwoodReblooms/Random';
import type { GymPartner } from '../../constants/life-simulation';
import type Gym from '../Gym';

const partners: readonly GymPartner[] = ['Whitney', 'Mason', 'Robin'];

export default class Partners {
  public readonly minutes = 20;

  public constructor(private readonly gym: Gym) {}

  private free(name: GymPartner, end: DateTime): boolean {
    const npc = C.npc[name];
    if (npc?.init !== 1 || npc.state !== 'active' || npc.love < 15) return false;
    if (Time.schoolDay && Time.hour < 16) return false;
    const outings = this.gym.core.get('Finance')?.realEstate.outings;
    const plan = outings?.plan;
    if (outings?.live && plan?.name === name && (outings.travelling || (plan.stage === 'booked' && plan.at <= end.timeStamp))) return false;
    switch (name) {
      case 'Whitney':
        return Time.hour >= (Time.schoolDay ? 16 : 12) && end.hour < 18;
      case 'Mason':
        return Time.hour >= (Time.schoolDay ? 16 : 13) && end.hour < 18 && Time.dayState === 'day' && end.dayState === 'day';
      case 'Robin': {
        const robin = this.gym.core.get('Romance')?.robin;
        const study = end.hour === 17 && Time.schoolTerm && !V.daily.robin.studycompany && V.robin.stayup !== 1;
        return !!robin?.available && npc.trauma < 60 && end.hour < 18 && !study && window.getRobinLocation() === 'orphanage';
      }
    }
  }

  public find(): GymPartner | '' {
    const state = this.gym.state.partners;
    const today = this.gym.day;
    if (!this.gym.ready || state.trained_day === today) return '';
    const end = new DateTime(Time.date).addMinutes(this.minutes);
    if (state.day !== today) {
      const candidates = partners.filter(name => this.free(name, end));
      if (!candidates.length) return '';
      const index = Math.floor(Random.current.unit() * 2 * candidates.length);
      state.day = today;
      state.visitor = candidates[index] ?? '';
    }
    return state.visitor && this.free(state.visitor, end) ? state.visitor : '';
  }

  public train(name: GymPartner, started: number): boolean {
    const state = this.gym.state.partners;
    const today = this.gym.day;
    if (
      !this.gym.ready ||
      state.day !== today ||
      state.trained_day === today ||
      state.visitor !== name ||
      Time.date.timeStamp < started + this.minutes * TimeConstants.secondsPerMinute ||
      !this.free(name, Time.date)
    )
      return false;
    state.trained_day = today;
    this.gym.state.sessions_today++;
    this.gym.record(today);
    return true;
  }
}
