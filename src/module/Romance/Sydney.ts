import VisitChange from './Sydney/VisitChange';

type Visit = '' | 'invited' | 'visited';

export interface SydneyState {
  halloween: { year: number; stage: '' | 'robin' | 'whitney' | 'kylar' | 'sydney' | 'rest' | 'morning' };
  halloween_talk_year: number;
  christmas_year: number;
  christmas_rest_year: number;
  christmas_talk_year: number;
  dorm: Visit;
  dorm_scene: string;
  daily: { day: number; [activity: string]: number | boolean | string };
  estate: {
    visit_change?: { from: number; to: number; status?: 'accepted' | 'declined' | 'closed'; sirris_told?: boolean };
    access: Visit;
    visit_day: number;
    family_talk: string;
    kylar_talk: string;
  };
}
class Sydney {
  public readonly visitChange = new VisitChange(this);

  public constructor(readonly core: typeof maplebirch) {}

  /** 可正常互动，不代表当前在神殿，位置仍由原版日程判断。 */
  public get available(): boolean {
    return C.npc.Sydney.init === 1 && C.npc.Sydney.state === 'active' && V.daily.sydney?.punish !== 1;
  }

  public get classmate(): boolean {
    if (V.sydneyScience !== 1 || !this.available || V.replayScene || V.statFreeze) return false;
    sydneySchedule();
    return T.sydney_location === 'science';
  }

  public get chat(): boolean {
    return this.classmate && !this.today.science_chat;
  }

  private get lunch(): boolean {
    return this.available && Time.schoolDay && V.schoolstate === 'lunch' && V.exposed <= 0 && !V.combat && !V.possessed && !V.replayScene && !V.statFreeze;
  }

  public get transfer(): boolean {
    return this.lunch && V.sydneyScience !== 1 && V.sydneySeen.includes('deadwood-reblooms:science');
  }

  public get canteen(): boolean {
    return this.lunch && V.daily.school.lunchEaten === 1 && V.sydneyromance === 1 && !V.daily.sydney.crawl && V.sydneySeen.includes('deadwood-reblooms:canteen') && hasSexStat('promiscuity', 1);
  }

  public get today(): SydneyState['daily'] {
    const state = V.Romance.sydney;
    if (state.daily.day !== Time.days) state.daily = { day: Time.days };
    return state.daily;
  }

  public get halloween(): SydneyState['halloween']['stage'] {
    const { year, stage } = V.Romance.sydney.halloween;
    return year === Time.year ? stage : '';
  }

  private get halloweenNight(): boolean {
    return (Time.month === 10 && Time.monthDay === 31 && Time.hour >= 21) || (Time.month === 11 && Time.monthDay === 1 && Time.hour < 7);
  }

  public get canVisitHalloween(): boolean {
    if (!this.halloweenNight || !this.available || V.combat || V.possessed || V.replayScene || V.statFreeze || V.Romance.robin.temple.punish?.joint) return false;
    if (['sydney', 'rest', 'morning'].includes(this.halloween)) return false;
    const shift = this.core.npc.Schedule.get('Sydney').current;
    return shift.location === 'temple' && shift.activity === 'pray';
  }

  /** 原版小时劳动共用此条件。共同清扫期间已由该行动结算本人贡献。 */
  public get canMaintain(): boolean {
    if (!this.available || V.replayScene || V.statFreeze || T.sydney_work_together || V.Romance?.robin?.temple?.punish?.joint) return false;
    const { activity } = this.core.npc.Schedule.get('Sydney').current;
    const value = activity === 'garden' ? V.temple_garden : activity === 'quarters' ? V.temple_quarters : undefined;
    return Number.isFinite(value) && value < 100;
  }

  public get canTease(): boolean {
    return V.sydneyromance === 1 && hasSexStat('promiscuity', 2) && !pcAreArmsBound('both');
  }

  public get estateVisitTonight(): boolean {
    // 原版在 7:00 切换游戏日，午夜前后的约定使用同一个 Time.days。
    const day = V.Romance.sydney.estate.visit_day;
    return day >= 0 && day === Time.days;
  }

  public get estateVisitActive(): boolean {
    return this.estateVisitTonight && !this.visitChange.held && (Time.hour >= 21 || Time.hour < 6);
  }

  /** 已经约定的神殿行程也决定同住当晚的去向。 */
  public get templeStay(): 'waiting' | 'halloween' | 'morning' | 'christmas' | 'chores' | undefined {
    const state = V.Romance.sydney;
    const stage = this.halloween;
    if (stage === 'sydney' || stage === 'rest') {
      if (this.halloweenNight) return 'halloween';
      if (Time.month === 11 && Time.monthDay === 1 && Time.hour >= 7 && Time.hour < 10) return 'morning';
    } else if (this.halloweenNight && stage === 'kylar') return 'waiting';
    if (state.christmas_rest_year === Time.year && ((Time.month === 12 && Time.monthDay === 25 && Time.hour >= 21) || (Time.month === 12 && Time.monthDay === 26 && Time.hour < 6))) return 'christmas';
    if (this.visitChange.held && (Time.hour >= 21 || Time.hour < 6)) return 'chores';
  }

  /** 原版地点和事务先结算，节庆、留宿及接送共用一个入口。 */
  private schedule(location: string, activity?: string) {
    const active = this.available;
    const free = active && !V.Romance.robin.temple.punish?.joint && activity !== 'anguish' && activity !== 'mass';
    const stay = free ? this.templeStay : undefined;
    if (free) {
      if (stay && (stay !== 'chores' || ['temple', 'home'].includes(location))) {
        location = 'temple';
        if (stay === 'chores') activity ??= Time.hour >= 23 || Time.hour < 6 ? 'sleep' : 'pray';
        else activity = (stay === 'halloween' && this.halloween === 'rest') || stay === 'christmas' ? 'sleep' : 'pray';
      } else if (this.estateVisitActive && ['temple', 'home'].includes(location)) location = 'home';
      else location = this.core.get('Finance')?.realEstate.residents.location('Sydney', location) ?? location;
    }
    T.sydney_available = active && location === 'temple';
    T.festival_night = stay === 'halloween';
    T.sirris_morning = stay === 'morning';
    T.dorm_access = active && ['monk', 'priest'].includes(V.temple_rank) && ['monk', 'priest'].includes(V.sydney?.rank) && V.sydneyromance === 1;
    T.christmas_rest = stay === 'christmas';
    // quarters 是宿舍杂务，不能据此认定悉尼就在床铺旁。
    T.sydney_working = T.sydney_available && activity === 'quarters';
    T.sydney_resting = T.sydney_available && activity === 'sleep';
    T.share_sydney_bed = T.dorm_access && T.sydney_resting;
    T.minutes_until_sirris = Time.month === 10 ? 31 * 60 - (Time.hour * 60 + Time.minute) : Math.max(1, 7 * 60 - (Time.hour * 60 + Time.minute));
    return { location, activity: location === 'temple' ? activity : undefined };
  }

  /** 门前叙事与窗户灯光共用原版日程和现有同住判定。 */
  public get estatePresence(): { sydney: boolean; sirris: boolean } {
    sydneySchedule();
    return {
      sydney: this.core.npc.Schedule.get('Sydney').location === 'home' && this.available && !V.replayScene,
      sirris: (!C.npc.Sirris.state || C.npc.Sirris.state === 'active') && Time.hour >= 7 && Time.hour < 23 && (Time.weekDay === 1 || Time.hour > 21 || (Time.hour === 21 && Time.minute >= 15))
    };
  }

  public preInit(): void {
    this.core.npc.Schedule.get('Sydney')
      .bind()
      .when(
        ({ original }) => !!original,
        ({ original }) => this.schedule(original!.location, original!.activity)
      );
    this.core.dynamic.State.add('gate', 'deadwood-reblooms-sydney-science-inspection', {
      extra: { passage: ['Science Lesson'] },
      action: () => {
        T.science_event = V.schoolevent;
      }
    });
  }
}

export default Sydney;
