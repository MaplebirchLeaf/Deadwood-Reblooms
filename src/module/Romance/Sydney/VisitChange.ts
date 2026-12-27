import type Sydney from '../Sydney';

export default class VisitChange {
  public constructor(private readonly sydney: Sydney) {}

  public get held(): boolean {
    return V.Romance.sydney.estate.visit_change?.from === Time.days;
  }

  public get free(): boolean {
    return V.Romance.sydney.estate.visit_day < Time.days && !this.held;
  }

  public get reminder(): 'visit' | 'visit_pending' | undefined {
    const { invited, visit_day, visit_met_day, visit_change } = V.Romance.sydney.estate;
    const tonight = this.sydney.estateVisitTonight && Time.hour !== 6;
    if (!invited || !this.sydney.available || visit_met_day === visit_day || !(tonight || visit_day > Time.days)) return;
    // 待回复期间保留原约日期，用于改约和超时判断。
    if (tonight && this.held) return visit_change?.status ? undefined : 'visit_pending';
    return 'visit';
  }

  public get rescheduled(): boolean {
    const { visit_change, visit_day } = V.Romance.sydney.estate;
    return visit_change?.status === 'accepted' && visit_change.to === visit_day;
  }

  /** 原版宿舍的泥脚印事件已经抽中，且悉尼正在做晚间杂务。 */
  public chores(): void {
    const estate = V.Romance.sydney.estate;
    if (!this.sydney.estateVisitTonight || this.reminder !== 'visit') return;
    const { location, activity } = this.sydney.core.npc.Schedule.get('Sydney').current;
    if (location !== 'temple' || activity !== 'quarters' || (estate.visit_change && estate.visit_change.status !== 'closed') || V.replayScene || V.statFreeze || V.frozenValues) return;
    const vigil = Time.startDate.addDays(estate.visit_day + 1).weekDay === 1 && V.sydney.rank === 'initiate';
    estate.visit_change = { from: Time.days, to: Time.days + (vigil ? 2 : 1) };
  }

  public answer(coming: boolean): boolean {
    if (!T.sydney_working || this.reminder !== 'visit_pending' || V.frozenValues) return false;
    const change = V.Romance.sydney.estate.visit_change!;
    change.status = coming ? 'accepted' : 'declined';
    V.Romance.sydney.estate.visit_day = coming ? change.to : -1;
    return true;
  }

  /** 还没有答复时，西里斯会说明改约原因。 */
  public door(): boolean {
    const change = V.Romance.sydney.estate.visit_change;
    if (
      !change ||
      change.sirris_told ||
      this.reminder !== 'visit_pending' ||
      V.passagePrev !== 'Deadwood Reblooms Sirris Estate Gate' ||
      (Time.hour < 21 && Time.hour >= 6) ||
      this.sydney.core.npc.Schedule.get('Sydney').location !== 'temple' ||
      V.frozenValues ||
      V.statFreeze ||
      V.replayScene
    )
      return false;
    change.sirris_told = true;
    return true;
  }

  /** 只在真正见到悉尼的场景消费后续对白。沉默要等原约过期。 */
  public meet(): 'declined' | 'silent' | 'sirris' | 'missed' | undefined {
    const change = V.Romance.sydney.estate.visit_change;
    if (!change || change.status === 'closed' || V.replayScene || V.statFreeze || V.frozenValues || !this.sydney.available) return;
    const due = change.status === 'accepted' ? change.to : change.from;
    if (change.status !== 'declined' && (Time.days < due || (Time.days === due && Time.hour !== 6))) return;
    const reply = change.status === 'accepted' ? 'missed' : (change.status ?? (change.sirris_told ? 'sirris' : 'silent'));
    change.status = 'closed';
    return reply;
  }
}
