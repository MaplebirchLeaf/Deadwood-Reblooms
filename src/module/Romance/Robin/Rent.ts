import type Robin from '../Robin';

export default class RobinRent {
  public constructor(private readonly robin: Robin) {}

  private get pcRent(): number {
    return V.bailey.rent.amount + (V.bailey.rent.extraForChildren ?? 0);
  }

  /** 承担两人房租所需的周收入门槛，随玩家房租水涨船高。 */
  public get bothRequirement(): number {
    return Math.max(5000, Math.ceil(this.pcRent / 100) + 1000);
  }

  /** 下一周罗宾应承担的房租，单位英镑。 */
  public get due(): number {
    return this.robin.core.get('Finance')!.orphanage.robinFree ? 0 : 400;
  }

  public cover(): void {
    const amount = Math.min(V.Romance.robin.reserve, Math.max(0, 401 - V.robin.money.savings));
    V.robin.money.savings += amount;
    V.Romance.robin.reserve -= amount;
  }

  public get debt(): number {
    return V.robin.rent.missedPayments * this.due;
  }

  public get firstFightDue(): boolean {
    return (
      V.robin.rent.pcPaysForRobin &&
      V.bus === 'home' &&
      !Memories.Robin.has('baileyUsedRobinAsLeverage') &&
      (V.bailey.fights.pcWinsSinceLastPaid >= 3 || V.bailey.rent.daysUntilDue <= -14 || V.bailey.thugs?.anger >= 4)
    );
  }

  public get shortfall(): number {
    const bank = V.Finance?.bank;
    return Math.max(0, this.pcRent - V.money - (bank?.bailey_knows_account ? bank.balance : 0));
  }

  public get aid(): 'pay' | 'short' | 'hesitates' | undefined {
    if (
      !V.Romance?.robin ||
      !this.robin.available ||
      C.npc.Robin.state !== 'active' ||
      this.robin.core.get('Finance')?.orphanage.pcFree ||
      (V.bus !== 'home' && V.phase2 !== 'thug') ||
      this.firstFightDue ||
      V.combat ||
      V.possessed ||
      V.replayScene ||
      V.statFreeze ||
      V.frozenValues ||
      V.nextPassage ||
      V.nextPassageCheck ||
      isPregnancyEnding() ||
      // DoLX 以通胀、押金和 HBSC 计算当场应付额。
      'inflation' in setup
    )
      return;
    // 早就约好反抗的催租场景已有独立选项。
    if (V.phase2 !== 'thug' && this.canFight) return;
    const shortfall = this.shortfall;
    if (shortfall <= 0) return;
    const location = maplebirch.npc.Schedule.get('Robin').location;
    if (location !== 'orphanage' && (location !== 'sleep' || this.robin.core.get('Finance')?.realEstate.residents.address('Robin'))) return;
    const { love, dom, trauma } = C.npc.Robin;
    if (!V.Romance.robin.both_rent && love < (isLoveInterest('Robin') ? 40 : 60)) return;
    if (trauma >= 40 || (!V.Romance.robin.both_rent && dom < 30)) return 'hesitates';
    return this.robin.affords(shortfall / 100) ? 'pay' : 'short';
  }

  /** 金额和租金阶段须与出价时一致，实际扣租交回原版。 */
  public coverShortfall(amount: number, stage: number): boolean {
    return V.bailey.rent.timesRaised === stage && this.shortfall === amount && this.aid === 'pay' && this.robin.spend(amount / 100);
  }

  public get canAcceptSelfRent(): boolean {
    return (
      this.robin.available &&
      !this.robin.core.get('Finance')!.orphanage.robinFree &&
      !V.Romance.robin.self_rent &&
      V.Romance.robin.lemonade >= 2 &&
      V.Romance.robin.chocolate >= 2 &&
      this.robin.income >= 1500 &&
      C.npc.Robin.dom >= 60 &&
      C.npc.Robin.trauma <= 40 &&
      this.robin.funds >= this.debt + this.due
    );
  }

  public acceptSelfRent(): boolean {
    if (!this.canAcceptSelfRent) return false;
    this.robin.spend(this.debt, false);
    V.Romance.robin.self_rent = true;
    if (V.robin.rent.pcPaysForRobin) V.bailey.rent.amount /= 2;
    V.robin.rent.pcPaysForRobin = false;
    V.robin.rent.missedPayments = 0;
    return true;
  }

  /** 只登记“两人共同承担”的承诺，实际付款由 payPcRent 完成。 */
  public promiseBothRent(): boolean {
    if (
      !this.robin.available ||
      this.robin.core.get('Finance')!.orphanage.robinFree ||
      !V.Romance.robin.self_rent ||
      V.Romance.robin.both_rent ||
      this.robin.income < this.bothRequirement ||
      C.npc.Robin.dom < 80 ||
      C.npc.Robin.love < 60 ||
      C.npc.Robin.trauma > 30
    )
      return false;
    V.Romance.robin.both_rent = true;
    return true;
  }

  public get canPayPcRent(): boolean {
    return this.robin.available && !this.robin.core.get('Finance')!.orphanage.pcFree && V.Romance.robin.both_rent && (this.robin.funds - this.due) * 100 >= this.pcRent;
  }

  public payPcRent(): boolean {
    const pennies = this.pcRent;
    if (!this.canPayPcRent || !this.robin.spend(Math.ceil(pennies / 100))) return false;
    V.money += pennies;
    return true;
  }

  public proposeRebellion(): boolean {
    if (
      !this.robin.available ||
      this.robin.core.get('Finance')!.orphanage.robinFree ||
      V.Romance.robin.rebellion ||
      !V.Romance.robin.self_rent ||
      this.robin.income < 4000 ||
      C.npc.Robin.dom < 85 ||
      C.npc.Robin.trauma > 30
    )
      return false;
    V.Romance.robin.rebellion = true;
    return true;
  }

  /** 正式反抗仍需罗宾在孤儿院，并有足够自信面对贝利。 */
  private get ready(): boolean {
    const { orphanage } = this.robin.core.get('Finance')!;
    return (
      V.Romance.robin.rebellion &&
      !orphanage.robinFree &&
      !orphanage.pcFree &&
      this.robin.available &&
      C.npc.Robin.state === 'active' &&
      !V.combat &&
      !V.possessed &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues &&
      !isPregnancyEnding() &&
      maplebirch.npc.Schedule.get('Robin').location === 'orphanage' &&
      C.npc.Robin.dom >= 60 &&
      C.npc.Robin.trauma < 40
    );
  }

  public get canFight(): boolean {
    return V.bus === 'home' && !V.robin.rent.collectedInRobinsRoom && this.ready;
  }

  /** 孤儿院赶走贝利。保留交租和战斗记录，不给任何人记买断。 */
  public evict(): void {
    const { bailey, robin, Finance, LifeSimulation } = V;
    V.Romance.robin.bailey_defeated = true;
    bailey.fights.pcWinsSinceLastPaid = 0;
    bailey.rent.daysUntilDue = 7;
    bailey.rent.safehouseRefusals = bailey.rent.unpaidRentMoney = 0;
    delete bailey.rent.timesPcRefusedBaileyAtFarm;
    delete bailey.reunionToPlay;
    robin.rent.missedPayments = 0;
    robin.rent.willRevealDebtToPcTonight = robin.rent.pcThinksOfPayingBaileyForRobin = robin.rent.pcPaysForRobin = false;
    Finance.orphanage.offer = Finance.orphanage.choice = null;
    Finance.orphanage.agreed = false;
    if (LifeSimulation) {
      bailey.rent.amount = Math.max(0, bailey.rent.amount - LifeSimulation.bailey_rent_debt);
      LifeSimulation.bailey_rent_debt = 0;
    }
  }

  public get reckoning(): boolean {
    const { solidarity, victories } = V.Romance.robin;
    return solidarity && victories >= 4 && V.bailey.fights.pcWinsSinceLastPaid >= 3 && this.ready;
  }
}
