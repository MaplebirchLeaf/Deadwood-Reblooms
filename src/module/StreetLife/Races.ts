import yaml from '@/assets/StreetLife/races.yaml';
import type StreetLife from '../StreetLife';
import type { Vehicle } from '../Transport/Garage';
import Routes from '../Transport/Routes';
import Debug from '../DeadwoodReblooms/Debug';

type Text = [string, string];
type Group = 'novice' | 'open';
type Entry = Group | 'watch';
type Race = {
  group: Group;
  vehicle: number;
  step: number;
  scores: number[];
  incident?: 'slide' | 'crash' | 'stop';
  seen?: boolean;
};

export interface RaceRecord {
  night: number;
  entries: Entry[];
  run: Race | null;
  completed: number;
  wins: number;
  handicap_wins: number;
  fees: number;
  earned: number;
}

const start = 'farmroad1';
const meet = 'Deadwood Reblooms Street Races';
const track = 'Deadwood Reblooms Street Race';
const { groups, drivers, legs } = maplebirch.yaml.load(yaml) as {
  groups: Record<Group, { name: Text; fee: number; prizes: number[]; driving: number; crime: number }>;
  drivers: { name: Text; win: Text; lead: number; pace: number; spread: number }[];
  legs: { to: string; location: string; bend?: boolean; patrol?: boolean; scene: Text; steady: Text; push: Text }[];
};

const course = legs.map(({ to }, i) => Routes.road(i ? legs[i - 1].to : start, to));

export default class Races {
  public readonly groups = groups;
  public readonly legs = legs;

  public constructor(private readonly street: StreetLife) {}

  public get open(): boolean {
    return Time.betweenHours(20, 3) && !Weather.isSnow && !!this.street.core.get('Transport') && this.street.available;
  }

  // 午夜仍是同一场车会。离开后重选另一辆车也不能再报同组。
  private get night(): number {
    return Math.floor((Time.date.timeStamp - 4 * TimeConstants.secondsPerHour) / TimeConstants.secondsPerDay);
  }

  public get entries(): Entry[] {
    const { night, entries } = V.StreetLife.races;
    return night === this.night ? entries : [];
  }

  private enter(id: Entry): void {
    const log = V.StreetLife.races;
    log.entries = [...this.entries, id];
    log.night = this.night;
  }

  public watch(): void {
    if (V.passage !== meet || !this.open || this.entries.includes('watch')) return;
    this.enter('watch');
    this.street.core.SugarCube.Wikifier.wikifyEval('<<pass 10>>');
  }

  public blocked(car: Vehicle) {
    const { state, garage, travel } = this.street.core.get('Transport')!;
    if (state.trip || garage.loaded(car.id)) return 'loaded';
    if (this.street.weapons.armed) return 'armed';
    if (Weather.isSnow) return 'snow';
    if (window.pcAreArmsBound('any')) return 'arms';
    if (V.drunk > 0) return 'drunk';
    if (!this.street.available) return 'unfit';
    return travel.blocked(car);
  }

  private entry(car: Vehicle) {
    const { garage, travel } = this.street.core.get('Transport')!;
    const model = garage.model(car.model);
    if (model.kind !== 'motor_vehicle') return;
    // 按实际赛段逐段取整，报名时显示的是全程稳驾所需的油量。
    const estimate = travel.estimate(model);
    const fuel = course.reduce((sum, leg) => sum + Math.round(estimate(leg).fuel * 100), 0) / 100;
    const reason = this.blocked(car) ?? (car.condition < 45 ? 'condition' : car.fuel < fuel ? 'fuel' : null);
    return { car, model, fuel, reason };
  }

  public get grid() {
    const { garage } = this.street.core.get('Transport')!;
    return garage.at(start).flatMap(car => this.entry(car) ?? []);
  }

  public begin(id: number, group: Group): boolean {
    if (V.passage !== meet || !this.open || this.street.busy || this.entries.includes(group)) return false;
    const { fee, driving } = groups[group];
    const price = this.street.price(fee, 'town');
    const car = this.street.core.get('Transport')!.garage.get(id, start);
    const entry = car && this.entry(car);
    if (!entry || entry.reason || V.money < price || V.Transport.driving < driving) return false;
    this.enter(group);
    const log = V.StreetLife.races;
    log.fees += price;
    log.run = { vehicle: id, group, step: 0, scores: [log.entries.includes('watch') ? 3 : 0, ...drivers.map(driver => (group === 'open' ? driver.lead : 0))] };
    this.street.core.SugarCube.Wikifier.wikifyEval(`<<money -${fee} 'town' \`{cashOnly:true}\`>><<pass 2>>`);
    return true;
  }

  // 同时冲线时，按起跑顺序计名次。
  public get standings() {
    const run = V.StreetLife.races.run!;
    const order = run.scores.map((score, i) => ({ score, i, name: i ? lanSwitch(...drivers[i - 1].name) : lanSwitch('You', '你') }));
    order.sort((a, b) => b.score - a.score || (a.i || order.length) - (b.i || order.length));
    const place = order.findIndex(item => !item.i);
    return { order, winner: drivers[order[0].i - 1], place, prize: groups[run.group].prizes[place] ?? 0 };
  }

  public get stage() {
    const { garage, travel } = this.street.core.get('Transport')!;
    const { vehicle, step, group, incident } = V.StreetLife.races.run!;
    const point = step ? legs[step - 1].to : start;
    const car = garage.get(vehicle, point);
    if (!car || !legs[step] || incident === 'crash' || incident === 'stop' || this.blocked(car)) return;
    const model = garage.model(car.model);
    const section = legs[step];
    const base = travel.estimate(model)(course[step]);
    const patrol = section.patrol && (group === 'open' || this.street.wanted || !V.Transport.school.motor_vehicle.licensed);
    const wet = Weather.precipitation === 'rain';
    const options = [false, true].map(push => ({
      label: push ? section.push : section.steady,
      push,
      minutes: Math.max(1, base.minutes - (push ? 2 : 1)),
      fuel: push ? Math.ceil((Math.round(base.fuel * 100) * 7) / 5) / 100 : base.fuel,
      wear: base.wear + (push ? 0.065 : 0.02),
      id: section.to
    }));
    return { section, car, model, patrol, wet, options };
  }

  public advance(step: number, push: boolean): void {
    const log = V.StreetLife.races;
    const run = log.run;
    if (!run || run.step !== step || V.passage !== track) return;
    const stage = this.stage;
    if (!stage) return;
    const { car, model, section, patrol, wet, options } = stage;
    const leg = options[Number(push)];
    if (car.fuel < leg.fuel) return;
    const { core } = this.street;
    const transport = core.get('Transport')!;
    // 夜路熟手每段多 1 点速度，打滑概率降低 1 个百分点。
    const skill = transport.state.driving / 100 + Number(transport.nightDriver);
    const random = core.get('DeadwoodReblooms')!.rand(`race:${log.night}:${run.group}:${step}`);
    const risk = (push ? (section.bend ? 30 : 12) : 2) + (wet ? 9 : 0) + Math.max(0, 75 - car.condition) / 3 - skill;
    const slip = random.int(1, 100) <= risk;
    const crash = slip && push && random.int(1, 100) <= 10;
    const pace = 40 + Math.round(skill + (0.14 - model.travel_ratio) * 100 - (100 - car.condition) / 8);
    const bonus = push ? (section.bend ? 4 : 7) : section.bend ? 3 : 0;

    if (slip) leg.wear += crash ? 6 : 0.25;
    // 先锁定赛段。车辆移动、耗油、车况、驾驶经验与原版强制转场交给交通统一处理。
    run.step++;
    if (!transport.travel.move(car, leg)) {
      run.step--;
      run.incident = 'stop';
      run.seen = false;
      return;
    }
    V.location = section.location;
    V.bus = car.point === 'farmland' ? 'farm' : car.point;
    run.seen = patrol && push;
    if (run.seen) core.SugarCube.Wikifier.wikifyEval(`<<crimeUp ${groups[run.group].crime} 'obstruction'>>`);
    run.incident = crash ? 'crash' : slip ? 'slide' : undefined;
    if (crash) return;
    run.scores[0] += pace + bonus + random.int(-4, 4) - (slip ? 16 : 0);
    drivers.forEach(({ pace, spread }, i) => {
      run.scores[i + 1] += pace + random.int(-spread, spread) + (run.group === 'open' ? 3 : 0);
    });
    if (run.step !== legs.length) return;
    const { place, prize } = this.standings;
    log.completed++;
    if (!place) {
      log.wins++;
      if (run.group === 'open') {
        log.handicap_wins++;
        core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Handicap Winner');
      }
    }
    this.street.reputation += drivers.length - place;
    log.earned += prize;
    if (prize) core.SugarCube.Wikifier.wikifyEval(`<<money ${prize} 'town'>>`);
  }

  public prepare(): string {
    const { garage, defaults } = this.street.core.get('Transport')!;
    Debug.date(new DateTime(Time.year, 6, 12, 23, 55));
    if (V.worn.feet.type.includes('shackle')) V.worn.feet = clone(setup.clothes.feet[0]);
    V.phase = 0;
    V.eventskip = 1;
    V.Transport = clone(defaults);
    V.Transport.school.motor_vehicle.licensed = true;
    V.Transport.driving = 600;
    garage.add('saloon', start);
    garage.add('saloon', start).condition = 76;
    V.money = 25000;
    return 'Farm Road 1';
  }
}
