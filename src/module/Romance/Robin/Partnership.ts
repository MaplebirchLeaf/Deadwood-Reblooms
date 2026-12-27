import Partnership from '../../Finance/Partnership';

export default class RobinPartnership extends Partnership {
  public constructor(core: typeof maplebirch) {
    super(core, () => V.Romance.robin.investment);
  }

  /** 店铺随原版换周结账，新开张的店先攒满一周周转金。 */
  public get next(): DateTime {
    const sunday = Time.date.getNextWeekdayDate(1).midnight;
    return sunday.timeStamp < Time.startDate.addDays(this.state.next_settlement).timeStamp ? sunday.addDays(7) : sunday;
  }

  public override settle(day = Math.floor(Time.days)): void {
    super.settle(day);
    this.collect();
  }

  /** 罗宾领取的分红或归还的垫款转回个人储备，不留在营业账里。 */
  public collect(): void {
    if (V.statFreeze || V.replayScene || V.frozenValues || this.state.partner_cash <= 0) return;
    V.Romance.robin.reserve += this.state.partner_cash / 100;
    this.state.partner_cash = 0;
  }
}
