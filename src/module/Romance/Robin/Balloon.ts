import type { BalloonRoute } from '../Robin';
import type Robin from '../Robin';

/** 竞争营业日需要赢下的场次。 */
const BALLOON_WINS_REQUIRED = 3;

export default class RobinBalloon {
  public constructor(private readonly robin: Robin) {}
  /** 合作路线每周从气球摊获得的介绍费，单位英镑。 */
  public get income(): number {
    if (V.balloonStand?.robin?.status !== 'helped') return 0;
    return V.Romance.robin.balloon === 'cooperate' ? 50 : V.Romance.robin.balloon === 'resolved' ? 25 : 0;
  }

  private get open(): boolean {
    return (
      this.robin.available &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues &&
      V.balloonStand?.robin?.status === 'helped' &&
      V.balloonStand.robin.talked === true &&
      Time.season !== 'winter' &&
      Time.hour < 17 &&
      Weather.precipitation !== 'rain' &&
      maplebirch.npc.Schedule.get('Robin').location === 'beach'
    );
  }

  public get ready(): boolean {
    return V.Romance.robin.balloon === 'none' && V.Romance.robin.lemonade >= 1 && C.npc.Robin.dom >= 60 && this.open;
  }

  public choose(route: BalloonRoute): boolean {
    if (!this.ready) return false;
    V.Romance.robin.balloon = route;
    return true;
  }

  /** 一天只比一场，时间与好感由原版「提供帮助」结算。 */
  public compete(): boolean {
    if (V.Romance.robin.balloon !== 'compete' || V.Romance.robin.balloon_day === Time.days || !this.open) return false;
    V.Romance.robin.balloon_day = Time.days;
    V.Romance.robin.balloon_wins++;
    if (V.Romance.robin.balloon_wins >= BALLOON_WINS_REQUIRED) V.Romance.robin.balloon = 'resolved';
    return true;
  }
}
