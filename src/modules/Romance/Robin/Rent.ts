import Shared from './Shared';

export default class RobinRent extends Shared {
  public get free(): boolean {
    return this.state.bailey_defeated || this.finance?.orphanage.robinFree === true;
  }

  /** 承担两人房租所需的周收入门槛，随玩家房租水涨船高。 */
  public get bothRequirement(): number {
    const pcRent = (Math.max(0, Number(V.rentMoney) || 0) + Math.max(0, Number(V.babyRent) || 0)) / 100;
    return Math.max(5000, Math.ceil(pcRent) + 1000);
  }

  /** 下一周罗宾应承担的房租，单位英镑。 */
  public get due(): number {
    if (this.free) return 0;
    const pcRentPennies = Math.max(0, Number(V.rentMoney) || 0);
    const ownSharePennies = V.robinpaid === 1 && !this.state.self_rent ? pcRentPennies / 2 : pcRentPennies;
    return Math.ceil(ownSharePennies / 100);
  }

  /** 按当前房租折算的旧欠，单位英镑。 */
  public get debt(): number {
    return Math.max(0, Number(V.robindebt) || 0) * this.due;
  }

  public get firstFightDue(): boolean {
    return V.robinpaid === 1 && V.bus === 'home' && !V.robinfirstrentfight && (V.baileydefeatedchain >= 3 || V.rentTime <= -14 || V.rentThug?.anger >= 4);
  }

  public get shortfall(): number {
    const bank = this.finance?.state?.bank;
    return Math.max(0, V.rentMoney + (V.babyRent || 0) - V.money - (bank?.bailey_knows_account ? bank.balance : 0));
  }

  public get aid(): 'pay' | 'short' | 'hesitates' | undefined {
    if (
      !V.Romance?.robin ||
      !this.robin.available ||
      C.npc.Robin.state !== 'active' ||
      this.state.bailey_defeated ||
      this.finance?.orphanage.pcFree ||
      (V.bus !== 'home' && V.phase2 !== 'thug') ||
      this.firstFightDue ||
      V.combat ||
      V.possessed ||
      V.replayScene ||
      V.statFreeze ||
      V.frozenValues ||
      V.nextPassage ||
      V.nextPassageCheck ||
      window.isPregnancyEnding() ||
      // DoLX 以通胀、押金和 HBSC 计算当场应付额。
      'inflation' in setup
    )
      return;
    // 早就约好反抗的催租场景已有独立选项。
    if (V.phase2 !== 'thug' && this.canFight) return;
    const shortfall = this.shortfall;
    if (shortfall <= 0) return;
    const location = window.getRobinLocation();
    if (location !== 'orphanage' && (location !== 'sleep' || this.finance?.realEstate.residents.address('Robin'))) return;
    const { love, dom, trauma } = C.npc.Robin;
    if (!this.state.both_rent && love < (window.isLoveInterest('Robin') ? 40 : 60)) return;
    if (trauma >= 40 || (!this.state.both_rent && dom < 30)) return 'hesitates';
    return this.robin.affords(shortfall / 100) ? 'pay' : 'short';
  }

  /** 金额和租金阶段须与出价时一致，实际扣租交回原版。 */
  public coverShortfall(amount: number, stage: number): boolean {
    return V.rentStage === stage && this.shortfall === amount && this.aid === 'pay' && this.robin.spend(amount / 100);
  }

  public get canAcceptSelfRent(): boolean {
    return (
      this.robin.available &&
      !this.free &&
      !this.state.self_rent &&
      this.state.lemonade >= 2 &&
      this.state.chocolate >= 2 &&
      this.robin.income >= Math.max(1500, this.due + 50) &&
      C.npc.Robin.dom >= 60 &&
      C.npc.Robin.trauma <= 40 &&
      this.robin.funds >= this.debt + this.due
    );
  }

  public acceptSelfRent(): boolean {
    if (!this.canAcceptSelfRent) return false;
    this.robin.spend(this.debt, false);
    this.state.self_rent = true;
    if (V.robinpaid === 1) V.rentMoney /= 2;
    V.robindebt = 0;
    return true;
  }

  /** 只登记“两人共同承担”的承诺，实际付款由 payPcRent 完成。 */
  public promiseBothRent(): boolean {
    if (
      !this.robin.available ||
      this.free ||
      !this.state.self_rent ||
      this.state.both_rent ||
      this.robin.income < this.bothRequirement ||
      C.npc.Robin.dom < 80 ||
      C.npc.Robin.love < 60 ||
      C.npc.Robin.trauma > 30
    )
      return false;
    this.state.both_rent = true;
    return true;
  }

  public get canPayPcRent(): boolean {
    return (
      this.robin.available &&
      !this.state.bailey_defeated &&
      !this.finance?.orphanage.pcFree &&
      this.state.both_rent &&
      (this.robin.funds - this.due) * 100 >= (Number(V.rentMoney) || 0) + (Number(V.babyRent) || 0)
    );
  }

  public payPcRent(): boolean {
    const pennies = (Number(V.rentMoney) || 0) + (Number(V.babyRent) || 0);
    if (!this.canPayPcRent || !this.robin.spend(Math.ceil(pennies / 100))) return false;
    V.money += pennies;
    return true;
  }

  public proposeRebellion(): boolean {
    if (!this.robin.available || this.free || this.state.rebellion || !this.state.self_rent || this.robin.income < 4000 || C.npc.Robin.dom < 85 || C.npc.Robin.trauma > 30) return false;
    this.state.rebellion = true;
    return true;
  }

  /** 正式反抗仍需罗宾在孤儿院，并有足够自信面对贝利。 */
  public get canFight(): boolean {
    return (
      this.state.rebellion &&
      !this.free &&
      !this.finance?.orphanage.pcFree &&
      this.robin.available &&
      V.bus === 'home' &&
      !V.combat &&
      !V.possessed &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues &&
      !window.isPregnancyEnding() &&
      window.getRobinLocation() === 'orphanage' &&
      C.npc.Robin.dom >= 60 &&
      C.npc.Robin.trauma < 40
    );
  }
}
