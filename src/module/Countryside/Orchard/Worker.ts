import type Orchard from '../Orchard';
import type { Berry } from '../Berries';
import { moisture_days, species, type Grape, type OrchardFruit } from './Species';

interface WorkerReport {
  day: number;
  watered: number;
  fertilised: number;
  no_fertiliser: boolean;
  kept: Partial<Record<OrchardFruit | Berry, number>>;
  irrigation: boolean;
  rain: boolean;
  off_season: boolean;
  left_fruit: boolean;
  delivered?: number;
  income?: number;
  renewal_failed?: boolean;
  interrupted?: boolean;
}

export default class Worker {
  public readonly wage = 25000;

  public constructor(private readonly orchard: Orchard) {}

  public get skilled(): boolean {
    return (V.per_npc?.deadwood_orchard_worker?.orchard_shifts ?? 0) >= 14;
  }

  public get candidate(): boolean {
    return !this.orchard.state.worker.hired && !!V.per_npc?.deadwood_orchard_worker;
  }

  public get active(): boolean {
    return this.orchard.state.worker.hired && !!V.per_npc?.deadwood_orchard_worker && this.orchard.state.worker.paid_until > Time.date.timeStamp;
  }

  /** 汇报跟随雇工本人保存，辞退后不会显示上一位的工作记录。 */
  public get report(): WorkerReport | null {
    return V.per_npc?.deadwood_orchard_worker?.orchard_report ?? null;
  }

  public get canTalk(): boolean {
    return (
      this.orchard.available('farm') &&
      this.active &&
      this.orchard.canWork &&
      !this.orchard.farmInterrupted &&
      Time.hour >= 8 &&
      Time.hour < 12 &&
      this.report?.day === Math.floor(Time.date.timeStamp / 86400) &&
      !this.report.renewal_failed &&
      !this.report.interrupted
    );
  }

  public get affordable(): boolean {
    return this.orchard.core.get('Finance')?.payment.canPay(this.wage, 'orchard') ?? V.money >= this.wage;
  }

  public get renewable(): boolean {
    const worker = this.orchard.state.worker;
    return (
      this.orchard.available('farm') &&
      this.orchard.canWork &&
      worker.hired &&
      !!V.per_npc?.deadwood_orchard_worker &&
      Math.floor(worker.paid_until / 86400) < Math.floor(Time.date.timeStamp / 86400) + 7 &&
      this.affordable
    );
  }

  public pay(hire = false): boolean {
    this.orchard.advance();
    const worker = this.orchard.state.worker;
    if (hire) {
      if (this.orchard.core.passage.title !== 'Deadwood Reblooms Orchard Hire' || !this.orchard.available('farm') || !this.orchard.canWork || !this.candidate || !this.affordable) return false;
      worker.hired = true;
      worker.quit_day = -1;
      worker.quit_name = '';
    } else if (!this.renewable) return false;
    this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<money -${this.wage} 'orchard'>>`);
    this.orchard.state.worker_expenses += this.wage;
    if (hire || worker.paid_until <= Time.date.timeStamp) worker.paid_from = Time.date.timeStamp;
    worker.paid_until = (hire ? Time.date.timeStamp : Math.max(Time.date.timeStamp, worker.paid_until)) + 7 * 86400;
    return true;
  }

  public dismiss(): boolean {
    if (this.orchard.core.passage.title !== 'Deadwood Reblooms Orchard Dismiss') return false;
    this.orchard.advance();
    if (!this.orchard.state.worker.hired || !V.per_npc?.deadwood_orchard_worker) return false;
    this.orchard.core.SugarCube.Wikifier.wikifyEval("<<clearNPC 'deadwood_orchard_worker'>>");
    this.orchard.state.worker = clone(this.orchard.countryside.defaults.orchard.worker);
    return true;
  }

  /** 普通雇员直接照料果树，不载入战斗 NPC 槽，也不消耗玩家时间或授予玩家经验。 */
  public shift(day: number, gameDay: number, interrupted: boolean): void {
    const worker = this.orchard.state.worker;
    const morning = day * 86400 + 8 * 3600;
    if (!worker.hired || day <= worker.last_shift || morning > Time.date.timeStamp) return;
    worker.last_shift = day;
    if (morning < worker.paid_from || !V.per_npc?.deadwood_orchard_worker) return;
    const npc = V.per_npc.deadwood_orchard_worker;
    const finance = this.orchard.core.get('Finance');
    if (morning >= worker.paid_until + 7 * 86400) {
      worker.hired = false;
      worker.haul = worker.auto_renew = false;
      worker.quit_day = day;
      worker.quit_name = npc.name ?? '';
      this.orchard.core.SugarCube.Wikifier.wikifyEval("<<clearNPC 'deadwood_orchard_worker'>>");
      return;
    }
    const report: WorkerReport = {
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
      if (!worker.auto_renew || finance?.payFromBankPennies(this.wage, false, gameDay) !== 'ok') {
        report.renewal_failed = true;
        npc.orchard_report = report;
        return;
      }
      // 从续薪当天起算，不补收断薪期间的工资，也不补做停工期间的工作。
      worker.paid_from = morning;
      worker.paid_until = morning + 7 * 86400;
      this.orchard.state.worker_expenses += this.wage;
    }
    // 遇袭停工期间仍按原薪期处理离职和续薪。
    if (interrupted) {
      report.interrupted = true;
      npc.orchard_report = report;
      return;
    }
    if (!this.orchard.available('farm')) return;
    const season = Time.getSeason(new window.DateTime(morning));
    report.irrigation = this.orchard.irrigated && this.orchard.state.irrigation_since <= morning;
    // 跨过 8:00 的 pass 会在结束时结算。只使用当天早班时段的雨水，不倒填历史天气。
    report.rain = day === Math.floor(Time.date.timeStamp / 86400) && Time.date.hour === 8 && Weather.precipitation === 'rain';
    const { skilled } = this;
    this.orchard.state.farm.forEach((tree, index) => {
      if (!tree || !this.orchard.cleared('farm', index)) return;
      if (tree.moisture === 0) {
        tree.moisture = moisture_days;
        if (!report.irrigation && !report.rain) report.watered++;
      }
      if (worker.fertilise && tree.fertiliser === 0 && (this.orchard.stage(tree) < 2 || (skilled && this.orchard.state.soil.farm[index].quality < 4))) {
        if (this.orchard.fertilise(tree, this.orchard.state.soil.farm[index], skilled)) report.fertilised++;
        else if (V.fertiliser.current < 1) report.no_fertiliser = true;
      }
      if (this.orchard.stage(tree) === 2 && !species[tree.species].fruit_seasons.includes(season)) report.off_season = true;
      if (!this.orchard.ripe(tree)) return;
      if (!worker.pick) report.left_fruit = true;
      else {
        const receipt = this.orchard.collect('farm', index);
        for (const [type, amount] of Object.entries(receipt?.kept ?? {})) report.kept[type as OrchardFruit] = (report.kept[type as OrchardFruit] ?? 0) + amount!;
      }
    });
    const { vines } = this.orchard.state;
    for (const type of Object.keys(vines) as Grape[]) {
      const vine = vines[type]!;
      if (vine.ripe) {
        if (worker.pick) report.kept[type] = this.orchard.trellis.pick(type, vine);
        else report.left_fruit = true;
      }
      if (!vine.ripe && !vine.moisture && season !== 'winter') {
        vine.moisture = moisture_days;
        if (!report.irrigation && !report.rain) report.watered++;
      }
    }
    const { berries } = this.orchard.countryside;
    if (worker.pick && skilled && report.irrigation && berries.learned && berries.state.day === day) Object.assign(report.kept, berries.gather());
    const carrier = worker.haul && this.orchard.carrier;
    if (carrier && finance && V.Finance.bank.debit_card) {
      const delivery = this.orchard.market.haul(gameDay, finance, this.orchard.winery.plan(day, finance));
      if (delivery) {
        report.delivered = delivery.amount;
        report.income = delivery.income;
        carrier.orchard_deliveries = (carrier.orchard_deliveries ?? 0) + 1;
      }
      carrier.orchard_delivery = { day, amount: report.delivered ?? 0, income: report.income ?? 0 };
    }
    npc.orchard_report = report;
    npc.orchard_shifts = (npc.orchard_shifts ?? 0) + 1;
  }
}
