import Rent from '../../DeadwoodReblooms/Rent';
import type Robin from '../Robin';

export default class RobinRent {
  public constructor(private readonly robin: Robin) {}

  private get pcRent(): number {
    return V.bailey.rent.amount + (V.bailey.rent.extraForChildren ?? 0);
  }

  /** 下一周罗宾应承担的房租，单位英镑。 */
  public get due(): number {
    return Rent.robinFree ? 0 : 400;
  }

  // 原版扣到零也算欠租，自己交租时须多留一镑。
  public get reserve(): number {
    return Rent.robinPays ? 401 : 0;
  }

  public cover(): void {
    const amount = Math.min(V.Romance.robin.reserve, Math.max(0, this.reserve - V.robin.money.savings));
    V.robin.money.savings += amount;
    V.Romance.robin.reserve -= amount;
  }

  public get debt(): number {
    return Math.max(0, V.robin.rent.missedPayments ?? 0) * this.due;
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
    const bank = this.robin.core.get('Finance') && V.Finance.bank;
    return Math.max(0, this.pcRent - V.money - (bank?.bailey_knows_account ? bank.balance : 0));
  }

  private get present(): boolean {
    if (!this.robin.available || C.npc.Robin.state !== 'active' || Rent.pcFree || V.combat || V.possessed || V.replayScene || V.statFreeze || V.frozenValues || isPregnancyEnding()) return false;
    const { location } = maplebirch.npc.Schedule.get('Robin');
    return location === 'orphanage' || (location === 'sleep' && !this.robin.core.get('Finance')?.realEstate.residents.address('Robin'));
  }

  public get canPay(): boolean {
    return V.bus === 'home' && V.Romance.robin.both_rent && !V.robin.rent.pcPaysForRobin && this.pcRent > 0 && this.robin.affords(this.pcRent / 100) && this.present;
  }

  public pay(): boolean {
    if (!this.canPay) return false;
    const amount = this.pcRent;
    this.robin.spend(amount / 100);
    window.statChange.money(amount, 'robin');
    return true;
  }

  public get aid(): 'full' | 'pay' | 'short' | 'hesitates' | undefined {
    if ((V.bus !== 'home' && V.phase2 !== 'thug') || this.firstFightDue || V.nextPassage || V.nextPassageCheck || 'inflation' in setup || this.shortfall <= 0) return;
    if (V.phase2 !== 'thug') {
      if (this.canPay) return 'full';
      if (this.canFight) return;
    }
    if (!this.present) return;
    const { love, dom, trauma } = C.npc.Robin;
    if (!V.Romance.robin.both_rent && love < (isLoveInterest('Robin') ? 40 : 60)) return;
    if (trauma >= 40 || (!V.Romance.robin.both_rent && dom < 30)) return 'hesitates';
    return this.robin.affords(this.shortfall / 100) ? 'pay' : 'short';
  }

  /** 金额和租金阶段须与出价时一致，实际扣租交回原版。 */
  public coverShortfall(amount: number, stage: number): boolean {
    return V.bailey.rent.timesRaised === stage && this.shortfall === amount && this.aid === 'pay' && this.robin.spend(amount / 100);
  }

  public get canAcceptSelfRent(): boolean {
    return (
      this.robin.available &&
      !Rent.robinFree &&
      Memories.Robin.has('pcKnowsRobinPaysBailey') &&
      !V.Romance.robin.self_rent &&
      V.Romance.robin.lemonade >= 2 &&
      V.Romance.robin.chocolate >= 2 &&
      this.robin.estimate.income >= 1500 &&
      C.npc.Robin.dom >= 60 &&
      C.npc.Robin.trauma <= 40 &&
      this.robin.funds >= this.debt + 401
    );
  }

  public acceptSelfRent(): boolean {
    if (!this.canAcceptSelfRent) return false;
    this.robin.spend(this.debt, false);
    V.Romance.robin.self_rent = true;
    Rent.separate();
    V.robin.rent.missedPayments = 0;
    return true;
  }

  public get bothDue(): boolean {
    return !Rent.pcFree && !Rent.robinFree && V.Romance.robin.self_rent && this.robin.available;
  }

  public get canShare(): boolean {
    return (
      this.bothDue &&
      !V.Romance.robin.both_rent &&
      this.robin.estimate.income >= Math.max(5000, Math.ceil(this.pcRent / 100) + 1000) &&
      C.npc.Robin.dom >= 80 &&
      C.npc.Robin.love >= 60 &&
      C.npc.Robin.trauma <= 30
    );
  }

  public get canRebel(): boolean {
    return this.bothDue && !V.Romance.robin.rebellion && this.robin.estimate.income >= 4000 && C.npc.Robin.dom >= 85 && C.npc.Robin.trauma <= 30;
  }

  /** 正式反抗仍需罗宾在孤儿院，并有足够自信面对贝利。 */
  private get ready(): boolean {
    return V.Romance.robin.rebellion && !Rent.robinFree && this.present && maplebirch.npc.Schedule.get('Robin').location === 'orphanage' && C.npc.Robin.dom >= 60 && C.npc.Robin.trauma < 40;
  }

  public get canFight(): boolean {
    return V.bus === 'home' && !V.robin.rent.collectedInRobinsRoom && this.ready;
  }

  /** 孤儿院赶走贝利。保留交租和战斗记录，不给任何人记买断。 */
  public evict(): void {
    V.Romance.robin.bailey_defeated = true;
    delete V.bailey.reunionToPlay;
    Rent.settle();
  }

  public get reckoning(): boolean {
    const { solidarity, victories } = V.Romance.robin;
    return solidarity && victories >= 4 && V.bailey.fights.pcWinsSinceLastPaid >= 3 && this.ready;
  }
}
