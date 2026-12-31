import Invitations from '../../DeadwoodReblooms/Invitations';
import type { GymPartner } from '../Gym';
import type Gym from '../Gym';

const partners: readonly GymPartner[] = ['Whitney', 'Mason', 'Robin'];

export default class Partners {
  public readonly minutes = 20;

  public constructor(private readonly gym: Gym) {}

  private free(name: GymPartner, end: DateTime): boolean {
    const npc = C.npc[name];
    if (!Invitations.available(name) || npc.love < 15) return false;
    if (Time.schoolDay && Time.hour < 16) return false;
    if (name === 'Robin') return npc.trauma < 60 && end.hour < 18 && Invitations.robinFree(this.minutes, 'away');
    if (this.gym.core.get('Finance')?.realEstate.outings.overlaps(name, this.minutes)) return false;
    switch (name) {
      case 'Whitney':
        return !Invitations.whitneyBusy && Time.hour >= (Time.schoolDay ? 16 : 12) && end.hour < 18;
      case 'Mason':
        if (V.daily.mason.metPcAtLake || (!Time.schoolDay && (Weather.precipitation === 'rain' || (Weather.isSnow && Weather.isFrozen('lake'))))) return false;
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
