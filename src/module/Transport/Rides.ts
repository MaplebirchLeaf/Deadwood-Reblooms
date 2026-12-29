import Invitations from '@/module/DeadwoodReblooms/Invitations';
import Rent from '../DeadwoodReblooms/Rent';
import type Transport from '../Transport';
import type { Vehicle } from './Garage';
import type { Leg } from './Travel';

const memory = 'deadwood-reblooms:ride';
type Kind = 'school' | 'home' | 'temple' | 'drive';

interface Ride {
  name: string;
  other?: string;
  kind: Kind;
  from: string;
  to: string;
  walk: number;
}

export default class Rides {
  public constructor(private readonly transport: Transport) {}

  // 只跟随眼前的同行邀请，保留迟到、留堂、重逢和其他强制剧情。
  private get school(): Ride | undefined {
    if (!Time.schoolDay) return;
    const mod = this.transport.core.get('DeadwoodReblooms')!;
    if (Time.hour < 10) {
      if (mod.link('Robin Walk School') && (V.tutorial !== 0 || V.debug)) return { name: 'Robin', kind: 'school', from: 'domus', to: 'oxford', walk: 3 };
      if (V.location === 'flats' && mod.link('Whitney Home School Walk')) return { name: 'Whitney', kind: 'school', from: 'barb', to: 'oxford', walk: 4 };
      if (V.location === 'temple' && V.passage !== 'Temple Sydney Wakeup' && mod.link('Sydney Walk School')) return { name: 'Sydney', kind: 'school', from: 'wolf', to: 'oxford', walk: 3 };
      return;
    }
    if (Time.hour < 15 || Time.hour >= 18 || (V.detention >= 1 && !V.daily.school.detentionAttended && !Memories.Leighton.has('pcDemandedNoDetention') && V.pillory.tenant.special.name !== 'Leighton'))
      return;
    if (V.passage === 'Oxford Street' && !V.robin.reunion.whichToPlay && mod.link('Robin Walk Home')) return { name: 'Robin', kind: 'home', from: 'oxford', to: 'domus', walk: 1 };
    if (V.location !== 'school') return;
    if (['schoollibrary', 'rehearsal'].includes(V.bus) && mod.link('Temple Sydney Walk')) return { name: 'Sydney', kind: 'temple', from: 'oxford', to: 'wolf', walk: V.bus === 'rehearsal' ? 2 : 6 };
    if (Time.hour >= 17 && V.kylar.stockholm && !Invitations.kylarBusy && mod.link('Kylar Walk Manor'))
      return { name: 'Kylar', kind: 'home', from: 'oxford', to: 'danube', walk: V.bus === 'schoollibrary' ? 6 : 3 };
    if (V.passage === 'School Leave Whitney' && !V.halloween && this.transport.core.SugarCube.State.current!.variables.whitneyReunionScene === undefined && mod.link('Oxford Street'))
      return { name: 'Whitney', kind: 'home', from: 'oxford', to: 'barb', walk: 2 };
  }

  public get offers(): Ride[] {
    const { state, core, ready } = this.transport;
    if (!ready || V.drunk > 0 || !state.school.motor_vehicle.licensed || !state.vehicles.length) return [];
    const estate = core.get('Finance')?.realEstate;
    if (estate?.outings.travelling) return [];
    const rides: Ride[] = [];
    const school = this.school;
    if (school) rides.push(school);
    else if (V.passage === 'Robin Walk' && core.npc.Schedule.get('Robin').location === 'orphanage') rides.push({ name: 'Robin', kind: 'drive', from: 'domus', to: 'cliff', walk: 2 });
    else if (V.passage === 'Deadwood Reblooms Property Home' && estate?.current && !estate.banquet.active && !estate.outings.waiting && !estate.mortgage.baileyAtDoor(estate.current.id)) {
      const from = estate.current.id === 'penthouse' ? 'elk' : this.transport.routes.point(estate.current.street);
      if (!from || from === 'farmland') return [];
      for (const { id } of estate.household.home) {
        if (this.transport.passengers.road.names.includes(id)) rides.push({ name: id, kind: 'drive', from, to: from === 'cliff' ? 'starfish' : 'cliff', walk: 2 });
      }
    }
    const available = rides.filter(({ name, kind }) => {
      if (!this.transport.passengers.partner(name) || (kind === 'drive' && C.npc[name].love < 20)) return false;
      if (name === 'Robin') {
        if (Rent.admitted || V.robin.hurt.daysLeft || V.robin.punishment.current !== 'none') return false;
        if (kind === 'drive') return !V.daily.robin.wentOnOuting;
      }
      if (name === 'Sydney' && V.daily.sydney.punish === 1) return false;
      return !core.npc
        .memory(name)
        .history(memory)
        .some(entry => entry.id === Time.days + ':' + kind);
    });
    const offers = [...available];
    if (estate && available.length > 1) {
      for (const [i, ride] of available.entries()) {
        for (const { name } of available.slice(i + 1)) {
          if (!estate.residents.refusal([ride.name, name], estate.current!.id)) offers.push({ ...ride, other: name });
        }
      }
    }
    return offers;
  }

  public cars(ride: Ride) {
    const { garage, travel, drive } = this.transport;
    const choices: { car: Vehicle; leg: Leg; minutes: number; back?: Leg }[] = [];
    for (const car of garage.at(ride.from)) {
      const model = garage.model(car.model);
      if (model.kind !== 'motor_vehicle' || (ride.other && model.seats === 1) || travel.blocked(car)) continue;
      const load = garage.cargo(car.id)?.amount ?? 0;
      const leg = travel.options(ride.from, model, load).find(route => route.id === ride.to);
      if (!leg) continue;
      const minutes = leg.minutes + ride.walk;
      let back: Leg | undefined;
      if (ride.kind === 'drive') {
        back = travel.options(ride.to, model, load).find(route => route.id === ride.from);
        if (!back || !drive.free(ride.other ? [ride.name, ride.other] : [ride.name], minutes + back.minutes + drive.minutes.park)) continue;
      }
      if (car.fuel < Math.round((leg.fuel + (back?.fuel ?? 0)) * 100) / 100 || car.condition < Math.round((leg.wear + (back?.wear ?? 0)) * 1000) / 1000) continue;
      choices.push({ car, leg, minutes, back });
    }
    return choices;
  }

  public go(offer: Ride, id: number): boolean {
    const ride = this.offers.find(item => item.name === offer.name && item.other === offer.other && item.kind === offer.kind && item.from === offer.from && item.to === offer.to);
    if (!ride) return false;
    const choice = this.cars(ride).find(item => item.car.id === id);
    if (!choice) return false;
    const { core, travel } = this.transport;
    const { name, kind } = ride;
    const source = V.passage;
    const { Wikifier } = core.SugarCube;
    if (kind === 'drive') {
      const guests = ride.other ? [name, ride.other] : [name];
      if (!this.transport.drive.start(choice.car, guests, ride.walk, choice.leg, choice.back!)) return false;
      for (const guest of guests) {
        if (guest === 'Robin') V.daily.robin.wentOnOuting = true;
        else core.npc.memory(guest).record(memory, kind, Time.days + ':' + kind);
      }
      if (source === 'Robin Walk') Wikifier.wikifyEval('<<endevent>>');
      return true;
    }
    if (kind === 'temple' && V.bus === 'schoollibrary') Wikifier.wikifyEval('<<clotheson>>');
    if (name === 'Kylar' && kind === 'home') Wikifier.wikifyEval('<<schoolclothesreset>><<unset $kylar.visit.lastAction>>');
    if (!travel.move(choice.car, choice.leg, choice.minutes)) return false;
    if (!core.npc.memory(name).record(memory, kind, Time.days + ':' + kind)) return false;
    if (name === 'Robin') {
      Wikifier.wikifyEval(`<<run setRobinLocationOverride('${kind === 'school' ? 'school' : 'orphanage'}', Time.hour)>>`);
    }
    if (kind === 'temple') {
      delete V.sydneyExit;
      Wikifier.wikifyEval('<<stress -3>>');
    }
    V.bus = choice.car.point;
    if (kind !== 'temple') Wikifier.wikifyEval('<<endevent>>');
    Wikifier.wikifyEval(`<<npcincr ${name} love 1>>`);
    return true;
  }

  public get arrival() {
    for (const name of this.transport.passengers.road.names) {
      const memories = this.transport.core.npc.memory(name);
      const entry = memories.recall(memory);
      if (entry?.at === Time.date.timeStamp && entry.data !== 'drive')
        return { name, kind: entry.data, both: entry.data === 'home' && memories.history(memory).some(item => item.id === Time.days + ':school') };
    }
  }
}
