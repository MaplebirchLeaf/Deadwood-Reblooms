import type Taxi from './Taxi';
import type { Vehicle } from './Garage';
import type { Leg } from './Travel';

export type Encounter = 'quiet' | 'bags' | 'anxious' | 'talk' | 'dispute' | 'drunk';

export interface Request {
  kind: string;
  name: string[];
  from: string[];
  to: string[];
  start: number;
  end: number;
  people: number;
  cargo: number;
  models?: string[];
  event?: Encounter;
  boarding: string[];
  arrival: string[];
}

export interface Booking {
  kind: string;
  from: string;
  to: string;
  fare: number;
  event: Encounter;
}

export default class Dispatch {
  public readonly difficulty = 300;

  public constructor(private readonly taxi: Taxi) {}

  public request(booking: Booking): Request {
    return this.taxi.config.requests.find(request => request.kind === booking.kind)!;
  }

  public refresh(): void {
    const { config, transport, state, vehicle } = this.taxi;
    const shift = state.shift;
    if (!shift || shift.job || !vehicle || !this.taxi.eligible) return;
    // 首次出班和继续候客花费相同时间，收班重开不能免费换单。
    transport.core.SugarCube.Wikifier.wikifyEval(`<<pass ${config.refresh_minutes}>>`);
    if (shift !== state.shift || !this.taxi.eligible) return;
    const model = transport.garage.model(vehicle.model);
    const random = transport.core.get('DeadwoodReblooms')!.random;
    const pool = config.requests.filter(({ start, end, models, people, cargo }) => {
      const open = start < end ? Time.hour >= start && Time.hour < end : Time.hour >= start || Time.hour < end;
      return open && (!models || models.includes(model.id)) && people <= (model.seats ?? 3) && cargo <= model.capacity;
    });
    const list: Booking[] = [];
    while (pool.length && list.length < 3) {
      const [request] = pool.splice(random.int(0, pool.length - 1), 1);
      const from = random.pick(request.from)!;
      const to = random.pick(request.to)!;
      const route = transport.routes.options(from, model.terrain).find(stop => stop.id === to);
      if (!route) continue;
      const fare = this.taxi.fare(route.distance, false, !!request.models);
      const event = request.event ?? random.pick<Encounter>(['quiet', 'anxious', 'talk', 'dispute'])!;
      list.push({ kind: request.kind, from, to, fare, event });
    }
    delete shift.receipt;
    shift.offers = { until: Time.date.timeStamp + config.offer_minutes * 60, list };
  }

  private get driver(): Vehicle | undefined {
    const { vehicle, eligible, passage, transport } = this.taxi;
    if (V.passage === passage && eligible && vehicle && !transport.travel.blocked(vehicle) && (!vehicle.id || (transport.garage.get(vehicle.id, V.bus) && !transport.garage.loaded(vehicle.id))))
      return vehicle;
  }

  private leg(from: string, to: string, cargo = 0): Leg | undefined {
    const { garage, routes, travel } = this.taxi.transport;
    const model = garage.model(this.taxi.vehicle!.model);
    const route = routes.options(from, model.terrain).find(stop => stop.id === to);
    if (route) return travel.estimate(model, cargo)(route);
  }

  public quote(offer: Booking) {
    const vehicle = this.driver;
    if (!vehicle) return;
    const pickup = vehicle.point === offer.from ? { minutes: 0, fuel: 0, wear: 0, id: offer.from } : this.leg(vehicle.point, offer.from);
    const ride = this.leg(offer.from, offer.to, this.request(offer).cargo);
    if (!pickup || !ride || vehicle.fuel < Math.round((pickup.fuel + ride.fuel) * 100) / 100 || vehicle.condition <= pickup.wear + ride.wear) return;
    return { pickup, ride };
  }

  public take(index: number, until: number): void {
    const { state, transport } = this.taxi;
    const shift = state.shift;
    if (!shift?.offers || shift.offers.until !== until || Time.date.timeStamp >= until) return;
    const offer = shift.offers.list[index];
    const route = offer && this.quote(offer);
    if (!route) return;
    delete shift.offers;
    const { pickup } = route;
    if (pickup.minutes && !transport.travel.move(this.taxi.vehicle!, pickup)) return;
    shift.job = { ...offer, due: Time.date.timeStamp + 15 * 60 };
  }

  public duration(job: Booking, ride: Leg): number {
    return ride.minutes + (job.event === 'bags' ? 5 : job.event === 'anxious' ? Math.ceil(ride.minutes / 2) : 2);
  }

  public drive(service = false): void {
    const { config, transport, state } = this.taxi;
    const job = state.shift?.job;
    const vehicle = this.driver;
    if (!job || job.service !== undefined || !vehicle || vehicle.point !== job.from || job.due <= Time.date.timeStamp) return;
    if (service && !config.events[job.event].action) return;
    const route = this.quote(job);
    if (!route) return;
    const minutes = service ? this.duration(job, route.ride) : route.ride.minutes;
    const due = Time.date.timeStamp + (route.ride.minutes + 10) * 60;
    if (!transport.travel.move(vehicle, route.ride, minutes)) {
      if (state.shift) delete state.shift.job;
      return;
    }
    job.service = service;
    job.due = due;
  }

  public collect(insist = false): void {
    const { state, vehicle, passage, transport } = this.taxi;
    const shift = state.shift;
    const job = shift?.job;
    if (!shift || !job || job.service === undefined || vehicle?.point !== job.to || V.passage !== passage) return;
    const dispute = job.event === 'dispute';
    const late = Time.date.timeStamp > job.due;
    const { Wikifier } = transport.core.SugarCube;
    let fraction = dispute ? 60 : 100;
    if (dispute && insist) {
      V.skulduggerydifficulty = this.difficulty;
      Wikifier.wikifyEval('<<skulduggerycheck "silent">>');
      fraction = V.skulduggerysuccess === 1 ? 100 : 80;
    }
    const bonus = job.event === 'bags' ? (window.currentSkillValue('housekeeping') >= 300 ? 300 : 150) : 200;
    const tip = late || dispute ? 0 : (job.service ? bonus : 0) + (transport.state.driving >= 600 ? 100 : 0);
    const net = Math.floor((Math.floor((job.fare * fraction) / 100) * this.taxi.share) / 100) + tip;
    delete shift.job;
    shift.receipt = { net, tip, late };
    shift.trips++;
    shift.earned += net;
    state.completed++;
    if (typeof shift.car === 'number') this.taxi.pay(net);
    Wikifier.wikifyEval(`<<tiredness 2>><<stress ${job.event === 'drunk' || dispute ? 2 : 1}>>`);
    if (state.completed % 5 === 0) Wikifier.wikifyEval('<<famebusiness 1>>');
    if (dispute && insist) Wikifier.wikifyEval('<<pass 3>>');
  }

  public get back(): Leg | undefined {
    const car = this.driver;
    if (!car || car.id || car.point === 'harvest') return;
    const leg = this.leg(car.point, 'harvest');
    if (leg && car.fuel >= leg.fuel) return leg;
  }

  public finish(drive = false): string | undefined {
    const { state, transport, vehicle, passage } = this.taxi;
    if (!state.shift || V.passage !== passage || state.shift.job?.service !== undefined) return;
    if (drive) {
      const leg = this.back;
      if (!leg || !transport.travel.move(vehicle!, leg)) return;
    }
    const point = vehicle?.point ?? V.bus;
    this.taxi.close();
    return transport.routes.passage(point);
  }
}
