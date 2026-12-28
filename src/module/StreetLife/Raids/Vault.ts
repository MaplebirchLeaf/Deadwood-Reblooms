import yaml from '@/assets/StreetLife/vault.yaml';
import Debug from '../../DeadwoodReblooms/Debug';
import Reactions from '../../DeadwoodReblooms/Reactions';
import type { Vehicle } from '../../Transport/Garage';
import type Raids from '../Raids';
import type { Id } from '../Raids';

const centre = 'Deadwood Reblooms Financial Centre';
const yard = 'Deadwood Reblooms Street Bank Yard';

export default class Vault {
  public readonly lines = new Reactions(yaml);

  public constructor(private readonly raids: Raids) {}

  public get open(): boolean {
    return !!this.raids.street.core.get('Finance')?.open && this.raids.street.crew.ready && this.raids.street.available;
  }

  public get known(): boolean {
    const adrian = C.npc.Adrian;
    return (
      adrian.init === 1 &&
      adrian.state === 'active' &&
      adrian.love >= 20 &&
      V.face !== 'covered' &&
      !V.worn.face.type.includes('mask') &&
      maplebirch.npc.Schedule.get('Adrian').location === 'financial_centre'
    );
  }

  public get lookout(): number {
    return this.raids.street.price(50000, 'pub');
  }

  public get packing() {
    const finance = this.raids.street.core.get('Finance')!;
    const factory = finance.industry.owned.some(item => item.ready_day <= Math.floor(Time.days) && !item.wage_arrears && !item.overhead_arrears && item.lines.includes('packaging'));
    const advance = this.raids.past('box') !== 'marlow';
    const cost = (factory ? 150000 : 300000) - (advance ? 50000 : 0);
    const price = this.raids.street.price(cost, 'pub');
    return { factory, cost, price, payable: V.money >= price };
  }

  // 只用商业街停着的空车。选车时按满载验油，撤离按实际装车的袋数走原版行程。
  private leg(car: Vehicle, bags: number) {
    const { garage, travel } = this.raids.street.core.get('Transport')!;
    const model = garage.model(car.model);
    if (model.kind !== 'motor_vehicle' || garage.loaded(car.id) || travel.blocked(car)) return;
    const leg = travel.options('high', model, Math.min(bags * 50, model.capacity)).find(trip => trip.id === 'elk');
    if (leg && car.fuel >= leg.fuel) return leg;
  }

  public get cars() {
    const transport = this.raids.street.core.get('Transport');
    if (!transport?.ready) return [];
    return transport.garage.at('high').flatMap(car => {
      const model = transport.garage.model(car.model);
      const bags = Math.min(6, Math.floor(model.capacity / 50));
      if (bags < 4 || !this.leg(car, bags)) return [];
      return [{ car, bags, icon: model.icon, name: transport.garage.label(car) }];
    });
  }

  public get difficulty(): number {
    const raid = V.StreetLife.raid!;
    return 1050 - (raid.drilled ? 150 : 0) - Math.floor(this.raids.street.crew.score / 3) - (this.raids.past('files') === 'copy' ? 100 : 0);
  }

  public enter(quiet: boolean, warn: boolean): void {
    const raid = V.StreetLife.raid;
    if (V.passage !== yard || raid?.id !== 'bank' || raid.step !== 'plan' || !this.open) return;
    const wiki = this.raids.street.core.SugarCube.Wikifier;
    const known = this.known;
    if (raid.car && !this.cars.some(entry => entry.car.id === raid.car)) delete raid.car;
    if (quiet) {
      const { cost, payable } = this.packing;
      if (!payable) return;
      wiki.wikifyEval(`<<money -${cost} 'pub' \`{cashOnly:true}\`>>`);
    }
    if (known) {
      if (warn) wiki.wikifyEval('<<deadwood-reblooms-adrian-unease 2>><<stress -4>>');
      else wiki.wikifyEval("<<deadwood-reblooms-adrian-unease 6>><<npcincr 'Adrian' love -4>><<stress 6>>");
    }
    raid.wren = this.raids.wren;
    raid.route = quiet ? (known && warn ? 'warn' : 'loading') : 'front';
    raid.alarm = Math.max(0, Number(this.raids.past('van') === 'alarm') + Number(this.raids.past('files') === 'missing') - Number(!!raid.mickey)) + Number(known && warn) + (quiet ? 0 : 2);
    raid.step = 'lock';
    wiki.wikifyEval(quiet ? '<<pass 5>>' : '<<crimeUp 1000 "destruction">><<pass 1>>');
  }

  public unlock(method: 'maths' | 'tools' | 'force'): void {
    const raid = V.StreetLife.raid;
    if (raid?.id !== 'bank' || raid.step !== 'lock' || raid.stage) return;
    const success = method === 'maths' ? window.currentSkillValue('maths') >= this.difficulty : method === 'tools' && this.raids.check(this.difficulty);
    raid.step = 'load';
    if (!success) {
      raid.extra = true;
      raid.alarm! += 2;
    }
    const wiki = this.raids.street.core.SugarCube.Wikifier;
    if (method === 'maths') wiki.wikifyEval('<<mathsskill 3 "no_star">>');
    if (!success) wiki.wikifyEval('<<crimeUp 500 "destruction">>');
    wiki.wikifyEval(method === 'force' ? '<<pass 1>>' : '<<pass 5>>');
  }

  public get bag(): number {
    return (this.raids.terms.bank.price * 100) / 5;
  }

  public load(full: boolean): void {
    const raid = V.StreetLife.raid;
    if (raid?.id !== 'bank' || raid.step !== 'load' || raid.stage) return;
    const bags = full ? (this.cars.find(entry => entry.car.id === raid.car)?.bags ?? 4) : 4;
    raid.gross = bags * this.bag;
    raid.alarm! += bags - 4;
    raid.step = 'exit';
    this.raids.street.core.SugarCube.Wikifier.wikifyEval(`<<pass ${bags - 2}>><<crimeUp ${bags * 1000} 'thievery' 'deadwood-reblooms:bank'>>`);
  }

  public get pursuit(): boolean {
    const raid = V.StreetLife.raid!;
    const transport = this.raids.street.core.get('Transport');
    if (!transport || !raid.car) return raid.alarm! > 0;
    const car = transport.garage.get(raid.car, 'high');
    if (!car || car.condition < 65 || transport.state.driving < 500 || !this.leg(car, raid.gross! / this.bag)) return raid.alarm! > 0;
    return raid.alarm! > 1 + Number(this.raids.past('tools') !== 'crew') + Number(transport.nightDriver);
  }

  public leave(): void {
    const raid = V.StreetLife.raid;
    if (raid?.id !== 'bank' || raid.step !== 'escape' || raid.stage) return;
    const transport = this.raids.street.core.get('Transport');
    const car = raid.car && transport?.garage.get(raid.car, 'high');
    const trip = car && this.leg(car, raid.gross! / this.bag);
    if (!trip) {
      delete raid.car;
      raid.gross = Math.min(4 * this.bag, raid.gross!);
    }
    // 已甩掉保安，同伙接手金条。途中强制转场只中断玩家的行程，分成留在兰德里处。
    this.raids.secure(raid.rescued === false ? 'short' : 'crew', raid.gross! / 100);
    this.raids.street.core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Bank Heist');
    if (transport && car && trip) transport.travel.move(car, trip);
    else this.raids.street.core.SugarCube.Wikifier.wikifyEval('<<pass 5>>');
  }

  public debug(_id: Id, variant: string): string {
    const { core } = this.raids.street;
    const date = new DateTime(Time.year, 6, 12, 10);
    Debug.date(date.addDays((9 - date.weekDay) % 7));
    core.SugarCube.Wikifier.wikifyEval("<<initnpc 'Adrian'>>");
    Object.assign(C.npc.Adrian, { state: 'active', love: 30, rage: 0 });
    V.bus = 'high';
    V.location = 'financial_centre';
    V.money = 2000000;
    V.maths = 1000;
    const transport = core.get('Transport');
    const raid = V.StreetLife.raid!;
    if (transport) {
      V.Transport.school.motor_vehicle.licensed = true;
      V.Transport.driving = 750;
      const car = transport.garage.add('pickup', 'high');
      if (variant) raid.car = car.id;
    }
    if (!variant) return centre;
    Object.assign(raid, { route: 'front', wren: this.raids.wren, alarm: 4, gross: this.bag * (raid.car ? 6 : 4) });
    if (variant === 'alarm') {
      raid.step = 'exit';
      return 'Deadwood Reblooms Street Bank Exit';
    }
    raid.step = 'escape';
    raid.rescued = true;
    return 'Deadwood Reblooms Street Bank Escape';
  }
}
