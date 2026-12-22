import Debug from '../DeadwoodReblooms/Debug';

type Stand = 'lemonade' | 'chocolate';

export interface RobinState {
  lemonade: number;
  chocolate: number;
  helped: Stand[];
  loan: number;
}

export default class Robin {
  public constructor(
    private readonly equipment: { love: number; cost: number }[],
    private readonly profit: number
  ) {}

  public get state(): RobinState {
    return V.Romance.robin;
  }

  private get available(): boolean {
    return C.npc.Robin.init === 1 && C.npc.Robin.state === 'active' && V.robin.punishment.current === 'none' && !V.replayScene && !V.statFreeze && !V.frozenValues;
  }

  private get season(): Stand {
    return Time.season === 'winter' ? 'chocolate' : 'lemonade';
  }

  public get sheltered(): boolean {
    return this.state[this.season] > 0 && (this.season === 'chocolate' || V.balloonStand.robin.status !== 'closed');
  }

  public settle(): void {
    if (this.available && this.sheltered && C.npc.Robin.trauma < 80) {
      V.robin.money.savings = Math.min(4000, V.robin.money.savings + this.state[this.season] * this.profit);
    }
  }

  public help(stand: Stand): void {
    if (this.available && !V.robin.hurt.daysLeft && this.state[stand] < 2 && !this.state.helped.includes(stand)) this.state.helped.push(stand);
  }

  public get together(): boolean {
    if (!this.available || V.robin.hurt.daysLeft || C.npc.Robin.trauma >= 80) return false;
    const location = window.getRobinLocation();
    if (location === 'orphanage') return V.location === 'home';
    return location === 'deadwood_reblooms_home' && maplebirch.get('Finance')?.realEstate.currentCompanion?.id === 'Robin';
  }

  public plan(stand: Stand): number {
    const level = this.state[stand];
    if (!this.together || level >= 2 || C.npc.Robin.love < this.equipment[level].love || (stand === 'lemonade' && V.balloonStand.robin.status === 'closed')) return 0;
    if (this.state.helped.includes(stand)) return this.equipment[level].cost;
    if (level || stand !== this.season || !Time.isWeekEnd() || Weather.precipitation !== 'rain' || Time.hour < 9 || Time.hour * 60 + Time.minute >= 990) return 0;
    return Memories.Robin.has(stand === 'chocolate' ? 'firstHotChocolateStandVisit' : 'firstLemonadeStandVisit') ? this.equipment[0].cost : 0;
  }

  public get spare(): number {
    // 原版恰好扣到零也算拖欠。自己交租时额外留一镑。
    const protectedRent = V.robin.rent.pcPaysForRobin || maplebirch.get('Finance')?.orphanage.robinFree ? 0 : 401;
    return Math.max(0, V.robin.money.savings - protectedRent);
  }

  public upgrade(stand: Stand, loan: boolean): boolean {
    const cost = this.plan(stand);
    if (!cost || loan !== this.spare < cost || (loan && V.money < cost * 100)) return false;
    if (loan) this.state.loan += cost;
    else V.robin.money.savings -= cost;
    this.state[stand]++;
    this.state.helped = this.state.helped.filter(item => item !== stand);
    return true;
  }

  public repay(): number {
    const amount = this.state.loan;
    if (!amount || !this.together || this.spare < amount) return 0;
    V.robin.money.savings -= amount;
    this.state.loan = 0;
    return amount;
  }

  public get canLeaveMoney(): boolean {
    return (
      this.available &&
      V.money >= 2000 &&
      !window.pcAreArmsBound('both') &&
      (Debug.testing('Robin') || !maplebirch.get('Finance')?.realEstate.residents.address('Robin')) &&
      ['school', 'sleep', 'beach', 'park', 'englishPlay', 'halloween'].includes(window.getRobinLocation() ?? '') &&
      V.robin.money.savings <= 3980
    );
  }

  public get serving(): boolean {
    const balloon = V.balloonStand.robin;
    return this.available && !V.robin.hurt.daysLeft && !(['helped', 'sabotaged'].includes(balloon.status) && !balloon.talked && V.robin.money.balloonStandDaysUntilTalk === 0);
  }
}
