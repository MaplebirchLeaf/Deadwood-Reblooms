import type Transport from '../Transport';
import Random from '../DeadwoodReblooms/Random';
import Catalog, { type VehicleModel } from './Catalog';
import type { TaxiLeg } from './Taxi';

export default class Travel {
  public constructor(private readonly transport: Transport) {}

  public get ready(): boolean {
    const { transport } = this;
    if (!transport.ready) return false;
    const vehicle = transport.vehicle;
    const model = transport.model;
    if (!vehicle || !model || !transport.nearby.includes(vehicle) || vehicle.garage !== null || vehicle.condition <= 0 || (vehicle.arrears ?? 0) > 0 || V.worn.feet.type.includes('shackle'))
      return false;
    if (model.kind === 'bicycle') return !transport.external_bicycle;
    // 私人出行允许冒险酒驾。约好的接送与营运仍要求清醒。
    return (V.drunk <= 0 || (!transport.taxi.active && !transport.state.commute)) && V.drugged <= 0 && V.stress < V.stressmax && transport.qualified;
  }

  public minutes(model: VehicleModel, distance: number, trail = false): number {
    const slow = Weather.isSnow ? 1.5 : Weather.precipitation === 'rain' ? 1.2 : 1;
    const ratio = trail ? (model.kind === 'bicycle' ? 0.65 : 0.5) : model.travel_ratio;
    const skill = model.kind === 'bicycle' ? window.currentSkillValue('athletics') : this.transport.state.driving;
    const proficiency = 1 - (Math.clamp(skill, 0, 1000) / 1000) * (model.kind === 'bicycle' ? 0.2 : trail ? 0.15 : 0.3);
    const minutes = Math.ceil(distance * ratio * slow) + (model.kind === 'bicycle' ? 1 : 2);
    return Math.max(2, Math.ceil(minutes * proficiency));
  }

  public wear(model: VehicleModel, minutes: number, trail = false): number {
    const races = this.transport.core.get('StreetLife')?.races;
    // 共用基础损耗入口，赛事驾驶方式与事故附加损伤仍由各自场景结算。
    const reduction = model.kind === 'motor_vehicle' && races?.seasonedDriver ? races.terms.seasoned_driver.wear_reduction : 0;
    return (minutes / 60) * model.wear_per_hour * (trail ? (model.trail_wear ?? 1.5) : 1) * (1 - reduction);
  }

  public get paved(): boolean {
    const trip = this.transport.state.trip;
    return !!trip && V.town_projects.road >= 4 && trip.to.startsWith('forest:') && trip.from.startsWith('forest:') && Math.max(Number(trip.from.split(':')[1]), Number(trip.to.split(':')[1])) <= 25;
  }

  public get routes(): { id: string; name: string; minutes: number; fuel: number; affordable: boolean }[] {
    const { transport } = this;
    const from = transport.point;
    const model = transport.model;
    if (!from || !model) return [];
    let choices: { id: string; distance: number }[];
    const [area, value] = from.split(':');
    const depth = Number(value);
    const moorDry = !Weather.isSnow && Weather.precipitation === 'none';
    if (area === 'forest' || area === 'moor') {
      choices = [];
      const forest = area === 'forest';
      const limit = forest ? (model.terrain.includes('forest_trail') ? 50 : V.town_projects.road >= 4 && model.kind === 'bicycle' ? 25 : 0) : model.terrain.includes('moor_track') ? 20 : 0;
      if (depth >= 0 && depth <= limit) {
        if (depth < limit && (forest || moorDry)) choices.push({ id: `${area}:${Math.min(limit, depth + 5)}`, distance: 10 });
        if (depth > 0) choices.push({ id: `${area}:${Math.max(0, depth - 5)}`, distance: 10 });
      }
      if (depth === 0) choices.push(...(forest ? ['nightingale', 'wolf', 'danube'] : ['farmland']).map(id => ({ id, distance: forest ? 10 : 5 })));
    } else {
      const estate = transport.core.get('Finance')?.realEstate;
      const commute = transport.state.commute;
      const outings = estate?.outings;
      const detour = transport.atGarage || commute?.property || outings?.plan?.stage === 'out' ? 2 : 0;
      choices = [...Catalog.routes, ...Catalog.roads]
        .filter(route => (route.id !== from || commute?.to === route.id || outings?.target === route.id) && model.terrain.includes(route.terrain as 'road' | 'park'))
        .flatMap(route => {
          const distance = Catalog.distance(from, route.id, model.kind === 'bicycle');
          return distance == null ? [] : [{ id: route.id, distance: distance + detour }];
        });
      if (model.kind === 'bicycle' && ['wolf', 'nightingale', 'danube'].includes(from)) choices.push({ id: 'forest:0', distance: 10 });
      if (model.terrain.includes('moor_track') && from === 'farmland' && moorDry) choices.push({ id: 'moor:0', distance: 5 });
      for (const property of estate?.properties ?? []) {
        if (!estate?.canVisit(property.id)) continue;
        const point = Catalog.homePoint(property);
        const distance = point ? Catalog.distance(from, point, model.kind === 'bicycle') : null;
        if (distance !== null) choices.push({ id: 'home:' + property.id, distance: distance + 2 });
      }
    }
    const availableFuel = transport.vehicle?.fuel ?? 0;
    return choices.map(({ id, distance }) => {
      const trail = /^(?:forest|moor):/.test(id) || /^(?:forest|moor):/.test(from);
      const minutes = this.minutes(model, distance, trail);
      const fuel = Math.ceil(distance * model.fuel_use * 100) / 100;
      return { id, name: Catalog.name(id), minutes, fuel, affordable: fuel <= availableFuel };
    });
  }

  public start(destination: string, taxi?: TaxiLeg): boolean {
    const { transport } = this;
    const route = this.routes.find(route => route.id === destination);
    const vehicle = transport.vehicle;
    if (
      (taxi ? !transport.taxi.validLeg(taxi, destination) : transport.core.passage.title !== 'Deadwood Reblooms Transport Menu' || transport.taxi.active) ||
      !vehicle ||
      !this.ready ||
      (!taxi && transport.blockedByInsurance(vehicle)) ||
      !route?.affordable ||
      (transport.state.trip && !transport.state.trip.settled)
    )
      return false;
    const commute = transport.state.commute;
    if (commute && (!transport.commute.active || !commute.boarded || destination !== commute.to || !transport.commute.canFinish(route.minutes))) return false;
    const outings = transport.core.get('Finance')?.realEstate.outings;
    const escort = transport.core.get('StreetLife')?.bounties.state.active;
    if (escort?.stage === 'escort' && escort.vehicle === transport.vehicle?.id && (taxi || commute || outings?.travelling || transport.state.passengers.length)) return false;
    if (outings?.travelling && (destination !== outings.target || outings.plan?.stage === 'visit' || vehicle.id !== outings.plan?.vehicle || transport.vehicleInUse(vehicle.id))) return false;
    const selected = transport.state.passengers;
    const available = selected.length ? transport.companions.available : [];
    const passengers = selected.filter(name => available.includes(name)).slice(0, transport.model!.seats);
    if (commute && !passengers.includes(commute.npc)) return false;
    const motor = taxi ? undefined : transport.core.get('Finance')?.insurance.motor;
    const covered = motor?.covered(vehicle);
    transport.state.passengers = passengers;
    transport.state.trip = {
      vehicle: vehicle.id,
      from: transport.point!,
      to: destination,
      minutes: route.minutes + (taxi === 'dropoff' && transport.taxi.state.job?.service === 'calm' ? 2 : 0),
      fuel: route.fuel,
      settled: false,
      interrupted: false,
      passengers,
      dated: false,
      fooled: false,
      commute: commute?.kind,
      taxi,
      taxi_job: taxi ? transport.taxi.state.job?.id : undefined,
      cover_day: covered ? Math.floor(Time.days) : undefined,
      uninsured: !covered && motor?.required(vehicle) ? true : undefined,
      scene: Random.current.roll(2),
      event: transport.events.roll(destination, route.minutes, !!commute)
    };
    return true;
  }

  public finish(): boolean {
    const { transport } = this;
    const trip = transport.state.trip;
    if (
      transport.core.passage.title !== 'Deadwood Reblooms Transport Travel' ||
      !trip ||
      trip.settled ||
      (trip.taxi && (!transport.taxi.available || transport.taxi.destination(trip.taxi) !== trip.to || (trip.taxi !== 'return' && trip.taxi_job !== transport.taxi.state.job?.id))) ||
      (trip.commute &&
        (!transport.commute.active ||
          !transport.commute.canFinish(trip.minutes - (trip.progress ?? 0)) ||
          !transport.state.commute?.boarded ||
          trip.to !== transport.state.commute.to ||
          !trip.passengers.includes(transport.state.commute.npc))) ||
      !this.ready ||
      transport.vehicle?.id !== trip.vehicle ||
      transport.point !== (trip.event?.started ? trip.event.point : trip.from) ||
      transport.vehicle.fuel < Math.max(0, trip.fuel * (1 - (trip.progress ?? 0) / trip.minutes) - 0.01)
    )
      return false;
    if (transport.events.pending && trip.event?.started) return false;
    const pending = transport.events.pending;
    const progress = trip.progress ?? 0;
    const minutes = pending ? Math.max(1, Math.floor(trip.minutes / 2)) : trip.minutes - progress;
    trip.progress = progress + minutes;
    if (pending) trip.event!.started = true;
    else trip.settled = true;
    const vehicle = transport.vehicle;
    const model = transport.model!;
    vehicle.fuel = Math.max(0, Math.round((vehicle.fuel - (trip.fuel * minutes) / trip.minutes) * 100) / 100);
    const trail = /^(?:forest|moor):/.test(trip.from) || /^(?:forest|moor):/.test(trip.to);
    const wear = this.wear(model, minutes, trail && !this.paved);
    vehicle.condition = Math.max(0, Math.round((vehicle.condition - wear) * 1000) / 1000);
    transport.core.SugarCube.Wikifier.wikifyEval(`<<pass ${minutes}>>`);
    // 强制转场先接管，不能再把地点写回路边或结算旧行程的送达。
    if (
      transport.state.trip !== trip ||
      transport.core.passage.title !== 'Deadwood Reblooms Transport Travel' ||
      !transport.ready ||
      V.nextPassage ||
      V.nextPassageCheck ||
      (trip.commute && V.eventforced)
    ) {
      trip.interrupted = true;
      trip.settled = true;
      if (transport.state.trip === trip) {
        transport.state.passengers = [];
        if (pending) transport.events.stop(false);
      }
      return false;
    }
    if (pending) {
      vehicle.point = trip.event!.point!;
      vehicle.garage = null;
      transport.state.origin = vehicle.point;
      transport.state.return_passage = Catalog.passage(vehicle.point);
      V.bus = vehicle.point;
      V.outside = 1;
      V.location = vehicle.point === 'lakeside' ? 'lake' : vehicle.point === 'farmroad3' ? 'forest' : vehicle.point === 'farmroad6' ? 'farm' : /^farmroad[245]$/.test(vehicle.point) ? 'moor' : 'town';
      return false;
    }
    const estate = transport.core.get('Finance')?.realEstate;
    const home = trip.to.startsWith('home:') ? estate?.config(trip.to.slice(5)) : null;
    const point = home && Catalog.homePoint(home);
    vehicle.point = point || (trip.to.startsWith('home:') ? trip.from : trip.to);
    vehicle.garage = null;
    transport.state.origin = vehicle.point;
    transport.state.return_passage = Catalog.passage(trip.to);
    if (trip.to.startsWith('home:') && (!point || !home || !estate?.visit(home.id))) transport.state.return_passage = Catalog.passage(vehicle.point);
    if (trip.from.startsWith('forest:') && !trip.to.startsWith('forest:')) V.foresthunt = 0;
    if (trip.from.startsWith('moor:') && !trip.to.startsWith('moor:')) {
      V.moor = 0;
      V.forestmod = 1;
      delete V.moor_hunt;
    }
    if (trip.to.startsWith('forest:')) {
      V.forest = Number(trip.to.split(':')[1]);
      V.forestmod = this.paved ? 1 : 1.5;
      V.forestmove = 0;
      V.forest_search = false;
      V.eventskip = this.paved ? 1 : 0;
      if (V.foresthunt >= 1) V.foresthunt++;
      V.location = 'forest';
      V.bus = 'forest';
      V.outside = 1;
    } else if (trip.to.startsWith('moor:')) {
      V.moor = Number(trip.to.split(':')[1]);
      V.forestmod = 1;
      V.eventskip = 0;
      delete V.moormove;
      if (V.moor_hunt >= 1) V.moor_hunt++;
      V.location = 'moor';
      V.bus = 'moor';
      V.outside = 1;
    }
    if (model.kind === 'bicycle') transport.core.SugarCube.Wikifier.wikifyEval(`<<tiredness ${Math.max(1, Math.ceil(trip.minutes / 10))}>><<athletics 1>>`);
    else transport.state.driving = Math.min(1000, transport.state.driving + Math.min(10, Math.ceil(trip.minutes / 5)));
    transport.companions.affection(model.id === 'convertible');
    if (home && estate && transport.state.return_passage === Catalog.passage(trip.to) && !trip.commute && !trip.taxi && !estate.outings.travelling) {
      const returned = trip.passengers.filter(name => estate.residents.address(name)?.id === home.id);
      trip.passengers = trip.passengers.filter(name => !returned.includes(name));
      transport.state.passengers = transport.state.passengers.filter(name => !returned.includes(name));
      for (const name of returned) estate.outings.receive(name, home.id, 'ride');
    }
    transport.commute.arrive();
    transport.core.get('Finance')?.realEstate.outings.arrive(trip.to);
    if (trip.taxi) transport.taxi.arrive(trip.taxi);
    return true;
  }
}
