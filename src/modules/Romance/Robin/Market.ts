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
