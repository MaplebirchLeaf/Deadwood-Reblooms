import terms from '../../../assets/finance/insurance.json';
import type Finance from '../../Finance';
import Catalog, { type Vehicle } from '../../Transport/Catalog';

type Cover = keyof typeof terms.motor;

interface Period {
  start_day: number;
  end_day: number;
  paid: number;
}

type OfferBlock =
  | 'wrong-page'
  | 'scene-blocked'
  | 'vehicle-unavailable'
  | 'wrong-vehicle'
  | 'desk-closed'
  | 'stolen-vehicle'
  | 'arms-bound'
  | 'dress-required'
  | 'no-quote'
  | 'third-party-required'
  | 'renewal-scheduled'
  | 'renewal-too-early'
  | 'insufficient-cash';

interface VehicleCover {
  liability: Period[];
  damage: Period[];
  losses: { start_day: number; condition: number }[];
}

export type MotorState = Record<number, VehicleCover>;

const passage = 'Deadwood Reblooms Motor Insurance';
const source = 'motorInsurance';
const damageModels: Partial<Record<string, { premium: number; excess: number }>> = terms.motor.damage.models;

export default class Motor {
  public readonly config = terms.motor;
  public readonly covers = Object.keys(this.config) as readonly Cover[];

  public constructor(private readonly finance: Finance) {}

  private get today(): number {
    return Math.floor(Time.days);
  }

  private get state(): MotorState {
    return V.Finance.insurance.motor;
  }

  private get transport() {
    return this.finance.core.get('Transport');
  }

  public get vehicles(): Vehicle[] {
    return this.transport?.state.vehicles.filter(vehicle => this.required(vehicle)) ?? [];
  }

  public required(vehicle: Vehicle | null | undefined): vehicle is Vehicle {
    const model = vehicle && Catalog.models.find(model => model.id === vehicle.model);
    return !!model && model.kind !== 'bicycle' && this.transport?.state.vehicles.some(owned => owned.id === vehicle.id && owned.model === vehicle.model) === true;
  }

  public covered(vehicle: Vehicle): boolean {
    return this.required(vehicle) && !!this.active(vehicle, 'liability', this.today);
  }

  private active(vehicle: Vehicle, kind: Cover, day: number): Period | undefined {
    return this.state[vehicle.id]?.[kind]?.find(period => day >= period.start_day && day < period.end_day);
  }

  public periods(vehicle: Vehicle, kind: Cover): Period[] {
    const grace = kind === 'liability' ? 0 : terms.report_days;
    return this.state[vehicle.id]?.[kind]?.filter(period => this.today < period.end_day + grace) ?? [];
  }

  private rate(vehicle: Vehicle, rates: Record<'motorcycle' | 'motor_vehicle', number>): number {
    const vehicleKind = Catalog.models.find(model => model.id === vehicle.model)?.kind;
    return vehicleKind && vehicleKind !== 'bicycle' ? rates[vehicleKind] : 0;
  }

  public premium(vehicle: Vehicle, kind: Cover): number {
    if (kind === 'damage') return damageModels[vehicle.model]?.premium ?? this.rate(vehicle, this.config.damage.premium);
    return this.rate(vehicle, this.config[kind].premium);
  }

  public excess(vehicle: Vehicle): number {
    return damageModels[vehicle.model]?.excess ?? this.rate(vehicle, this.config.damage.excess);
  }

  public get atTransport(): boolean {
    return V.Finance.insurance.motor_vehicle !== null;
  }

  public offer(vehicle: Vehicle | undefined, kind: Cover): { premium: number; periods: Period[] } | OfferBlock {
    if (V.passage !== passage) return 'wrong-page';
    if (V.replayScene || V.statFreeze || V.frozenValues || V.eventforced || V.nextPassageCheck || V.combat || V.possessed) return 'scene-blocked';
    const transport = this.transport;
    if (!transport || !this.required(vehicle)) return 'vehicle-unavailable';
    if (this.atTransport) {
      if (V.Finance.insurance.motor_vehicle !== vehicle.id || transport.vehicle?.id !== vehicle.id) return 'wrong-vehicle';
    } else if (!this.finance.insurance.open) return 'desk-closed';
    if (vehicle.stolen) return 'stolen-vehicle';
    if (!transport.ready) return window.pcAreArmsBound('both') ? 'arms-bound' : 'dress-required';
    if (!Object.hasOwn(this.config, kind)) return 'no-quote';
    const premium = this.premium(vehicle, kind);
    if (!premium) return 'no-quote';
    if (kind === 'damage' && !this.covered(vehicle)) return 'third-party-required';
    const periods = this.periods(vehicle, kind);
    const latest = periods.at(-1);
    if (latest && latest.start_day > this.today) return 'renewal-scheduled';
    if (latest && latest.end_day > this.today + terms.renewal_days) return 'renewal-too-early';
    if (V.money < premium) return 'insufficient-cash';
    return { premium, periods };
  }

  public buy(id: number, kind: Cover): 'bought' | 'payment-failed' | OfferBlock {
    const offer = this.offer(
      this.vehicles.find(vehicle => vehicle.id === id),
      kind
    );
    if (typeof offer === 'string') return offer;
    const { premium, periods } = offer;
    const cash = V.money;
    this.finance.core.SugarCube.Wikifier.wikifyEval(`<<money -${premium} '${source}' {cashOnly: true}>>`);
    if (V.money !== cash - premium) return 'payment-failed';
    const cover = (this.state[id] ??= { liability: [], damage: [], losses: [] });
    const start_day = Math.max(this.today, periods.at(-1)?.end_day ?? this.today);
    cover[kind] = [...periods, { start_day, end_day: start_day + terms.term_days, paid: 0 }];
    return 'bought';
  }

  /** 向对方支付事故赔款，调用方在本次事故结算后封存结果。 */
  public liability(vehicle: Vehicle, amount: number): boolean {
    if (!this.required(vehicle) || !Number.isSafeInteger(amount) || amount <= 0) return false;
    const period = this.active(vehicle, 'liability', this.today);
    if (!period) return false;
    period.paid += amount;
    return true;
  }

  /** 仅在正式道路事故扣除车况后登记实际损失。 */
  public recordDamage(vehicle: Vehicle, condition: number): void {
    if (!this.required(vehicle) || !Number.isFinite(condition) || condition <= 0) return;
    const period = this.active(vehicle, 'damage', this.today);
    if (!period) return;
    const cover = this.state[vehicle.id];
    const periods = this.periods(vehicle, 'damage');
    cover.losses = cover.losses.filter(loss => periods.some(policy => loss.start_day === policy.start_day));
    cover.losses.push({ start_day: period.start_day, condition });
  }

  public repaired(vehicle: Vehicle, condition: number): void {
    const cover = this.state[vehicle.id];
    if (!cover || !Number.isFinite(condition) || condition <= 0) return;
    for (const loss of cover.losses) {
      const restored = Math.min(condition, loss.condition);
      loss.condition -= restored;
      condition -= restored;
    }
    cover.losses = cover.losses.filter(loss => loss.condition > 0);
  }

  private repairShares(vehicle: Vehicle, cost: number): { period: Period; amount: number }[] {
    const missing = 100 - vehicle.condition;
    const losses = this.state[vehicle.id]?.losses;
    if (!losses?.length || !this.required(vehicle) || !Number.isSafeInteger(cost) || cost <= 0 || missing <= 0) return [];
    const periods = this.periods(vehicle, 'damage');
    const { percent, limit } = this.config.damage;
    const excess = this.excess(vehicle);
    const shares: { period: Period; amount: number }[] = [];
    let remaining = missing;
    for (const loss of losses) {
      if (remaining <= 0) break;
      const period = periods.find(policy => policy.start_day === loss.start_day);
      if (!period) continue;
      const condition = Math.min(loss.condition, remaining);
      remaining -= condition;
      const insured = Math.floor((cost * condition) / missing);
      const share = shares.find(share => share.period === period);
      const amount = Math.min(Math.floor(((insured - excess) * percent) / 100), limit - period.paid - (share?.amount ?? 0));
      if (amount <= 0) continue;
      if (share) share.amount += amount;
      else shares.push({ period, amount });
    }
    return shares;
  }

  public repairCover(vehicle: Vehicle, cost: number): number {
    return this.repairShares(vehicle, cost).reduce((total, share) => total + share.amount, 0);
  }

  public settleRepair(vehicle: Vehicle, cost: number): void {
    const cover = this.state[vehicle.id];
    if (!cover) return;
    for (const { period, amount } of this.repairShares(vehicle, cost)) period.paid += amount;
    cover.losses = [];
  }

  public close(vehicle: Vehicle): void {
    delete this.state[vehicle.id];
  }
}
