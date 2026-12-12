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
    const day = state.stage === 'scheduled' ? Math.max(this.today, state.exam_day) + 1 : this.today + 2;
    const date = new DateTime(Time.startDate).addDays(day);
    while (Time.isSchoolDay(date)) date.addDays(1);
    state.exam_day = Time.startDate.dayDifference(date);
    state.stage = 'scheduled';
    state.abandoned = false;
  }

  // 早些出门可以同行。到 8:00 罗宾自己去宿舍，赶在出摊前回来。
  public get due(): boolean {
    const state = this.temple.state;
    return state.stage === 'scheduled' && state.exam_day === this.today && Time.hour >= 7 && !this.missed && this.temple.available && this.temple.jordanAvailable;
  }

  public get ready(): boolean {
    return this.due && this.temple.playerReady && window.getRobinLocation() === 'temple';
  }

  /** 每次预约只结算一次，避免重访结果页面时重新抽取火焰考验结果。 */
  public assess(): boolean {
    const state = this.temple.state;
    const robin = C.npc.Robin;
    if (!this.ready) return false;
    this.temple.visit(1);
    if (state.assessment_day === state.exam_day) return true;
    state.assessment_day = state.exam_day;
    state.assessment_fire = robin.virginity.vaginal !== true || robin.virginity.penile !== true;
    if (!state.assessment_fire) {
      state.assessment_passed = true;
      return true;
    }
    const threshold = robin.dom >= 100 ? 35 : robin.dom >= 90 ? 55 : robin.dom >= 80 ? 75 : 95;
    state.assessment_passed = this.temple.core.get('DeadwoodReblooms')!.rng + state.assessment_bonus >= threshold;
    return true;
  }
}
