import type RobinTemple from '../Temple';

export default class Trial {
  public constructor(private readonly temple: RobinTemple) {}

  // 约的是日历上的早晨，午夜过后不能沿用昨天的约定。
  public get today(): number {
    return Time.startDate.dayDifference(Time.date);
  }

  public get date(): DateTime {
    return new DateTime(Time.startDate).addDays(V.Romance.robin.temple.exam_day);
  }

  public get missed(): boolean {
    const day = V.Romance.robin.temple.exam_day;
    return day < this.today || (day === this.today && (Time.schoolDay || Time.hour * 60 + Time.minute > 510));
  }

  public book(): void {
    const state = V.Romance.robin.temple;
    const day = state.stage === 'scheduled' ? Math.max(this.today, state.exam_day) + 1 : this.today + (state.stage === 'failed' ? 1 : 2);
    const date = new DateTime(Time.startDate).addDays(day);
    while (Time.isSchoolDay(date)) date.addDays(1);
    state.exam_day = Time.startDate.dayDifference(date);
    state.stage = 'scheduled';
    state.assessment_passed = false;
    state.abandoned = false;
  }

  // 早些出门可以同行。到 8:00 罗宾自己去见约旦，赶在出摊前回来。
  public get due(): boolean {
    const state = V.Romance.robin.temple;
    return state.stage === 'scheduled' && state.exam_day === this.today && Time.hour >= 7 && !this.missed && this.temple.available && this.temple.jordanAvailable;
  }

  public get introduction(): boolean {
    return V.Romance.robin.temple.stage === 'invited' && this.temple.playerReady && this.temple.available && this.temple.jordanAvailable && maplebirch.npc.Schedule.get('Robin').location === 'temple';
  }

  public get ready(): boolean {
    return this.due && V.Romance.robin.temple.assessment_day !== V.Romance.robin.temple.exam_day && this.temple.playerReady && maplebirch.npc.Schedule.get('Robin').location === 'temple';
  }

  // 原版每周日重置试炼。罗宾单独记在预约日上，不占玩家的 weekly.templeFire。
  public get retry(): number {
    return V.Romance.robin.temple.exam_day + 8 - this.date.weekDay;
  }

  public get virgin(): boolean {
    const { penile, vaginal } = C.npc.Robin.virginity;
    return penile === true && vaginal === true;
  }

  public get examination(): boolean {
    return !V.Romance.robin.temple.assessment_fire || this.virgin;
  }

  public assess(fire: boolean): boolean {
    const state = V.Romance.robin.temple;
    if (!this.ready || (!fire && !this.examination)) return false;
    // 同原版 Temple Test 的入殿检查。检查未过仍可当天走炭火，不能再试检查。
    state.assessment_fire = fire || !this.virgin;
    if (!fire && state.assessment_fire) return false;
    state.assessment_day = state.exam_day;
    if (!fire) {
      state.assessment_passed = true;
      return true;
    }
    this.temple.visit(60);
    const confidence = C.npc.Robin.dom;
    const threshold = confidence >= 100 ? 35 : confidence >= 90 ? 55 : confidence >= 80 ? 75 : 95;
    state.assessment_passed = this.temple.core.get('DeadwoodReblooms')!.random.int(1, 100) + state.assessment_bonus >= threshold;
    return true;
  }
}
