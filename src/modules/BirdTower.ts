import Random from './DeadwoodReblooms/Random';
import Achievements from './Achievements';
import Windbreak from './BirdTower/Windbreak';
import Module from './Module';
import templates from './StateTemplates';
import { BIRD_TOWER_FLIGHT_AGE, BIRD_TOWER_HINTS, BIRD_TOWER_MEALS, BIRD_TOWER_STAGES, type BirdTowerStage, type BirdTowerTrait, type BirdTowerState } from './constants/bird-tower';

/** 随孩子记录保存的鹰崽成长字段。 */
interface HawkDevelopment {
  location?: string;
  activity?: string;
  event?: boolean;
  activityDay?: number;
  activityHour?: number;
  stage?: BirdTowerStage;
  adoptedDate?: number;
  trait?: BirdTowerTrait;
  fed_daily?: number;
  fed_total?: number;
  grow_hint_fledgling?: number;
  grow_hint_subadult?: number;
  grow_hint_immature?: number;
  size_hint?: number;
  hunt_loot?: string;
  timer?: number;
}

interface HawkChild {
  childId: number;
  species: string;
  features: { size?: string; monster?: string };
  development: HawkDevelopment;
  bornDate?: number;
}

/** 鹰崽成长、性格、喂食与随行狩猎的全部逻辑。 */
class BirdTower extends Module {
  public readonly windbreak = new Windbreak(this);
  public returned: { id: number; loot: string }[] = [];

  public constructor(core: typeof maplebirch) {
    super(core, 'BirdTower');
  }

  public override preInit(): void {
    super.preInit();
    Achievements(this.core, 'BirdTower');
    const init = () => {
      for (const child of this.all) this.init(child.childId);
    };
    // 进入段落先补齐鹰崽数据，onBefore 覆盖同页孵化后立即推进时间的情况。
    this.core.dynamic.regStateEvent('gate', 'deadwood-reblooms-birdtower-init', { priority: 10, action: init });
    this.core.dynamic.regStateEvent('gate', 'deadwood-reblooms-birdtower-return', {
      extra: { passage: ['Bird Tower'] },
      cond: () => !!this.state?.daily,
      action: () => (this.returned = this.returnHunters),
      output: 'deadwood-reblooms-birdtower-hunters-return'
    });
    this.core.dynamic.regTimeEvent('onBefore', ':deadwood-reblooms-birdtower-init', { action: init });
    this.core.dynamic.regTimeEvent('onDay', ':deadwood-reblooms-birdtower-daily', {
      exact: true,
      action: data => {
        const previous = data.prevDate?.timeStamp ?? Time.date.timeStamp - TimeConstants.secondsPerDay;
        const days = Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay) - Math.floor(previous / TimeConstants.secondsPerDay);
        const midnight = (Math.floor(previous / TimeConstants.secondsPerDay) + 1) * TimeConstants.secondsPerDay;
        this.dayTick(days, midnight);
      }
    });
    // 狩猎队伍在外时按实际秒数累计，只在身处鹰塔、荒原或城堡时计时。
    this.core.dynamic.regTimeEvent('onAfter', ':deadwood-reblooms-birdtower-hunt-timer', {
      action: data => {
        if (V.replayScene || V.statFreeze || !['tower', 'moor', 'castle'].includes(V.location)) return;
        const seconds = Number(data.diffSeconds);
        if (!Number.isFinite(seconds) || seconds <= 0) return;
        for (const child of this.all) {
          const { activity, timer } = child.development;
          if (childIsBorn(child) && activity === 'hunting' && typeof timer === 'number' && Number.isFinite(timer)) {
            // 存档仍以分钟保存，先还原整数秒，避免逐秒扣除留下正浮点余量。
            child.development.timer = Math.max(0, Math.round(timer * TimeConstants.secondsPerMinute) - seconds) / TimeConstants.secondsPerMinute;
          }
        }
      }
    });
  }

  public get state(): BirdTowerState {
    return V.BirdTower;
  }

  /** 随行狩猎的队伍，默认值由模块初始化保证。 */
  public get hunt(): BirdTowerState['hunt'] {
    return this.state.hunt;
  }

  public get leaderTrait(): BirdTowerTrait | 'none' {
    const leader = this.hunt.leader;
    return leader === null ? 'none' : (this.party.find(child => child.childId === leader)?.development.trait ?? 'none');
  }

  /** 一次选好跨段落事件的参与者，完整名单不受随机抽取影响。 */
  public beginScene(ids: number[], limit = 3): void {
    const pool = [...ids];
    const actors: number[] = [];
    for (let i = 0; i < Math.min(ids.length, limit); i++) actors.push(pool.splice(Random.current.roll(0, pool.length - 1), 1)[0]);
    this.state.scene.ids = [...ids];
    this.state.scene.actors = actors;
  }

  public resetHunt(): void {
    this.hunt.ids = [];
    this.hunt.leader = null;
    this.hunt.shown = { north: false, east: false, south: false, west: false };
  }

  /** 所有的鹰崽，包含未孵化的蛋。 */
  public get all(): HawkChild[] {
    if (!Array.isArray(V.childRecords)) return [];
    return (getBornChildren() as HawkChild[]).filter(child => child?.species === 'hawk');
  }

  /** 已孵化且位于指定地点的鹰崽。 */
  public at(location: string): HawkChild[] {
    return this.all.filter(child => childIsBorn(child) && child.development.location === location);
  }

  /** 当前同行的已孵化鹰崽，统一排除缺失记录与其他物种。 */
  public get party(): HawkChild[] {
    return this.hunt.ids.map(id => V.childRecords[id] as HawkChild | undefined).filter((child): child is HawkChild => child?.species === 'hawk' && childIsBorn(child));
  }

  public get capacity(): number {
    const party = this.party.length;
    return 3 + party + (party > 0 && this.falconer ? 1 : 0);
  }

  public get falconer(): boolean {
    const seen = V.BirdTower?.seen;
    return !!seen && (seen.adopted_hunt || (seen.subadult && seen.immature));
  }

  public get adoptee(): HawkChild | undefined {
    const child: HawkChild | undefined = V.childRecords?.[V.orphanHawkChildId];
    if (child?.species !== 'hawk' || child.bornDate == null) return;
    const { adoptedDate, location } = child.development;
    if (adoptedDate == null || (location !== 'tower' && location !== 'otherNest')) return;
    if (adoptedDate - child.bornDate >= BIRD_TOWER_FLIGHT_AGE * TimeConstants.secondsPerDay) return child;
  }

  /** 按性格筛选本次随行队伍，写回共享的 _bird_candidate_ids 与 _length。 */
  public selectTrait(trait: BirdTowerTrait): number {
    T.bird_candidate_ids = this.party.filter(child => child.development.trait === trait).map(child => child.childId);
    T.length = T.bird_candidate_ids.length;
    return T.length;
  }

  /** 把活跃鹰崽写回共享的 _bird_candidate_ids 与 _length。 */
  public selectActive(location = 'tower'): number {
    T.bird_candidate_ids = this.at(location)
      .filter(child => child.development.activity !== 'hunting')
      .map(child => child.childId);
    T.length = T.bird_candidate_ids.length;
    return T.length;
  }

  private needsFood(child: HawkChild): boolean {
    return (child.development.fed_daily ?? 0) < BIRD_TOWER_MEALS;
  }

  /** 只列出巢里还没吃够当天份额的小鹰。 */
  public get hungry(): HawkChild[] {
    return this.at('tower').filter(child => child.development.activity !== 'hunting' && this.needsFood(child));
  }

  private mealCost(children: HawkChild[]): number {
    return !children.length ? 0 : children.some(child => getChildDays(child.childId) >= 35) ? children.length : 1;
  }

  public get canFeedAll(): boolean {
    const cost = this.mealCost(this.hungry);
    return cost > 0 && V.bird.materials.lurkers >= cost;
  }

  /** 普通喂食、逐只喂食和分食共用库存检查与成长记录。 */
  public feed(target: number | 'all' | 'share' = 'all'): number[] {
    const stock = V.bird.materials.lurkers;
    const hungry = this.hungry;
    const children = typeof target === 'number' ? hungry.filter(child => child.childId === target) : hungry;
    const receipt: BirdTowerState['feeding'] = { ids: [], spent: 0, remaining: stock, waiting: hungry.map(child => child.childId) };
    this.state.feeding = receipt;
    if (!children.length || !(stock > 0)) return [];
    const cost = typeof target === 'number' ? 1 : this.mealCost(children);
    if (target !== 'share' && stock < cost) return [];
    const spent = target === 'share' ? Math.min(stock, cost) : cost;
    const portion = spent / cost;
    const eating = new DateTime(Time.date).addHours(-3);
    const activity_day = Math.floor((eating.timeStamp - Time.startDate.timeStamp) / TimeConstants.secondsPerDay);
    V.bird.materials.lurkers -= spent;
    for (const child of children) {
      this.init(child.childId);
      const fed = Math.min(BIRD_TOWER_MEALS, (child.development.fed_daily ?? 0) + portion);
      // 分食累加可能产生浮点误差，整餐份额保持整数。
      child.development.fed_daily = Math.abs(fed - Math.round(fed)) < 1e-9 ? Math.round(fed) : fed;
      child.development.activity = 'lurkerEat';
      child.development.activityDay = activity_day;
      child.development.activityHour = eating.hour;
    }
    receipt.ids = children.map(child => child.childId);
    receipt.spent = spent;
    receipt.remaining = V.bird.materials.lurkers;
    receipt.waiting = this.hungry.map(child => child.childId);
    return receipt.ids;
  }

  /** 请求同行时选择当前可出发的小鹰，在外狩猎的鹰崽不参与。 */
  public startHunt(mode: 'invite' | 'moor' = 'invite'): number[] {
    if (mode === 'invite' && (this.state.daily.hunt_ask || Weather.bloodMoon)) return [];
    const ids = this.at('otherNest')
      .filter(child => child.development.activity !== 'hunting')
      .map(child => child.childId);
    if (!ids.length) return [];
    const adoptee = mode === 'invite' && !this.falconer ? this.adoptee : undefined;
    const reserved = adoptee ? ids.indexOf(adoptee.childId) : -1;
    if (mode === 'invite' && reserved < 0 && !(V.rng <= 25)) return [];
    this.resetHunt();
    if (mode === 'invite') this.state.daily.hunt_ask = true;
    const total = Random.current.roll(1, ids.length);
    if (reserved >= 0) this.hunt.ids.push(ids.splice(reserved, 1)[0]);
    for (let i = this.hunt.ids.length; i < total; i++) {
      const id = ids.splice(Random.current.roll(0, ids.length - 1), 1)[0];
      this.hunt.ids.push(id);
      if (mode === 'moor') {
        const child = V.childRecords[id] as HawkChild;
        child.development.activity = 'hunting';
        child.development.timer = 30;
      }
    }
    return this.hunt.ids;
  }

  public trainAdoptee(): HawkChild | undefined {
    if (this.falconer || !(V.bird.hunts.lootAmount > 0) || V.replayScene || V.statFreeze || V.frozenValues) return;
    const child = this.adoptee;
    if (!child || !this.hunt.ids.includes(child.childId) || child.development.activity === 'hunting') return;
    this.state.seen.adopted_hunt = true;
    return child;
  }

  /** 回塔领取已结束的独自狩猎，领取后不会重复生成战利品。 */
  private get returnHunters(): { id: number; loot: string }[] {
    this.state.daily.at_tower = true;
    const children = this.all.filter(child => {
      const { activity, timer, location } = child.development;
      return childIsBorn(child) && ['tower', 'otherNest'].includes(location ?? '') && activity === 'hunting' && typeof timer === 'number' && Number.isFinite(timer) && timer <= 0;
    });
    return children.map(child => {
      child.development.timer = undefined;
      child.development.activity = 'rest';
      let loot: string;
      if (child.development.hunt_loot !== undefined) {
        loot = child.development.hunt_loot;
        child.development.hunt_loot = undefined;
      } else if (this.needsFood(child)) {
        loot = 'lurkers';
      } else {
        const pool = ['nothing', 'junk', 'materials', 'valuables', 'lurkers'];
        loot = pool[Random.current.roll(0, pool.length - 1)];
      }
      if (loot === 'materials') {
        const pool = ['leaves', 'sticks', 'fabric', 'wood'];
        loot = pool[Random.current.roll(0, pool.length - 1)];
      } else if (loot === 'valuables') {
        const pool = ['watch', 'ring', 'necklace', 'bracelet'];
        loot = pool[Random.current.roll(0, pool.length - 1)];
      }
      const eating = loot === 'lurkers' && this.needsFood(child);
      if (eating) {
        child.development.activity = 'lurkerEat';
        child.development.fed_daily = Math.min(BIRD_TOWER_MEALS, (child.development.fed_daily ?? 0) + 1);
        child.development.activityDay = Time.days;
        child.development.activityHour = Time.hour;
      }
      if (['watch', 'ring', 'necklace', 'bracelet'].includes(loot)) V.bird.materials.valuables[loot] = (V.bird.materials.valuables[loot] ?? 0) + 1;
      else if (loot !== 'nothing' && !eating) V.bird.materials[loot] = (V.bird.materials[loot] ?? 0) + 1;
      return { id: child.childId, loot };
    });
  }

  /** 同行猎物按实际同伴数量抽取，沿用原版 flight_hunt_get 入账。 */
  public get prey(): { followers: number[]; caught: number[] } {
    const followers = this.party.filter(child => child.childId !== this.hunt.leader).map(child => child.childId);
    return { followers, caught: followers.slice(0, Random.current.roll(0, followers.length)) };
  }

  /** 把当前狩猎队伍中还没吃饱的鹰崽写回 _bird_candidate_ids，并让它们就地进食。 */
  public hungryParty(loot: number): number {
    const available = Math.max(0, Math.floor(loot));
    T.bird_candidate_ids = this.party
      .filter(child => this.needsFood(child))
      .slice(0, available)
      .map(child => child.childId);
    for (const id of T.bird_candidate_ids) {
      this.init(id);
      const child = V.childRecords[id] as HawkChild;
      child.development.activity = 'lurkerEat';
      child.development.fed_daily = Math.min(BIRD_TOWER_MEALS, (child.development.fed_daily ?? 0) + 1);
      child.development.activityDay = Time.days;
      child.development.activityHour = Time.hour;
    }
    T.length = T.bird_candidate_ids.length;
    return T.length;
  }

  /** 孤儿小鹰是否在当前队伍中。数字 ID 0 也是有效 ID。 */
  public get hasOrphan(): boolean {
    const id = V.orphanHawkChildId;
    return id !== undefined && this.party.some(child => child.childId === id);
  }

  /** 选择戒指去向时结算一次，也处理只有选择、尚未记入战利品的旧存档。 */
  public settleOrphanRing(choice: 'antique' | 1 | 2): void {
    const { ring, seen } = this.state;
    const hunt = V.bird?.hunts;
    if (!seen.orphan_nest || !this.hasOrphan || !hunt?.loot || ring.taken || ring.hint === 2 || V.replayScene || V.statFreeze || V.frozenValues) return;

    if (choice === 'antique') {
      if (ring.kept || V.museumAntiques?.antiques?.antiquegoldring !== 'notFound') return;
      this.core.SugarCube.Wikifier.wikifyEval('<<museumAntiqueStatus "antiquegoldring" "found">>');
      V.antiquemoney += 3000;
      ring.taken = true;
      ring.hint = 2;
    } else {
      if (ring.gifted || ring.hint === 1 || (ring.kept && (ring.kept !== choice || this.core.passage.title !== 'Deadwood Reblooms BirdTower Hunt OrphanHawk RingForToy'))) return;
      ring.kept = choice;
      ring.gifted = true;
      ring.hint = 1;
    }
    hunt.weight += 0.2;
    hunt.lootAmount += 1;
  }

  /** 鹰塔与新巢中的鹰崽总数，用于判断“只剩孤儿一只”之外的差分。 */
  public get count(): number {
    return this.all.filter(child => childIsBorn(child) && ['tower', 'otherNest'].includes(child.development.location ?? '')).length;
  }

  /** 初始化已孵化鹰崽的成长数据，重复调用保留已有值。 */
  public init(child_id: number): void {
    const child = V.childRecords[child_id] as HawkChild | undefined;
    if (child?.species !== 'hawk' || !childIsBorn(child)) return;
    // 缺失累计按真实出生年龄建立每天一顿的基线，收养日期不改变营养年龄。
    child.development.fed_total ??= child.bornDate == null ? 0 : Math.max(0, window.childAgeOf(child));
    child.development.fed_daily ??= 0;
    const days = getChildDays(child_id);
    child.development.stage ??= BIRD_TOWER_STAGES.find(entry => days >= entry.from && days <= entry.to)?.stage ?? 'ERROR';
    this.assignTrait(child, days);
  }

  /**
   * 离巢后才分配性格。体型与累计喂食量会小幅偏移随机值：
   * 大体型、喂食充足偏向强势，小体型、长期饥饿偏向笨拙。
   */
  private assignTrait(child: HawkChild, days: number): void {
    if (days < BIRD_TOWER_FLIGHT_AGE || child.development.trait != null) return;
    const fed = child.development.fed_total ?? 0;
    let roll = Random.current.unit();
    if (child.features.size === 'large') roll += 0.2;
    else if (child.features.size === 'small') roll -= 0.1;
    else if (child.features.size === 'tiny') roll -= 0.2;
    const surplus = fed - Math.max(0, window.childAgeOf(child));
    if (surplus > 5) roll += 0.1;
    if (surplus > 10) roll += 0.1;
    if (surplus < -5) roll -= 0.1;
    if (surplus < -10) roll -= 0.1;
    child.development.trait = roll < 0.25 ? 'clumsy' : roll < 0.5 ? 'sympathy' : roll < 0.75 ? 'clever' : 'dominant';
  }

  /** 按原版刷新间隔挑选活动，尚未归巢的独自狩猎不会被日常活动覆盖。 */
  public activity(child_id: number): void {
    const child = V.childRecords[child_id] as HawkChild | undefined;
    if (child?.species !== 'hawk' || !childIsBorn(child)) return;
    this.init(child_id);
    const { activity, activityDay: activity_day = Time.days, activityHour: activity_hour = Time.hour } = child.development;
    if (activity === 'hunting') {
      child.development.timer ??= 30;
      if (Number.isFinite(child.development.timer)) return;
    }
    // activityDay 属于从开局时刻起算的 24 小时区间，其边界不是午夜。
    const day_start = Time.startDate.timeStamp + activity_day * TimeConstants.secondsPerDay;
    let activity_at = Math.floor(day_start / TimeConstants.secondsPerDay) * TimeConstants.secondsPerDay + activity_hour * TimeConstants.secondsPerHour;
    if (activity_at < day_start) activity_at += TimeConstants.secondsPerDay;
    // 回拨时间后保留未来记录，不为推进活动而把它强移到过去。
    const elapsed = Math.max(0, (Time.date.timeStamp - activity_at) / TimeConstants.secondsPerHour);
    if (elapsed < 4 && !(Time.hour === 7 && elapsed >= 2) && activity !== 'noEvent') return;
    const days = getChildDays(child_id);
    const night = Time.dayState === 'night' && V.bird.state === 'home' && ['sleep', 'rest', 'brood'].includes(V.bird.activity);
    const pool: string[] = [];
    const push = (...items: string[]) => pool.push(...items);

    if (days <= 13) {
      if (night) push('sleepingWithGreatHawk', 'sleepingWithGreatHawk', 'sleepingWithGreatHawk', 'sleeping');
      else push('sleeping', 'sleeping', 'sleeping', 'crying', 'reaching', 'flap', 'perch', 'bathe');
    } else if (days <= 34) {
      if (night) push('sleepingWithGreatHawk', 'sleepingWithGreatHawk', 'sleepingWithGreatHawk', 'sleeping');
      else push('sleeping', 'crying', 'reaching', 'flap', 'preen', 'perch', 'bathe');
    } else if (days <= 64) {
      if (night) push('sleepingWithGreatHawk', 'sleepingWithGreatHawk', 'sleeping');
      else push('rest', 'crying', 'reaching', 'explore', 'Fledgling_fly', 'Fledgling_preen', 'Fledgling_perch', 'batheSelf');
    } else if (days <= 89) {
      if (night) push('sleepingWithGreatHawk', 'sleeping');
      else push('rest', 'reaching', 'explore', 'Subadult_fly', 'Subadult_preen', 'Subadult_perch', 'batheSelf');
    } else {
      if (night) push('sleeping');
      else push('rest', 'reaching', 'Subadult_fly', 'Subadult_preen', 'Subadult_perch', 'batheSelf');
    }

    // 还留在塔里且没吃饱的小鹰会主动乞食。
    if (child.development.location !== 'otherNest' && this.needsFood(child)) push('beg', 'beg');
    if (days >= 15 && Time.dayState !== 'night') push('GreatHawk', 'weather');
    if (child.childId === V.orphanHawkChildId && V.BirdTower.ring.kept) push('GoldRing');
    if (child.development.location === 'otherNest' && Time.dayState !== 'night') push('hunting');

    child.development.activity = pool.length ? pool[Random.current.roll(0, pool.length - 1)] : 'noEvent';
    if (child.development.activity === 'hunting') child.development.timer = 30;
    child.development.event = true;
    child.development.activityDay = Time.days;
    child.development.activityHour = Time.hour;
  }

  /** 跨日结算：喂食统计、体型成长与阶段推进。 */
  private dayTick(days: number, midnight: number): void {
    if (days <= 0) return;
    for (const child of this.all) {
      const location = child.development.location;
      if (!childIsBorn(child) || (location !== 'tower' && location !== 'otherNest')) continue;
      const id = child.childId;
      this.init(id);
      const age = getChildDays(id);
      this.settleFeeding(child, days, midnight);
      // 阶段年龄封顶 200 天，营养盈余仍按真实年龄比较，不能把正常供食算成过量。
      for (let day = 0; day < Math.min(days, 3); day++) this.growSize(child, Math.max(0, window.childAgeOf(child)));
      this.growStage(child, age);
    }
    V.BirdTower.daily = clone(templates.BirdTower.daily);
  }

  /** 小结当天的喂食。PC 不在鹰塔时视为大鹰自行喂饱，按一顿计入。 */
  private settleFeeding(child: HawkChild, days: number, midnight: number): void {
    let fed = child.development.fed_daily ?? 0;
    if (!V.bird.injured && !npcIsPregnant('Great Hawk')) child.development.fed_total = (child.development.fed_total ?? 0) + days - (V.BirdTower.daily.at_tower ? 1 : 0);
    // 离巢后的小鹰一天要吃两顿，乞食计数按两顿折算成一顿的累计量。
    const age = Math.floor((midnight - (child.bornDate ?? midnight)) / TimeConstants.secondsPerDay);
    if (age > 34) fed = Math.floor(fed / 2);
    child.development.fed_total = (child.development.fed_total ?? 0) + fed;
    child.development.fed_daily = 0;
  }

  /** 喂食长期高于同龄水平会让体型变大，长期不足则偏小。 */
  private growSize(child: HawkChild, days: number): void {
    const surplus = (child.development.fed_total ?? 0) - days;
    const size = child.features.size;
    if (size === 'large') return;
    if (size === 'normal' && surplus >= 9) child.features.size = 'large';
    else if (size === 'small' && surplus >= 7) child.features.size = 'normal';
    else if (size === 'tiny' && surplus >= 5) child.features.size = 'small';
    else return;
    child.development.size_hint = 1;
  }

  /** 跨过阶段边界时写入换羽提示，具体事件由鹰塔页面消费。 */
  private growStage(child: HawkChild, days: number): void {
    const current = BIRD_TOWER_STAGES.findIndex(entry => entry.stage === child.development.stage);
    const next = BIRD_TOWER_STAGES.findIndex(entry => days >= entry.from && days <= entry.to);
    if (next <= current) return;
    // 一次推进多天也保留跨过的成长提示。
    for (const entry of BIRD_TOWER_STAGES.slice(current + 1, next + 1)) {
      const hint = BIRD_TOWER_HINTS[entry.stage];
      if (hint) child.development[hint] = 1;
    }
    child.development.stage = BIRD_TOWER_STAGES[next].stage;
    this.assignTrait(child, days);
  }

  /** 从参与狩猎的鹰崽中选出领队：优先强势或聪明，否则随机。 */
  public pickLeader(): void {
    const hunt = this.hunt;
    const party = this.party;
    const leader = party.find(child => ['dominant', 'clever'].includes(child.development.trait ?? '')) ?? (party.length ? party[Random.current.roll(0, party.length - 1)] : undefined);
    hunt.leader = leader?.childId ?? null;
  }

  /** 调试用：生成一只指定性格的成年鹰崽。 */
  public createDebugChild(name: string, gender: string, features: Record<string, unknown>, trait: BirdTowerTrait): number {
    const hatched = new DateTime(Time.date).addDays(-200).timeStamp;
    const laid = new DateTime(hatched).addDays(-28).timeStamp;
    const conceived = new DateTime(laid).addDays(-14).timeStamp;
    const pregnancy_id = pushPregnancyRecord({
      carrier: 'unknown hawk',
      carrierSpecies: 'hawk',
      donor: 'unknown hawk',
      donorSpecies: 'hawk',
      conceivedDate: conceived,
      conceivedLocation: 'unknown',
      orifice: 'vagina',
      deliveredDate: laid,
      deliveredLocation: 'unknown',
      hatchDelay: 0,
      layCare: 0
    });
    const child_id = pushChildRecord({ pregnancyId: pregnancy_id, species: 'hawk', name, gender, features, bornDate: hatched });
    const child = V.childRecords[child_id] as HawkChild;
    beginRearing(child, 'otherNest', 'unknown');
    child.development.trait = trait;
    this.init(child_id);
    return child_id;
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly BirdTower: BirdTower;
  }
}

export default BirdTower;
