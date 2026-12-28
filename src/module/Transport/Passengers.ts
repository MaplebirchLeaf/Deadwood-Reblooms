import road from '@/assets/Transport/reactions/road.yaml';
import sea from '@/assets/Transport/reactions/sea.yaml';
import Reactions from '../DeadwoodReblooms/Reactions';
import Invitations from '../DeadwoodReblooms/Invitations';

export default class Passengers {
  public readonly road = new Reactions(road);
  public readonly sea = new Reactions(sea);

  public partner(name: string): boolean {
    const npc = C.npc[name];
    return npc?.init === 1 && (npc.state === 'active' || (name === 'Whitney' && npc.state === 'rescued')) && window.isLoveInterest(name) && window.isPossibleLoveInterest(name);
  }

  // 只在出发前查日程，途中以实际登车或登船的名单为准。
  public free(name: string, minutes: number, wait = 0): boolean {
    if (!this.partner(name)) return false;
    const npc = C.npc[name];
    const start = Time.hour * 60 + Time.minute;
    const end = start + minutes;
    if (Time.hour < 9 || end > 24 * 60 || (name !== 'Avery' && Time.schoolDay && Time.hour < 16)) return false;
    if (name !== 'Whitney' && V.englishPlay === 'ongoing' && V.englishPlayDays === 0 && Time.hour < 21 && end > 17 * 60 && !(name === 'Kylar' && V.englishPlayRoles.Kylar === 'none')) return false;

    const estate = maplebirch.get('Finance')?.realEstate;
    if (estate) {
      const { plan } = V.Finance.real_estate.outings;
      if (plan?.name === name && estate.outings.live) {
        if (estate.outings.travelling || (plan.stage === 'booked' && plan.at < Time.date.timeStamp + minutes * TimeConstants.secondsPerMinute)) return false;
      }
    }
    switch (name) {
      case 'Robin':
        return npc.trauma < 50 && Invitations.robinFree(minutes, 'away', wait);
      case 'Sydney': {
        if (start + wait < 17 * 60 || end > 21 * 60 || V.daily.sydney.punish === 1) return false;
        const sydney = maplebirch.get('Romance')?.sydney;
        if (sydney && (sydney.templeStay || V.Romance.robin.temple.punish?.joint)) return false;
        if (Time.weekDay === 1) return V.sydney.rank !== 'initiate';
        return !Invitations.sydneyShift;
      }
      case 'Kylar':
        return !V.kylar.stalking.inProgress && ['park', 'arcade', 'unknown', 'deadwood_reblooms_home'].includes(maplebirch.npc.Schedule.get('Kylar').location);
      case 'Whitney':
        if (V.pillory.tenant.special.name === 'Whitney' || V.daily.fishing?.fishingPier?.whitney?.phase === 'bet') return false;
        return end <= 23 * 60 && !isInPark('whitney') && !whitneyHasFriendsOver();
      case 'Avery': {
        const avery = estate && V.Finance.company.avery;
        if (avery?.business_only || (avery?.date_state === 'scheduled' && avery.date_day === Math.floor(Time.days))) return false;
        if (V.averydateattended !== 1 && !(V.dateCount?.Avery > 0)) return false;
        if (npc.rage >= 60 || V.avery_injury || ['away', 'party', 'party_prepare', 'date'].includes(V.avery_mansion?.schedule) || ['fallen', 'kicked'].includes(V.avery_fate)) return false;
        if (V.avery_valentines?.invite && !V.avery_valentines.done) return false;
        if (Time.weekDay === 1) return Time.hour >= 18 && !['waiting', 'started'].includes(V.avery_mansion?.party_state);
        if (Time.weekDay === 7) {
          if (Time.hour < 18 || V.averydate === 1) return false;
          return !(V.avery_mansion && !V.averydatedone && Time.hour < 21 && end > 20 * 60);
        }
        return Time.hour >= 21;
      }
      default:
        return maplebirch.npc.Schedule.get(name).location === 'deadwood_reblooms_home';
    }
  }
}
