import type Countryside from '../Countryside';
import Trellis, { type Vine } from './Orchard/Trellis';
import Growth from './Orchard/Growth';
import Worker from './Orchard/Worker';
import Shop from './Orchard/Shop';
import Contracts, { type OrchardContract } from './Orchard/Contracts';
import Freight from './Orchard/Freight';
import Market, { type OrchardSale } from './Orchard/Market';
import Staff, { type OrchardStaffState } from './Orchard/Staff';
import Winery, { type WineryState } from './Orchard/Winery';
import Projects from './Orchard/Projects';
import Partnership, { type PartnershipState } from '../Finance/Partnership';
import {
  species,
  fruit,
  type Grape,
  orchard_sites,
  clearing_step_minutes,
  moisture_days,
  fertiliser_days,
  type OrchardTree,
  type OrchardSoil,
  type OrchardSpecies,
  type OrchardFruit
} from './Orchard/Species';

export type OrchardSite = keyof typeof orchard_sites;
export type OrchardTool = 'plant' | 'water' | 'fertiliser' | 'harvest' | 'shovel';

export interface OrchardReceipt {
  tool: OrchardTool;
  helped?: boolean;
  /** 开垦回执保存剩余工时，零表示这块土地刚刚整理完毕。 */
  clearing?: number;
  uncovered?: OrchardSpecies;
  kept?: Partial<Record<OrchardFruit, number>>;
  donated?: number;
}

export interface OrchardState extends Record<OrchardSite, (OrchardTree | null)[]> {
  partnership: PartnershipState;
  projects: { queue: { id: string; level: number }[]; paused: boolean; day: number };
  staff: OrchardStaffState;
  winery: WineryState;
  vines: Partial<Record<Grape, Vine>>;
  site: OrchardSite;
  tool: OrchardTool;
  selected: number;
  day: number;
  order: { type: 'lemon' | 'orange'; amount: number; price: number; deadline: number; status: 'pending' | 'fulfilled' | 'cancelled' | 'late' } | null;
  order_day: number;
  orders_completed: number;
  apricot_servings: number;
  apricot_credit: 'ask' | 'ready' | 'told' | 'farm' | 'shop' | null;
  last_supply_day: number;
  farm_contract: OrchardContract | null;
  contract_day: number;
  contracts_completed: number;
  restock_credit: number;
  regular_day: number;
  regular_visits: number;
  regular_favourite: OrchardFruit | null;
  alex_delivery_day: number;
  alex_talk_day: number;
  sales: OrchardSale[];
  reserve: Partial<Record<OrchardFruit, number>>;
  sold_day: number;
  sold_today: number;
  sales_income: number;
  worker_expenses: number;
  seed_expenses: number;
  haul_expenses: number;
  seed: OrchardSpecies;
  known: OrchardSpecies[];
  soil: Record<OrchardSite, OrchardSoil[]>;
  unlocked: Record<OrchardSite, boolean>;
  /** 各树位剩余开垦工时。零值的树位才可种植，铲树不会重置。 */
  clearing: Record<OrchardSite, number[]>;
  help_day: number;
  irrigation_since: number;
  worker: {
    hired: boolean;
    paid_from: number;
    paid_until: number;
    last_shift: number;
    pick: boolean;
    fertilise: boolean;
    auto_renew?: boolean;
    haul?: boolean;
    quit_name: string;
  };
}

export default class Orchard {
  private raidDay = 0;
  public readonly projects = new Projects(this);
  public readonly partnership: Partnership;
  public readonly fruit = fruit;
  public readonly trellis = new Trellis(this);
  public readonly growth = new Growth(this);
  public readonly worker = new Worker(this);
  public readonly shop = new Shop(this);
  public readonly contracts = new Contracts(this);
  public readonly freight = new Freight(this);
  public readonly market = new Market(this);
  public readonly staff = new Staff(this);
  public readonly winery = new Winery(this);
  /** 只用于下一次界面的操作回执，不参与存档或生长结算。 */
  public notice?: OrchardReceipt;
  public readonly core: typeof maplebirch;
  public readonly inventory: Countryside['inventory'];

  public constructor(public readonly countryside: Countryside) {
    this.core = countryside.core;
    this.inventory = countryside.inventory;
    this.partnership = new Partnership(
      this.core,
      () => this.state.partnership,
      () => this.projects.cost
    );
  }

  public get state(): OrchardState {
    return V.Countryside.orchard;
  }

  public preInit(): void {
    // 天气变化时及时补水。再次读入同一雨天存档不会重触发 onEnter，推进前仍需核对。
    this.core.dynamic.Weather.add('deadwood-reblooms-orchard-rain', {
      condition: () => !!V.alexFarm?.upgrades && !!V.Countryside?.orchard && !V.statFreeze && !V.replayScene && !V.frozenValues,
      precip: 'rain',
      onEnter: () => {
        // 跨日先算完昨天的生长。同一天的阵雨只浇水，不再结算雇工和订单。
        if (this.state.day !== Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay)) return;
        this.growth.water(true);
        this.countryside.berries.advance(this.state.day);
      }
    });
    this.core.dynamic.Time.add('onBefore', 'deadwood-reblooms-orchard-sync', {
      action: () => {
        this.advance();
        // 原版在袭击后的午夜重置倒计时。跨日补班时只从实际遇袭那天停工。
        const assault = V.alexFarm?.assault;
        this.raidDay = assault && !assault.happenedWhilePcAway ? Math.floor(Time.date.timeStamp / 86400) + assault.daysUntilNext + 1 : 0;
      }
    });
    const shift = (midnight?: boolean) => {
      this.advance();
      this.raidDay = 0;
      if (midnight && V.Countryside?.orchard) this.projects.start();
    };
    this.core.dynamic.Time.add('onHour', 'deadwood-reblooms-orchard-growth', {
      exact: true,
      action: ({ exactPoints }) => shift(exactPoints?.day)
    });
    this.core.dynamic.Time.add('onTimeTravel', 'deadwood-reblooms-orchard-travel', {
      cond: data => data.direction === 'forward',
      action: ({ exactPoints }) => shift(exactPoints?.day)
    });
  }

  /** 果实使用原版食品目录，果树不写入原版作物地块。 */
  public available(site: OrchardSite): boolean {
    if (orchard_sites[site]?.home_passage) return this.state.unlocked[site] && this.atHome(site);
    if (site === 'shrine')
      return (
        this.state.unlocked.shrine &&
        !!this.core.get('MoreTransformations') &&
        V.MoreTransformations?.shrine?.stage === 3 &&
        C.npc.Tsukihan?.init === 1 &&
        C.npc.Tsukihan.state === 'active' &&
        C.npc.Tsukihan.love >= 10
      );
    return this.state.unlocked[site] && (site === 'farm' ? V.alexFarm.stage >= 12 : ['monk', 'priest'].includes(V.temple_rank));
  }

  public ready(site: OrchardSite): boolean {
    if (this.state.unlocked[site]) return false;
    if (orchard_sites[site]?.home_passage) return this.atHome(site) && !V.replayScene && !V.statFreeze;
    if (!this.workIn(site === 'farm' ? Time.dayState : Weather.dayState)) return false;
    if (site === 'shrine')
      return (
        !!this.core.get('MoreTransformations') &&
        V.MoreTransformations?.shrine?.stage === 3 &&
        C.npc.Tsukihan?.init === 1 &&
        C.npc.Tsukihan.state === 'active' &&
        C.npc.Tsukihan.love >= 10 &&
        V.location === 'forest_raven_shrine'
      );
    if (site === 'farm') return V.alexFarm.stage >= 12 && this.atDesk && !V.worn.face.type.includes('gag');
    return ['monk', 'priest'].includes(V.temple_rank) && V.temple_garden >= 100;
  }

  private atHome(site: OrchardSite): boolean {
    return (
      this.core.passage.title === orchard_sites[site].home_passage &&
      V.location === 'deadwood_reblooms_home' &&
      !V.possessed &&
      !V.eventforced &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      this.core.get('Finance')?.realEstate.current?.id === site
    );
  }

  public unlock(site: OrchardSite, force = false): boolean {
    if (force ? this.state.unlocked[site] : !this.ready(site)) return false;
    this.advance();
    this.state.unlocked[site] = true;
    const data = orchard_sites[site];
    this.state.clearing[site] = this.state[site].map((_, index) => (index < data.initial_plots ? 0 : data.clearing_minutes));
    this.state.soil[site] = this.state[site].map(() => {
      const quality = maplebirch.get('DeadwoodReblooms')!.random.int(1, 3);
      return { base_quality: quality, quality };
    });
    for (let index = 0; index < data.initial_plots; index++) this.uncover(site, index);
    return true;
  }

  /** 只在开圃或清完杂草时露出原有的树，铲掉后不会再长回来。 */
  private uncover(site: OrchardSite, index: number): void {
    const type = orchard_sites[site].initial_trees[index] as OrchardSpecies;
    if (type) this.state[site][index] ??= { species: type, growth: species[type].mature_days, moisture: moisture_days, fertiliser: 0, harvests: 0, fruiting: 0, fruit: [] };
  }

  public clear(): void {
    for (const site of Object.keys(orchard_sites) as OrchardSite[]) {
      this.state.clearing[site].forEach((left, index) => {
        if (left) this.uncover(site, index);
      });
      this.state.clearing[site].fill(0);
    }
  }

  public cleared(site: OrchardSite, index: number): boolean {
    return this.state.unlocked[site] && this.state.clearing[site][index] === 0;
  }

  public plotLimit(site: OrchardSite): number {
    const { plots, clearing_minutes } = orchard_sites[site];
    return this.state.clearing[site].reduce((limit, remaining, index) => (remaining < clearing_minutes ? Math.max(limit, index + 1) : limit), plots);
  }

  public nextPlot(site: OrchardSite): number {
    const limit = this.plotLimit(site);
    return this.state.clearing[site].findIndex((remaining, index) => index < limit && remaining > 0);
  }

  public clearingMinutes(site: OrchardSite, index: number): number {
    return Math.min(clearing_step_minutes, this.state.clearing[site][index]);
  }

  public get canWork(): boolean {
    return this.workIn(Weather.dayState);
  }

  private workIn(dayState: string): boolean {
    return V.combat !== 1 && V.exposed <= 0 && this.countryside.canTend(dayState);
  }

  public get farmInterrupted(): boolean {
    const { fight, happenedWhilePcAway, daysUntilNext } = V.alexFarm.assault;
    return !!fight || !!happenedWhilePcAway || (daysUntilNext === 0 && Time.hour >= 21);
  }

  /** 九块原版田地均已接通后，边缘果园才能共用农场水源。 */
  public get irrigated(): boolean {
    return this.available('farm') && V.alexFarm.upgrades.irrigatedFields >= 9;
  }

  public get atDesk(): boolean {
    const job = V.alexFarm.workday?.alexTask;
    // 开完最后一块田，原版在更新日程前也允许到桌边找艾利克斯。
    return (
      (job === 'admin' || (job === 'clearing' && V.alexFarm.stage === 12)) &&
      C.npc.Alex?.init === 1 &&
      C.npc.Alex.state === 'active' &&
      !this.farmInterrupted &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.eventforced &&
      !V.possessed &&
      !V.frozenValues
    );
  }

  public get canAskAlex(): boolean {
    return this.available('farm') && this.canWork && this.atDesk && this.state.help_day < Math.floor(Time.date.timeStamp / 86400);
  }

  public get canTalkAlex(): boolean {
    return (
      this.state.site === 'farm' && V.location === 'alex_farm' && !V.worn.face.type.includes('gag') && this.available('farm') && this.canWork && this.atDesk && this.state.alex_talk_day !== Time.days
    );
  }

  public get carrier() {
    return V.per_npc?.deadwood_orchard_carrier ?? null;
  }

  public get varieties(): OrchardSpecies[] {
    return this.state.known.filter(key => !!setup.foodstuff[key]);
  }

  public canPlant(type: OrchardSpecies): boolean {
    return this.state.known.includes(type) && !!setup.foodstuff[type] && species[type].plant_seasons.includes(Time.season);
  }

  public discover(type: string, source: (typeof species)[OrchardSpecies]['seed_source']): boolean {
    const key = type as OrchardSpecies;
    if (!V.Countryside?.orchard || V.replayScene || V.statFreeze || species[key]?.seed_source !== source || !setup.foodstuff[type] || this.state.known.includes(key)) return false;
    const { known, seed } = this.state;
    const select = !known.length || (!this.canPlant(seed) && species[key].plant_seasons.includes(Time.season));
    known.push(key);
    if (select) this.state.seed = key;
    return true;
  }

  public stage(tree: OrchardTree | null): number {
    if (!tree) return -1;
    const data = species[tree.species];
    return tree.growth < data.sapling_days ? 0 : tree.growth < data.mature_days ? 1 : 2;
  }

  public ripe(tree: OrchardTree | null): boolean {
    return !!tree?.fruit.length;
  }

  /** 游戏日从开局时刻算起，果园班次则按日历日的 8:00 排。 */
  public get firstShift(): number {
    return Math.ceil((Time.startDate.timeStamp - 8 * 3600) / TimeConstants.secondsPerDay);
  }

  /** 跨周时先算到周六收工，周日的店铺分红不能用来补发上周的工资。 */
  public advance(until = Infinity): void {
    if (!V.Countryside?.orchard || V.replayScene || V.statFreeze || V.frozenValues || Time.days < 0) return;
    const state = this.state;
    const today = Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay);
    if (state.day < 0) state.day = today;
    // 竣工时间只从首次观察到灌溉设施时起算。
    if (!this.irrigated) state.irrigation_since = -1;
    else if (state.irrigation_since < 0) state.irrigation_since = Time.date.timeStamp;
    const first = this.firstShift;
    const finance = this.core.get('Finance');
    const { fight, happenedWhilePcAway } = V.alexFarm.assault;
    while (state.day <= today) {
      if (state.day >= until) return;
      const gameDay = state.day - first;
      if (!finance && state.partnership.agreed) this.partnership.settle(gameDay);
      const interrupted = !!fight || (!!happenedWhilePcAway && state.day >= this.raidDay);
      if (this.countryside.berries.state.day < state.day) this.countryside.berries.advance(state.day);
      this.worker.shift(state.day, gameDay, interrupted);
      this.winery.advance(state.day, interrupted);
      this.staff.advance(gameDay, state.day === today);
      if (state.day === today) break;
      this.growth.overnight();
      state.day++;
    }
    // 先补算到期前的早班，再判定订单是否逾期。
    this.contracts.expire(Time.days);
    if (state.day === today) this.growth.water();
  }

  /** 返回成功时的耗时。无效操作不扣材料、不增加技能、不推进时间。 */
  public act(site: OrchardSite, index: number, tool: OrchardTool, helped = false): number {
    if (!this.available(site) || !this.canWork || (site === 'farm' && this.farmInterrupted)) return 0;
    this.advance();
    if (helped && (site !== 'farm' || !this.canAskAlex || !['shovel', 'water', 'harvest'].includes(tool))) return 0;
    const plots = this.state[site];
    if (!Number.isInteger(index) || index < 0 || index >= plots.length) return 0;
    const clearing = this.state.clearing[site];
    if (!this.cleared(site, index)) {
      // 从已整理土地向外扩展，只能开垦紧邻的下一树位。每次工作保留进度。
      if (tool !== 'shovel' || index !== this.nextPlot(site)) return 0;
      const work = this.clearingMinutes(site, index);
      clearing[index] -= work;
      if (!clearing[index]) this.uncover(site, index);
      if (helped) this.state.help_day = Math.floor(Time.date.timeStamp / 86400);
      this.notice = { tool, helped, clearing: clearing[index], uncovered: plots[index]?.species };
      return helped ? work / 2 : work;
    }
    const tree = plots[index];
    const soil = this.state.soil[site][index];
    switch (tool) {
      case 'plant':
        if (tree || !this.canPlant(this.state.seed)) return 0;
        plots[index] = {
          species: this.state.seed,
          growth: 0,
          moisture: Weather.precipitation === 'rain' || (site === 'farm' && this.irrigated) ? moisture_days : 0,
          fertiliser: 0,
          harvests: 0,
          fruiting: 0,
          fruit: []
        };
        return 10;
      case 'water':
        if (!tree || tree.moisture > 0) return 0;
        tree.moisture = moisture_days;
        if (helped) this.state.help_day = Math.floor(Time.date.timeStamp / 86400);
        this.notice = { tool, helped };
        return helped ? 2.5 : 5;
      case 'fertiliser':
        return tree && this.fertilise(tree, soil) ? 5 : 0;
      case 'harvest': {
        const receipt = this.collect(site, index);
        if (!receipt) return 0;
        this.core.get('MoreTransformations')?.shrine.fulfil('harvest');
        if (helped) this.state.help_day = Math.floor(Time.date.timeStamp / 86400);
        this.notice = { ...receipt, helped };
        return helped ? 5 : 10;
      }
      case 'shovel':
        if (!tree || helped) return 0;
        plots[index] = null;
        // 铲树不能重新抽取这块土地的基础质量。
        if (!V.backgroundTraits.includes('greenthumb')) soil.quality = soil.base_quality;
        return 15;
    }
  }

  public fruitCounts(tree: OrchardTree) {
    const totals: Partial<Record<OrchardFruit, number>> = {};
    for (const crop of tree.fruit) totals[crop.type] = (totals[crop.type] ?? 0) + crop.amount;
    return totals;
  }

  /** 玩家和雇员共用采收规则。调用者负责时间、经验和回执。 */
  public collect(site: OrchardSite, index: number): OrchardReceipt | undefined {
    const tree = this.state[site][index];
    if (!tree || !this.ripe(tree) || tree.fruit.some(crop => !setup.foodstuff[crop.type])) return;
    const kept: Partial<Record<OrchardFruit, number>> = {};
    let donated = 0;
    // 分别分配各类水果，普通柠檬与血柠可以同时留在同一棵树上。
    for (const [type, amount] of Object.entries(this.fruitCounts(tree))) {
      const share = site === 'temple' ? Math.max(1, Math.floor(amount / 2)) : amount;
      kept[type as OrchardFruit] = share;
      donated += amount - share;
      this.core.SugarCube.Wikifier.wikifyEval(`<<tending_give '${type}' ${share}>>`);
    }
    if (donated > 0) this.core.SugarCube.Wikifier.wikifyEval('<<grace 1 monk>>');
    tree.fruit = [];
    tree.harvests++;
    return { tool: 'harvest', kept, donated };
  }

  /** 玩家与雇工共用同一份肥料和肥效规则，雇工不领取玩家经验。 */
  public fertilise(tree: OrchardTree, soil: OrchardSoil, skilled = window.currentSkillValue('tending') >= 400): boolean {
    if (tree.fertiliser > 0 || V.fertiliser.current < 1) return false;
    if (this.stage(tree) === 2) {
      if (!skilled || soil.quality >= 4) return false;
      soil.quality++;
    }
    tree.fertiliser = fertiliser_days;
    V.fertiliser.current--;
    V.fertiliser.used++;
    return true;
  }
}
