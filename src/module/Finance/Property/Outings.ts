import type RealEstate from './RealEstate';

export type OutingActivity = 'meal' | 'shopping' | 'walk';
const meetingWindow = 1800;
const rebookingWindow = 7 * 86400;
const cafeOrders = ['Cafe Coffee', 'Cafe Eat', 'Cafe Pancakes', 'Cafe Cream Bun'];
const memoryKey = 'deadwood-reblooms:outing';
interface OutingMemory {
  property: string;
  activity: OutingActivity;
  cafe_result?: 'order' | 'chat';
}
export interface PropertyOutingState {
  plan: {
    name: string;
    property: string;
    day: number;
    hour: number;
    at: number;
    activity: OutingActivity;
    stage: 'offered' | 'booked' | 'postponed' | 'out' | 'visit' | 'return' | 'done' | 'cancelled' | 'missed';
    intimate?: boolean;
    source?: 'partner';
    offered_at?: number;
    rescheduled_for_conflict?: boolean;
    cafe_result?: 'order' | 'chat';
  } | null;
  visits: Record<string, { property: string; until: number; at: string }>;
  note: { name: string; property: string; day: number; kind: 'outing' | 'temple'; short: boolean; done: boolean; on_foot?: true } | null;
  offer_day: number;
}

/** 房屋只保存约定和短暂来访，道路、车辆、费用与正文沿用已有模块。 */
export default class PropertyOutings {
  public constructor(
    private readonly estate: RealEstate,
    private readonly core: typeof maplebirch
  ) {}

  public preInit(): void {
    this.core.on(':passagestart', passage => this.advance(passage.title));
  }

  public valid(name: string, property: string): boolean {
    if (V.replayScene || V.statFreeze || !this.estate.residents.available(name) || this.estate.residents.address(name)?.id !== property) return false;
    if (name === 'Robin') return true;
    if (name === 'Sydney') {
      const festival = (Time.month === 10 && Time.monthDay === 31) || (Time.month === 12 && Time.monthDay === 25);
      return !festival;
    }
    return ['Whitney', 'Kylar'].includes(name);
  }

  public get live(): boolean {
    const { plan } = V.Finance.real_estate.outings;
    return !!plan && ['offered', 'booked', 'postponed', 'out', 'visit', 'return'].includes(plan.stage) && this.valid(plan.name, plan.property);
  }

  public get travelling(): boolean {
    return this.live && ['out', 'visit', 'return'].includes(V.Finance.real_estate.outings.plan!.stage);
  }

  public get days(): number[] {
    const today = this.day(Time.date.timeStamp);
    return Array.from({ length: 7 }, (_, index) => today + index + 1).filter(day => [1, 7].includes(new DateTime(Time.startDate).addDays(day).weekDay));
  }

  private hour(name: string, day: number): number | null {
    const date = new DateTime(this.at(day, 18));
    const weekDay = date.weekDay;
    // 原版在午夜扣减演出倒计时，罗宾和悉尼在演出当晚 17:00–21:00 有安排。
    if (['Robin', 'Sydney'].includes(name) && V.englishPlay === 'ongoing' && V.englishPlayDays === day - this.day(Time.date.timeStamp)) return null;
    if (!['Robin', 'Sydney'].includes(name)) return 18;
    if ((date.month === 10 && date.day === 31) || (date.month === 12 && date.day === 25)) return null;
    if (name === 'Robin') {
      return 18;
    }
    if ((weekDay === 7 && V.adultshopopeningsydney) || (weekDay === 1 && V.sydney.rank === 'initiate')) return null;
    return weekDay === 7 ? 20 : 19;
  }

  private isCafeWalk(name: string, property: string | undefined, activity: OutingActivity): boolean {
    return name === 'Robin' && property === 'cliff' && activity === 'meal';
  }

  public walksToCafe(name: string, activity: OutingActivity): boolean {
    return this.isCafeWalk(name, this.estate.current?.id, activity);
  }

  public get cafeWalk(): boolean {
    const plan = V.Finance.real_estate.outings.plan;
    return !!plan && this.isCafeWalk(plan.name, plan.property, plan.activity);
  }

  public get canPlan(): boolean {
    return this.partners.length > 0;
  }

  public get partners(): string[] {
    const property = this.estate.current;
    if (!property) return [];
    return this.estate.household.home.map(resident => resident.id).filter(name => this.present(name, property.id));
  }

  public slots(name: string, day: number): { activity: OutingActivity; hour: number }[] {
    const hour = this.hour(name, day);
    if (hour === null) return [];
    const slots: { activity: OutingActivity; hour: number }[] = [
      { activity: 'walk', hour },
      { activity: 'shopping', hour }
    ];
    if (this.walksToCafe(name, 'meal')) slots.unshift({ activity: 'meal', hour });
    return slots;
  }

  private at(day: number, hour: number): number {
    const date = new DateTime(Time.startDate).addDays(day);
    return new DateTime(date.year, date.month, date.day, hour).timeStamp;
  }

  private day(at: number): number {
    const start = Time.startDate;
    const midnight = new DateTime(start.year, start.month, start.day).timeStamp;
    return Math.floor((at - midnight) / 86400);
  }

  private present(name: string, property: string): boolean {
    const end = name === 'Sydney' ? 6 : 7;
    return (
      !V.combat &&
      !V.possessed &&
      !V.eventforced &&
      !V.frozenValues &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      this.valid(name, property) &&
      this.estate.current?.id === property &&
      this.estate.residents.home(property).some(resident => resident.id === name) &&
      (Time.hour >= end || Time.hour * 60 + Time.minute + 5 <= end * 60)
    );
  }

  public get choices(): OutingActivity[] {
    const plan = V.Finance.real_estate.outings.plan;
    if (!plan) return [];
    return this.slots(plan.name, this.day(plan.at))
      .filter(slot => slot.hour === plan.hour)
      .map(slot => slot.activity);
  }

  public get cafeOpen(): boolean {
    return V.chef_state !== 8 && !(V.chef_state === 7 && V.chef_rework <= 30);
  }

  public get offer(): PropertyOutingState['plan'] {
    const plan = V.Finance.real_estate.outings.plan;
    return plan?.stage === 'offered' &&
      plan.at > Time.date.timeStamp &&
      Time.date.timeStamp < (plan.offered_at ?? 0) + 86400 &&
      this.choices.includes(plan.activity) &&
      this.present(plan.name, plan.property)
      ? plan
      : null;
  }

  /** 由既有的居家日常入口提出邀约，刷新正文不会重新抽选。 */
  public propose(): boolean {
    const { outings } = V.Finance.real_estate;
    const property = this.estate.current;
    if (
      !property ||
      this.core.passage.title !== 'Deadwood Reblooms Property Home' ||
      this.live ||
      this.canReschedule ||
      this.note ||
      this.memory ||
      this.estate.banquet.active ||
      outings.offer_day > Math.floor(Time.days) - 7
    )
      return false;
    const candidates = this.estate.residents.home(property.id).flatMap(resident => {
      const name = resident.id;
      if (!window.isLoveInterest(name) || !this.present(name, property.id) || (name === 'Robin' && C.npc.Robin.trauma >= 80)) return [];
      for (const day of this.days) {
        const slots = this.slots(name, day);
        const preferred = name === 'Robin' ? 'meal' : name === 'Sydney' || name === 'Whitney' ? 'shopping' : 'walk';
        const slot = slots.find(slot => slot.activity === preferred) ?? slots.find(slot => slot.activity === 'walk');
        if (slot) return [{ name, day, ...slot }];
      }
      return [];
    });
    if (!candidates.length) return false;
    const pick = this.core.SugarCube.Scripting.evalJavaScript('random') as (min: number, max: number) => number;
    const { name, day, hour, activity } = candidates[pick(0, candidates.length - 1)];
    outings.plan = {
      name,
      property: property.id,
      day,
      hour,
      at: this.at(day, hour),
      activity,
      stage: 'offered',
      source: 'partner',
      offered_at: Time.date.timeStamp
    };
    outings.offer_day = Math.floor(Time.days);
    return true;
  }

  public accept(activity: OutingActivity): boolean {
    const plan = this.offer;
    if (V.passage !== 'Deadwood Reblooms Property Outing Invitation' || !plan || !this.choices.includes(activity)) return false;
    // 邀约跨过 07:00 后重算游戏日标签，约好的实际日期保持不变。
    plan.day = this.day(plan.at);
    plan.activity = activity;
    plan.stage = 'booked';
    return true;
  }

  public decline(): boolean {
    if (V.passage !== 'Deadwood Reblooms Property Outing Invitation' || !this.offer) return false;
    V.Finance.real_estate.outings.plan!.stage = 'cancelled';
    return true;
  }

  public get weather(): boolean {
    return this.waiting && V.Finance.real_estate.outings.plan!.activity === 'walk' && Weather.precipitation !== 'none';
  }

  public get canReschedule(): boolean {
    const plan = V.Finance.real_estate.outings.plan;
    if (!plan || !['booked', 'postponed', 'missed'].includes(plan.stage) || this.estate.banquet.active) return false;
    return Time.date.timeStamp < plan.at + (plan.stage === 'booked' ? meetingWindow : rebookingWindow) && this.present(plan.name, plan.property);
  }

  public get alternatives(): OutingActivity[] {
    return this.weather ? ['shopping'] : [];
  }

  public reschedule(day: number, activity: OutingActivity): boolean {
    const plan = V.Finance.real_estate.outings.plan;
    if (V.passage !== 'Deadwood Reblooms Property Outing Weather' || !this.canReschedule || !plan || !['meal', 'shopping', 'walk'].includes(activity)) return false;
    const today = day === this.day(Time.date.timeStamp);
    const hour = today ? plan.hour : this.slots(plan.name, day).find(slot => slot.activity === activity)?.hour;
    if (hour === undefined || (!today && (day === plan.day || !this.days.includes(day)))) return false;
    if (today && !this.alternatives.includes(activity)) return false;
    if (plan.stage === 'postponed') plan.rescheduled_for_conflict = true;
    plan.stage = 'booked';
    if (!today) {
      plan.day = day;
      plan.hour = hour;
      plan.at = this.at(day, hour);
    } else {
      plan.at = Time.date.timeStamp + 120;
      plan.day = day;
      plan.hour = new DateTime(plan.at).hour;
    }
    plan.activity = activity;
    delete plan.cafe_result;
    return true;
  }

  public get memory() {
    const property = this.estate.current;
    if (!property || this.note || this.waiting || this.travelling || this.estate.banquet.active) return;
    const midnight = new DateTime(Time.year, Time.month, Time.monthDay).timeStamp;
    for (const name of V.Finance.real_estate.residents[property.id] ?? []) {
      if (!['Robin', 'Sydney', 'Kylar', 'Whitney'].includes(name)) continue;
      const entry = this.core.npc.memory(name).recall(memoryKey);
      if (!entry || entry.at >= midnight || Time.date.timeStamp - entry.at >= 3 * TimeConstants.secondsPerDay) continue;
      const outing = entry.data as OutingMemory;
      if (outing.property === property.id && this.present(name, property.id)) return { name, ...outing };
    }
  }

  public recall(name: string): boolean {
    if (V.passage !== 'Deadwood Reblooms Property Outing Recall' || this.memory?.name !== name) return false;
    this.core.npc.memory(name).delete(memoryKey);
    return true;
  }

  public book(name: string, day: number, activity: OutingActivity): boolean {
    const property = this.estate.current;
    const hour = this.slots(name, day).find(slot => slot.activity === activity)?.hour;
    if (V.passage !== 'Deadwood Reblooms Property Outing Plan' || !property || this.live || !this.days.includes(day) || hour === undefined || !this.present(name, property.id)) return false;
    const at = this.at(day, hour);
    V.Finance.real_estate.outings.plan = { name, property: property.id, day, hour, at, activity, stage: 'booked' };
    return true;
  }

  public canCancel(name: string): boolean {
    const plan = V.Finance.real_estate.outings.plan;
    if (!plan || plan.name !== name || !['booked', 'postponed'].includes(plan.stage) || !this.valid(name, plan.property)) return false;
    return Time.date.timeStamp < plan.at + (plan.stage === 'booked' ? meetingWindow : rebookingWindow);
  }

  public cancel(name?: string): boolean {
    const plan = V.Finance.real_estate.outings.plan;
    if (!plan) return false;
    if (name === undefined) {
      if (!['offered', 'booked', 'postponed'].includes(plan.stage) && !(plan.stage === 'missed' && this.canReschedule)) return false;
    } else if (!this.canCancel(name)) return false;
    plan.stage = 'cancelled';
    if (name !== undefined) {
      // 发短信不会切换段落，只同步同一份约定的退约结果。
      const finance = this.core.SugarCube.State.current?.variables.Finance as typeof V.Finance | undefined;
      const saved = finance?.real_estate?.outings?.plan;
      if (saved?.name === plan.name && saved.property === plan.property && saved.at === plan.at && saved.activity === plan.activity) saved.stage = plan.stage;
    }
    return true;
  }

  public abandon(): void {
    const plan = V.Finance.real_estate.outings.plan;
    if (!plan || !['out', 'visit', 'return'].includes(plan.stage)) return;
    plan.stage = 'cancelled';
  }

  public get waiting(): boolean {
    const { plan } = V.Finance.real_estate.outings;
    return this.live && plan!.stage === 'booked' && Time.date.timeStamp >= plan!.at && Time.date.timeStamp < plan!.at + meetingWindow;
  }

  public get due(): boolean {
    return this.waiting && this.home(V.Finance.real_estate.outings.plan!.name, V.Finance.real_estate.outings.plan!.property) === true;
  }

  /** 到住处赴约时才核对在场情况，遇上临时日程可在对方回来后改约一次。 */
  public checkMeeting(): void {
    const plan = V.Finance.real_estate.outings.plan;
    if (!plan || !this.waiting || plan.rescheduled_for_conflict || V.combat || V.possessed || V.eventforced || V.frozenValues || V.nextPassage || V.nextPassageCheck) return;
    const atHome = ['Deadwood Reblooms Property Home', 'Deadwood Reblooms Property Outing Plan'].includes(V.passage) && this.estate.current?.id === plan.property;
    if (atHome && !this.due) plan.stage = 'postponed';
  }

  public get canWalk(): boolean {
    const plan = V.Finance.real_estate.outings.plan;
    return (
      !!plan &&
      this.waiting &&
      V.passage === 'Deadwood Reblooms Property Home' &&
      this.present(plan.name, plan.property) &&
      !this.weather &&
      (!this.cafeWalk || (this.cafeOpen && Time.openingHours(3))) &&
      V.exposed < 1 &&
      V.stress < V.stressmax
    );
  }

  public beginWalk(): boolean {
    if (!this.canWalk) return false;
    V.Finance.real_estate.outings.plan!.stage = 'out';
    return true;
  }

  public finishWalk(): boolean {
    const plan = V.Finance.real_estate.outings.plan;
    if (!plan || plan.stage !== 'out' || this.cafeWalk || V.passage !== 'Deadwood Reblooms Property Outing Evening' || this.returnInterrupted) return false;
    this.complete(plan);
    return true;
  }

  private get robinWalking(): boolean {
    return this.cafeWalk && this.travelling && maplebirch.npc.Schedule.get('Robin').location === 'deadwood_reblooms_outing';
  }

  public seatCafe(): boolean {
    const plan = V.Finance.real_estate.outings.plan;
    if (
      V.passage !== 'Ocean Breeze' ||
      !plan ||
      !['out', 'visit'].includes(plan.stage) ||
      !this.robinWalking ||
      !this.cafeOpen ||
      !Time.openingHours() ||
      V.exposed >= 1 ||
      V.combat ||
      V.possessed ||
      V.frozenValues ||
      this.returnInterrupted
    )
      return false;
    plan.stage = 'visit';
    return true;
  }

  public chatCafe(): boolean {
    const plan = V.Finance.real_estate.outings.plan;
    if (!plan || plan.stage !== 'visit' || plan.cafe_result || !this.seatCafe()) return false;
    plan.cafe_result = 'chat';
    plan.stage = 'return';
    return true;
  }

  public venueHome(): string | undefined {
    const plan = V.Finance.real_estate.outings.plan;
    if (
      !plan ||
      plan.activity === 'walk' ||
      V.passage !== 'Deadwood Reblooms Property Home' ||
      !this.travelling ||
      this.estate.current?.id !== plan.property ||
      this.returnInterrupted ||
      V.combat ||
      V.possessed ||
      V.frozenValues
    )
      return;
    if (!this.robinWalking) return;
    this.complete(plan);
    // 只走到门口就折返的约会没有额外好感。
    if (plan.cafe_result) return plan.name;
  }

  private complete(plan: NonNullable<PropertyOutingState['plan']>): void {
    plan.stage = 'done';
    this.receive(plan.name, plan.property, 'outing');
    this.core.npc.memory(plan.name).record(memoryKey, {
      property: plan.property,
      activity: plan.activity,
      cafe_result: plan.cafe_result
    } satisfies OutingMemory);
  }

  public receive(name: string, property: string, kind: 'outing' | 'temple'): void {
    const { outings } = V.Finance.real_estate;
    if (!this.valid(name, property)) return;
    const end = name === 'Sydney' ? 21 : kind === 'temple' && Time.hour >= 20 ? 31 : 24;
    outings.visits[name] = { property, until: Time.date.timeStamp + Math.max(0, end * 60 - Time.hour * 60 - Time.minute) * 60, at: 'deadwood_reblooms_home' };
    const cafe = kind === 'outing' && this.cafeWalk;
    outings.note = { name, property, day: Math.floor(Time.days), kind, short: cafe && !outings.plan?.cafe_result, done: false, ...(cafe ? { on_foot: true } : {}) };
  }

  public get note(): PropertyOutingState['note'] {
    const note = V.Finance.real_estate.outings.note;
    return note && !note.done && note.property === this.estate.current?.id && note.day === Math.floor(Time.days) && this.home(note.name, note.property) === true ? note : null;
  }

  private get returnInterrupted(): boolean {
    return !!(V.eventforced || V.nextPassage || V.nextPassageCheck);
  }

  public get canLinger(): boolean {
    const note = this.note;
    return !!note && !this.returnInterrupted && (note.name !== 'Sydney' || Time.hour * 60 + Time.minute + 5 < 21 * 60);
  }

  public finish(): boolean {
    if (V.passage !== 'Deadwood Reblooms Property Return' || V.combat || V.possessed || this.returnInterrupted) return false;
    const note = this.note;
    if (!note) return false;
    note.done = true;
    return true;
  }

  public home(name: string, property: string): boolean | null {
    const plan = V.Finance.real_estate.outings.plan;
    if (plan?.name === name && this.travelling) return false;
    const visit = V.Finance.real_estate.outings.visits[name];
    const held = visit?.property === property && visit.until > Time.date.timeStamp;
    if (!held && (plan?.name !== name || plan.property !== property || !this.waiting)) return null;
    if (!this.valid(name, property)) return null;
    if (held && visit.at !== 'deadwood_reblooms_home') return false;
    if (name === 'Sydney') sydneySchedule();
    if (name === 'Robin' || name === 'Kylar' || name === 'Sydney') return maplebirch.npc.Schedule.get(name).location === 'deadwood_reblooms_home';
    return true;
  }

  /** 只有仍在进行的出行或来访才占用地点。 */
  public location(name: string, property: string, original: string): string | undefined {
    const plan = V.Finance.real_estate.outings.plan;
    const visit = V.Finance.real_estate.outings.visits[name];
    if ((plan?.name !== name && !visit) || !this.valid(name, property)) return;
    if (plan?.name === name && this.travelling) return plan.activity !== 'meal' || name !== 'Robin' || original === 'orphanage' || original === 'sleep' ? 'deadwood_reblooms_outing' : original;
    if (visit?.property === property && visit.until > Time.date.timeStamp) {
      // 接回家只覆盖空闲时段，店铺、家教、排练和神殿事务仍按原日程进行。
      // 放学后 15 点这一小时，原版仍把罗宾标记为在学校。
      const free =
        name === 'Robin'
          ? ['orphanage', 'sleep'].includes(original) || (original === 'school' && Time.hour === 15)
          : name === 'Kylar'
            ? ['unknown', 'park', 'arcade', 'manor_bedroom'].includes(original)
            : original === 'home' || (original === 'library' && Time.hour >= 16) || (original === 'temple' && V.sydney_templeWork === 'quarters');
      return visit.at !== 'deadwood_reblooms_home' || free ? visit.at : original;
    }
    if (plan?.name !== name || !this.waiting) return;
    const free =
      name === 'Robin'
        ? ['orphanage', 'sleep'].includes(original)
        : name === 'Kylar'
          ? original === 'unknown' && Time.hour >= 18
          : original === 'temple' && Time.hour >= 17 && Time.hour <= 20 && !(Time.weekDay === 1 && V.sydney.rank === 'initiate');
    if (free) return 'deadwood_reblooms_home';
  }

  private advance(title: string): void {
    if (!V.Finance?.real_estate || V.replayScene || V.statFreeze) return;
    for (const [name, visit] of Object.entries(V.Finance.real_estate.outings.visits))
      if (visit.until <= Time.date.timeStamp || !this.valid(name, visit.property)) delete V.Finance.real_estate.outings.visits[name];
    const plan = V.Finance.real_estate.outings.plan;
    if (!plan || !['offered', 'booked', 'postponed', 'out', 'visit', 'return'].includes(plan.stage)) return;
    if (plan.stage === 'offered' && Time.date.timeStamp >= Math.min(plan.at, (plan.offered_at ?? 0) + 86400)) {
      plan.stage = 'cancelled';
      return;
    }
    if (!this.valid(plan.name, plan.property) || (plan.activity === 'meal' && !this.cafeWalk)) {
      this.abandon();
      plan.stage = 'cancelled';
    } else if (plan.stage !== 'offered' && Time.date.timeStamp >= plan.at + (plan.stage === 'postponed' ? rebookingWindow : plan.stage === 'booked' ? meetingWindow : 21600)) {
      this.abandon();
      plan.stage = 'missed';
    } else if (this.travelling && !V.frozenValues) {
      if (this.cafeWalk) this.advanceVenue(plan, title);
      else if (title !== 'Deadwood Reblooms Property Outing Evening') this.abandon();
    }
  }

  private advanceVenue(plan: NonNullable<PropertyOutingState['plan']>, title: string): void {
    if (!this.robinWalking) {
      this.abandon();
      return;
    }
    const onRoute = ['Cliff Street', 'Ocean Breeze', 'Ocean Breeze Slime Defy'].includes(title) || title.startsWith('Cafe ') || title === 'Deadwood Reblooms Property Home';
    if (V.combat || V.possessed || !onRoute) {
      this.abandon();
      return;
    }
    const previous = this.core.SugarCube.State.peek(1)?.title;
    if (title === 'Cliff Street' && (previous === 'Ocean Breeze' || plan.stage === 'visit')) {
      plan.stage = 'return';
    } else if (plan.stage === 'visit' && !plan.cafe_result && previous === 'Ocean Breeze' && cafeOrders.includes(title) && V.daily.cafeEaten === 1) {
      plan.cafe_result = 'order';
    }
  }

  public clear(property: string): void {
    const { outings } = V.Finance.real_estate;
    if (V.Finance.real_estate.outings.plan?.property === property) {
      this.abandon();
      V.Finance.real_estate.outings.plan.stage = 'cancelled';
    }
    if (outings.note?.property === property) outings.note = null;
    for (const [name, visit] of Object.entries(outings.visits)) if (visit.property === property) delete outings.visits[name];
    for (const name of V.Finance.real_estate.residents[property] ?? []) this.core.npc.memory(name).delete(memoryKey);
  }
}
