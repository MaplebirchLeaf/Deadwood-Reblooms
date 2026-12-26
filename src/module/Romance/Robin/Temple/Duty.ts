import type RobinTemple from '../Temple';

export default class Duty {
  public constructor(private readonly temple: RobinTemple) {}

  public get ready(): boolean {
    return this.temple.member && this.temple.available && !V.Romance.robin.temple.punish;
  }

  public get present(): boolean {
    return this.ready && !V.statFreeze && !V.replayScene && !V.frozenValues && maplebirch.npc.Schedule.get('Robin').location === 'temple';
  }

  public get shift(): 'garden' | 'quarters' | '' {
    if (Time.schoolDay || Time.isWeekEnd() || T.robin_temple_work) return '';
    const shift = Time.hour >= 9 && Time.hour < 11 ? 'garden' : Time.hour >= 13 && Time.hour < 16 ? 'quarters' : '';
    return shift && this.present ? shift : '';
  }

  // 原版逐小时推进，长时间休息也能查到每班当时的地点。共同劳动由完成选项结算。
  public hour(): void {
    if (Time.weekDay === 1 && Time.hour === 12 && this.present) this.credit(3);
    const shift = this.shift;
    if (!shift) return;
    const field = shift === 'garden' ? 'temple_garden' : 'temple_quarters';
    if (Number.isFinite(V[field])) V[field] = Math.min(100, V[field] + 1);
    if (Time.hour !== 9 && Time.hour !== 13) this.credit(2);
  }

  public share(shift = false): void {
    const state = V.Romance.robin.temple;
    state.service++;
    if (shift) state.work_day = Time.days;
    this.credit(shift ? 2 : 1);
  }

  // 同一天只补足最高一档。苦难审判由原版结果页单独结算，跨午夜不按天拆分。
  private credit(points: number): void {
    const state = V.Romance.robin.temple;
    const day = this.temple.trial.today;
    const previous = state.attendance?.day === day ? state.attendance.points : 0;
    if (points <= previous) return;
    state.attendance = { day, points };
    this.award(points - previous);
  }

  public award(points: number): void {
    const state = V.Romance.robin.temple;
    state.grace = Math.min(100, state.grace + points * (state.pendant ? 2 : 1));
  }
}
