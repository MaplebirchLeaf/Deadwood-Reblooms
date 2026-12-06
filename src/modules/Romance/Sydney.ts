import VisitChange from './Sydney/VisitChange';

class Sydney {
  public readonly visitChange = new VisitChange(this);

  public constructor(readonly core: typeof maplebirch) {}

  /** 可正常互动，不代表当前在神殿，位置仍由原版日程判断。 */
  public get available(): boolean {
    return C.npc.Sydney.init === 1 && C.npc.Sydney.state === 'active' && V.daily.sydney?.punish !== 1;
  }

  public get canTransfer(): boolean {
    return this.available && V.sydneyScience !== 1 && C.npc.Sydney.love >= 10 && !V.combat && !V.possessed && !V.replayScene && !V.statFreeze;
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
      (T.sydney_location !== 'temple' || V.sydney_templeWork !== 'anguish')
    );
  }

  /** 原版小时劳动共用此条件。共同清扫期间已由该行动结算本人贡献。 */
  public get canMaintain(): boolean {
    if (!this.available || V.replayScene || V.statFreeze || T.sydney_work_together || V.Romance?.robin?.temple?.punish?.joint) return false;
    const value = V.sydney_templeWork === 'garden' ? V.temple_garden : V.sydney_templeWork === 'quarters' ? V.temple_quarters : undefined;
    return Number.isFinite(value) && value < 100;
  }

  public get canTease(): boolean {
    return V.sydneyromance === 1 && window.hasSexStat('promiscuity', 2) && !window.pcAreArmsBound('both');
  }

  public get estateVisitTonight(): boolean {
    // 原版在 7:00 切换游戏日，午夜前后的约定使用同一个 Time.days。
    const day = V.Romance.sydney.estate.visit_day;
    return day >= 0 && day === Time.days;
  }

  public get estateVisitActive(): boolean {
    return this.estateVisitTonight && !this.visitChange.held && (Time.hour >= 21 || Time.hour < 6);
  }

  public arrangeVisit(via: 'temple' | 'phone' = 'temple'): boolean {
    this.core.SugarCube.Wikifier.wikifyEval(`<<deadwood-reblooms-sirris-estate-evening-check '${via}'>>`);
    if (!T.can_arrange_sirris_visit) return false;
    V.Romance.sydney.estate.visit_day = Time.days;
    if (V.Romance.sydney.estate.visit_change?.status === 'closed') delete V.Romance.sydney.estate.visit_change;
    if (via === 'phone') this.visitChange.remember();
    return true;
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
  public schedule(): void {
    const state = V.Romance.sydney;
    const active = this.available;
    const templeDuty = T.sydney_location === 'temple' && ['anguish', 'mass'].includes(V.sydney_templeWork);
    const purification = V.daily?.sydney?.punish === 1 || V.Romance.robin?.temple?.punish?.joint;
    const redirects = active && !V.replayScene && !templeDuty && !purification;
    const stay = redirects ? this.templeStay : undefined;

    if (redirects) {
      if (stay && (stay !== 'chores' || ['temple', 'home'].includes(T.sydney_location))) {
        if (stay === 'chores' || stay === 'waiting') {
          if (T.sydney_location !== 'temple') V.sydney_templeWork = stay === 'chores' && (Time.hour >= 23 || Time.hour < 6) ? 'sleep' : 'pray';
        } else {
          V.sydney_templeWork = (stay === 'halloween' && state.halloween_rest_year === Time.year) || stay === 'christmas' ? 'sleep' : 'pray';
        }
        T.sydney_location = 'temple';
        T.sydney_location_message = 'temple';
      } else if (this.estateVisitActive && (T.sydney_location === 'home' || (T.sydney_location === 'temple' && V.sydney_templeWork !== 'anguish'))) {
        T.sydney_location = 'home';
        T.sydney_location_message = 'home';
      } else {
        T.sydney_location = this.core.get('Finance')?.realEstate.residents.location('Sydney', T.sydney_location) ?? T.sydney_location;
      }
    }

    T.sydney_available = active && T.sydney_location === 'temple';
    T.festival_night = stay === 'halloween';
    T.sirris_morning = stay === 'morning';
    T.dorm_access = active && ['monk', 'priest'].includes(V.temple_rank) && ['monk', 'priest'].includes(V.sydney?.rank) && V.sydneyromance === 1;
    T.christmas_rest = stay === 'christmas';
    // quarters 是宿舍杂务，不能据此认定悉尼就在床铺旁。
    T.sydney_working = T.sydney_available && V.sydney_templeWork === 'quarters';
    T.sydney_resting = T.sydney_available && V.sydney_templeWork === 'sleep';
    T.share_sydney_bed = T.dorm_access && T.sydney_resting;
    T.minutes_until_sirris = Time.month === 10 ? 31 * 60 - (Time.hour * 60 + Time.minute) : Math.max(1, 7 * 60 - (Time.hour * 60 + Time.minute));
  }

  /** 门前叙事与窗户灯光共用原版日程和现有同住判定。 */
  public get estatePresence(): { sydney: boolean; sirris: boolean } {
    window.sydneySchedule?.();
    return {
      sydney: T.sydney_location === 'home' && this.available && !V.replayScene,
      sirris: (!C.npc.Sirris.state || C.npc.Sirris.state === 'active') && (Time.hour >= 21 || Time.hour < 7 || (Time.weekDay === 1 && !Time.schoolDay))
    };
  }

  public preInit(): void {
    this.core.npc.Pregnancy.add('Sydney', { canBePregnant: true });
    this.core.dynamic.regStateEvent('gate', 'deadwood-reblooms-sydney-science-inspection', {
      extra: { passage: ['Science Lesson'] },
      action: () => {
        T.deadwood_science_event = V.schoolevent;
      }
    });
  }
}

export default Sydney;
