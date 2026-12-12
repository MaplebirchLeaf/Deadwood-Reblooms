import Wren from '../Wren';
import Shared from './Shared';

type Stand = 'lemonade' | 'chocolate';

export default class RobinMarket extends Shared {
  public get interrupted(): boolean {
    const balloon = V.balloonStand?.robin;
    return (balloon?.status === 'helped' || balloon?.status === 'sabotaged') && balloon.talked === false && V.robin.timer.customer === 0;
  }

  /** 手机上还能答应去帮忙的摊位。 */
  public get stall(): 'beach' | 'park' | undefined {
    if (this.state.market_day === Time.days || !this.robin.schedule.ready || this.interrupted) return;
    const location = window.getRobinLocation();
    if (location === 'park' || (location === 'beach' && V.balloonStand?.robin?.status !== 'closed')) return location;
  }

  /** 原版已经结算了时间与好感。收摊回家也算赴约，不能再查此刻的出摊地点。 */
  public help(kind: Stand): void {
    if (!this.robin.available || V.replayScene || V.statFreeze || V.frozenValues || this.interrupted) return;
    const state = this.state;
    state.market_day = Time.days;
    if (state[kind] < 2) state.topics[kind] = state[kind] + 1;
  }

  private ready(kind: Stand): boolean {
    const level = this.state[kind];
    if (level >= 2 || !this.robin.schedule.ready || C.npc.Robin.love < (level ? 40 : 20)) return false;
    if (kind === 'lemonade' && V.balloonStand?.robin?.status === 'closed') return false;
    return level > 0 || (kind === 'lemonade' ? V.robinlemonadeintro : V.robinchocolateintro) === 1;
  }

  /** 原版周末 16:30 起给浇水、洗澡留时间。 */
  public get rain(): boolean {
    return Time.isWeekEnd() && Weather.precipitation === 'rain' && Time.hour >= 9 && (Time.hour < 16 || (Time.hour === 16 && Time.minute < 30));
  }

  public plan(kind: Stand): 'rain' | 'help' | undefined {
    if (!this.ready(kind) || window.getRobinLocation() !== 'orphanage') return;
    const level = this.state[kind];
    if (this.state.topics[kind] > level) return 'help';
    // 没有雨棚时罗宾不会出摊。只能在本该摆摊的雨天谈起这件事。
    if (!level && (kind === 'chocolate') === (Time.season === 'winter') && this.rain) return 'rain';
  }

  public cost(kind: Stand): number {
    return this.state[kind] ? 400 : 600;
  }

  public upgrade(kind: Stand, loan = false): boolean {
    if (!this.ready(kind) || this.state.topics[kind] <= this.state[kind]) return false;
    const cost = this.cost(kind);
    if (loan) {
      if (V.money < cost * 100) return false;
      V.money -= cost * 100;
      this.state.pc_loan += cost;
    } else if (!this.robin.spend(cost)) return false;
    this.state[kind]++;
    return true;
  }

  /** 原版帮忙选项跨到 17:00 后会陪罗宾回去，谈话发生在回去的路上。 */
  public get canTalk(): boolean {
    if (this.robin.core.passage.title !== "Robin's Lemonade Help" || Time.hour < 17 || this.state.wren_stall_talk || this.state.shop) return false;
    if (!this.robin.available || C.npc.Robin.trauma >= 40 || !V.wrenSeen?.length) return false;
    if (V.nextPassage || V.nextPassageCheck || V.eventforced || V.combat || V.possessed || V.replayScene || V.statFreeze || V.frozenValues) return false;
    const wren = C.npc.Wren;
    return wren?.init === 1 && wren.state === 'active' && Wren.shift(this.robin.core) === 'free';
  }

  public talk(): boolean {
    if (!this.canTalk) return false;
    this.state.wren_stall_talk = true;
    return true;
  }
}
