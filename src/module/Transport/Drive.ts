import type Transport from '../Transport';
import type { Vehicle } from './Garage';
import type { Leg } from './Travel';

const memory = 'deadwood-reblooms:seafront';

export interface Excursion extends Leg {
  kind: 'drive';
  stage: 'traffic' | 'bags' | 'spray' | 'park' | 'date';
  vehicle: number;
  guests: string[];
  point: string;
  home?: string;
  onward?: Leg;
  early?: Leg;
  helped?: boolean;
}

export default class Drive {
  public readonly passage = 'Deadwood Reblooms Transport Drive';
  public readonly minutes = { park: 15, traffic: 5, bags: 5, spray: 3 };

  public constructor(private readonly transport: Transport) {}

  public free(guests: string[], minutes: number): boolean {
    const { passengers, core } = this.transport;
    const life = core.get('Finance')?.realEstate.life;
    return guests.every(name => passengers.free(name, minutes) && (name === 'Robin' || life?.free(name, minutes) !== false));
  }

  private get incident(): Excursion['stage'] {
    const { state, core, debug } = this.transport;
    if (state.event_day === Time.days) return 'park';
    const scene = debug.drive;
    if (scene) return scene;
    const random = core.get('DeadwoodReblooms')!.random;
    if (random.int(1, 100) > 30) return 'park';
    return Weather.precipitation === 'rain' ? 'spray' : random.int(0, 1) ? 'traffic' : 'bags';
  }

  // 只保留还没走的路。途中掉头用来路的里程，不能收整段返程的油钱。
  public start(car: Vehicle, guests: string[], walk: number, leg: Leg, back: Leg): boolean {
    const { state, travel, routes, core } = this.transport;
    if (state.trip) return false;
    const trip: Excursion = { ...back, kind: 'drive', stage: this.incident, vehicle: car.id, guests, point: leg.id };
    if (V.passage === 'Deadwood Reblooms Property Home') trip.home = core.get('Finance')!.realEstate.current!.id;
    if (trip.stage !== 'park') {
      const via = routes.midway(car.point, leg.id);
      if (via) {
        [leg, trip.onward] = travel.split(leg, via.id, via.share);
        [trip.early] = travel.split(back, back.id, via.share);
        trip.point = via.id;
      }
    }
    if (!travel.move(car, leg, leg.minutes + walk)) return false;
    if (trip.stage !== 'park') state.event_day = Time.days;
    V.bus = trip.point;
    state.trip = trip;
    return true;
  }

  public car(trip: Excursion) {
    const { state, garage, ready, travel, core } = this.transport;
    if (state.trip !== trip || !ready || V.drunk > 0 || core.passage.title !== this.passage) return;
    const car = garage.get(trip.vehicle, trip.point);
    if (!car || travel.blocked(car)) return;
    const remaining = trip.early ?? trip;
    if (car.fuel >= remaining.fuel && car.condition >= remaining.wear) return car;
  }

  public next(trip: Excursion, help = false): void {
    const { travel, core } = this.transport;
    const car = this.car(trip);
    if (!car || trip.stage === 'park' || trip.stage === 'date') return;
    const helped = trip.stage === 'bags' && help;
    const delay = trip.stage === 'bags' && !helped ? 0 : this.minutes[trip.stage];
    if (delay) core.SugarCube.Wikifier.wikifyEval(`<<pass ${delay}>>`);
    if (this.car(trip) !== car) return;
    if (trip.onward) {
      if (!travel.move(car, trip.onward)) return;
      V.bus = trip.point = car.point;
      delete trip.onward;
      delete trip.early;
    }
    trip.stage = 'park';
    if (helped) {
      trip.helped = true;
      core.SugarCube.Wikifier.wikifyEval('<<famegood 1>>');
    }
  }

  public stay(trip: Excursion): void {
    if (trip.stage !== 'park' || !this.car(trip) || !this.free(trip.guests, trip.minutes + this.minutes.park)) return;
    const { core } = this.transport;
    const { Wikifier } = core.SugarCube;
    Wikifier.wikifyEval(`<<pass ${this.minutes.park}>>`);
    if (!this.car(trip)) return;
    trip.stage = 'date';
    for (const [i, name] of trip.guests.entries()) {
      core.npc.memory(name).record(memory, trip.guests[1 - i], Time.date.timeStamp);
      Wikifier.wikifyEval(`<<npcincr ${name} love 2>>`);
    }
    Wikifier.wikifyEval('<<stress -3>>');
  }

  // 独处时没有另一名乘客。两人同车时，须彼此都记得上一次同游。
  public repeat(guests: string[]): boolean {
    return guests.every(
      (name, i) =>
        this.transport.core.npc
          .memory(name)
          .history(memory)
          .filter(entry => entry.data === guests[1 - i]).length >= 2
    );
  }

  public home(trip: Excursion): string | undefined {
    const { state, core, travel, routes } = this.transport;
    const car = this.car(trip);
    if (state.trip !== trip) return;
    state.trip = null;
    if (!car || !travel.move(car, trip.early ?? trip)) return routes.passage(trip.point);
    V.bus = car.point;
    if (!trip.home) {
      V.bus = 'home';
      return "Robin's Room Entrance";
    }
    return core.get('Finance')?.realEstate.visit(trip.home) ? 'Deadwood Reblooms Property Home' : routes.passage(car.point);
  }
}
