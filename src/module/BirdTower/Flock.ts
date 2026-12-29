import yaml from '@/assets/State/BirdTower.yaml';
import type { BirdTowerState } from '../BirdTower';
import Growth, { BIRD_TOWER_FLEDGLING_AGE, BIRD_TOWER_MEALS, type HawkChild } from './Growth';

export default class Flock {
  public readonly growth = new Growth(this);
  public readonly defaults: BirdTowerState;

  public constructor(public readonly core: typeof maplebirch) {
    this.defaults = core.yaml.load(yaml) as BirdTowerState;
  }

  public get random() {
    return this.core.get('DeadwoodReblooms')!.random;
  }

  public get state(): BirdTowerState {
    return V.BirdTower;
  }

  public get frozen(): boolean {
    return !!(V.replayScene || V.statFreeze || V.frozenValues);
  }

  public get all(): HawkChild[] {
    return ((V.childRecords ?? []) as HawkChild[]).filter(child => child.species === 'hawk' && childIsBorn(child));
  }

  public at(location: string): HawkChild[] {
    return this.all.filter(child => child.development.location === location);
  }

  public get count(): number {
    return this.all.filter(child => ['tower', 'otherNest'].includes(child.development.location ?? '')).length;
  }

  // 完成初猎后才能分巢。新巢还没搭好时只列出等着搬过去的小鹰。
  public relocate(): number[] {
    const ids: number[] = [];
    for (const child of this.at('tower')) {
      const dev = child.development;
      if (child.deadwood_reblooms?.stage !== 'Immature' || this.growth.next(child) || dev.activity === 'hunting') continue;
      ids.push(child.childId);
      if (V.bird.upgrades.otherNest > 0) {
        dev.location = 'otherNest';
        this.rest(child);
      }
    }
    return ids;
  }

  public rest(child: HawkChild): void {
    const dev = child.development;
    dev.activity = 'rest';
    dev.activityDay = Time.days;
    dev.activityHour = Time.hour;
    delete child.deadwood_reblooms.timer;
    delete child.deadwood_reblooms.hunt_loot;
  }

  public beginScene(ids: number[], limit = 3): void {
    const pool = [...ids];
    const actors: number[] = [];
    for (let i = 0; i < Math.min(ids.length, limit); i++) actors.push(this.random.pluck(pool)!);
    this.state.scene.ids = [...ids];
    this.state.scene.actors = actors;
  }

  public gather(child: HawkChild, ...activities: string[]): number[] {
    const ids: number[] = [];
    for (const sibling of this.at(child.development.location!)) {
      if (sibling.pregnancyId !== child.pregnancyId || sibling.childId === child.childId || !activities.includes(sibling.development.activity!)) continue;
      this.rest(sibling);
      ids.push(sibling.childId);
    }
    return ids;
  }

  public needsFood(child: HawkChild): boolean {
    return (child.deadwood_reblooms?.fed_daily ?? 0) < BIRD_TOWER_MEALS;
  }

  public get hungry(): HawkChild[] {
    return this.at('tower').filter(child => child.development.activity !== 'hunting' && this.needsFood(child));
  }

  private mealCost(children: HawkChild[]): number {
    // 幼雏合吃一只，开始练飞的小鹰各吃一只。
    const older = children.filter(child => getChildDays(child.childId) >= BIRD_TOWER_FLEDGLING_AGE).length;
    return older + Number(older < children.length);
  }

  public eat(child: HawkChild, portion = 1, eating = Time.date): void {
    this.growth.init(child);
    const dev = child.development;
    const growth = child.deadwood_reblooms;
    const fed = Math.min(BIRD_TOWER_MEALS, growth.fed_daily! + portion);
    // 分食累加可能产生浮点误差，整餐份额保持整数。
    growth.fed_daily = Math.abs(fed - Math.round(fed)) < 1e-9 ? Math.round(fed) : fed;
    dev.activity = 'lurkerEat';
    dev.activityDay = Math.floor((eating.timeStamp - Time.startDate.timeStamp) / TimeConstants.secondsPerDay);
    dev.activityHour = eating.hour;
  }

  public get canFeedAll(): boolean {
    const cost = this.mealCost(this.hungry);
    return cost > 0 && V.bird.materials.lurkers >= cost;
  }

  public feed(target: number | 'all' | 'share' = 'all'): number[] {
    const stock = V.bird.materials.lurkers;
    const hungry = this.hungry;
    const children = typeof target === 'number' ? hungry.filter(child => child.childId === target) : hungry;
    const receipt: BirdTowerState['feeding'] = { ids: [], spent: 0, remaining: stock, waiting: hungry.map(child => child.childId) };
    this.state.feeding = receipt;
    if (!children.length || stock <= 0) return [];
    const cost = typeof target === 'number' ? 1 : this.mealCost(children);
    if (target !== 'share' && stock < cost) return [];
    const spent = target === 'share' ? Math.min(stock, cost) : cost;
    const portion = spent / cost;
    const eating = new DateTime(Time.date).addHours(-3);
    V.bird.materials.lurkers -= spent;
    for (const child of children) this.eat(child, portion, eating);
    receipt.ids = children.map(child => child.childId);
    receipt.spent = spent;
    receipt.remaining = V.bird.materials.lurkers;
    receipt.waiting = this.hungry.map(child => child.childId);
    return receipt.ids;
  }
}
