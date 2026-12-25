import type Robin from '../Robin';

export default class RobinNight {
  public constructor(private readonly robin: Robin) {}
  /** 今夜是否可以探访：恋人关系或创伤足够高，且罗宾已睡下。 */
  public get canVisit(): boolean {
    return (
      this.robin.available &&
      V.Romance.robin.night_day !== Time.days &&
      !this.robin.core.get('Finance')?.realEstate.residents.address('Robin') &&
      Time.hour >= 21 &&
      Time.hour <= 22 &&
      C.npc.Robin.love >= 50 &&
      (V.robin.romance || C.npc.Robin.trauma >= 50) &&
      C.npc.Robin.trauma < 80 &&
      maplebirch.npc.Schedule.get('Robin').location === 'sleep'
    );
  }

  /** 开始今夜探访，记录当晚日期。 */
  public start(): boolean {
    if (!this.canVisit) return false;
    V.Romance.robin.night_day = Time.days;
    return true;
  }

  /** 结算探访。允许跨过午夜：当晚或次日 0 点都算同一次。 */
  public finish(): boolean {
    const visit_day = V.Romance.robin.night_day;
    if (visit_day < 0 || V.Romance.robin.night_outcome_day === visit_day || (Time.days !== visit_day && (Time.days !== visit_day + 1 || Time.hour !== 0))) return false;
    V.Romance.robin.night_outcome_day = visit_day;
    return true;
  }
}
