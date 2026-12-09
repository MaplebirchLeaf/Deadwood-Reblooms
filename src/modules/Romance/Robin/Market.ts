import Wren from '../Wren';
import Shared from './Shared';

export default class RobinMarket extends Shared {
  public get interrupted(): boolean {
    const balloon = V.balloonStand?.robin;
    return (balloon?.status === 'helped' || balloon?.status === 'sabotaged') && balloon.talked === false && V.robin.timer.customer === 0;
  }

  /** 原版的气球摊对话优先，轮到自由行动后才能招呼客人。 */
  public get stall(): 'beach' | 'park' | undefined {
    if (this.state.market_day === Time.days || !this.robin.available || C.npc.Robin.trauma >= 80 || this.interrupted) return;
    const location = window.getRobinLocation();
    if (location === 'park' || (location === 'beach' && V.balloonStand?.robin?.status !== 'closed')) return location;
  }

  public get canWork(): boolean {
    return this.stall !== undefined;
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

  /** 摆摊一次，按当季摊位等级结算销量。 */
  public work(): boolean {
    if (!this.canWork) return false;
    const state = this.state;
    state.market_day = Time.days;
    const seasonalLevel = Time.season === 'winter' ? state.chocolate : state.lemonade;
    state.market_sales = 4 + seasonalLevel * 2 + (state.balloon === 'cooperate' ? 2 : 0);
    state.reserve += state.market_sales;
    V.money += state.market_sales * 100;
    return true;
  }
}
