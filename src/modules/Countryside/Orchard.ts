import Random from '../DeadwoodReblooms/Random';
import templates from '../StateTemplates';
import type Countryside from '../Countryside';
import Shop from './Orchard/Shop';
import Contracts from './Orchard/Contracts';
import Market from './Orchard/Market';
import Staff from './Orchard/Staff';
import Winery from './Orchard/Winery';
import Freight from './Orchard/Freight';
import projects from '../../assets/countryside/orchard/projects.json';
import Partnership from '../Finance/Partnership';
import {
  species,
  harvest_tiers,
  soil_multipliers,
  off_season_yield_multiplier,
  orchard_sites,
  clearing_step_minutes,
  fruiting_days,
  harvest_batches,
  moisture_days,
  fertiliser_days,
  type OrchardSpecies,
  type OrchardFruit
} from './Orchard/Species';

import { type OrchardSite, type OrchardTool, type OrchardTree, type OrchardSoil, type OrchardWorkerReport, type OrchardReceipt, type OrchardState } from '../constants/countryside';

export default class Orchard {
  public readonly projects = projects;
  public readonly partnership: Partnership;
  public readonly species = species;
  public readonly workerWage = 25000;
  public readonly shop = new Shop(this);
  public readonly contracts = new Contracts(this);
  public readonly market = new Market(this);
  public readonly staff = new Staff(this);
  public readonly winery = new Winery(this);
  public readonly freight = new Freight(this);
  /** 只用于下一次界面的操作回执，不参与存档或生长结算。 */
  public notice?: OrchardReceipt;
  public readonly core: typeof maplebirch;
  public readonly inventory: Countryside['inventory'];

  public constructor(private readonly countryside: Countryside) {
    this.core = countryside.core;
    this.inventory = countryside.inventory;
    this.partnership = new Partnership(this.core, () => this.state.partnership);
  }

  public get state(): OrchardState {
    return V.Countryside.orchard;
  }

  public preInit(): void {
    // 天气变化时及时补水。再次读入同一雨天存档不会重触发 onEnter，推进前仍需核对。
    this.core.dynamic.regWeatherEvent(':deadwood-reblooms-orchard-rain', {
      condition: () => !!V.Countryside?.orchard && !V.statFreeze && !V.replayScene && !V.frozenValues,
      precip: 'rain',
      onEnter: () => {
        // 跨日先算完昨天的生长。同一天的阵雨只浇水，不再结算雇工和订单。
        if (this.state.day !== Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay)) return this.advance();
        for (const site of Object.keys(orchard_sites) as OrchardSite[]) this.water(site);
      }
    });
    this.core.dynamic.regTimeEvent('onBefore', ':deadwood-reblooms-orchard-sync', {
      action: () => this.advance()
    });
    // 只在跨日时结算生长，单次跨过多天仍由 advance 按日期逐日处理。
    this.core.dynamic.regTimeEvent('onDay', ':deadwood-reblooms-orchard-growth', {
      exact: true,
      action: () => {
        this.advance();
        if (!V.Countryside?.orchard) return;
        $.wiki('<<deadwood-reblooms-farm-projects-day>>');
      }
    });
    this.core.dynamic.regTimeEvent('onHour', ':deadwood-reblooms-orchard-worker', {
      exact: true,
      action: ({ exactPoints }) => {
        if (!exactPoints?.day) this.advance();
        const account = V.Countryside?.orchard?.partnership;
        if (!account?.agreed || Time.days < account.next_settlement) return;
        const committed = this.state.projects.queue.reduce((total, job) => {
          const project = this.projects.find(item => item.id === job.id);
          return total + (project && (V.farm?.[project.field] ?? 0) < job.level ? project.cost : 0);
        }, 0);
        this.partnership.settle(Time.days, committed + (this.core.get('Finance')?.politics.farmReserve ?? 0));
      }
    });
    this.core.dynamic.regTimeEvent('onTimeTravel', ':deadwood-reblooms-orchard-travel', {
      cond: data => data.direction === 'forward',
      action: () => this.advance()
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
    return this.state.unlocked[site] && (site === 'farm' ? V.farm_stage >= 12 : ['monk', 'priest'].includes(V.temple_rank));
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
    if (site === 'farm') {
      const job = V.farm_work?.alex;
      const alex = C.npc.Alex;
      // 刚开完最后一块田时，原版在日程更新前也把艾利克斯视为在桌边。
      return (
        V.farm_stage >= 12 &&
        (job === 'admin' || (job === 'clearing' && V.farm_stage === 12)) &&
        alex?.init === 1 &&
        alex.state === 'active' &&
        !V.possessed &&
        !V.frozenValues &&
        !V.nextPassage &&
        !V.nextPassageCheck &&
        !V.eventforced &&
        !this.farmInterrupted
      );
    }
    return ['monk', 'priest'].includes(V.temple_rank) && V.temple_garden >= 100;
  }

  private atHome(site: OrchardSite): boolean {
    return (
      this.core.passage.title === orchard_sites[site].home_passage &&
      V.location === 'deadwood_home' &&
      !V.possessed &&
      !V.eventforced &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      this.core.get('Finance')?.realEstate.current?.id === site
    );
  }

  public unlock(site: OrchardSite): boolean {
    if (!this.ready(site)) return false;
    this.advance();
    this.state.unlocked[site] = true;
    const data = orchard_sites[site];
    this.state.clearing[site] = this.state[site].map((_, index) => (index < data.initial_plots ? 0 : data.clearing_minutes));
    this.state.soil[site] = this.state[site].map(() => {
      const quality = Random.current.roll(1, 3);
      return { base_quality: quality, quality };
    });
    // 保留地点原有的成树。果实仍由正常生长与季节结算生成。
    for (const [index, name] of data.initial_trees.entries()) {
      const type = name as OrchardSpecies;
      this.state[site][index] ??= { species: type, growth: species[type].mature_days, moisture: moisture_days, fertiliser: 0, harvests: 0, fruiting: 0, fruit: [] };
    }
    return true;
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

  public get canWork(): boolean {
    return this.workIn(Weather.dayState);
  }

  private workIn(dayState: string): boolean {
    return V.combat !== 1 && V.exposed <= 0 && this.countryside.canTend(dayState);
  }

  public get farmInterrupted(): boolean {
    return !!V.farm_attacked || (V.farm_attack_timer === 0 && Time.hour >= 21);
  }

  /** 九块原版田地均已接通后，边缘果园才能共用农场水源。 */
  public get irrigated(): boolean {
    return this.available('farm') && V.farm?.irrigation >= 9;
  }

  public get canAskAlex(): boolean {
    return this.available('farm') && this.canWork && !this.farmInterrupted && V.farm_work?.alex === 'admin' && this.state.help_day < Math.floor(Time.date.timeStamp / 86400);
  }

  public get canTalkAlex(): boolean {
    return (
      this.state.site === 'farm' &&
      V.location === 'alex_farm' &&
      C.npc.Alex?.init === 1 &&
      !V.worn.face.type.includes('gag') &&
      this.available('farm') &&
      this.canWork &&
      !this.farmInterrupted &&
      V.farm_work?.alex === 'admin' &&
      this.state.alex_talk_day !== Time.days
    );
  }

  public get carrier() {
    return V.per_npc?.deadwood_orchard_carrier ?? null;
  }

  public get candidate(): boolean {
    return !this.state.worker.hired && !!V.per_npc?.deadwood_orchard_worker;
  }

  public get workerActive(): boolean {
    return this.state.worker.hired && !!V.per_npc?.deadwood_orchard_worker && this.state.worker.paid_until > Time.date.timeStamp;
  }

  /** 汇报跟随雇工本人保存，辞退后不会显示上一位的工作记录。 */
  public get workerReport(): OrchardWorkerReport | null {
    return V.per_npc?.deadwood_orchard_worker?.orchard_report ?? null;
  }

  public get canTalkWorker(): boolean {
    return (
      this.available('farm') &&
      this.workerActive &&
      this.canWork &&
      !this.farmInterrupted &&
      !V.farm_assault &&
      Time.hour >= 8 &&
      Time.hour < 12 &&
      this.workerReport?.day === Math.floor(Time.date.timeStamp / 86400)
    );
  }

  public get canPayWorker(): boolean {
    return (
      this.available('farm') &&
      this.canWork &&
      this.state.worker.hired &&
      !!V.per_npc?.deadwood_orchard_worker &&
      (this.core.get('Finance')?.canPay(this.workerWage, 'orchard') ?? V.money >= this.workerWage) &&
      this.state.worker.paid_until <= Time.date.timeStamp + 7 * 86400
    );
  }

  public hire(): boolean {
    if (
      this.core.passage.title !== 'Deadwood Reblooms Orchard Hire' ||
      !this.available('farm') ||
      !this.canWork ||
      !this.candidate ||
      !(this.core.get('Finance')?.canPay(this.workerWage, 'orchard') ?? V.money >= this.workerWage)
    )
      return false;
    this.advance();
    if (!this.candidate || !(this.core.get('Finance')?.canPay(this.workerWage, 'orchard') ?? V.money >= this.workerWage)) return false;
    this.core.SugarCube.Wikifier.wikifyEval(`<<money -${this.workerWage} 'orchard'>>`);
    this.state.worker_expenses += this.workerWage;
    this.state.worker.hired = true;
    this.state.worker.quit_day = -1;
    this.state.worker.quit_name = '';
    this.state.worker.paid_from = Time.date.timeStamp;
    this.state.worker.paid_until = Time.date.timeStamp + 7 * 86400;
    return true;
  }

  public payWorker(): boolean {
    if (!this.canPayWorker) return false;
    this.advance();
    if (!this.canPayWorker) return false;
    this.core.SugarCube.Wikifier.wikifyEval(`<<money -${this.workerWage} 'orchard'>>`);
    this.state.worker_expenses += this.workerWage;
    const worker = this.state.worker;
    if (worker.paid_until <= Time.date.timeStamp) worker.paid_from = Time.date.timeStamp;
    worker.paid_until = Math.max(Time.date.timeStamp, worker.paid_until) + 7 * 86400;
    return true;
  }

  public dismissWorker(): boolean {
    if (this.core.passage.title !== 'Deadwood Reblooms Orchard Dismiss') return false;
    this.advance();
    if (!this.state.worker.hired || !V.per_npc?.deadwood_orchard_worker) return false;
    this.core.SugarCube.Wikifier.wikifyEval("<<clearNPC 'deadwood_orchard_worker'>>");
    this.state.worker = clone(templates.Countryside.orchard.worker);
    return true;
  }

  public get varieties(): OrchardSpecies[] {
    return this.state.known.filter(key => !!setup.foodstuff[key]);
  }

  public canPlant(type: OrchardSpecies): boolean {
    return this.varieties.includes(type) && species[type].plant_seasons.includes(Time.season);
  }

  public discover(type: string, source: 'fruit' | 'alex'): boolean {
    const key = type as OrchardSpecies;
    if (!V.Countryside?.orchard || V.replayScene || V.statFreeze || species[key]?.seed_source !== source || !setup.foodstuff[type] || this.state.known.includes(key)) return false;
    if (!this.state.known.length) this.state.seed = key;
    this.state.known.push(key);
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

  /** 果园与原版种植共用收成倍率设置。 */
  public yield(tree: OrchardTree, quality: number, season = Time.season): number {
    const tier = harvest_tiers.filter(tier => tree.harvests >= tier.harvests).at(-1)!;
    const upper = Math.floor(window.currentSkillValue('tending') / tier.skill_divisor + tier.upper_base);
    const amount = Random.current.roll(10, Math.max(10, upper));
    const data = species[tree.species];
    const multiplier = data.yield_multiplier * soil_multipliers[Math.clamp(quality - 1, 0, 3)] * (data.fruit_seasons.includes(season) ? 1 : off_season_yield_multiplier);
    return Math.trunc(amount * multiplier * (V.backgroundTraits.includes('greenthumb') ? 1.2 : 1) * (V.settings.tendingYieldModifier / 5));
  }

  /** 按午夜跨日逐天结算，不能用从开局时刻计算的 Time.days 代替日历日期。 */
  public advance(day = Math.floor(Time.days)): void {
    // 回忆与画中场景使用冻结的玩家状态，不能让这些场景的日期影响果园。
    if (!V.Countryside?.orchard || V.replayScene || V.statFreeze || !Number.isInteger(day) || day < 0 || day > Math.floor(Time.days)) return;
    const state = this.state;
    // 扩地时只补新树位，旧树、土壤和开垦进度保留。
    for (const site of Object.keys(orchard_sites) as OrchardSite[]) {
      const layout = orchard_sites[site];
      for (let index = state[site].length; index < layout.plots; index++) {
        state[site].push(null);
        if (!state.unlocked[site]) continue;
        const quality = Random.current.roll(1, 3);
        state.soil[site].push({ base_quality: quality, quality });
        state.clearing[site].push(index < layout.initial_plots ? 0 : layout.clearing_minutes);
      }
    }
    const current = Math.floor(Time.date.timeStamp / 86400);
    const today = current - (Math.floor(Time.days) - day);
    const timestamp = Math.min(Time.date.timeStamp, (today + 1) * 86400 - 1);
    const shrineTended = state.unlocked.shrine && C.npc.Tsukihan?.init === 1 && C.npc.Tsukihan.state === 'active';
    const estate = this.core.get('Finance')?.realEstate;
    const staff = estate?.staff;
    const countryside = this.core.get('Countryside');
    if (state.day < 0) state.day = today;
    // 原版先补算整次 pass 的施工。刚观察到的竣工不能倒推到过去每一天。
    if (this.irrigated && state.irrigation_since < 0) state.irrigation_since = Time.date.timeStamp;
    if (!this.irrigated) state.irrigation_since = -1;
    while (state.day < today) {
      // 先结算这一天的早班，再结算随后的午夜。长时间跳过不能提前采到未来的水果。
      this.workShift(state.day, timestamp);
      this.winery.advance(state.day, timestamp);
      const midnight = new window.DateTime((state.day + 1) * 86400);
      const growingDay = new window.DateTime(midnight).addHours(-12);
      const season = Time.getSeason(growingDay);
      const bloodMoon = Weather.getBloodMoon(midnight);
      for (const site of Object.keys(orchard_sites) as OrchardSite[]) {
        const apiary = site === 'farm' ? countryside?.apiary : (site === 'sluice' || site === 'lakeside') && estate?.canVisit(site) ? countryside?.homeApiaries[site] : undefined;
        const pollinators = state.unlocked[site] ? (apiary?.pollinators(growingDay) ?? 0) : 0;
        const watered =
          (site === 'farm' && this.irrigated && state.irrigation_since < midnight.timeStamp) ||
          (site === 'shrine' && shrineTended) ||
          (orchard_sites[site].home_passage && staff?.canTend(site, growingDay));
        for (const [index, tree] of state[site].entries()) {
          const soil = state.soil[site][index];
          if (!tree) continue;
          const data = species[tree.species];
          if (watered) tree.moisture = moisture_days;
          const wasMature = tree.growth >= data.mature_days;
          if (tree.growth < data.mature_days) {
            if (tree.moisture > 0) tree.growth = Math.min(data.mature_days, tree.growth + (tree.fertiliser > 0 ? 2 : 1));
          }
          tree.fruiting ??= 0;
          if (wasMature && tree.moisture > 0 && tree.fruit.length < harvest_batches) tree.fruiting++;
          if (tree.fruiting >= fruiting_days && tree.fruit.length < harvest_batches) {
            const type = bloodMoon && data.blood_moon_fruit ? data.blood_moon_fruit : tree.species;
            if (setup.foodstuff[type]) {
              const amount = this.yield(tree, soil.quality, season);
              const extra = Math.ceil((amount * pollinators) / 10);
              tree.fruit.push({ type, amount: amount + extra });
              tree.fruiting = 0;
            }
          }
          tree.moisture = Math.max(0, tree.moisture - 1);
          if (tree.fertiliser > 0 && --tree.fertiliser === 0 && !V.backgroundTraits.includes('greenthumb')) soil.quality = soil.base_quality;
        }
      }
      state.day++;
    }
    if (state.day === today) {
      this.workShift(today, timestamp);
      this.winery.advance(today, timestamp);
    }
    // 补算到期前的早班后才判违约，避免一次跳过多天时丢失预留的合约货物。
    this.contracts.expire(day);
    // 危险外出与原液配送只结算实际当天，不能在补算果树时提前推进工厂。
    this.staff.advance(day);
    // 只应用当前已知的雨水，不捏造原版未保存的历史降雨。
    if (state.day !== current) return;
    const rain = Weather.precipitation === 'rain';
    for (const site of Object.keys(orchard_sites) as OrchardSite[]) {
      if (!rain && !(site === 'farm' && this.irrigated) && !(site === 'shrine' && shrineTended && Time.hour >= 17) && !(orchard_sites[site].home_passage && staff?.canTend(site, Time.date))) continue;
      this.water(site);
    }
  }

  private water(site: OrchardSite): void {
    for (const tree of this.state[site]) if (tree) tree.moisture = moisture_days;
  }

  /** 普通雇员直接照料果树，不载入战斗 NPC 槽，也不消耗玩家时间或授予玩家经验。 */
  private workShift(day: number, timestamp = Time.date.timeStamp): void {
    const worker = this.state.worker;
    const morning = day * 86400 + 8 * 3600;
    if (!worker.hired || day <= worker.last_shift || morning > timestamp) return;
    worker.last_shift = day;
    if (morning < worker.paid_from || !V.per_npc?.deadwood_orchard_worker) return;
    const npc = V.per_npc.deadwood_orchard_worker;
    const finance = this.core.get('Finance');
    if (morning >= worker.paid_until + 7 * 86400) {
      worker.hired = false;
      worker.haul = worker.auto_renew = false;
      worker.quit_day = day;
      worker.quit_name = npc.name;
      this.core.SugarCube.Wikifier.wikifyEval("<<clearNPC 'deadwood_orchard_worker'>>");
      return;
    }
    const report: OrchardWorkerReport = {
      day,
      watered: 0,
      fertilised: 0,
      no_fertiliser: false,
      kept: {},
      irrigation: false,
      rain: false,
      off_season: false,
      left_fruit: false
    };
    if (morning >= worker.paid_until) {
      if (!worker.auto_renew || !finance || !V.Finance.bank.debit_card || finance.payFromBankPennies(this.workerWage) !== 'ok') {
        report.renewal_failed = !!worker.auto_renew;
        npc.orchard_report = report;
        return;
      }
      // 从续薪当天起算，不补收断薪期间的工资，也不补做停工期间的工作。
      worker.paid_from = morning;
      worker.paid_until = morning + 7 * 86400;
      this.state.worker_expenses += this.workerWage;
    }
    // 袭击不跳过薪期和离职结算。当前已知的袭击只暂停当天早班，不倒填历史。
    if (day === Math.floor(Time.date.timeStamp / 86400) && (this.farmInterrupted || V.farm_assault)) {
      report.interrupted = true;
      npc.orchard_report = report;
      return;
    }
    if (!this.available('farm')) return;
    const season = Time.getSeason(new window.DateTime(morning));
    report.irrigation = this.irrigated && this.state.irrigation_since <= morning;
    // 跨过 8:00 的 pass 会在结束时结算。只使用当天早班时段的雨水，不倒填历史天气。
    report.rain = day === Math.floor(Time.date.timeStamp / 86400) && Time.date.hour === 8 && Weather.precipitation === 'rain';
    this.state.farm.forEach((tree, index) => {
      if (!tree || !this.cleared('farm', index)) return;
      if (tree.moisture === 0) {
        tree.moisture = moisture_days;
        if (!report.irrigation && !report.rain) report.watered++;
      }
      const skilled = (npc.orchard_shifts ?? 0) >= 14;
      if (worker.fertilise && tree.fertiliser === 0 && (this.stage(tree) < 2 || (skilled && this.state.soil.farm[index].quality < 4))) {
        if (this.fertilise(tree, this.state.soil.farm[index], skilled)) report.fertilised++;
        else if (V.fertiliser.current < 1) report.no_fertiliser = true;
      }
      if (this.stage(tree) === 2 && !species[tree.species].fruit_seasons.includes(season)) report.off_season = true;
      if (!worker.pick && this.ripe(tree)) report.left_fruit = true;
      if (worker.pick && this.ripe(tree)) {
        const receipt = this.collect('farm', index);
        for (const [type, amount] of Object.entries(receipt?.kept ?? {})) report.kept[type as OrchardFruit] = (report.kept[type as OrchardFruit] ?? 0) + amount!;
      }
    });
    if (worker.haul && this.carrier && finance && V.Finance.bank.debit_card) {
      const gameDay = Math.floor((morning - Time.startDate.timeStamp) / 86400);
      const delivery = this.market.haul(gameDay, finance);
      if (delivery) {
        report.delivered = delivery.amount;
        report.income = delivery.income;
        this.carrier.orchard_deliveries = (this.carrier.orchard_deliveries ?? 0) + 1;
      }
      this.carrier.orchard_delivery = { day, amount: report.delivered ?? 0, income: report.income ?? 0 };
    }
    npc.orchard_report = report;
    npc.orchard_shifts = (npc.orchard_shifts ?? 0) + 1;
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
      const work = Math.min(clearing_step_minutes, clearing[index]);
      clearing[index] -= work;
      if (helped) this.state.help_day = Math.floor(Time.date.timeStamp / 86400);
      this.notice = { tool, helped, clearing: clearing[index] };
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

  /** 玩家和雇员共用采收规则。调用者负责时间、经验和回执。 */
  private collect(site: OrchardSite, index: number): OrchardReceipt | undefined {
    const tree = this.state[site][index];
    if (!tree || !this.ripe(tree) || tree.fruit.some(crop => !setup.foodstuff[crop.type])) return;
    const totals: Partial<Record<OrchardFruit, number>> = {};
    for (const crop of tree.fruit) totals[crop.type] = (totals[crop.type] ?? 0) + crop.amount;
    const kept: Partial<Record<OrchardFruit, number>> = {};
    let donated = 0;
    // 分别分配各类水果，普通柠檬与血柠可以同时留在同一棵树上。
    for (const [type, amount] of Object.entries(totals)) {
      const share = site === 'temple' ? Math.max(1, Math.floor(amount / 2)) : amount;
      kept[type as OrchardFruit] = share;
      donated += amount - share;
      this.core.SugarCube.Wikifier.wikifyEval(`<<tending_give '${type}' ${share}>>`);
    }
    if (donated > 0) this.core.SugarCube.Wikifier.wikifyEval('<<grace 1 monk>>');
    tree.fruit = [];
    tree.harvests++;
    if (site === 'shrine' && this.core.get('MoreTransformations')) this.core.SugarCube.Wikifier.wikifyEval('<<deadwood-reblooms-raven-shrine-wish-progress "harvest">>');
    return { tool: 'harvest', kept, donated };
  }

  /** 玩家与雇工共用同一份肥料和肥效规则，雇工不领取玩家经验。 */
  private fertilise(tree: OrchardTree, soil: OrchardSoil, skilled = window.currentSkillValue('tending') >= 400): boolean {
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
