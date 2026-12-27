import type Countryside from '../Countryside';

export interface ApiaryHive {
  settled_at: number;
  ripe_at: number;
  harvested?: true;
}

export interface ApiaryState {
  flowers: boolean;
  hives: ApiaryHive[];
}

export type ApiaryGarden = 'lakeside' | 'sluice';

export default class Apiary {
  public readonly price = 1500;
  public notice = 0;

  public constructor(
    private readonly countryside: Countryside,
    public readonly site: 'farm' | ApiaryGarden = 'farm'
  ) {}

  public get state(): ApiaryState | undefined {
    return this.site === 'farm' ? V.Countryside?.apiary : V.Countryside?.home_apiaries[this.site];
  }

  private get available(): boolean {
    if (!V.Countryside || !this.countryside.orchard.canWork || V.possessed || V.nextPassage || V.nextPassageCheck || V.eventforced || ['storm', 'thunderstorm'].includes(Weather.name)) return false;
    if (this.site === 'farm') return V.alexFarm.stage >= 9 && V.location === 'alex_farm' && !this.countryside.orchard.farmInterrupted;
    const estate = this.countryside.core.get('Finance')?.realEstate;
    return V.location === 'deadwood_reblooms_home' && estate?.current?.id === this.site && estate.canVisit(this.site);
  }

  public get canAsk(): boolean {
    return (
      this.site === 'farm' &&
      this.available &&
      V.passage === 'Farm Work' &&
      !this.state &&
      C.npc.Alex?.init === 1 &&
      C.npc.Alex.state === 'active' &&
      (V.alexFarm.workday?.alexTask === 'relax' || this.countryside.orchard.atDesk)
    );
  }

  public ask(): boolean {
    if (!this.canAsk) return false;
    V.Countryside.apiary = { flowers: false, hives: [] };
    return true;
  }

  public get canVisit(): boolean {
    return this.available && (this.site !== 'farm' || !!this.state);
  }

  public get skilled(): boolean {
    if (!V.Countryside) return false;
    return [V.Countryside.apiary, ...Object.values(V.Countryside.home_apiaries)].some(apiary => apiary?.hives.length === 2 && apiary.hives.every(hive => hive.harvested));
  }

  public get hasComb(): boolean {
    return (V.foodstuff.wild_honeycomb?.amount ?? 0) > 0;
  }

  public stage(hive: ApiaryHive): 'empty' | 'dormant' | 'settling' | 'filling' | 'ripe' {
    const now = Time.date.timeStamp;
    if (Time.season !== 'winter' && now >= hive.ripe_at) return 'ripe';
    if (!this.warm()) return now < hive.settled_at ? 'empty' : 'dormant';
    return now < hive.settled_at ? 'settling' : 'filling';
  }

  private get atHive(): boolean {
    return V.passage === (this.site === 'farm' ? 'Deadwood Reblooms Farm Apiary' : 'Deadwood Reblooms Property Apiary') && this.canVisit;
  }

  private get canPay(): boolean {
    return this.countryside.core.get('Finance')?.payment.canPay(this.price, 'farm') ?? V.money >= this.price;
  }

  public get canBuild(): boolean {
    return this.atHive && !this.state?.hives.length && this.canPay;
  }

  public build(): boolean {
    if (!this.canBuild) return false;
    const state = this.site === 'farm' ? V.Countryside.apiary! : (V.Countryside.home_apiaries[this.site] ??= { flowers: false, hives: [] });
    this.pay();
    const settled_at = this.after(Time.date.timeStamp, this.hasComb ? 3 : 6);
    state.hives.push({ settled_at, ripe_at: this.after(settled_at, 4) });
    return true;
  }

  public get canClear(): boolean {
    return this.atHive && !!this.state?.hives.length && !this.state.flowers;
  }

  public clear(): boolean {
    const state = this.state;
    if (!state || !this.canClear) return false;
    // 分蜂须先有花带，清理时只可能有第一箱。
    const [hive] = state.hives;
    const now = Time.date.timeStamp;
    const next = this.after(now, 1);
    state.flowers = true;
    if (now < hive.settled_at) {
      if (hive.settled_at > next) hive.settled_at = Math.max(next, this.after(hive.settled_at, -2));
      hive.ripe_at = this.after(hive.settled_at, 3);
    } else if (hive.ripe_at > next) {
      hive.ripe_at = this.after(hive.ripe_at, -1);
    }
    return true;
  }

  public canHarvest(box: number | 'all', extra = false): boolean {
    const hives = this.state?.hives;
    if (!hives || !this.atHive || Weather.precipitation !== 'none' || Weather.isFreezing) return false;
    if (extra && Time.season === 'autumn') return false;
    if (box === 'all') return hives.length === 2 && hives.every(hive => this.stage(hive) === 'ripe');
    return !!hives[box] && this.stage(hives[box]) === 'ripe';
  }

  public refill(extra = false): number {
    return this.after(Time.date.timeStamp, (extra ? 8 : 4) - Number(this.state?.flowers));
  }

  public yield(extra = false): number {
    return extra ? 90 : 50;
  }

  public harvest(box: number | 'all', extra = false): number {
    const state = this.state;
    if (!state || !this.canHarvest(box, extra)) return 0;
    const hives = box === 'all' ? state.hives : [state.hives[box]];
    const ripe = this.refill(extra);
    for (const hive of hives) {
      hive.ripe_at = ripe;
      hive.harvested = true;
    }
    this.notice = this.yield(extra) * hives.length;
    return this.notice;
  }

  public get canSplit(): boolean {
    return this.state?.hives.length === 1 && this.state.flowers && this.warm() && this.canHarvest(0) && this.canPay;
  }

  public split(): boolean {
    const state = this.state;
    if (!state || !this.canSplit) return false;
    this.pay();
    const settled_at = this.after(Time.date.timeStamp, 3);
    // 原蜂群仍能采粉。给它留下蜜，新箱安家后再各自蓄蜜。
    state.hives[0].ripe_at = settled_at;
    state.hives.push({ settled_at, ripe_at: this.after(settled_at, 3) });
    return true;
  }

  public pollinators(date = Time.date): number {
    if (Time.getSeason(date) !== 'spring') return 0;
    return this.state?.hives.filter(hive => hive.settled_at <= date.timeStamp).length ?? 0;
  }

  private pay(): void {
    this.countryside.core.SugarCube.Wikifier.wikifyEval(`<<money -${this.price} 'farm'>>`);
  }

  public warm(date = Time.date): boolean {
    return ['spring', 'summer'].includes(Time.getSeason(date));
  }

  /** 只计春夏的日历日。跨季保留进度，离开农场时最多存一批蜜。 */
  private after(timestamp: number, days: number): number {
    const start = new DateTime(timestamp);
    const day = new DateTime(start.year, start.month, start.day, 8);
    for (let remaining = Math.abs(days); remaining > 0;) {
      day.addDays(Math.sign(days));
      if (this.warm(day)) remaining--;
    }
    return day.timeStamp;
  }
}
