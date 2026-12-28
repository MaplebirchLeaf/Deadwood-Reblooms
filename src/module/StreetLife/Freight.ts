import yaml from '@/assets/StreetLife/freight.yaml';
import type StreetLife from '../StreetLife';

type Role = 'scout' | 'carrier' | 'watches';
interface Route {
  target: string;
  point: string;
  goods: [string, string];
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
    return !!V.StreetLife.freight || !!V.Countryside?.orchard.farm_contract?.freight?.share;
  }

  private get contacts() {
    return this.street.available && !this.street.busy ? this.street.crew.contacts : [];
  }

  public get available(): boolean {
    return !!this.contacts.length;
  }

  public get offers() {
    if (!this.street.jobs.open) return [];
    const today = Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay);
    const contacts = this.contacts;
    const buyer = contacts.length === 2 && contacts.every(person => person.bank === 'crew');
    return contacts.flatMap(person => {
      const role = person.role;
      if (!role || this.street.core.npc.memory('per:' + person.key).recall(work)?.id === today) return [];
      const routes: Role[] = [role];
      if (role === 'carrier' && buyer) routes.push('watches');
      return routes.map(id => {
        const route = terms.routes[id];
        const gross = route.fee + Math.floor((route.fee * terms.bonus * person[role]) / 1000);
        return { ...route, role: id, today, name: person.name, key: person.key, gross };
      });
    });
  }

  public vehicles(role: Role) {
    const transport = this.street.core.get('Transport');
    if (!transport?.ready) return [];
    return transport.garage.at('elk').filter(car => {
      const model = transport.garage.model(car.model);
      return model.capacity >= terms.routes[role].amount && !transport.garage.loaded(car.id) && !transport.travel.blocked(car) && (!model.tank || car.fuel > 0);
    });
  }

  public load(role: Role, id: number | null): void {
    if (V.passage !== yard || (id !== null && !this.vehicles(role).some(car => car.id === id))) return;
    const offer = this.offers.find(item => item.role === role);
    if (!offer || !this.street.core.npc.memory('per:' + offer.key).record(work, offer.gross, offer.today)) return;
    V.StreetLife.freight = { role, vehicle: id, due: Time.date.timeStamp + TimeConstants.secondsPerDay, damaged: 0 };
    this.street.core.SugarCube.Wikifier.wikifyEval(id === null ? '<<pass 15>>' : '<<pass 5>>');
  }

  public get route() {
    const cargo = V.StreetLife.freight;
    return cargo && terms.routes[cargo.role];
  }

  private get expired(): boolean {
    const cargo = V.StreetLife.freight;
    return !!cargo && Time.date.timeStamp + 600 > cargo.due + TimeConstants.secondsPerDay;
  }

  public get returnOnly(): boolean {
    const cargo = V.StreetLife.freight;
    return !!cargo && (this.expired || (cargo.vehicle !== null && !this.street.core.get('Transport')?.garage.get(cargo.vehicle)));
  }

  public get quote() {
    const cargo = V.StreetLife.freight;
    const route = this.route;
    if (!cargo || !route || V.passage !== route.target || !this.street.available || this.expired) return;
    if (cargo.vehicle !== null && !this.street.core.get('Transport')?.garage.get(cargo.vehicle, route.point)) return;
    const end = Time.date.timeStamp + 600;
    if (route.target === 'Docks' && (Time.dayState === 'night' || new DateTime(end).dayState === 'night')) return;
    const person = this.street.crew.members.find(member => member.role === (cargo.role === 'watches' ? 'carrier' : cargo.role))!;
    const price = this.street.core.npc.memory('per:' + person.key).recall(work)!.data as number;
    const accepted = route.amount - cargo.damaged;
    const late = end > cargo.due;
    const gross = Math.round((price * (late ? terms.late : 1) * accepted) / route.amount);
    const cut = Math.floor((gross * terms.share) / 100);
    return { person, gross, accepted, late, cut, net: gross - cut };
  }

  public deliver(due: number): void {
    const cargo = V.StreetLife.freight;
    const sale = this.quote;
    if (!cargo || cargo.due !== due || !sale) return;
    const { core } = this.street;
    const start = Time.date.timeStamp;
    core.SugarCube.Wikifier.wikifyEval('<<pass 10>>');
    if (!this.street.available || V.StreetLife.freight !== cargo || V.passage !== this.route?.target || Time.date.timeStamp !== start + 600) return;
    V.StreetLife.freight = null;
    if (!sale.accepted) {
      this.street.reputation--;
      return;
    }
    const skill = cargo.role === 'scout' ? 'security' : 'athletics';
    const skills = V.per_npc[sale.person.key].skills;
    skills[skill] = Math.min(1000, sale.person[cargo.role === 'watches' ? 'carrier' : cargo.role] + 10);
    const full = !sale.late && !cargo.damaged;
    this.street.reputation += full ? 2 : 1;
    if (cargo.role === 'watches') core.SugarCube.Wikifier.wikifyEval('<<crimeUp 250 "thievery">>');
    else if (full) core.get('Finance')?.recognition.award('business', 'street-delivery', 1);
    core.SugarCube.Wikifier.wikifyEval(`<<money ${sale.net} 'pub'>>`);
  }

  public cancel(due: number): void {
    const cargo = V.StreetLife.freight;
    if (!cargo || cargo.due !== due || V.passage !== yard || !this.street.available) return;
    V.StreetLife.freight = null;
    this.street.reputation--;
  }
}
