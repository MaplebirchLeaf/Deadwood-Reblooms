import type Flock from './Flock';

export type BirdTowerTrait = 'clumsy' | 'sympathy' | 'clever' | 'dominant';

export const BIRD_TOWER_FLEDGLING_AGE = 35;
export const BIRD_TOWER_FLIGHT_AGE = 65;
export const BIRD_TOWER_MEALS = 2;

const stages = [
  { stage: 'Hatchling', from: 0 },
  { stage: 'Nestling', from: 14 },
  { stage: 'Fledgling', from: BIRD_TOWER_FLEDGLING_AGE, hint: 'moult' },
  { stage: 'Subadult', from: BIRD_TOWER_FLIGHT_AGE, hint: 'flight' },
  { stage: 'Immature', from: 90, hint: 'hunt' }
] as const;

interface HawkDevelopment {
  location?: string;
  activity?: string;
  event?: boolean;
  activityDay?: number;
  activityHour?: number;
  adoptedDate?: number;
}

type Milestone = 'moult' | 'flight' | 'hunt';

interface HawkGrowth {
  stage?: (typeof stages)[number]['stage'];
  trait?: BirdTowerTrait;
  fed_daily?: number;
  fed_total?: number;
  pending?: Milestone[];
  size_hint?: number;
  hunt_loot?: string;
  timer?: number;
}

export type HawkChild = NonNullable<typeof V.childRecords>[number] & { development: HawkDevelopment; deadwood_reblooms: HawkGrowth };

declare global {
  function getChildDays(id: number): number;
  function childAgeOf(child: HawkChild): number;
  function childIsBorn(child: HawkChild): boolean;
  function pushPregnancyRecord(fields: Record<string, unknown>): number;
  function pushChildRecord(fields: Record<string, unknown>): number;
  function beginRearing(child: HawkChild, location: string, birthLocation: string): void;
  function resolveIfNamedBeastIsMonster(beast: string): boolean;
}

export default class Growth {
  public constructor(private readonly tower: Flock) {}

  public next(child: HawkChild): Milestone | undefined {
    if (child.development.activity !== 'hunting') return child.deadwood_reblooms?.pending?.[0];
  }

  public take(event: Milestone): number[] {
    const ready = this.tower.at('tower').filter(child => this.next(child) === event);
    if (!ready.length) return [];
    // 原版同窝按 pregnancyId 分组，收养顺序与出生顺序可能不同。
    const oldest = ready.reduce((a, b) => (a.bornDate! <= b.bornDate! ? a : b));
    const brood = ready.filter(child => child.pregnancyId === oldest.pregnancyId);
    for (const { deadwood_reblooms: growth } of brood) {
      growth.pending!.shift();
      if (!growth.pending!.length) delete growth.pending;
    }
    return brood.map(child => child.childId);
  }

  public init(child: HawkChild, since = child.development.adoptedDate ?? child.bornDate!): void {
    const growth = (child.deadwood_reblooms ??= {});
    const days = getChildDays(child.childId);
    growth.fed_total ??= Math.max(0, childAgeOf(child));
    growth.fed_daily ??= 0;
    // 同窝分批孵化或收养时，只补每只小鹰亲历的成长。
    const from = stages.find(entry => entry.stage === growth.stage)?.from ?? -1;
    const start = (since - child.bornDate!) / TimeConstants.secondsPerDay;
    for (const entry of stages) {
      if (entry.from > days) break;
      if (entry.from <= from) continue;
      growth.stage = entry.stage;
      if ('hint' in entry && child.development.location === 'tower' && entry.from > start) (growth.pending ??= []).push(entry.hint);
    }
    if (days >= BIRD_TOWER_FLIGHT_AGE && !growth.trait) this.trait(child);
  }

  private trait(child: HawkChild): void {
    const fed = child.deadwood_reblooms.fed_total ?? 0;
    let roll = this.tower.random.unit();
    if (child.features.size === 'large') roll += 0.2;
    else if (child.features.size === 'small') roll -= 0.1;
    else if (child.features.size === 'tiny') roll -= 0.2;
    const surplus = fed - Math.max(0, childAgeOf(child));
    if (surplus > 5) roll += 0.1;
    if (surplus > 10) roll += 0.1;
    if (surplus < -5) roll -= 0.1;
    if (surplus < -10) roll -= 0.1;
    child.deadwood_reblooms.trait = roll < 0.25 ? 'clumsy' : roll < 0.5 ? 'sympathy' : roll < 0.75 ? 'clever' : 'dominant';
  }

  public activity(child: HawkChild): void {
    this.init(child);
    const { activity, activityDay = Time.days, activityHour = Time.hour, location } = child.development;
    if (activity === 'hunting') return;
    // activityDay 属于从开局时刻起算的 24 小时区间，其边界不是午夜。
    const dayStart = Time.startDate.timeStamp + activityDay * TimeConstants.secondsPerDay;
    let activityAt = Math.floor(dayStart / TimeConstants.secondsPerDay) * TimeConstants.secondsPerDay + activityHour * TimeConstants.secondsPerHour;
    if (activityAt < dayStart) activityAt += TimeConstants.secondsPerDay;
    // 回拨时间后保留未来记录，不为推进活动而把它强移到过去。
    const elapsed = Math.max(0, (Time.date.timeStamp - activityAt) / TimeConstants.secondsPerHour);
    const night = Time.dayState === 'night';
    const home = location === 'tower' && V.bird.state === 'home';
    const roosting = home && ['sleep', 'rest', 'brood'].includes(V.bird.activity);
    const together = home && ['build', 'brood', 'rest'].includes(V.bird.activity);
    if (night && activity === 'sleeping') return;
    if (night && activity === 'sleepingWithGreatHawk' && roosting) return;
    const current =
      activity &&
      activity !== 'noEvent' &&
      activity !== 'sleepingWithGreatHawk' &&
      (activity !== 'GreatHawk' || together) &&
      (activity !== 'beg' || (location === 'tower' && this.tower.needsFood(child)));
    if (!night && current && elapsed < (Time.hour === 7 ? 2 : 4)) return;

    const stage = location === 'tower' && child.deadwood_reblooms.pending?.includes('flight') ? 'Fledgling' : child.deadwood_reblooms.stage!;
    const pool: string[] = [];
    if (night) {
      pool.push('sleeping');
      if (roosting) {
        const weight = { Hatchling: 3, Nestling: 3, Fledgling: 2, Subadult: 1, Immature: 0 };
        for (let i = 0; i < weight[stage]; i++) pool.push('sleepingWithGreatHawk');
      }
    } else {
      if (stage === 'Hatchling') pool.push('sleeping', 'sleeping', 'sleeping', 'crying', 'reaching', 'flap', 'perch', 'bathe');
      else if (stage === 'Nestling') pool.push('sleeping', 'crying', 'reaching', 'flap', 'preen', 'perch', 'bathe');
      else if (stage === 'Fledgling') pool.push('rest', 'crying', 'reaching', 'explore', 'Fledgling_fly', 'Fledgling_preen', 'Fledgling_perch', 'batheSelf');
      else if (stage === 'Subadult') pool.push('rest', 'reaching', 'explore', 'Subadult_fly', 'Subadult_preen', 'Subadult_perch', 'batheSelf');
      else pool.push('rest', 'reaching', 'Subadult_fly', 'Subadult_preen', 'Subadult_perch', 'batheSelf');

      if (location === 'otherNest') pool.push('hunting');
      else {
        if (this.tower.needsFood(child)) pool.push('beg', 'beg');
        if (getChildDays(child.childId) >= 15) {
          pool.push('weather');
          if (together) pool.push('GreatHawk');
        }
      }
      if (child.childId === V.orphanHawkChildId && V.BirdTower.ring.kept) pool.push('GoldRing');
    }

    child.development.activity = this.tower.random.pick(pool);
    if (child.development.activity === 'hunting') child.deadwood_reblooms.timer = 30;
    child.development.event = true;
    child.development.activityDay = Time.days;
    child.development.activityHour = Time.hour;
  }

  public day(days: number, midnight: number): void {
    if (days <= 0 || this.tower.frozen) return;
    for (const child of this.tower.all) {
      const location = child.development.location;
      if (location !== 'tower' && location !== 'otherNest') continue;
      const age = Math.max(0, childAgeOf(child));
      // 原版显示年龄止于 200 天，食量仍按实际年龄计算。
      const growth = (child.deadwood_reblooms ??= {});
      growth.fed_total ??= Math.max(0, age - days);
      this.settleFeeding(child, days, midnight);
      for (let day = 0; day < Math.min(days, 3); day++) this.growSize(child, age);
      this.init(child);
    }
    V.BirdTower.daily = clone(this.tower.defaults.daily);
  }

  private settleFeeding(child: HawkChild, days: number, midnight: number): void {
    const growth = child.deadwood_reblooms;
    let fed = growth.fed_daily ?? 0;

    // 离巢后的小鹰一天要吃两顿，乞食计数按两顿折算成一顿的累计量。
    const age = Math.floor((midnight - 1 - (child.bornDate ?? midnight)) / TimeConstants.secondsPerDay);
    if (age >= BIRD_TOWER_FLEDGLING_AGE) fed = Math.floor(fed / BIRD_TOWER_MEALS);
    // 离塔日由巨鹰照料。已经喂过的当天只计实际进食。
    if (!V.bird.injured && !window.npcIsPregnant('Great Hawk')) fed += days - (this.tower.state.daily.at_tower || growth.fed_daily ? 1 : 0);
    growth.fed_total = (growth.fed_total ?? 0) + fed;
    growth.fed_daily = 0;
  }

  private growSize(child: HawkChild, days: number): void {
    const surplus = (child.deadwood_reblooms.fed_total ?? 0) - days;
    const size = child.features.size;
    if (size === 'large') return;
    if (size === 'normal' && surplus >= 9) child.features.size = 'large';
    else if (size === 'small' && surplus >= 7) child.features.size = 'normal';
    else if (size === 'tiny' && surplus >= 5) child.features.size = 'small';
    else return;
    child.deadwood_reblooms.size_hint = 1;
  }
}
