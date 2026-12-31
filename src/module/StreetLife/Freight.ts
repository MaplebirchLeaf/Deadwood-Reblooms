import yaml from '@/assets/StreetLife/freight.yaml';
import type StreetLife from '../StreetLife';

type Role = 'scout' | 'carrier' | 'watches' | 'parts';
interface Route {
  target: string;
  point: string;
  destination: [string, string];
  goods: [string, string];
  action: [string, string];
  icon: string;
  fee: number;
  amount: number;
}

export interface Consignment {
  role: Role;
  vehicle: number | null;
  due: number;
  damaged: number;
}

const terms = maplebirch.yaml.load(yaml) as { share: number; bonus: number; late: number; routes: Record<Role, Route> };
const yard = 'Deadwood Reblooms Street Freight';
const work = 'deadwood-reblooms:freight';

export default class Freight {
  public readonly share = terms.share;

  public constructor(private readonly street: StreetLife) {}

  public get escorting(): boolean {
    return !!V.StreetLife.freight || !!V.Countryside?.orchard?.farm_contract?.freight?.share;
  }

  private get contacts() {
    return this.street.available && !this.street.busy ? this.street.crew.contacts : [];
  }

  public get available(): boolean {
    return !!this.contacts.length;
  }

  public get offers() {
    if (!this.street.jobs.open || Time.date.timeStamp < this.street.raids.until) return [];
    const today = Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay);
    const contacts = this.contacts;
    const buyer = contacts.length === 2 && contacts.every(person => person.bank === 'crew');
    return contacts.flatMap(person => {
      const role = person.role;
      if (!role || this.street.core.npc.memory('per:' + person.key).recall(work)?.id === today) return [];
      const routes: Role[] = [role];
      if (role === 'carrier') {
        if (V.StreetLife.races.completed && !Weather.isSnow && this.street.core.get('Transport')) routes.push('parts');
        if (buyer) routes.push('watches');
      }
      return routes.map(id => {
        const route = terms.routes[id];
        const gross = route.fee + Math.floor((route.fee * terms.bonus * person[role]) / 1000);
        return { ...route, role: id, today, name: person.name, key: person.key, gross };
      });
    });
  }

  public vehicles(role: Role) {
    const transport = this.street.core.get('Transport');
    if (!transport?.ready || transport.state.trip) return [];
    return transport.garage.at('elk').filter(car => {
      const model = transport.garage.model(car.model);
      if (role === 'parts' && model.kind !== 'motor_vehicle') return false;
      return model.capacity >= terms.routes[role].amount && !transport.garage.loaded(car.id) && !transport.travel.blocked(car) && (!model.tank || car.fuel > 0);
    });
  }

  public load(role: Role, id: number | null): void {
    if (V.passage !== yard || (id === null ? role === 'parts' : !this.vehicles(role).some(car => car.id === id))) return;
    const offer = this.offers.find(item => item.role === role);
    if (!offer || !this.street.core.npc.memory('per:' + offer.key).record(work, offer.gross, offer.today)) return;
    const due = role === 'parts' ? new DateTime(Time.year, Time.month, Time.monthDay, 4, 0).addDays(1).timeStamp : Time.date.timeStamp + TimeConstants.secondsPerDay;
    V.StreetLife.freight = { role, vehicle: id, due, damaged: 0 };
    this.street.core.SugarCube.Wikifier.wikifyEval(id === null ? '<<pass 15>>' : '<<pass 5>>');
  }

  public get route() {
    const cargo = V.StreetLife.freight;
    return cargo && terms.routes[cargo.role];
  }

  public get rate(): number {
    const cargo = V.StreetLife.freight;
    if (!cargo) return 0;
    // 签收要十分钟，日志和交货都按签完时的运费计算。
    const delay = Time.date.timeStamp + 600 - cargo.due;
    if (delay <= 0) return 1;
    return cargo.role !== 'parts' && delay <= TimeConstants.secondsPerDay ? terms.late : 0;
  }

  public get returnOnly(): boolean {
    const cargo = V.StreetLife.freight;
    return !!cargo && (!this.rate || (cargo.vehicle !== null && !this.street.core.get('Transport')?.garage.get(cargo.vehicle)));
  }

  private get arrived(): boolean {
    const cargo = V.StreetLife.freight;
    const route = this.route;
    if (!cargo || !route || V.passage !== route.target || !this.street.available) return false;
    return cargo.vehicle === null ? cargo.role !== 'parts' : !!this.street.core.get('Transport')?.garage.get(cargo.vehicle, route.point);
  }

  public get quote() {
    const cargo = V.StreetLife.freight;
    const route = this.route;
    const rate = this.rate;
    if (!cargo || !route || !this.arrived || !rate) return;
    if (cargo.role === 'parts' && (Weather.isSnow || !Time.betweenHours(20, 3))) return;
    if (route.target === 'Docks' && (Time.dayState === 'night' || new DateTime(Time.date.timeStamp + 600).dayState === 'night')) return;
    const role = cargo.role === 'scout' ? 'scout' : 'carrier';
    const person = this.street.crew.members.find(member => member.role === role)!;
    const price = this.street.core.npc.memory('per:' + person.key).recall(work)!.data as number;
    const accepted = route.amount - cargo.damaged;
    const gross = Math.round((price * rate * accepted) / route.amount);
    const cut = Math.floor((gross * terms.share) / 100);
    return { person, gross, accepted, late: rate < 1, cut, net: gross - cut };
  }

  public deliver(due: number): void {
    const cargo = V.StreetLife.freight;
    const sale = this.quote;
    if (!cargo || cargo.due !== due || !sale) return;
    const { core } = this.street;
    const start = Time.date.timeStamp;
    core.SugarCube.Wikifier.wikifyEval('<<pass 10>>');
    if (V.StreetLife.freight !== cargo || !this.arrived || Time.date.timeStamp !== start + 600) return;
    V.StreetLife.freight = null;
    if (!sale.accepted) {
      this.street.reputation--;
      return;
    }
    const skill = cargo.role === 'scout' ? 'security' : 'athletics';
    const skills = V.per_npc[sale.person.key].skills;
    skills[skill] = Math.min(1000, skills[skill] + 10);
    const full = !sale.late && !cargo.damaged;
    this.street.reputation += full ? 2 : 1;
    if (cargo.role === 'watches') core.SugarCube.Wikifier.wikifyEval('<<crimeUp 250 "thievery">>');
    else if (full) core.get('Finance')?.recognition.award('business', 'street-delivery', 1);
    core.SugarCube.Wikifier.wikifyEval(`<<money ${sale.net} 'pub'>>`);
    if (cargo.role === 'watches') this.street.checkBothSides();
  }

  public cancel(due: number): void {
    const cargo = V.StreetLife.freight;
    if (!cargo || cargo.due !== due || V.passage !== yard || !this.street.available) return;
    V.StreetLife.freight = null;
    this.street.reputation--;
  }
}
