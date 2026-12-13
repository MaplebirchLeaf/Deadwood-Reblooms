import type RobinTemple from '../Temple';

export default class Trial {
  public constructor(private readonly temple: RobinTemple) {}

  // 约的是日历上的早晨，午夜过后不能沿用昨天的约定。
  public get today(): number {
    return Time.startDate.dayDifference(Time.date);
  }

  public get date(): DateTime {
    return new DateTime(Time.startDate).addDays(this.temple.state.exam_day);
  }

  public get missed(): boolean {
    const day = this.temple.state.exam_day;
    return day < this.today || (day === this.today && (Time.schoolDay || Time.hour * 60 + Time.minute > 510));
  }

  public book(): void {
    const state = this.temple.state;
    const day = state.stage === 'scheduled' ? Math.max(this.today, state.exam_day) + 1 : this.today + (state.stage === 'failed' ? 1 : 2);
    const date = new DateTime(Time.startDate).addDays(day);
    while (Time.isSchoolDay(date)) date.addDays(1);
    state.exam_day = Time.startDate.dayDifference(date);
    state.stage = 'scheduled';
    state.abandoned = false;
  }

  // 早些出门可以同行。到 8:00 罗宾自己去见约旦，赶在出摊前回来。
  public get due(): boolean {
    const state = this.temple.state;
    return state.stage === 'scheduled' && state.exam_day === this.today && Time.hour >= 7 && !this.missed && this.temple.available && this.temple.jordanAvailable;
  }

  public get introduction(): boolean {
    return this.temple.state.stage === 'invited' && this.temple.playerReady && this.temple.available && this.temple.jordanAvailable && window.getRobinLocation() === 'temple';
  }

  public get ready(): boolean {
    return this.due && this.temple.state.assessment_day !== this.temple.state.exam_day && this.temple.playerReady && window.getRobinLocation() === 'temple';
  }

  // 原版每周日重置试炼。罗宾单独记在预约日上，不占玩家的 weekly.templeFire。
  public get retry(): number {
    return this.temple.state.exam_day + 8 - this.date.weekDay;
  }

  private get virgin(): boolean {
    const { penile, vaginal } = C.npc.Robin.virginity;
    return penile === true && vaginal === true;
  }

  public get examination(): boolean {
    return !this.temple.state.assessment_fire || this.virgin;
  }

  public assess(fire: boolean): boolean {
    const state = this.temple.state;
    if (!this.ready) return false;
    // 检查未过仍可当天走炭火。只在确定结果后锁定本次预约。
    state.assessment_fire = fire || !this.virgin;
    if (!fire && state.assessment_fire) return false;
    this.temple.visit(fire ? 60 : 1);
    state.assessment_day = state.exam_day;
    if (fire) {
      const confidence = C.npc.Robin.dom;
      const threshold = confidence >= 100 ? 35 : confidence >= 90 ? 55 : confidence >= 80 ? 75 : 95;
      state.assessment_passed = this.temple.core.get('DeadwoodReblooms')!.rng + state.assessment_bonus >= threshold;
    } else state.assessment_passed = true;
    return true;
  }
}
