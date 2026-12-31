export default class Invitations {
  public static conflict(names: readonly string[]): string | null {
    if (names.length < 2) return null;
    if (names.includes('Whitney')) {
      for (const name of ['Robin', 'Kylar', 'Mason', 'Avery']) if (names.includes(name)) return name;
    }
    if (names.includes('Wren') && names.includes('Kylar')) return 'Kylar';
    if (names.includes('Avery')) {
      if (names.includes('Robin')) return 'Avery';
      if (names.includes('Kylar')) return 'Kylar';
    }
    if (names.includes('Kylar') && C.npc.Kylar.rage >= 60) return 'Kylar';
    return null;
  }

  /** 原版先检查浇水。有园艺任务时，洗澡顺延半小时。 */
  public static robinBusy(start: number, end: number): boolean {
    if (start >= 1050 || end <= 990) return false;
    const waters =
      V.robin.orphanage.watersGarden && C.npc.Robin.trauma < 50 && Weather.precipitation !== 'rain' && (Weather.precipitation !== 'snow' || V.alex_greenhouse >= 3) && orphanagePlotsPlanted();
    if (waters && start < 1020 && !orphanagePlotsWatered()) return true;
    const bath = waters ? 1020 : 990;
    return !V.daily.robin.metPcInBath && start < bath + 30 && end > bath;
  }

  /** 邀约罗宾前，检查整段时间能否空出来。 */
  public static robinFree(minutes: number, place: 'school' | 'home' | 'away', wait = 0): boolean {
    const robin = maplebirch.get('Romance')?.robin;
    if (C.npc.Robin.state !== 'active' || C.npc.Robin.trauma >= 80 || V.replayScene || V.statFreeze || V.frozenValues) return false;
    if (robin ? !robin.available : C.npc.Robin.init !== 1 || V.robin.punishment.current !== 'none' || V.robin.hurt.daysLeft) return false;
    const location = maplebirch.npc.Schedule.get('Robin').location;
    const start = Time.hour * 60 + Time.minute;
    const end = start + minutes;
    if (place === 'school')
      return (
        location === 'school' &&
        [
          [480, 540],
          [720, 780],
          [900, 960]
        ].some(([from, to]) => start >= from && end <= to)
      );
    if (location !== 'orphanage' && !(place === 'away' && (location === 'deadwood_reblooms_home' || (wait && location === 'bath')))) return false;
    if (start < 420 || end > 1260 || (Time.schoolDay && start < 960 && end > 480)) return false;
    if (Time.isWeekEnd() && start < 1020 && end > 540 && (Weather.precipitation !== 'rain' || robin?.sheltered)) return false;
    if (V.englishPlay === 'ongoing' && V.englishPlayDays === 0 && end > 1020) return false;
    if (V.halloween === 1 && Time.monthDay === 31 && start < 1140 && end > 960) return false;
    if (this.robinBusy(start + wait, end)) return false;
    if (robin && minutes > 0) {
      const finish = new DateTime(Time.date).addMinutes(minutes - 1);
      if (robin.tutoring.overlaps(start, end) || robin.schedule.temple(finish) || robin.schedule.shop(finish)) return false;
      if (start < 1050 && end > 1110 && robin.schedule.temple(new DateTime(Time.date).addMinutes(1050 - start))) return false;
    }
    const estate = maplebirch.get('Finance')?.realEstate;
    if (!estate) return true;
    const { outings, life } = estate;
    return (V.Finance.real_estate.outings.plan?.name !== 'Robin' || !outings.travelling) && life.free('Robin', minutes);
  }

  public static get kylarBusy(): boolean {
    const last = V.badEndStats.last();
    return V.kylar.searchingForPc || V.kylar.stalking.inProgress || (last?.source === 'Kylar Abduction' && !last.trackedEnd);
  }

  /** 原版接受和拒绝散步都会开启 stockholm，分别按离庄记录判定。 */
  private static readonly endings: Record<string, string> = {
    kylarAbductionLeave: 'escape',
    kylarAbductionRescued: 'rescue',
    kylarAbductionReleased: 'release',
    kylarStockholm: 'park',
    kylarStockholmRefused: 'refuse'
  };

  public static get kylarAbduction() {
    const stay = V.badEndStats.findLast((entry: { source: string; trackedEnd?: number }) => entry.source === 'Kylar Abduction' && entry.trackedEnd);
    if (!stay) return;
    const ending = this.endings[stay.reasonEnd];
    const parting = maplebirch.npc.memory('Kylar').recall('deadwood-reblooms:parting');
    const reply = parting && parting.id === stay.trackedStart ? parting.data : ending;
    return { at: stay.trackedEnd, ending, reply };
  }

  /** 原版傍晚留空，先让出跟踪、排练和演出的时间。 */
  public static kylarHome(location: string): boolean {
    if (this.kylarBusy) return false;
    if (location === 'manor_bedroom') return true;
    if (location !== 'unknown' || Time.hour < 18) return false;
    const role = V.englishPlayRoles?.Kylar;
    return Time.hour >= 21 || V.englishPlay !== 'ongoing' || V.englishPlayDays !== 0 || !role || role === 'none';
  }

  // 原版 sydneySchedule 同时执行学校事件。这里只查晚班，不在邀约页推进剧情。
  public static get sydneyShift(): boolean {
    if (Time.weekDay === 7) return V.adultshopopeningsydney === true && Time.hour < 21;
    if (Time.hour < 16 || Time.hour >= 20 || V.adultshophelped === 1) return false;
    if (Time.weekDay === 6) return true;
    if (V.sydneySeen === undefined || !V.adultshopunlocked) return false;
    const corruption = C.npc.Sydney.corruption;
    return (
      (corruption > 10 && Time.weekDay === 4) ||
      (corruption > 20 && Time.weekDay === 5) ||
      (V.sydney.rank === 'initiate' && ((corruption > 30 && Time.weekDay === 3) || (corruption > 40 && Time.weekDay === 2)))
    );
  }

  public partner(name: string): boolean {
    const npc = C.npc[name];
    return npc?.init === 1 && (npc.state === 'active' || (name === 'Whitney' && npc.state === 'rescued')) && window.isLoveInterest(name) && window.isPossibleLoveInterest(name);
  }

  // 出发前查整段日程，途中以实际同行者为准。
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
        return !Invitations.kylarBusy && ['park', 'arcade', 'unknown', 'deadwood_reblooms_home'].includes(maplebirch.npc.Schedule.get('Kylar').location);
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
