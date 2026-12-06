import SecretPromise from './Temple/SecretPromise';
import type { RobinTempleForm, RobinTemplePunishment, RobinTempleState } from '../../constants/romance/robin/temple';
import type Robin from '../Robin';

class RobinTemple {
  public readonly secret = new SecretPromise(this);
  private readonly dailyHurt = new WeakMap<DateTime, number>();

  public get publicPromise(): string {
    return this.state.dual_promise ? this.secret.state.first : this.state.temple_promised || V.templePromised;
  }

  public constructor(
    public readonly core: typeof maplebirch,
    private readonly robin: Robin
  ) {}

  public get state(): RobinTempleState {
    return this.robin.state.temple;
  }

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
    this.core.tool.onInit(() => {
      // 前景只更换神殿衣装，底图继续使用头像模块的关系表情。
      this.core.get('MoreLoveInterestsAndNPCAvatars')?.avatars.overlay('Robin', npc => {
        if (!this.member || window.getRobinLocation() !== 'temple') return;
        return { hideAccessory: true, src: `img/misc/icon/social/robin/temple_${npc.pronoun === 'm' ? 'm' : 'f'}.png` };
      });
    });
    const daily = () => this.core.get('Romance')?.robin.temple === this && !V.statFreeze && !V.frozenValues && !V.replayScene;
    // 框架在本次耗时前后共用 prevDate，临时计时也能区分嵌套耗时，不写入存档。
    this.core.dynamic.regTimeEvent('onBefore', ':deadwood-reblooms-robin-temple-start', {
      cond: daily,
      action: ({ prevDate }) => {
        if (V.robin) this.dailyHurt.set(prevDate!, V.robin.timer.hurt);
      }
    });
    this.core.dynamic.regTimeEvent('onDay', ':deadwood-reblooms-robin-temple-daily', {
      exact: true,
      cond: daily,
      action: ({ prevDate, currentDate }) => {
        const seconds = TimeConstants.secondsPerDay;
        const days = Math.floor(currentDate!.timeStamp / seconds) - Math.floor(prevDate!.timeStamp / seconds);
        if (this.state.chastity_timer > 0) this.state.chastity_timer = Math.max(0, this.state.chastity_timer - days);
        // onDay 跨多日只通知一次，各日贡献按日期副本结算，不改动全局时间。
        const date = new DateTime(currentDate!).addDays(1 - days);
        const hurt = this.dailyHurt.get(prevDate!);
        this.dailyHurt.delete(prevDate!);
        for (let offset = 1; offset <= days; offset++, date.addDays(1)) {
          // 原版每天先减少一次伤病计时，恢复前的日子不补算贡献与信仰。
          if (hurt !== undefined && hurt <= offset) this.dailyUpdate(date, Time.days - days + offset);
        }
      }
    });
  }

  public get member(): boolean {
    return ['member', 'approved', 'promised'].includes(V.Romance?.robin?.temple?.stage ?? 'none');
  }

  /** 宿舍工作表中的实际劳动，祈祷、守夜、上课和同行期间不代做清扫。 */
  public get templeWork(): 'garden' | 'quarters' | '' {
    if (!this.member || !this.available || this.state.punish || V.replayScene || V.statFreeze || T.robinTempleWork) return '';
    if (Time.schoolDay || Time.isWeekEnd() || window.getRobinLocation() !== 'temple') return '';
    if (Time.hour >= 9 && Time.hour < 11) return 'garden';
    return Time.hour >= 13 && Time.hour < 16 ? 'quarters' : '';
  }

  /** 在原版逐小时循环中执行，不因重绘或重返宿舍补算。 */
  public maintain(): void {
    const work = this.templeWork;
    if (!work) return;
    const field = work === 'garden' ? 'temple_garden' : 'temple_quarters';
    if (Number.isFinite(V[field])) V[field] = Math.min(100, V[field] + 1);
  }

  /** 当前路线的身份来自入殿与晋升结果，不另存一份等级。 */
  public get rank(): 'prospective' | 'monk' | 'initiate' {
    if (!this.member) return 'prospective';
    if (this.state.vigil_result !== 'passed') return 'initiate';
    return 'monk';
  }

  /** 守夜晋升为修士后解锁床铺，承诺仪式不替代晋升。 */
  public get bunk(): boolean {
    return this.rank === 'monk';
  }

  /** 任一月检日历到期时共同检查。缺席时保留两个计时器。 */
  public get examinationPending(): boolean {
    const state = this.state;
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
    if (!this.examinationPending || (this.state.dual_promise && V.daily?.sydney?.punish === 1)) return false;
    return this.state.punish?.result === 'active' ? this.robin.available && C.npc.Robin.state === 'active' : this.available;
  }

  public resetExamination(): void {
    const state = this.robin.state?.temple;
    if (!state || (this.publicPromise !== 'Robin' && !state.dual_promise) || V.replayScene || V.statFreeze || V.frozenValues) return;
    state.chastity_timer = V.temple_chastity_timer;
    state.monthly_checked = true;
  }

  /** 未承诺且保有初次贞洁时，拆除沿用原版神殿的 £80 捐赠。 */
  public get claspFee(): number {
    return this.state.temple_promised !== 'Robin' && C.npc.Robin.virginity.vaginal === true && C.npc.Robin.virginity.penile === true ? 8000 : 0;
  }

  /** 沿用旧模组的白天办理流程，约旦缺席或弥撒期间等待。 */
  public get claspReady(): boolean {
    return this.member && this.available && window.getRobinLocation() === 'temple' && this.jordanAvailable;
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

  private get playerReady(): boolean {
    return (
      ['initiate', 'monk', 'priest'].includes(V.temple_rank) &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      !V.combat &&
      !V.possessed &&
      !V.nextPassageCheck &&
      !V.replayScene &&
      !V.statFreeze &&
      !window.isPregnancyEnding()
    );
  }

  public get residence() {
    return this.core.get('Finance')?.realEstate.residents.address('Robin');
  }

  public get home(): boolean {
    const property = this.residence;
    return this.available && !!property && window.getRobinLocation() === 'deadwood_home';
  }

  /** 房间里的对话沿用原版实际地点，不把上学、工作或住院中的罗宾拉回来。 */
  public get canTalk(): boolean {
    if (!this.playerReady || !this.available) return false;
    const location = window.getRobinLocation();
    if (V.location === 'home') return location === 'orphanage';
    const estate = this.core.get('Finance')?.realEstate;
    const address = this.residence;
    if (V.location !== 'deadwood_home' || location !== 'deadwood_home' || !address || address.id !== estate?.current?.id) return false;
    return (Time.hour >= 7 && Time.hour < 21) || estate.outings.home('Robin', address.id) === true;
  }

  public get canPray(): boolean {
    return this.member && this.playerReady && this.available && window.getRobinLocation() === 'temple' && Time.hour >= 11 && Time.hour < 20 && !(Time.weekDay === 1 && Time.hour < 13);
  }

  public get canJoinChoir(): boolean {
    return this.member && this.available && C.npc.Robin.love >= 20 && Boolean(V.Temple?.choir?.joined) && !this.state.choir;
  }

  public get canPractiseChoir(): boolean {
    return this.member && this.available && Boolean(this.state.choir) && this.state.choir_practice_day !== Time.days && !(Time.weekDay === 1 && Time.hour >= 11 && Time.hour < 13);
  }

  public get choirMassActive(): boolean {
    return this.member && this.available && Boolean(this.state.choir) && C.npc.Robin?.state === 'active' && !this.state.punish && this.state.mass.day === Time.days && this.state.mass.robin;
  }

  /** 只预测行程是否撞上既有事务，员工不自动替罗宾取消看店日程。 */
  public free(minutes: number): boolean {
    if (!(this.canTalk || this.canPray) || !Number.isFinite(minutes) || minutes <= 0) return false;
    const start = Time.hour * 60 + Time.minute;
    const end = start + minutes;
    if (end > 21 * 60 || (Time.schoolDay && start < 16 * 60 && end >= 8 * 60)) return false;
    const robin = this.robin;
    if (robin.state.tutor && Time.schoolDay && robin.tutoring.lessonDays.includes(Time.weekDay) && start < 18 * 60 + 30 && end >= 17 * 60 + 30) return false;
    const shopStart = !Time.schoolDay && !Time.isWeekEnd() ? (this.member ? 16 : 9) * 60 : 18 * 60 + 30;
    if (robin.state.shop && start < 21 * 60 && end >= shopStart) return false;
    const rainStall = Time.season === 'winter' ? robin.state.chocolate >= 1 : robin.state.lemonade >= 1;
    if (Time.isWeekEnd() && start < 9 * 60 && end >= 9 * 60 && (Weather.precipitation !== 'rain' || rainStall)) return false;
    if (start < 16 * 60 + 30 && end >= 16 * 60 + 30) {
      const watering =
        V.robin.autoWater &&
        C.npc.Robin.trauma < 50 &&
        Weather.precipitation !== 'rain' &&
        (Weather.precipitation !== 'snow' || V.alex_greenhouse >= 3) &&
        orphanagePlotsPlanted() &&
        !orphanagePlotsWatered();
      if (!V.daily.robin.bath || watering) return false;
    }
    if (V.englishPlay === 'ongoing' && V.englishPlayDays === 0 && start < 17 * 60 && end >= 17 * 60) return false;
    if (V.halloween === 1 && Time.monthDay === 31 && start < 16 * 60 && end >= 16 * 60) return false;
    return true;
  }

  /** 约旦的办理时段沿用原版 Time 日夜状态，周日弥撒期间不接待。 */
  public get jordanAvailable(): boolean {
    return C.npc.Jordan?.init === 1 && V.daily.jordanMissing !== 1 && !['night', 'dusk'].includes(Time.dayState) && !(Time.weekDay === 1 && Time.hour >= 11 && Time.hour < 13);
  }

  /** 同行和问询共需二十分钟，预留原版日程边界，预测只修改日期副本。 */
  public get canMeetJordan(): boolean {
    if (!this.free(20) || !this.jordanAvailable) return false;
    const end = new DateTime(Time.date).addMinutes(20);
    if (['night', 'dusk'].includes(end.dayState)) return false;
    if (Time.weekDay === 1 && Time.hour < 11 && end.hour >= 11) return false;
    return true;
  }

  /** 同行时借用原版地点覆盖，结束后恢复出发前的安排，零分钟表示结束。 */
  public visit(minutes: number): void {
    const state = this.state;
    if (minutes > 0) {
      state.visit_override ??= V.robinlocationoverride || { location: 'orphanage', during: [] };
      const endHour = new DateTime(Time.date).addMinutes(minutes).hour;
      const during = Array.from({ length: endHour - Time.hour + 1 }, (_, hour) => Time.hour + hour);
      V.robinlocationoverride = { location: 'temple', during };
    } else if (state.visit_override) {
      if (V.robinlocationoverride?.location === 'temple') V.robinlocationoverride = state.visit_override;
      state.visit_override = null;
    }
  }

  /** 预约到期后保留至实际参加，健康、约旦缺席或时段不符都不结算。 */
  public get assessmentReady(): boolean {
    return (
      this.state.stage === 'scheduled' &&
      Time.days >= this.state.exam_day &&
      this.playerReady &&
      this.available &&
      window.getRobinLocation() !== 'deadwood_outing' &&
      (!V.robinlocationoverride?.during?.includes(Time.hour) || V.robinlocationoverride.location === 'temple') &&
      this.jordanAvailable &&
      Time.hour >= 6 &&
      (Time.hour < 8 || (!Time.schoolDay && Time.hour < 18))
    );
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
    const transformations = this.core.get('MoreTransformations');
    if (transformations) {
      if (V.maplebirch?.transformation?.horse?.level >= 6 && visible('horse', 'tail')) forms.push('horse');
      if (V.maplebirch?.transformation?.whale?.level >= 6 && visible('whale', 'fins')) forms.push('whale');
      if (V.maplebirch?.transformation?.raven?.level >= 6 && visible('raven', 'wings')) forms.push('raven');
    }
    return forms;
  }

  private dailyUpdate(date: DateTime, day: number): void {
    const state = this.state;
    if (!state || !this.available) return;
    if (state.stage === 'scheduled' || state.stage === 'failed') {
      state.assessment_bonus = Math.min(15, state.assessment_bonus + (state.pendant ? 3 : 1));
      return;
    }
    if (!this.member) return;
    // 罗宾的信仰在中立区间之外逐日变化，贡献按上学与休息日增减。
    const faith = this.faith;
    if (faith >= 20) this.faith++;
    else if (faith <= -20) this.faith--;
    this.reviewFaith(day);
    const schoolDay = Time.isSchoolDay(date);
    const increment = date.weekDay === 1 ? 3 : !schoolDay && !date.weekEnd ? 2 : !schoolDay ? 1 : -1;
    state.grace = Math.max(0, Math.min(100, state.grace + increment * (state.pendant && increment >= 0 ? 2 : 1)));
  }

  /** 信仰或动摇达到 20 时以 35% 概率触发转折，同一天只抽取一次。 */
  public reviewFaith(day = Time.days): void {
    const state = this.state;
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
    if (this.core.get('DeadwoodReblooms')!.rng > 35) return;
    state.faith_band = band;
    state.faith_transition = band;
  }

  /** 每次预约只结算一次，避免重访结果页面时重新抽取火焰考验结果。 */
  public assess(): boolean {
    const state = this.state;
    const robin = C.npc.Robin;
    if (!this.assessmentReady) return false;
    this.visit(1);
    if (state.assessment_day === state.exam_day) return true;
    state.assessment_day = state.exam_day;
    state.assessment_fire = robin.virginity.vaginal !== true || robin.virginity.penile !== true;
    if (!state.assessment_fire) {
      state.assessment_passed = true;
      return true;
    }
    const threshold = robin.dom >= 100 ? 35 : robin.dom >= 90 ? 55 : robin.dom >= 80 ? 75 : 95;
    state.assessment_passed = this.core.get('DeadwoodReblooms')!.rng + state.assessment_bonus >= threshold;
    return true;
  }

  /** 沿用原版规则：拒绝、坦白和检查失败均立即进入共同净化。 */
  public startPunishment(joint = false): void {
    const state = this.state;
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
    const p: RobinTemplePunishment | null = this.state.punish;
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
    const p: RobinTemplePunishment | null = this.state.punish;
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
    const p: RobinTemplePunishment | null = this.state.punish;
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
    const p: RobinTemplePunishment | null = this.state.punish;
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
    const state = this.state;
    const p: RobinTemplePunishment | null = state.punish;
    if (!p || (p.result !== 'passed' && p.result !== 'hospital')) return false;
    // 支持沿用原版安慰的恢复倍率，净增交给 npcincr 限幅，避免先到顶再减而反降。
    const trauma = Math.clamp(p.robin_trauma ?? (p.started ? 16 : 0), 0, 20);
    const comfort = -Math.round(-Math.clamp(p.robin_comfort ?? 0, 0, 6) * (V.robinTraumaMultiplier || 1));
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

  public get templeTime(): boolean {
    if (!this.member || !this.available || V.replayScene || V.statFreeze || V.frozenValues) return false;

    const outings = this.core.get('Finance')?.realEstate.outings;
    const ride = this.core.get('Transport')?.state.commute;
    if ((outings?.travelling && outings.plan?.name === 'Robin') || (ride?.boarded && !ride.arrived && ride.npc === 'Robin')) return false;
    if (V.englishPlay === 'ongoing' && V.englishPlayDays === 0 && Time.hour >= 17 && Time.hour < 21) return false;
    if (V.halloween === 1 && Time.monthDay === 31 && Time.hour >= 16 && Time.hour < 19) return false;
    const residence = this.residence;
    const visit = outings?.state.visits.Robin;
    // 约好回家的当晚保留已有来访记录，白天仍依原版职责出门。
    if ((Time.hour >= 20 || Time.hour < 7) && visit?.property === residence?.id && visit?.at === 'deadwood_home' && visit.until > Time.date.timeStamp) return false;
    const livesWithPlayer = Boolean(residence);
    const overnight = this.bunk && !livesWithPlayer && ((Time.weekDay === 7 && Time.hour >= 21) || (Time.weekDay === 1 && Time.hour < 7));
    const sundayService = Time.weekDay === 1 && Time.hour >= 11 && Time.hour < 13;
    const freeWeekday = !Time.schoolDay && !Time.isWeekEnd() && Time.hour >= 9 && Time.hour < 16;
    const shopOpen = this.robin.state.shop && (Time.hour > 18 || (Time.hour === 18 && Time.minute >= 30)) && Time.hour < 21;
    const vigil = this.state.vigil_result !== 'passed' && (!shopOpen || this.state.vigil_attending) && ((Time.weekDay === 1 && Time.hour >= 20) || (Time.weekDay === 2 && Time.hour < 7));
    return overnight || sundayService || freeWeekday || vigil;
  }
}

export default RobinTemple;
