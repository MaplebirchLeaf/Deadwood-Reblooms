export interface RobinAsylumState {
  status: 'home' | 'admitted' | 'recovering';
  checked_day: number;
  severe_since: number;
  admitted_day: number;
  met: boolean;
  steadied: boolean;
  plan: 0 | 1 | 2;
  tactic: 'shifts' | 'door' | null;
  harper_warned: boolean;
  recovery_step: number;
  recovery_day: number;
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
    if (state.status === 'recovering' && robin.trauma < 60) state.status = 'home';
    const last = state.checked_day;
    if (last !== today) {
      state.checked_day = today;
      if (state.status === 'home') {
        if (V.robin.punishment.current !== 'none' || robin.trauma < 95) state.severe_since = -1;
        else if (state.severe_since < 0) state.severe_since = today;
        else if (today > state.severe_since) {
          Object.assign(state, maplebirch.get('Romance')!.defaults.state.robin.asylum, {
            status: 'admitted',
            checked_day: today,
            admitted_day: today,
            saved_debt: V.robin.rent.missedPayments
          });
          V.robin.rent.missedPayments = -1;
        }
      } else if (state.status === 'admitted') {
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

  public get canEscape(): boolean {
    const state = V.Romance.robin.asylum;
    return state.status === 'admitted' && state.plan === 2 && V.asylumkeycard === 1 && V.asylumstate === 'sleep' && Time.hour !== 22 && V.stress < V.stressmax && !pcAreArmsBound('any');
  }

  public get escapeChance(): number {
    const bonus = V.Romance.robin.asylum.tactic === 'shifts' ? 10 : 0;
    // 诡术按原版千分制换算，先限制基础概率，换班空档始终多给 10 个百分点。
    const base = 45 + currentSkillValue('skulduggery') / 40 + V.asylumstatus / 4 - V.suspicion / 3;
    return Math.clamp(Math.floor(base), 20, 80) + bonus;
  }

  public get transfer() {
    const finance = maplebirch.get('Finance');
    const fee = maplebirch.get('Romance')!.defaults.transfer_fee;
    const price = setup.inflation?.spendPrice(fee, 'hospital') ?? fee;
    return {
      fee,
      price,
      affordable: finance ? finance.payment.canPay(fee, 'hospital') : V.money >= price,
      donor: finance?.donations.projects.some(project => project.id === 'hospital' && project.funded),
      challenge: finance && V.Finance.orphanage.pc_bought_out && V.Romance.robin.bailey_defeated
    };
  }

  public discharge(): void {
    const state = V.Romance.robin.asylum;
    if (state.status !== 'admitted') return;
    V.robin.rent.missedPayments = state.saved_debt;
    V.robin.reunion.whichToPlay = undefined;
    Object.assign(state, maplebirch.get('Romance')!.defaults.state.robin.asylum, { status: 'recovering', checked_day: Time.days, recovery_day: Time.days });
  }

  public get canRecover(): boolean {
    const { status, recovery_step, recovery_day } = V.Romance.robin.asylum;
    if (status !== 'recovering' || C.npc.Robin.trauma < 60 || recovery_step >= 3 || Time.days < recovery_day) return false;
    return recovery_step > 0 || Time.hour >= 18 || Time.hour < 6 || Time.days > recovery_day + 1;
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
    asylum.tentacle_ambush = false;
    asylum.tentacle_steps = 0;
    asylum.tentacle_wave = 0;
    asylum.tentacle_close = 0;
  }

  /** 返回病区时结束本次平原行动，保留罗宾的收容状态与当日入口限制。 */
  public returnFromTentacles(): void {
    const asylum = V.Romance.robin.asylum;
    if (asylum.status === 'admitted') V.robin.reunion.whichToPlay = undefined;
  }
}
