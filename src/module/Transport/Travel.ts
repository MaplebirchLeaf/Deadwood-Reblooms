import type Transport from '../Transport';
import type { Vehicle, VehicleModel } from './Garage';
import type { Route } from './Routes';
import type { Stop } from './Roadside';

export interface Leg {
  id: string;
  minutes: number;
  fuel: number;
  wear: number;
}

export default class Travel {
  public constructor(private readonly transport: Transport) {}

  public blocked(vehicle: Vehicle): string | null {
    const model = this.transport.garage.model(vehicle.model);
    if (vehicle.condition <= 0 || vehicle.arrears) return 'repair';
    if (V.worn.feet.type.includes('shackle')) return 'bound';
    if (model.kind === 'bicycle') return null;
    if (V.drugged > 0 || V.stress >= V.stressmax) return 'unfit';
    return null;
  }

  public options(from: string, model: VehicleModel, amount = 0): Leg[] {
    return this.transport.routes.options(from, model.terrain).map(this.estimate(model, amount));
  }

  public estimate(model: VehicleModel, amount = 0) {
    const bike = model.kind === 'bicycle';
    const nightDriver = !bike && this.transport.nightDriver;
    const skill = Math.clamp(bike ? window.currentSkillValue('athletics') : this.transport.state.driving, 0, 1000) / 1000;
    const caution = this.transport.school.qualified(model) ? 1 : 1.1 + (1 - skill) * 0.15;
    const weather = Weather.isSnow ? 1.5 : Weather.precipitation === 'rain' ? 1.2 : 1;
    const load = amount / model.capacity;
    const millilitres = Math.round(model.fuel_use * 1000);
    return ({ id, distance, trail }: Route): Leg => {
      const pace = trail ? (bike ? 0.65 : 0.5) : model.travel_ratio;
      const base = Math.ceil(distance * pace * weather * (1 + load * (bike ? 0.35 : 0.1))) + (bike ? 1 : 2);
      const factor = caution * (nightDriver && !trail ? 0.95 : 1);
      const minutes = Math.max(2, Math.ceil(base * (1 - skill * (bike ? 0.2 : trail ? 0.15 : 0.3)) * factor));
      const fuel = Math.ceil((distance * millilitres * (5 * model.capacity + amount) * factor) / (50 * model.capacity)) / 100;
      const wear = Math.round((minutes / 60) * model.wear_per_hour * (trail ? (model.trail_wear ?? 1.5) : 1) * (1 + load / 2) * 1000) / 1000;
      return { id, minutes, fuel, wear };
    };
  }

  public go(id: number, from: string, to: string): boolean {
    const { garage, routes, roadside, state, ready } = this.transport;
    if (!ready || routes.origin !== from) return false;
    const vehicle = garage.get(id, from);
    if (!vehicle || this.blocked(vehicle)) return false;
    const model = garage.model(vehicle.model);
    const amount = garage.cargo(id)?.amount ?? 0;
    const trip = this.options(from, model, amount).find(route => route.id === to);
    if (!trip || trip.fuel > vehicle.fuel) return false;

    const kind = roadside.encounter(vehicle, trip, amount / model.capacity);
    if (!kind) return this.move(vehicle, trip);
    if (kind === 'police') {
      if (!this.move(vehicle, trip)) return false;
      if (V.stress >= V.stressmax) return true;
      state.trip = { id: to, vehicle: id, kind };
      V.nextPassage = roadside.passage;
      return true;
    }
    // 按实际里程分摊原报价。剩下的路程不因重新进页、天气变化而重新计费。
    const distance = routes.distance(from, roadside.point)!;
    const share = distance / (distance + routes.distance(roadside.point, to)!);
    const [first, rest] = this.split(trip, roadside.point, share);
    if (!this.move(vehicle, first)) return false;
    state.event_day = Time.days;
    state.trip = { ...rest, vehicle: id, kind };
    V.nextPassage = roadside.passage;
    return true;
  }

  public split(trip: Leg, id: string, share: number): [Leg, Leg] {
    const minutes = Math.clamp(Math.round(trip.minutes * share), 1, trip.minutes - 1);
    const fuel = Math.round(trip.fuel * share * 100) / 100;
    const wear = Math.round(trip.wear * share * 1000) / 1000;
    return [
      { id, minutes, fuel, wear },
      { id: trip.id, minutes: trip.minutes - minutes, fuel: Math.round((trip.fuel - fuel) * 100) / 100, wear: Math.round((trip.wear - wear) * 1000) / 1000 }
    ];
  }

  public resume(stop: Stop): boolean {
    const { state, roadside, ready } = this.transport;
    if (state.trip !== stop || !stop.result) return false;
    const vehicle = roadside.vehicle;
    state.trip = null;
    if (!ready || !vehicle || this.blocked(vehicle) || vehicle.fuel < stop.fuel) return false;
    return this.move(vehicle, stop);
  }

  public move(vehicle: Vehicle, leg: Leg, minutes = leg.minutes): boolean {
    const { core, garage, routes, state } = this.transport;
    const passage = core.passage.title;
    const from = vehicle.point;
    vehicle.fuel = Math.round((vehicle.fuel - leg.fuel) * 100) / 100;
    vehicle.condition = Math.max(0, Math.round((vehicle.condition - leg.wear) * 1000) / 1000);
    const { Wikifier } = core.SugarCube;
    Wikifier.wikifyEval(`<<${from.startsWith('moor:') ? 'bird_pass' : 'pass'} ${minutes}>>`);

    // 强制移动时交给原版接管，车留在最近一个停车点。
    if (!this.transport.ready || core.passage.title !== passage || (vehicle.id ? garage.get(vehicle.id, from) : this.transport.taxi.vehicle) !== vehicle) return false;
    vehicle.point = leg.id;
    routes.arrive(from, leg.id);
    const model = garage.model(vehicle.model);
    if (model.kind === 'bicycle') Wikifier.wikifyEval(`<<tiredness ${Math.ceil(leg.minutes / 10)}>><<athletics 1>>`);
    else {
      const trained = this.transport.school.qualified(model);
      const practice = Math.ceil(leg.minutes / (trained ? 5 : 10));
      state.driving = Math.min(1000, state.driving + Math.min(10, practice));
      if (!trained) Wikifier.wikifyEval(`<<stress ${practice}>>`);
    }
    return true;
  }
}
