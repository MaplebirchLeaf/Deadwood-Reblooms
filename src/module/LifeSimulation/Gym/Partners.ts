import Invitations from '../../DeadwoodReblooms/Invitations';
import type { GymPartner } from '../Gym';
import type Gym from '../Gym';

const partners: readonly GymPartner[] = ['Whitney', 'Mason', 'Robin'];

export default class Partners {
  public readonly minutes = 20;

  public constructor(private readonly gym: Gym) {}

  private free(name: GymPartner, end: DateTime): boolean {
    const npc = C.npc[name];
    if (npc?.init !== 1 || (npc.state !== 'active' && !(name === 'Whitney' && npc.state === 'rescued')) || npc.love < 15) return false;
    if (Time.schoolDay && Time.hour < 16) return false;
    if (name === 'Robin') return npc.trauma < 60 && end.hour < 18 && Invitations.robinFree(this.minutes, 'away');
    const outings = this.gym.core.get('Finance')?.realEstate.outings;
    const plan = V.Finance?.real_estate.outings.plan;
    if (outings?.live && plan?.name === name && (outings.travelling || (plan.stage === 'booked' && plan.at <= end.timeStamp))) return false;
    switch (name) {
      case 'Whitney':
        if (isInPark('whitney') || whitneyHasFriendsOver() || V.pillory.tenant.special.name === 'Whitney' || V.daily.fishing?.fishingPier?.whitney?.phase === 'bet') return false;
        return Time.hour >= (Time.schoolDay ? 16 : 12) && end.hour < 18;
      case 'Mason':
        if (!Time.schoolDay && (Weather.precipitation === 'rain' || (Weather.isSnow && Weather.isFrozen('lake')))) return false;
        return Time.hour >= (Time.schoolDay ? 16 : 13) && end.hour < 18 && Time.dayState === 'day' && end.dayState === 'day';
    }
  }

  public find(): GymPartner | '' {
    const state = V.LifeSimulation.gym.partners;
    const today = this.gym.day;
    if (this.gym.blocked() || state.trained_day === today) return '';
    const end = new DateTime(Time.date).addMinutes(this.minutes);
    if (state.day !== today) {
      const candidates = partners.filter(name => this.free(name, end));
      if (!candidates.length) return '';
      const index = maplebirch.get('DeadwoodReblooms')!.random.int(0, 2 * candidates.length - 1);
      state.day = today;
      state.visitor = candidates[index] ?? '';
    }
    return state.visitor && this.free(state.visitor, end) ? state.visitor : '';
  }

  public train(name: GymPartner, started: number, stretch: boolean): boolean {
    const state = V.LifeSimulation.gym.partners;
    const today = this.gym.day;
    if (state.trained_day === today || state.visitor !== name) return false;
    const activity = stretch ? 'stretch' : name === 'Robin' ? 'weights' : 'run';
    if (!this.gym.complete(activity, started + this.minutes * TimeConstants.secondsPerMinute)) return false;
    state.trained_day = today;
    return true;
  }
}
