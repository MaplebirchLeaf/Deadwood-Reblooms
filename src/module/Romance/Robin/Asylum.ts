export interface RobinAsylumState {
  status: 'home' | 'admitted' | 'recovering';
  checked_day: number;
  severe_since: number;
  admitted_day: number;
  met: boolean;
  plan: number;
  plan_day: number;
  visit_day: number;
  saved_debt: number;
  tentacle_day: number;
  tentacle_wave: number;
  tentacle_steps: number;
  tentacle_ambush: boolean;
  tentacle_close: number;
}

export default class RobinAsylum {
  public sync(): void {
    const state = V.Romance.robin.asylum;
    const robin = C.npc.Robin;
    const today = Time.days;
    const last = state.checked_day;
    if (last !== today) {
      state.checked_day = today;
      if (state.status === 'home') {
        if (V.robin.punishment.current !== 'none' || robin.trauma < 95) state.severe_since = -1;
        else if (state.severe_since < 0) state.severe_since = today;
        else if (today > state.severe_since) {
          state.status = 'admitted';
          state.admitted_day = today;
          state.met = false;
          state.plan = 0;
          state.plan_day = state.visit_day = -1;
          state.saved_debt = V.robin.rent.missedPayments;
          V.robin.rent.missedPayments = -1;
        }
      } else if (state.status === 'recovering') {
        if (robin.trauma < 60) state.status = 'home';
      } else {
        // 从被带走那天起每满三天结算一次，跨多天只补算过去的整期。
        const periods = Math.floor((today - state.admitted_day) / 3) - Math.floor(Math.max(0, last - state.admitted_day) / 3);
        if (periods > 0) {
          robin.trauma = Math.min(100, robin.trauma + periods * 2);
          robin.dom = Math.max(0, robin.dom - periods);
        }
      }
    }
    if (state.status !== 'admitted') return;
    V.robin.school.historyClassStatus = 'absent';
    V.daily.robin.walkingToHistoryClass = false;
    V.robin.reunion.whichToPlay = undefined;
  }

  /** 带罗宾一起逃离：需已入院、计划推进到位且已探视过。 */
  public escape(): void {
    const asylum = V.Romance.robin.asylum;
    if (asylum.status !== 'admitted' || asylum.plan < 2 || !asylum.met) return;
    this.release();
  }

  public get tentacleOpen(): boolean {
    const asylum = V.Romance.robin.asylum;
    if (asylum.status !== 'admitted') return false;
    if (asylum.tentacle_day === Time.days) return false;
    return !!maplebirch.get('Breakthroughs') && V.Breakthroughs.traits.deviancy;
  }

  /** 进入平原开始寻找罗宾：当天锁上，并把遭遇计数清零。 */
  public tentacleStart(): void {
    const asylum = V.Romance.robin.asylum;
    asylum.tentacle_day = Time.days;
    asylum.tentacle_wave = 0;
    asylum.tentacle_close = 0;
  }

  /** 从触手平原逃进森林：结束收容，不走门禁卡与换班计划。 */
  public rescue(): void {
    if (V.Romance.robin.asylum.status === 'admitted') this.release();
  }

  /** 返回病区时结束本次平原行动，保留罗宾的收容状态与当日入口限制。 */
  public returnFromTentacles(): void {
    const asylum = V.Romance.robin.asylum;
    if (asylum.status === 'admitted') V.robin.reunion.whichToPlay = undefined;
  }

  /** 收容结束：进入恢复期、清空计划，恢复原有债务并清除重复重逢标记。 */
  private release(): void {
    const asylum = V.Romance.robin.asylum;
    if (V.replayScene || V.statFreeze || asylum.status !== 'admitted') return;
    asylum.status = 'recovering';
    asylum.plan = 0;
    asylum.severe_since = -1;
    V.robin.rent.missedPayments = asylum.saved_debt;
    V.robin.reunion.whichToPlay = undefined;
  }
}
