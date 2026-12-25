import Duty from './Temple/Duty';
import Trial from './Temple/Trial';
import SecretPromise from './Temple/SecretPromise';
/** 沿用原版共同净化机制，回合状态由模块独立保存。 */
export interface RobinTemplePunishment {
  joint: boolean;
  started: boolean;
  /** 净化经历与支持跨休息保存，只在结束时结算持续创伤。 */
  robin_trauma: number;
  robin_comfort: number;
  timer: number;
  repeats: number;
  phase: number;
  action: '' | 'Player' | 'Robin' | 'Sydney' | 'Vibrate';
  result: 'active' | 'rest' | 'passed' | 'hospital';
  /** 记录本轮失败原因，供原版同款文本分流。 */
  cause: '' | 'pain' | 'arousal' | 'partnerPain' | 'partnerArousal' | 'hospital' | 'passed';
  /** 由哪一位同伴触发同伴类失败，供三名参与者时的文本选用。 */
  cause_target: 'Robin' | 'Sydney' | '';
  choice: 'hold' | 'belt' | 'hit' | 'plead' | 'touch' | 'close';
  target: 'Robin' | 'Sydney' | 'both';
  partners: Partial<Record<'Robin' | 'Sydney', { pain: number; arousal: number; hold: number; belt: number; hit: number; plead: number; touch: number }>>;
}

/** 与原版 $sydneyConfession 同构，供忏悔室亲密分支在战斗读档后仍能续接。 */
export interface RobinTempleConfession {
  sound: number;
  attendant: string;
  state: '' | 'present' | 'leaving' | 'gone' | 'exposed';
  pronoun: 'm' | 'f';
  choice: '' | 'forgive' | 'repent' | 'contrition' | 'correct';
}

/** 路线状态保存在当前 SugarCube 存档中，不属于浏览器会话。 */
export type RobinTempleForm = 'fox' | 'wolf' | 'cat' | 'bird' | 'cow' | 'horse' | 'whale' | 'raven';

/** 异教仪式路线只记录实际完成的调查、共同见闻、谈话与选择。 */
export interface SecretPromiseState {
  stage: 'none' | 'research' | 'travelling' | 'decision' | 'ritual' | 'complete';
  folio: boolean;
  first: '' | 'Robin' | 'Sydney';
  robin_day: number;
  sydney_day: number;
  survey_day: number;
  witness_day: number;
  night: number;
  trial: '' | 'burden' | 'exit' | 'steady';
  /** 岸边后续同席的进行状态，读档后仍能回到该场景。 */
  rite_active: boolean;
  /** 亵渎仪式阶段。0 未开始，1 下沉，2 触手，3 致幻，4 同席，5 再下潜，6 合唱，7 收束。 */
  rite_stage: number;
  /** 同席阶段的连续次数。与祈祷室的 loveDrunk 同构，每次重入递增，驱动台词与致幻加深。 */
  rite_round: number;
  /** 完成誓约后，由岸上的后日谈消费此标记以免重复结算。 */
  rite_done: boolean;
  dream: { active: boolean; day: number; stage: number; round: number; seen: boolean };
}

export interface RobinTempleState {
  stage: 'none' | 'invited' | 'scheduled' | 'failed' | 'member' | 'approved' | 'promised';
  temple_promised: '' | 'Robin';
  chastity_timer: number;
  monthly_checked: boolean;
  exam_day: number;
  prepared_day: number;
  /** 同行结束后恢复原版安排，包括提前回家或提前起床的地点覆盖。 */
  visit_override: { location: string; during: number[] } | null;
  /** 自宅谈话的实际出发住处，返回时重新核对同住资格。 */
  talk_home: string | null;
  /** 弥撒入场时的实际同场者与每日一次的无耗时回应，不计共同职务。 */
  mass: { day: number; robin: boolean; sydney: boolean; replied: boolean };
  service: number;
  attendance?: { day: number; points: number };
  grace: number;
  pendant: boolean;
  faith_band: 'steady' | 'belief' | 'doubt';
  faith_transition: '' | 'belief' | 'doubt';
  faith_review_day: number;
  assessment_fire: boolean;
  assessment_passed: boolean;
  assessment_day: number;
  assessment_bonus: number;
  abandoned: boolean;
  work_day: number;
  vigil_attempt_day: number;
  vigil_attending: boolean;
  vigil_with_robin: boolean;
  vigil_result: '' | 'passed' | 'failed';
  vigil_followup: boolean;
  evaluation_day: number;
  evaluation_marks: number;
  evaluation_answer: string;
  evaluation_phase: number;
  /** 是否已由剧情解锁第二份誓约。 */
  dual_promise: boolean;
  secret: SecretPromiseState;
  punish: RobinTemplePunishment | null;
  confession_day: number;
  /** 罗宾最近一次与 PC 亲密的日子与累计次数，供告解事件与原版口径对齐。 */
  intimacy_day: number;
  intimacy_count: number;
  confession: RobinTempleConfession | null;
  prayer_day: number;
  rest_day: number;
  hospital_day: number;
  hospital_stage: '' | 'waiting' | 'discharged' | 'therapy' | 'rescue' | 'vanilla';
  hospital_support: boolean;
  prayer_event_day: number;
  prayer_event: number;
  prayer_event_resolved: boolean;
  walk_day: number;
  night_day: number;
  night_scene: 'rain' | 'voice' | 'blanket' | 'embers' | 'overslept' | '';
  intimacy_active: boolean;
  spear_seen: boolean;
  spear_return_seen: boolean;
  transformation_day: number;
  transformation_count: number;
  transformation_kind: RobinTempleForm | '';
  donation_day: number;
  donation_amount: number;
  clasp_discussed: boolean;
  clasp_equipped: boolean;
  clasp_request: '' | 'remove' | 'refit';
  choir: boolean;
  choir_day: number;
}

import type Robin from '../Robin';

class RobinTemple {
  public readonly duty = new Duty(this);
  public readonly trial = new Trial(this);
  public readonly secret = new SecretPromise(this);
  private readonly dailyHurt = new WeakMap<DateTime, number>();

  public get publicPromise(): string {
    return V.Romance.robin.temple.dual_promise ? V.Romance.robin.temple.secret.first : V.Romance.robin.temple.temple_promised || V.templePromised;
  }

  public constructor(
    public readonly core: typeof maplebirch,
    private readonly robin: Robin
  ) {}

  public preInit(): void {
    // 属性默认值为 0，社交卡片仅在罗宾加入神殿后显示这项属性。
    this.core.npc.addStats({
      conviction: {
        default: 0,
        min: 0,
        max: 100,
        minValue: 0,
        maxValue: 100,
        position: 7,
        name: () => lanSwitch('Faith', '信仰'),
        value: () => T.npcData.conviction,
        activeIcon: 'img/ui/robin-temple-conviction.png',
        color: 'white',
        requirements: () => T.npcData.nam === 'Robin' && this.member
      },
      doubt: {
        default: 0,
        min: 0,
        max: 100,
        minValue: 0,
        maxValue: 100,
        position: 8,
        name: () => lanSwitch('Doubt', '动摇'),
        value: () => T.npcData.doubt,
        activeIcon: 'img/ui/robin-temple-doubt.png',
        color: 'lblue',
        requirements: () => T.npcData.nam === 'Robin' && this.member
      }
    });
    const daily = () => !V.statFreeze && !V.frozenValues && !V.replayScene;
    // 原版在午夜清除地点覆盖。同行结束时也别恢复昨天的安排。
    this.core.dynamic.Time.add('onHour', ':deadwood-reblooms-robin-temple-visit', {
      exact: true,
      cond: () => daily() && !!V.Romance.robin.temple.visit_override && !V.robin.locationOverride?.during.includes(Time.hour),
      action: () => {
        V.Romance.robin.temple.visit_override = null;
      }
    });
    // 框架在本次耗时前后共用 prevDate，临时计时也能区分嵌套耗时，不写入存档。
    this.core.dynamic.Time.add('onBefore', ':deadwood-reblooms-robin-temple-start', {
      cond: daily,
      action: ({ prevDate }) => {
        if (V.robin) this.dailyHurt.set(prevDate!, V.robin.hurt.daysLeft);
      }
    });
    this.core.dynamic.Time.add('onDay', ':deadwood-reblooms-robin-temple-daily', {
      exact: true,
      cond: daily,
      action: ({ prevDate, currentDate }) => {
        const seconds = TimeConstants.secondsPerDay;
        const days = Math.floor(currentDate!.timeStamp / seconds) - Math.floor(prevDate!.timeStamp / seconds);
        if (V.Romance.robin.temple.chastity_timer > 0) V.Romance.robin.temple.chastity_timer = Math.max(0, V.Romance.robin.temple.chastity_timer - days);
        // onDay 跨多日只通知一次，按跨过的天数结算信仰和试炼准备。
        const hurt = this.dailyHurt.get(prevDate!);
        this.dailyHurt.delete(prevDate!);
        for (let offset = 1; offset <= days; offset++) {
          // 原版每天先减少一次伤病计时，恢复前不补算信仰。
          if (hurt !== undefined && hurt <= offset) this.dailyUpdate(Time.days - days + offset);
        }
      }
    });
  }

  public get member(): boolean {
    return ['member', 'approved', 'promised'].includes(V.Romance?.robin?.temple?.stage ?? 'none');
  }

  /** 当前路线的身份来自入殿与晋升结果，不另存一份等级。 */
  public get rank(): 'prospective' | 'monk' | 'initiate' {
    if (!this.member) return 'prospective';
    if (V.Romance.robin.temple.vigil_result !== 'passed') return 'initiate';
    return 'monk';
  }

  /** 守夜晋升为修士后解锁床铺，承诺仪式不替代晋升。 */
  public get bunk(): boolean {
    return this.rank === 'monk';
  }

  /** 任一月检日历到期时共同检查。缺席时保留两个计时器。 */
  public get examinationPending(): boolean {
    const state = V.Romance.robin.temple;
    return (
      !!state &&
      (this.publicPromise === 'Robin' || state.dual_promise) &&
      (state.punish?.result === 'active' || state.chastity_timer <= 0 || V.temple_chastity_timer <= 0 || !state.monthly_checked) &&
      V.temple_rank !== undefined &&
      V.temple_rank !== 'prospective' &&
      V.exposed <= 0
    );
  }

  public get examinationDue(): boolean {
    if (!this.examinationPending || (V.Romance.robin.temple.dual_promise && V.daily?.sydney?.punish === 1)) return false;
    return V.Romance.robin.temple.punish?.result === 'active' ? this.robin.available && C.npc.Robin.state === 'active' : this.available;
  }

  public resetExamination(): void {
    const state = V.Romance.robin?.temple;
    if (!state || (this.publicPromise !== 'Robin' && !state.dual_promise) || V.replayScene || V.statFreeze || V.frozenValues) return;
    state.chastity_timer = V.temple_chastity_timer;
    state.monthly_checked = true;
  }

  // 只由约旦拆除神殿发的那一套，保留其它来源的装置。
  public get clasp(): '' | 'remove' | 'refit' {
    const { anus, vagina, penis } = C.npc.Robin.chastity;
    if (!anus && !vagina && !penis) return 'refit';
    return V.Romance.robin.temple.clasp_equipped && anus === 'anal shield' && vagina === 'chastity belt' && penis === 'chastity belt' ? 'remove' : '';
  }

  public get claspFee(): number {
    return this.clasp === 'remove' && V.Romance.robin.temple.temple_promised !== 'Robin' && this.trial.virgin ? 8000 : 0;
  }

  public get claspReady(): boolean {
    const request = V.Romance.robin.temple.clasp_request;
    return !!request && this.clasp === request && this.canPray && this.jordanAvailable && this.free(request === 'remove' ? 15 : 5);
  }

  /** 两项属性都存正值，增减时先抵消另一侧，零为中立。 */
  public get faith(): number {
    return C.npc.Robin.conviction - C.npc.Robin.doubt;
  }

  public set faith(value: number) {
    if (!Number.isFinite(value)) return;
    const amount = Math.clamp(value, -100, 100);
    C.npc.Robin.conviction = Math.max(0, amount);
    C.npc.Robin.doubt = Math.max(0, -amount);
  }

  /** 是否能参与日常活动，不包含神殿成员资格和当前地点。 */
  public get available(): boolean {
    return this.robin.available && C.npc.Robin.state === 'active' && C.npc.Robin.trauma < 80;
  }

  public get playerReady(): boolean {
    return (
      ['initiate', 'monk', 'priest'].includes(V.temple_rank) &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      !V.combat &&
      !V.possessed &&
      !V.nextPassageCheck &&
      !V.replayScene &&
      !V.statFreeze &&
      !isPregnancyEnding()
    );
  }

  public get residence() {
    return this.core.get('Finance')?.realEstate.residents.address('Robin');
  }

  /** 房间里的对话沿用原版实际地点，不把上学、工作或住院中的罗宾拉回来。 */
  public get canTalk(): boolean {
    if (!this.playerReady || !this.available) return false;
    const location = maplebirch.npc.Schedule.get('Robin').location;
    if (V.location === 'home') return location === 'orphanage';
    const estate = this.core.get('Finance')?.realEstate;
    const address = this.residence;
    if (V.location !== 'deadwood_reblooms_home' || location !== 'deadwood_reblooms_home' || !address || address.id !== estate?.current?.id) return false;
    return (Time.hour >= 7 && Time.hour < 21) || estate.outings.home('Robin', address.id) === true;
  }

  public get canPray(): boolean {
    return Time.hour >= 11 && Time.hour < 20 && !(Time.weekDay === 1 && Time.hour < 13) && this.playerReady && !this.duty.shift && this.duty.present;
  }

  public canJoinChoir(minutes: number): boolean {
    if (!this.member || !this.available || V.Romance.robin.temple.choir || V.Romance.robin.temple.punish || C.npc.Robin.love < 20) return false;
    if (!['monk', 'priest'].includes(V.temple_rank) || maplebirch.npc.Schedule.get('Robin').location !== 'temple') return false;
    const end = new DateTime(Time.date).addMinutes(minutes);
    return Time.hour >= 7 && end.hour < 20 && this.jordanFree(end) && (!minutes || (this.fits(minutes) && this.robin.schedule.temple(end)));
  }

  public get canPractiseChoir(): boolean {
    return this.member && this.available && V.Romance.robin.temple.choir && !V.Romance.robin.temple.punish && V.Romance.robin.temple.choir_day !== Time.days;
  }

  /** 只预测行程是否撞上既有事务，员工不自动替罗宾取消看店日程。 */
  public free(minutes: number): boolean {
    return (this.canTalk || this.canPray || this.duty.shift === 'quarters') && minutes > 0 && this.fits(minutes);
  }

  private fits(minutes: number): boolean {
    const start = Time.hour * 60 + Time.minute;
    const end = start + minutes;
    if (end > 21 * 60 || (Time.schoolDay && start < 16 * 60 && end >= 8 * 60)) return false;
    const robin = this.robin;
    const finish = new DateTime(Time.date).addMinutes(minutes);
    if (robin.schedule.vigil(finish)) return false;
    if (robin.tutoring.overlaps(start, end)) return false;
    if (robin.schedule.shop(finish)) return false;
    if (Time.isWeekEnd() && start < 9 * 60 && end >= 9 * 60 && (Weather.precipitation !== 'rain' || robin.sheltered)) return false;
    if (robin.schedule.afternoonBusy(start, end)) return false;
    if (V.englishPlay === 'ongoing' && V.englishPlayDays === 0 && start < 17 * 60 && end >= 17 * 60) return false;
    if (V.halloween === 1 && Time.monthDay === 31 && start < 16 * 60 && end >= 16 * 60) return false;
    return true;
  }

  /** 约旦的办理时段沿用原版 Time 日夜状态，周日弥撒期间不接待。 */
  public get jordanAvailable(): boolean {
    return C.npc.Jordan?.init === 1 && !V.daily.jordan.leftAfterRitualReport && !['night', 'dusk'].includes(Time.dayState) && !(Time.weekDay === 1 && Time.hour >= 11 && Time.hour < 13);
  }

  private jordanFree(end: DateTime): boolean {
    return this.jordanAvailable && !['night', 'dusk'].includes(end.dayState) && !(Time.weekDay === 1 && Time.hour < 11 && end.hour >= 11);
  }

  public get canMeetJordan(): boolean {
    return this.free(20) && this.jordanFree(new DateTime(Time.date).addMinutes(20));
  }

  /** 同行时借用原版地点覆盖，结束后恢复出发前的安排，零分钟表示结束。 */
  public visit(minutes: number): void {
    const state = V.Romance.robin.temple;
    if (minutes > 0) {
      state.visit_override ??= V.robin.locationOverride || { location: 'orphanage', during: [] };
      const endHour = new DateTime(Time.date).addMinutes(minutes).hour;
      const during = Array.from({ length: endHour - Time.hour + 1 }, (_, hour) => Time.hour + hour);
      V.robin.locationOverride = { location: 'temple', during };
    } else if (state.visit_override) {
      if (V.robin.locationOverride?.location === 'temple') V.robin.locationOverride = state.visit_override;
      state.visit_override = null;
    }
  }

  /** 互动只使用未隐藏的部位，更多转化停用后不读取残留的转化等级。 */
  public get forms(): RobinTempleForm[] {
    const parts = V.transformationParts;
    const visible = (name: string, part: string): boolean => {
      const value = parts?.[name]?.[part];
      return typeof value === 'string' && value !== 'hidden' && value !== 'disabled';
    };
    const forms: RobinTempleForm[] = [];
    if (V.fox >= 6 && visible('fox', 'tail')) forms.push('fox');
    if (V.wolfgirl >= 6 && visible('wolf', 'ears')) forms.push('wolf');
    if (V.cat >= 6 && visible('cat', 'ears')) forms.push('cat');
    if (V.harpy >= 6 && visible('bird', 'wings')) forms.push('bird');
    if (V.cow >= 6 && visible('cow', 'horns')) forms.push('cow');
    return forms;
  }

  private dailyUpdate(day: number): void {
    const state = V.Romance.robin.temple;
    if (!state || !this.available) return;
    if (state.stage === 'scheduled' || state.stage === 'failed') {
      state.assessment_bonus = Math.min(15, state.assessment_bonus + (state.pendant ? 3 : 1));
      return;
    }
    if (!this.member) return;
    // 罗宾的信仰在中立区间之外逐日变化。
    const faith = this.faith;
    if (faith >= 20) this.faith++;
    else if (faith <= -20) this.faith--;
    this.reviewFaith(day);
  }

  /** 信仰或动摇达到 20 时以 35% 概率触发转折，同一天只抽取一次。 */
  public reviewFaith(day = Time.days): void {
    const state = V.Romance.robin.temple;
    const robin = C.npc.Robin;
    if (!state || !this.member || robin?.init !== 1) return;
    // 以净信念判定并维持两侧互斥，避免直接修改 NPC 数值后分支各自成立。
    const faith = this.faith;
    this.faith = faith;
    const band = faith >= 20 ? 'belief' : faith <= -20 ? 'doubt' : 'steady';
    if (band === 'steady') {
      state.faith_band = 'steady';
      state.faith_transition = '';
      return;
    }
    if (state.faith_transition && state.faith_transition !== band) state.faith_transition = '';
    if (band === state.faith_band || state.faith_review_day === day) return;
    state.faith_review_day = day;
    if (this.core.get('DeadwoodReblooms')!.random.int(1, 100) > 35) return;
    state.faith_band = band;
    state.faith_transition = band;
  }

  /** 沿用原版规则：拒绝、坦白和检查失败均立即进入共同净化。 */
  public startPunishment(joint = false): void {
    const state = V.Romance.robin.temple;
    if (state.punish || state.temple_promised !== 'Robin' || (joint && V.templePromised !== 'Sydney')) return;
    const partner = () => ({ pain: 2, arousal: 0, hold: 0, belt: 0, hit: 0, plead: 0, touch: 0 });
    state.punish = {
      joint,
      started: false,
      robin_trauma: 0,
      robin_comfort: 0,
      timer: 16,
      repeats: 0,
      phase: 1,
      action: '',
      result: 'active',
      cause: '',
      cause_target: '',
      choice: 'close',
      target: 'Robin',
      partners: joint ? { Robin: partner(), Sydney: partner() } : { Robin: partner() }
    };
  }

  /** 沿用原版的 16/14 回合、同伴阈值 6 和十次失败结束规则。 */
  public punishmentRound(): void {
    const p: RobinTemplePunishment | null = V.Romance.robin.temple.punish;
    if (!p || p.result !== 'active') return;
    for (const partner of Object.values(p.partners)) {
      partner.pain = Math.max(0, partner.pain);
      partner.arousal = Math.max(0, partner.arousal + 1);
    }
    p.timer--;
    if (V.stress >= V.stressmax) {
      p.result = 'hospital';
      p.cause = 'hospital';
    } else if (p.timer <= 0) {
      p.result = 'passed';
      p.cause = 'passed';
    } else if (V.pain >= 100 && V.willpowerpain === 0) {
      p.result = 'rest';
      p.cause = 'pain';
      p.repeats++;
    } else if (V.arousal >= V.arousalmax) {
      p.result = 'rest';
      p.cause = 'arousal';
      p.repeats++;
    } else {
      const names = ['Robin', 'Sydney'] as const;
      const painTarget = names.find(name => (p.partners[name]?.pain ?? -1) >= 6);
      const arousalTarget = names.find(name => (p.partners[name]?.arousal ?? -1) >= 6);
      const target = painTarget ?? arousalTarget;
      if (target) {
        p.result = 'rest';
        p.cause = painTarget ? 'partnerPain' : 'partnerArousal';
        p.cause_target = target;
        p.repeats++;
      } else {
        // 按本轮参与者抽取动作，三人净化时包含悉尼。
        const actions: RobinTemplePunishment['action'][] = ['Player', 'Robin', ...(p.joint ? ['Sydney' as const] : []), 'Vibrate'];
        p.action = p.action === '' ? 'Player' : actions[random(1, actions.length) - 1];
      }
    }
  }

  /** 选择只影响当前净化的参与者，PC 数值效果由原版宏在链接内执行。 */
  public punishmentChoice(choice: RobinTemplePunishment['choice'], target: RobinTemplePunishment['target'] = 'both'): boolean {
    const p: RobinTemplePunishment | null = V.Romance.robin.temple.punish;
    if (!p || p.result !== 'active') return false;
    const names = target === 'both' ? (Object.keys(p.partners) as ('Robin' | 'Sydney')[]) : [target];
    const partners = names.flatMap(name => (p.partners[name] ? [p.partners[name]] : []));
    if (partners.length !== names.length) return false;
    const limit = choice === 'hit' || choice === 'plead' ? 4 : 5;
    if (choice !== 'close' && partners.some(npc => npc[choice] >= limit)) return false;
    if (choice === 'hit' && !names.includes(p.action as 'Robin' | 'Sydney')) return false;
    if (choice === 'plead' && p.action !== 'Player') return false;
    if (choice === 'touch' && partners.some(npc => npc.touch > 0 && !hasSexStat('promiscuity', npc.touch + 1))) return false;
    p.choice = choice;
    p.target = target;
    if (names.includes('Robin') && (choice === 'hold' || choice === 'hit')) p.robin_comfort = Math.min(6, (p.robin_comfort ?? 0) + 1);
    for (const npc of partners) {
      if (choice !== 'close') npc[choice]++;
      if (choice === 'hold') npc.pain--;
      else if (choice === 'belt') npc.arousal -= 2;
      else if (choice === 'touch') npc.pain -= 4;
      // 原版先将行动后的负数归零，再判断下一次鞭打是否有人代受。
      npc.pain = Math.max(0, npc.pain);
      npc.arousal = Math.max(0, npc.arousal);
    }
    return true;
  }

  /** 沿用原版互相挡鞭的条件，罗宾与悉尼分别结算。 */
  public punishmentAttack(): string {
    const p: RobinTemplePunishment | null = V.Romance.robin.temple.punish;
    if (!p || p.result !== 'active') return '';
    if (p.action === 'Player') {
      const defenders = Object.entries(p.partners).filter(([, npc]) => npc.pain <= 3 && (V.pain >= 50 || npc.arousal >= 4));
      if (defenders.length) {
        for (const [, npc] of defenders) {
          npc.pain += 2;
          npc.arousal--;
        }
        if (defenders.some(([name]) => name === 'Robin')) p.robin_trauma = Math.min(20, (p.robin_trauma ?? 16) + 1);
        return defenders.map(([name]) => name).join(',');
      }
      return 'Player';
    }
    if (p.action === 'Vibrate') {
      for (const npc of Object.values(p.partners)) npc.arousal++;
      return 'Vibrate';
    }
    if (p.action === 'Robin' || p.action === 'Sydney') {
      if (p.choice === 'hit') return 'blocked';
      const npc = p.partners[p.action];
      if (npc) {
        npc.pain += 2;
        npc.arousal--;
        if (p.action === 'Robin') p.robin_trauma = Math.min(20, (p.robin_trauma ?? 16) + 1);
      }
      return p.action;
    }
    return '';
  }

  /** 沿用原版重试规则：休息后恢复 14 回合，累计十次失败则结束净化。 */
  public punishmentRest(): void {
    const p: RobinTemplePunishment | null = V.Romance.robin.temple.punish;
    if (!p || p.result !== 'rest') return;
    for (const npc of Object.values(p.partners)) {
      // 原版先减去恢复值，下一回合增加情欲后才归零，不能在休息时提前截断。
      npc.pain -= 4;
      npc.arousal -= 4;
      npc.hold = npc.belt = npc.hit = npc.plead = npc.touch = 0;
    }
    p.timer = 14;
    p.result = p.repeats >= 10 ? 'passed' : 'active';
    p.cause = p.result === 'passed' ? 'passed' : '';
    p.cause_target = '';
  }

  /** 正常结束和送医均只结算一次创伤，未完成的净化保留存档进度。 */
  public finishPunishment(): boolean {
    const state = V.Romance.robin.temple;
    const p: RobinTemplePunishment | null = state.punish;
    if (!p || (p.result !== 'passed' && p.result !== 'hospital')) return false;
    // 支持沿用原版安慰的恢复倍率，净增交给 npcincr 限幅，避免先到顶再减而反降。
    const trauma = Math.clamp(p.robin_trauma ?? (p.started ? 16 : 0), 0, 20);
    const comfort = -Math.round(-Math.clamp(p.robin_comfort ?? 0, 0, 6) * (V.robin.traumaHealMultiplier || 1));
    if (trauma > 0) {
      this.core.SugarCube.Wikifier.wikifyEval(`<<npcincr Robin trauma ${Math.max(0, trauma - comfort)}>>`);
      C.npc.Robin.comforted = 0;
    }
    delete V.templetest;
    V.player.virginity.temple = true;
    C.npc.Robin.virginity.temple = true;
    if (p.joint) {
      C.npc.Sydney.virginity.temple = true;
      V.daily.sydney.punish = 1;
    }
    state.punish = null;
    return true;
  }
}

export default RobinTemple;
