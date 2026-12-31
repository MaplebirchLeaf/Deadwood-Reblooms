import Rent from './Rent';

export default class Invitations {
  /** 日常会面让原版重逢、搜寻和处罚先发生，不改变恋人或住户身份。 */
  public static available(name: string): boolean {
    const npc = C.npc[name];
    if (npc?.init !== 1 || (npc.state !== 'active' && !(name === 'Whitney' && npc.state === 'rescued'))) return false;
    switch (name) {
      case 'Robin':
        return !Rent.admitted && V.robin.punishment.current === 'none' && !V.robin.hurt.daysLeft && !V.robin.reunion.whichToPlay;
      case 'Sydney':
        return V.daily.sydney.punish !== 1 && !(maplebirch.get('Romance') && V.Romance.robin.temple.punish?.joint);
      case 'Kylar':
        return !this.kylarBusy;
      case 'Avery':
        return !V.avery_injury && V.avery_mansion?.schedule !== 'away' && !['fallen', 'kicked'].includes(V.avery_fate);
      case 'Gwylan':
        return !V.gwylan.taken && !V.gwylan.hunting && !V.robin.outings.inForestShop;
      case 'Whitney':
        return V.whitneyReunionScene === undefined && V.pillory.tenant.special.name !== 'Whitney' && V.daily.fishing?.fishingPier?.whitney?.phase !== 'bet';
      default:
        return true;
    }
  }

  /** 日常交谈只占用本人空闲的时间，不能拿上一页保留的 NPC 当作在场证明。 */
  public static present(name: string, minutes = 0): boolean {
    if (V.combat || V.eventforced || V.nextPassage || V.nextPassageCheck || V.possessed || V.statFreeze || V.frozenValues || V.replayScene) return false;
    if (V.ivoryWraith.mimic.npc === name || !this.available(name)) return false;
    if (name === 'Robin' && (T.robinReunion || V.robin.christmas.invitedPcToUnwrap)) return false;
    if (name === 'Sydney' && (T.sydneyRomanceConfront || (V.location === 'temple' && V.sydneyChastityRemoveIntro))) return false;
    if (V.location === 'deadwood_reblooms_home') {
      const estate = maplebirch.get('Finance')?.realEstate;
      return !!estate?.current && estate.currentCompanion?.id === name && estate.life.present(name, estate.current.id, minutes);
    }
    switch (name) {
      case 'Robin': {
        const place = maplebirch.npc.Schedule.get(name).location;
        if (V.passage === "Robin's Lemonade") return place === 'beach';
        if (V.passage === 'Robin Chocolate') return place === 'park';
        return V.location === 'home' && place === 'orphanage' && (!minutes || this.robinFree(minutes, 'home'));
      }
      case 'Sydney': {
        const sydney = maplebirch.get('Romance')?.sydney;
        if (sydney?.estateVisitActive || sydney?.templeStay) return false;
        const { location, activity } = maplebirch.npc.Schedule.get(name).current;
        if (V.passage === 'Library Rental Counter') return location === 'library';
        if (location !== 'temple' || activity !== 'pray' || (V.passage === 'Temple Sydney' && V.phase !== 1)) return false;
        // 早祷、午祷和晚祷后分别去花园、宿舍和住处，周日晚上继续留在神殿。
        return Time.minute + minutes <= 60 || (Time.hour !== 6 && Time.hour !== 16 && (Time.hour !== 22 || Time.weekDay === 1) && Time.hour !== 23);
      }
      case 'Kylar': {
        const place = maplebirch.npc.Schedule.get(name).location;
        if (V.passage === 'Kylar Park') return place === 'park';
        return this.kylarHome(place) && (Time.hour !== 6 || Time.minute + minutes <= 60);
      }
      default:
        return true;
    }
  }

  public static routine(name: string, minutes = 0): boolean {
    if (T.kilnMeeting || !this.present(name, minutes)) return false;
    return (name !== 'Robin' && name !== 'Sydney') || !maplebirch.get('Temple')?.captivity.reunion(name);
  }

  public static get sydneyTalk(): boolean {
    return !['Temple Sydney', 'Library Rental Counter'].includes(V.passage) || this.routine('Sydney');
  }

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
    if (!this.available('Robin') || C.npc.Robin.trauma >= 80 || V.replayScene || V.statFreeze || V.frozenValues) return false;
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
    return maplebirch.get('Finance')?.realEstate.life.free('Robin', minutes) ?? true;
  }

  public static get whitneyBusy(): boolean {
    return isInPark('whitney') || whitneyHasFriendsOver();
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

  // 按原版 sydneyStatusCheck 的先后顺序判定，不改写当前场景的临时变量。
  public static get sydneyStatus(): string {
    const { init, purity, corruption, lust } = C.npc.Sydney;
    if (init !== 1) return '';
    if (purity >= 50 && lust >= 60) return 'pureLust';
    if (corruption >= 10 && lust >= 20) return 'corruptLust';
    if (purity >= 50) return 'pure';
    if (corruption >= 10) return 'corrupt';
    return lust >= 40 ? 'neutralLust' : 'neutral';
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

  public static partner(name: string): boolean {
    return Invitations.available(name) && window.isLoveInterest(name) && window.isPossibleLoveInterest(name);
  }

  // 出发前查整段日程，途中以实际同行者为准。
  public free(name: string, minutes: number, wait = 0): boolean {
    if (!Invitations.partner(name)) return false;
    const npc = C.npc[name];
    const start = Time.hour * 60 + Time.minute;
    const end = start + minutes;
    if (Time.hour < 9 || end > 24 * 60 || (name !== 'Avery' && Time.schoolDay && Time.hour < 16)) return false;
    if (name !== 'Whitney' && V.englishPlay === 'ongoing' && V.englishPlayDays === 0 && Time.hour < 21 && end > 17 * 60 && !(name === 'Kylar' && V.englishPlayRoles.Kylar === 'none')) return false;

    const estate = maplebirch.get('Finance')?.realEstate;
    if (name !== 'Robin' && estate?.outings.overlaps(name, minutes)) return false;
    switch (name) {
      case 'Robin':
        return npc.trauma < 50 && Invitations.robinFree(minutes, 'away', wait);
      case 'Sydney': {
        if (start + wait < 17 * 60 || end > 21 * 60) return false;
        const sydney = maplebirch.get('Romance')?.sydney;
        if (sydney?.templeStay || sydney?.estateVisitActive) return false;
        if (Time.weekDay === 1) return V.sydney.rank !== 'initiate';
        return !Invitations.sydneyShift;
      }
      case 'Kylar':
        return ['park', 'arcade', 'unknown', 'deadwood_reblooms_home'].includes(maplebirch.npc.Schedule.get('Kylar').location);
      case 'Whitney':
        return end <= 23 * 60 && !Invitations.whitneyBusy;
      case 'Avery': {
        const avery = estate && V.Finance.company.avery;
        if (avery?.business_only || (avery?.date_state === 'scheduled' && avery.date_day === Math.floor(Time.days))) return false;
        if (V.averydateattended !== 1 && !(V.dateCount?.Avery > 0)) return false;
        if (npc.rage >= 60 || ['party', 'party_prepare', 'date'].includes(V.avery_mansion?.schedule)) return false;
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
