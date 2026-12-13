import type { BalloonRoute } from '../../constants/romance/robin';
import Shared from './Shared';

/** 竞争营业日需要赢下的场次。 */
const BALLOON_WINS_REQUIRED = 3;

export default class RobinBalloon extends Shared {
  /** 合作路线每周从气球摊获得的介绍费，单位英镑。 */
  public get income(): number {
    if (V.balloonStand?.robin?.status !== 'helped') return 0;
    return this.state.balloon === 'cooperate' ? 50 : this.state.balloon === 'resolved' ? 25 : 0;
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
      window.getRobinLocation() === 'beach'
    );
  }

  public get ready(): boolean {
    return this.state.balloon === 'none' && this.state.lemonade >= 1 && C.npc.Robin.dom >= 60 && this.open;
  }

  public choose(route: BalloonRoute): boolean {
    if (!this.ready) return false;
    this.state.balloon = route;
    return true;
  }

  /** 一天只比一场，时间与好感由原版「提供帮助」结算。 */
  public compete(): boolean {
    if (this.state.balloon !== 'compete' || this.state.balloon_day === Time.days || !this.open) return false;
    this.state.balloon_day = Time.days;
    this.state.balloon_wins++;
    if (this.state.balloon_wins >= BALLOON_WINS_REQUIRED) this.state.balloon = 'resolved';
    return true;
  }
}
