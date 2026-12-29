import type Transport from '../Transport';
import type { Vehicle, VehicleModel } from './Garage';
import type { Leg } from './Travel';

type Incident = 'load' | 'crates' | 'tyre' | 'skid';

export interface Check {
  kind: 'police';
  vehicle: number;
  id: string;
}

export interface Stop extends Leg {
  vehicle: number;
  kind: Incident;
  result?: { careful: boolean; damage: number; lost: number };
}

export default class Roadside {
  public readonly passage = 'Deadwood Reblooms Transport Roadside';
  public readonly point = 'farmroad4';
  public readonly fine = 15000;
  public readonly tow = 5000;

  public constructor(private readonly transport: Transport) {}

  public encounter(vehicle: Vehicle, leg: Leg, load: number): Incident | 'police' | undefined {
    const { state, core, debug, school, garage } = this.transport;
    const from = vehicle.point;
    const to = leg.id;
    if (from.includes(':') || to.includes(':')) return;
    const random = core.get('DeadwoodReblooms')!.random;
    const incident = debug.incident(load);
    const unlicensed = !school.qualified(garage.model(vehicle.model));
    if (unlicensed) {
      const chance = 4 + Math.min(12, Math.ceil(leg.minutes / 3)) + (Time.dayState === 'night' ? 4 : 0) + (V.drunk >= 120 ? 8 : 0) + (window.crimeSumCurrent() >= 1000 ? 8 : 0);
      if (incident === 'police' || random.int(1, 100) <= chance) return 'police';
    }
    const beyond = (id: string) => id === 'farmland' || id === 'farmroad5' || id === 'farmroad6';
    if (from === this.point || to === this.point || beyond(from) === beyond(to) || state.event_day === Time.days) return;
    if (incident && incident !== 'police') return incident;
    const wet = Weather.isSnow || Weather.precipitation === 'rain';
    if (random.int(1, 100) > 18 + 10 * load + (unlicensed ? 8 : 0) + (wet ? 8 : 0) + (vehicle.condition < 25 ? 12 : 0)) return;
    const pool: Incident[] = ['crates', 'tyre'];
    if (wet) pool.push('skid', 'skid');
    if (vehicle.condition < 25) pool.push('tyre', 'tyre');
    if (load) pool.push('load', 'load');
    return pool[random.int(0, pool.length - 1)];
  }

  public get vehicle(): Vehicle | undefined {
    const { state, garage, core } = this.transport;
    if (!state.trip || state.trip.kind === 'drive' || core.passage.title !== this.passage) return;
    return garage.get(state.trip.vehicle, state.trip.kind === 'police' ? state.trip.id : this.point);
  }

  public ticket(check: Check, action: 'pay' | 'tow' | 'surrender' | 'run'): void {
    const { state, core, ready } = this.transport;
    const vehicle = this.vehicle;
    if (!ready || !vehicle || state.trip !== check) return;
    if (action === 'pay' && !this.transport.pay(this.fine)) {
      V.nextPassage = this.passage;
      return;
    }
    state.trip = null;
    const { Wikifier } = core.SugarCube;
    if (action === 'run') {
      Wikifier.wikifyEval('<<crimeUp 100 "resisting">><<stress 6>><<pass 2>>');
      if (V.athleticsSuccess || !this.transport.ready) return;
    }
    if (action === 'surrender' || action === 'run') {
      Wikifier.wikifyEval('<<generatePolice 1>><<generatePolice 2>><<person1>>');
      V.nextPassage = 'Hospital Arrest Journey';
    } else if (action === 'pay') {
      Wikifier.wikifyEval('<<stress 3>><<pass 5>>');
    } else {
      vehicle.point = 'harvest';
      vehicle.arrears = this.fine + this.tow;
      Wikifier.wikifyEval('<<stress 6>><<pass 15>>');
    }
  }

  public delay(kind: Incident): number {
    if (kind === 'tyre') return window.currentSkillValue('housekeeping') >= 500 ? 15 : 30;
    if (kind === 'skid') return 3;
    return kind === 'load' ? 5 : 8;
  }

  public resolve(stop: Stop, careful: boolean): void {
    const { state, garage, ready, core } = this.transport;
    const vehicle = this.vehicle;
    if (!ready || !vehicle || stop !== state.trip || stop.result) return;
    const model = garage.model(vehicle.model);
    const order = garage.cargo(vehicle.id);
    const damage = careful ? 0 : this.impact(stop.kind, vehicle, model);
    const padded = order?.freight && 'share' in order.freight && order.freight.share;
    const lost = damage && order?.freight ? Math.min(order.amount - order.freight.damaged, Math.ceil((order.amount * damage) / (padded ? 60 : 30))) : 0;
    stop.result = { careful, damage, lost };
    if (lost && order?.freight) order.freight.damaged += lost;
    vehicle.condition = Math.max(0, Math.round((vehicle.condition - damage) * 1000) / 1000);
    if (careful) core.SugarCube.Wikifier.wikifyEval(`<<pass ${this.delay(stop.kind)}>>`);
    if (!this.transport.ready && state.trip === stop) state.trip = null;
  }

  private impact(kind: Incident, vehicle: Vehicle, model: VehicleModel): number {
    const { core, state } = this.transport;
    const skill = model.kind === 'bicycle' ? window.currentSkillValue('athletics') : state.driving;
    const risk = { load: 65, skid: 60, tyre: 85, crates: 45 }[kind];
    const roll = core.get('DeadwoodReblooms')!.random.int(1, 100);
    if (roll <= skill / 25 + 100 - risk - (vehicle.condition < 25 ? 10 : 0)) return 0;
    return kind === 'tyre' ? 12 : kind === 'load' ? 3 : 6;
  }
}
