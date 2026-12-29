import Invitations from '../../DeadwoodReblooms/Invitations';
import Duty from './Temple/Duty';
import Choir from './Temple/Choir';
import Trial from './Temple/Trial';
import Clasp from './Temple/Clasp';
import Penance, { type PenanceState } from './Temple/Penance';
import SecretPromise, { type SecretPromiseState } from './Temple/SecretPromise';
import type Robin from '../Robin';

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
  punish: PenanceState | null;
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

export default class RobinTemple {
  public readonly duty = new Duty(this);
  public readonly choir = new Choir(this);
  public readonly trial = new Trial(this);
  public readonly secret = new SecretPromise(this);
  public readonly clasp = new Clasp(this);
  public readonly penance = new Penance(this);
  private readonly dailyHurt = new WeakMap<DateTime, number>();

  public get publicPromise(): string {
    return V.Romance.robin.temple.dual_promise ? V.Romance.robin.temple.secret.first : V.Romance.robin.temple.temple_promised || V.templePromised;
  }

  public constructor(
    public readonly core: typeof maplebirch,
    public readonly robin: Robin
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

  /** 社交头像和侧栏都看罗宾的日程，试炼前同行不穿教袍。 */
  public get habit() {
    if (this.duty.present) return this.bunk ? 'monk' : 'initiate';
  }

  /** 守夜晋升为修士后解锁床铺，承诺仪式不替代晋升。 */
  public get bunk(): boolean {
    return this.rank === 'monk';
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

  /** 只预测行程是否撞上既有事务，员工不自动替罗宾取消看店日程。 */
  public free(minutes: number): boolean {
    return (this.canTalk || this.canPray || this.duty.shift === 'quarters') && minutes > 0 && this.fits(minutes);
  }

  public fits(minutes: number, finish = new DateTime(Time.date).addMinutes(minutes)): boolean {
    const start = Time.hour * 60 + Time.minute;
    const end = start + minutes;
    if (end > 21 * 60 || (Time.schoolDay && start < 16 * 60 && end >= 8 * 60)) return false;
    const robin = this.robin;
    if (robin.schedule.vigil(finish)) return false;
    if (robin.tutoring.overlaps(start, end)) return false;
    if (robin.schedule.shop(finish)) return false;
    if (Time.isWeekEnd() && start < 9 * 60 && end >= 9 * 60 && (Weather.precipitation !== 'rain' || robin.sheltered)) return false;
    if (Invitations.robinBusy(start, end)) return false;
    if (V.englishPlay === 'ongoing' && V.englishPlayDays === 0 && start < 17 * 60 && end >= 17 * 60) return false;
    if (V.halloween === 1 && Time.monthDay === 31 && start < 16 * 60 && end >= 16 * 60) return false;
    return true;
  }

  /** 约旦的办理时段沿用原版 Time 日夜状态，周日弥撒期间不接待。 */
  public get jordanAvailable(): boolean {
    return C.npc.Jordan?.init === 1 && !V.daily.jordan.leftAfterRitualReport && !['night', 'dusk'].includes(Time.dayState) && !(Time.weekDay === 1 && Time.hour >= 11 && Time.hour < 13);
  }

  public jordanFree(end: DateTime): boolean {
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
    const forms: RobinTempleForm[] = [];
    const visible = isTransformationPartEnabled;
    if (V.fox >= 6 && visible('fox', 'tail')) forms.push('fox');
    if (V.wolfgirl >= 6 && visible('wolf', 'ears')) forms.push('wolf');
    if (V.cat >= 6 && visible('cat', 'ears')) forms.push('cat');
    if (V.cow >= 6 && visible('cow', 'horns')) forms.push('cow');
    if (maplebirch.get('MoreTransformations')) {
      const { horse, whale, raven } = V.maplebirch.transformation;
      if (horse.level >= 6 && visible('horse', 'tail')) forms.push('horse');
      if (whale.level >= 6 && visible('whale', 'fins')) forms.push('whale');
      if (raven.level >= 6 && visible('raven', 'wings')) forms.push('raven');
    }
    if (!forms.includes('raven') && V.harpy >= 6 && visible('bird', 'wings')) forms.push('bird');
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
}
