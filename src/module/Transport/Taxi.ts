import yaml from '@/assets/Transport/taxi.yaml';
import type Transport from '../Transport';
import type { Vehicle } from './Garage';
import Dispatch, { type Booking, type Request, type Encounter } from './Dispatch';

interface Terms {
  registration: number;
  own_share: number;
  fleet_share: number;
  fleet_model: string;
  recovery_cost: number;
  models: string[];
  base_fare: number;
  distance_fare: number;
  night_multiplier: number;
  luxury_multiplier: number;
  passenger: { distance_fare: number; pickup_minutes: number; travel_ratio: number };
  refresh_minutes: number;
  offer_minutes: number;
  requests: Request[];
  events: Record<Encounter, { line: string[]; action?: string[]; reaction?: string[] }>;
}

interface Shift {
  car: number | Vehicle;
  trips: number;
  earned: number;
  offers?: { until: number; list: Booking[] };
  job?: Booking & { due: number; service?: boolean };
  receipt?: { net: number; tip: number; late: boolean };
}

export interface TaxiState {
  registered: boolean;
  completed: number;
  earnings: number;
  shift: Shift | null;
}

export default class Taxi {
  public readonly config = maplebirch.yaml.load(yaml) as Terms;
  public readonly passage = 'Deadwood Reblooms Transport Dispatch';
  public readonly dispatch = new Dispatch(this);

  public constructor(public readonly transport: Transport) {}

  public get state(): TaxiState {
    return this.transport.state.taxi;
  }

  public get active(): boolean {
    return !!this.transport.state?.taxi?.shift;
  }

  public get vehicle(): Vehicle | undefined {
    const car = this.state.shift?.car;
    return typeof car === 'number' ? this.transport.garage.get(car) : car;
  }

  public fare(distance: number, passenger: boolean, luxury = false): number {
    const terms = this.config;
    const rate = passenger ? terms.passenger.distance_fare : terms.distance_fare;
    const night = Time.hour >= 20 || Time.hour < 6;
    return Math.round((terms.base_fare + distance * rate) * (night ? terms.night_multiplier : 1) * (luxury ? terms.luxury_multiplier : 1));
  }

  public get available(): boolean {
    const { ready, state, core } = this.transport;
    const estate = core.get('Finance')?.realEstate;
    return ready && !state.trip && !V.companion && !estate?.outings.travelling && !estate?.banquet.active && !V.worn.feet.type.includes('shackle');
  }

  public get eligible(): boolean {
    return this.available && V.id > 0 && this.transport.state.school.motor_vehicle.licensed && V.drunk <= 0 && V.drugged <= 0 && V.stress < V.stressmax;
  }

  private get desk(): boolean {
    return V.passage === 'Deadwood Reblooms Transport Taxi' && this.transport.garage.open('motors');
  }

  public register(): void {
    if (this.state.registered || !this.desk || !this.eligible || !this.transport.garage.open('motors', 14) || !this.transport.pay(this.config.registration)) return;
    this.state.registered = true;
    this.transport.core.SugarCube.Wikifier.wikifyEval('<<pass 15>>');
  }

  public accepts(vehicle: Vehicle): boolean {
    const { garage, routes } = this.transport;
    const point = this.desk ? 'harvest' : routes.origin;
    return (
      !!point &&
      this.state.registered &&
      !this.active &&
      this.eligible &&
      this.config.models.includes(vehicle.model) &&
      vehicle.condition >= 50 &&
      vehicle.fuel > 0 &&
      !vehicle.arrears &&
      !garage.loaded(vehicle.id) &&
      routes.passage(point).endsWith(' Street') &&
      garage.get(vehicle.id, point) === vehicle
    );
  }

  public start(id?: number): boolean {
    const { garage } = this.transport;
    if (id !== undefined) {
      const vehicle = garage.get(id);
      if (!vehicle || !this.accepts(vehicle)) return false;
      this.state.shift = { car: id, trips: 0, earned: 0 };
    } else {
      if (!this.desk || !this.state.registered || !this.eligible || this.active) return false;
      const model = garage.model(this.config.fleet_model);
      this.state.shift = { car: { id: 0, serial: 0, model: model.id, point: 'harvest', condition: 100, fuel: model.tank }, trips: 0, earned: 0 };
    }
    this.dispatch.refresh();
    return true;
  }

  public get share(): number {
    return typeof this.state.shift?.car === 'number' ? this.config.own_share : this.config.fleet_share;
  }

  public get recovery(): number {
    const shift = this.state.shift;
    return shift && typeof shift.car !== 'number' && shift.car.point !== 'harvest' ? Math.min(shift.earned, this.config.recovery_cost) : 0;
  }

  public pay(amount: number): void {
    if (!amount) return;
    this.state.earnings += amount;
    this.transport.core.SugarCube.Wikifier.wikifyEval(`<<money ${amount} 'transport'>>`);
  }

  // 强制离开也走这一次交班。自备车逐单入账，车行只发已收车费的净额。
  public close(): void {
    const shift = this.state.shift;
    if (!shift) return;
    const payout = typeof shift.car === 'number' ? 0 : shift.earned - this.recovery;
    this.state.shift = null;
    this.pay(payout);
  }
}
