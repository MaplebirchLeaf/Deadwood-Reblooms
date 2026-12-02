import type { Message } from '../../Equipment/Phone/Messages';
import type Sydney from '../Sydney';

export default class VisitChange {
  public constructor(private readonly sydney: Sydney) {}

  private get estate() {
    return V.Romance.sydney.estate;
  }

  public get held(): boolean {
    return this.estate.visit_change?.from === Time.days;
  }

  public get free(): boolean {
    return this.estate.visit_day < Time.days && !this.held;
  }

  public get reminder(): 'visit' | 'visit_pending' | undefined {
    const { invited, visit_day, visit_met_day, visit_change } = this.estate;
    const tonight = this.sydney.estateVisitTonight && Time.hour !== 6;
    if (!invited || !this.sydney.available || visit_met_day === visit_day || !(tonight || visit_day > Time.days)) return;
    // 待回复期间保留原约日期，供回信和超时判断使用。
    if (tonight && this.held) return visit_change?.status ? undefined : 'visit_pending';
    return 'visit';
  }

  public get rescheduled(): boolean {
    const { visit_change, visit_day } = this.estate;
    return visit_change?.status === 'accepted' && visit_change.to === visit_day;
  }

  /** 手机在段落内操作。只将这次约定写回同一段落的入口快照。 */
  public remember(): void {
    const entry = (this.sydney.core.SugarCube.State.current?.variables.Romance as typeof V.Romance | undefined)?.sydney?.estate;
    if (!entry) return;
    entry.visit_day = this.estate.visit_day;
    if (this.estate.visit_change) entry.visit_change = { ...this.estate.visit_change };
    else delete entry.visit_change;
  }

  /** 原版宿舍的泥脚印事件已经抽中，且悉尼正在做晚间杂务。 */
  public chores(): void {
    const phone = this.sydney.core.get('Equipment')?.phone;
    const estate = this.estate;
    if (!phone?.owned || !phone.has('Sydney') || !this.sydney.estateVisitTonight || this.reminder !== 'visit') return;
    if (T.sydney_location !== 'temple' || V.sydney_templeWork !== 'quarters' || (estate.visit_change && estate.visit_change.status !== 'closed') || V.replayScene || V.statFreeze || V.frozenValues)
      return;
    const vigil = Time.startDate.addDays(estate.visit_day + 1).weekDay === 1 && V.sydney.rank === 'initiate';
    estate.visit_change = { from: Time.days, to: Time.days + (vigil ? 2 : 1) };
    phone.sms.add('Sydney', { topic: vigil ? 'visit_monday' : 'visit_tomorrow', sent_at: Time.date.timeStamp, unread: true });
    this.remember();
    phone.remember();
  }

  public open(message: Message): boolean {
    const change = this.estate.visit_change;
    return (
      !!change &&
      this.reminder === 'visit_pending' &&
      !V.frozenValues &&
      (message.topic === 'visit_tomorrow' || message.topic === 'visit_monday') &&
      message.sent_at >= Time.startDate.addDays(change.from).timeStamp &&
      message.sent_at <= Time.date.timeStamp
    );
  }

  public answer(message: Message, coming: boolean): boolean {
    if (!this.open(message)) return false;
    const change = this.estate.visit_change!;
    change.status = coming ? 'accepted' : 'declined';
    this.estate.visit_day = coming ? change.to : -1;
    this.remember();
    return true;
  }

  /** 西里斯只解释那封尚未读过的改约短信，回不回信仍由玩家决定。 */
  public door(): boolean {
    const change = this.estate.visit_change;
    if (
      !change ||
      change.sirris_told ||
      V.passagePrev !== 'Deadwood Reblooms Sirris Estate Gate' ||
      (Time.hour < 21 && Time.hour >= 6) ||
      T.sydney_location !== 'temple' ||
      V.statFreeze ||
      V.replayScene
    )
      return false;
    const phone = this.sydney.core.get('Equipment')?.phone;
    if (!phone?.has('Sydney') || !phone.sms.thread('Sydney').some(text => text.unread && this.open(text))) return false;
    change.sirris_told = true;
    return true;
  }

  /** 只在真正见到悉尼的场景消费后续对白。沉默要等原约过期。 */
  public meet(): 'declined' | 'silent' | 'sirris' | 'missed' | undefined {
    const change = this.estate.visit_change;
    if (!change || change.status === 'closed' || V.replayScene || V.statFreeze || V.frozenValues || !this.sydney.available) return;
    const due = change.status === 'accepted' ? change.to : change.from;
    if (change.status !== 'declined' && (Time.days < due || (Time.days === due && Time.hour !== 6))) return;
    const reply = change.status === 'accepted' ? 'missed' : (change.status ?? (change.sirris_told ? 'sirris' : 'silent'));
    change.status = 'closed';
    return reply;
  }
}
