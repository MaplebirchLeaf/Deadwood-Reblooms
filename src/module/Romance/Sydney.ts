import VisitChange from './Sydney/VisitChange';

export interface SydneyState {
  robin_halloween_year: number;
  whitney_halloween_year: number;
  kylar_halloween_year: number;
  halloween_year: number;
  christmas_year: number;
  halloween_rest_year: number;
  christmas_rest_year: number;
  sirris_halloween_visit_year: number;
  science_notes_day: number;
  dorm_invited: boolean;
  dorm_visited: boolean;
  dorm_scene: string;
  halloween_talk_year: number;
  christmas_talk_year: number;
  read_day: number;
  talk_day: number;
  tease_day: number;
  wardrobe_day: number;
  garden_day: number;
  quarters_day: number;
  temple_bath_day: number;
  bath_return: string;
  trial_talk_day: number;
  touch_day: number;
  touch_part: string;
  night_wake_day: number;
  estate: {
    visit_change?: { from: number; to: number; status?: 'accepted' | 'declined' | 'closed'; sirris_told?: boolean };
    invited: boolean;
    visited: boolean;
    visit_day: number;
    visit_met_day: number;
    family_talk: string;
    kylar_talk: string;
    study_day: number;
    study_insight: boolean;
    garden_day: number;
    kitchen_day: number;
    room_day: number;
    tease_day: number;
    recipe_day: number;
    bath_visit_day: number;
    bath_visitor: string;
    sirris_talk_day: number;
    dinner_day: number;
    garden_rain_day: number;
    upstairs_tension_day: number;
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
    return !V.daily.sydney.deadwood_reblooms_chat && this.classmate;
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

  private get halloweenNight(): boolean {
    return (Time.month === 10 && Time.monthDay === 31 && Time.hour >= 21) || (Time.month === 11 && Time.monthDay === 1 && Time.hour < 7);
  }

  public get canVisitHalloween(): boolean {
    const state = V.Romance.sydney;
    return (
      this.halloweenNight &&
      this.available &&
      state.robin_halloween_year === Time.year &&
      state.whitney_halloween_year === Time.year &&
      state.kylar_halloween_year === Time.year &&
      state.halloween_year !== Time.year &&
      !V.combat &&
      !V.possessed &&
      !V.replayScene &&
      !V.statFreeze &&
      this.core.npc.Schedule.get('Sydney').current.activity !== 'anguish'
    );
  }

  /** 原版小时劳动共用此条件。共同清扫期间已由该行动结算本人贡献。 */
  public get canMaintain(): boolean {
    if (!this.available || V.replayScene || V.statFreeze || T.deadwood_reblooms_sydney_work_together || V.Romance?.robin?.temple?.punish?.joint) return false;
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
    if (state.halloween_year === Time.year && state.sirris_halloween_visit_year !== Time.year) {
      if (this.halloweenNight) return 'halloween';
      if (Time.month === 11 && Time.monthDay === 1 && Time.hour >= 7 && Time.hour < 10) return 'morning';
    } else if (this.halloweenNight && state.kylar_halloween_year === Time.year && state.halloween_year !== Time.year) return 'waiting';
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
        if (stay === 'chores' || stay === 'waiting') activity ??= stay === 'chores' && (Time.hour >= 23 || Time.hour < 6) ? 'sleep' : 'pray';
        else activity = (stay === 'halloween' && V.Romance.sydney.halloween_rest_year === Time.year) || stay === 'christmas' ? 'sleep' : 'pray';
      } else if (this.estateVisitActive && ['temple', 'home'].includes(location)) location = 'home';
      else location = this.core.get('Finance')!.realEstate.residents.location('Sydney', location);
    }
    T.deadwood_reblooms_sydney_available = active && location === 'temple';
    T.deadwood_reblooms_festival_night = stay === 'halloween';
    T.deadwood_reblooms_sirris_morning = stay === 'morning';
    T.deadwood_reblooms_dorm_access = active && ['monk', 'priest'].includes(V.temple_rank) && ['monk', 'priest'].includes(V.sydney?.rank) && V.sydneyromance === 1;
    T.deadwood_reblooms_christmas_rest = stay === 'christmas';
    // quarters 是宿舍杂务，不能据此认定悉尼就在床铺旁。
    T.deadwood_reblooms_sydney_working = T.deadwood_reblooms_sydney_available && activity === 'quarters';
    T.deadwood_reblooms_sydney_resting = T.deadwood_reblooms_sydney_available && activity === 'sleep';
    T.deadwood_reblooms_share_sydney_bed = T.deadwood_reblooms_dorm_access && T.deadwood_reblooms_sydney_resting;
    T.deadwood_reblooms_minutes_until_sirris = Time.month === 10 ? 31 * 60 - (Time.hour * 60 + Time.minute) : Math.max(1, 7 * 60 - (Time.hour * 60 + Time.minute));
    return { location, activity: location === 'temple' ? activity : undefined };
  }

  /** 门前叙事与窗户灯光共用原版日程和现有同住判定。 */
  public get estatePresence(): { sydney: boolean; sirris: boolean } {
    sydneySchedule();
    return {
      sydney: this.core.npc.Schedule.get('Sydney').location === 'home' && this.available && !V.replayScene,
      sirris: (!C.npc.Sirris.state || C.npc.Sirris.state === 'active') && (Time.hour >= 21 || Time.hour < 7 || (Time.weekDay === 1 && !Time.schoolDay))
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
        T.deadwood_reblooms_science_event = V.schoolevent;
      }
    });
  }
}

export default Sydney;
