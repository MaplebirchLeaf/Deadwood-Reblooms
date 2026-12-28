/** 原版租约只有一份。买断按人计算，赶走贝利则两人都免租。 */
export default class Rent {
  public static get evicted(): boolean {
    return !!(maplebirch.get('Romance') && V.Romance?.robin.bailey_defeated);
  }

  public static get pcFree(): boolean {
    return this.evicted || (!!maplebirch.get('Finance') && V.Finance.orphanage.pc_bought_out);
  }

  public static get robinFree(): boolean {
    return this.evicted || (!!maplebirch.get('Finance') && V.Finance.orphanage.robin_bought_out);
  }

  public static get robinPays(): boolean {
    return !V.robin.rent.pcPaysForRobin && !this.robinFree && !this.admitted;
  }

  public static get canCombine(): boolean {
    return !this.pcFree && !this.robinFree && !(maplebirch.get('Romance') && V.Romance.robin.self_rent);
  }

  public static get admitted(): boolean {
    return !!maplebirch.get('Romance') && V.Romance.robin.asylum.status === 'admitted';
  }

  public static get arrears(): number {
    return V.LifeSimulation?.bailey_rent_debt ?? 0;
  }

  public static get weeklyRent(): number {
    return Math.max(0, V.bailey.rent.amount - this.arrears) / (V.robin.rent.pcPaysForRobin ? 2 : 1);
  }

  // 原版合租只翻倍当周租金，已经记在玩家名下的欠款不平分。
  public static separate(): void {
    if (!V.robin.rent.pcPaysForRobin) return;
    V.bailey.rent.amount = this.weeklyRent + this.arrears;
    V.robin.rent.pcPaysForRobin = false;
  }

  public static settle(): void {
    this.separate();
    const { bailey, robin, Finance, Romance, LifeSimulation } = V;
    if (this.pcFree) {
      bailey.rent.amount = this.weeklyRent;
      if (LifeSimulation) LifeSimulation.bailey_rent_debt = 0;
      bailey.rent.daysUntilDue = 7;
      bailey.rent.safehouseRefusals = bailey.rent.unpaidRentMoney = 0;
      bailey.fights.pcWinsSinceLastPaid = 0;
      delete bailey.rent.timesPcRefusedBaileyAtFarm;
      delete bailey.rent.labourInterruption;
      delete bailey.rent.soldPcWhileAsleep;
    }
    if (this.robinFree) {
      robin.rent.missedPayments = 0;
      robin.rent.willRevealDebtToPcTonight = robin.rent.pcThinksOfPayingBaileyForRobin = false;
      if (Romance) Romance.robin.asylum.saved_debt = 0;
      if (Finance) Finance.orphanage.agreed = false;
    }
    if (Finance && this.pcFree && this.robinFree) Finance.orphanage.offer = null;
    if (Romance) Romance.robin.rebellion = false;
  }
}
