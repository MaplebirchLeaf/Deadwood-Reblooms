import yaml from '@/assets/StreetLife/raids.yaml';
import type StreetLife from '../StreetLife';
import Tables from './Raids/Tables';
import Trail from './Raids/Trail';
import Vault from './Raids/Vault';

export type Id = 'box' | 'casino' | 'files' | 'van' | 'tools' | 'bank';

export interface Raid {
  id: Id;
  step: string;
  route?: string;
  result?: string;
  gross?: number;
  alarm?: number;
  extra?: boolean;
  wren?: boolean;
  car?: number;
  rescued?: boolean;
  drilled?: boolean;
  mickey?: boolean;
  stage?: 'chase' | 'fight';
  after?: string;
  ally?: boolean;
}

const terms = maplebirch.yaml.load(yaml) as Record<
  Id,
  {
    name: [string, string];
    icon: string;
    price: number;
    rescue?: number;
    rushed?: number;
    full?: number;
    relief?: number;
    discount?: number;
    standing?: number;
    broker: number;
    wren?: number;
    rep: number;
  }
> &
  Record<'casino' | 'bank', { crime: number; heat: number; fee: number; quiet: number }> & { bank: { extra: { crime: number; heat: number } } };
const order = Object.keys(terms) as Id[];
const table = 'Deadwood Reblooms Street Back Room';

export default class Raids {
  public readonly tables = new Tables(this);
  public readonly trail = new Trail(this);
  public readonly vault = new Vault(this);
  public readonly terms = terms;

  public constructor(public readonly street: StreetLife) {}

  public past(id: Id): string | undefined {
    const { npc } = this.street.core;
    const result = npc.memory('Landry').recall(`deadwood-reblooms:${id}`)?.data as string | undefined;
    if (id === 'box' && result === 'delivered') return npc.memory('Wren').recall('deadwood-reblooms:red-box')?.data === 'wren' ? 'wren' : 'landry';
    if (result === 'empty') return id === 'box' ? 'marlow' : 'warned';
    return result;
  }

  public get cooling(): boolean {
    const last = this.street.core.npc.memory('Landry').recall('deadwood-reblooms:botched');
    return !!last && Time.date.timeStamp - last.at < TimeConstants.secondsPerDay;
  }

  public get next(): Id | undefined {
    const { street } = this;
    if (V.StreetLife.stage !== 'done' || street.busy || !street.landry || !street.crew.ready) return;
    const landry = street.core.npc.memory('Landry');
    if (!landry.has('deadwood-reblooms:bell') || this.cooling) return;
    return order.find(id => !landry.has(`deadwood-reblooms:${id}`));
  }

  public get until(): number {
    const landry = this.street.core.npc.memory('Landry');
    for (const id of ['bank', 'casino'] as const) {
      const raid = landry.recall(`deadwood-reblooms:${id}`);
      if (raid && raid.data !== 'empty') return raid.at + terms[id].quiet * TimeConstants.secondsPerDay;
    }
    return 0;
  }

  public report(id: 'casino' | 'bank', extra = 0): void {
    const { core } = this.street;
    const crime = terms[id].crime + extra * terms.bank.extra.crime;
    core.SugarCube.Wikifier.wikifyEval(`<<crimeUp ${crime} 'thievery' 'deadwood-reblooms:${id}'>>`);
    core.get('Finance')?.underworld.changeHeat(terms[id].heat + extra * terms.bank.extra.heat);
  }

  public get demand(): number {
    if (!C.crime.thievery) return 0;
    const reports = this.street.inquiry.reports;
    if (reports['deadwood-reblooms:bank']) return terms.bank.fee;
    return reports['deadwood-reblooms:casino'] ? terms.casino.fee : 0;
  }

  public enabled(id: Id): boolean {
    return !['box', 'casino', 'bank'].includes(id) || !!this.street.core.get('Finance');
  }

  public open(id: Id): boolean {
    return this.enabled(id) && Time.date.timeStamp >= this.until && (id !== 'files' || this.street.mickey);
  }

  public get wren(): boolean {
    return Memories.Wren.has('metPcAtSmugglerPub') && C.npc.Wren.state === 'active' && !V.wren.heist.tonight && !['abandoned', 'warned'].includes(this.past('casino') ?? '');
  }

  public car(point: string, capacity = 1) {
    const transport = this.street.core.get('Transport');
    if (!transport?.ready) return;
    const { garage, travel } = transport;
    return garage.at(point).find(car => {
      const model = garage.model(car.model);
      return model.kind === 'motor_vehicle' && model.capacity >= capacity && car.fuel > 0 && !garage.loaded(car.id) && !travel.blocked(car);
    });
  }

  public check(difficulty: number): boolean {
    const wiki = this.street.core.SugarCube.Wikifier;
    V.skulduggerydifficulty = difficulty;
    wiki.wikifyEval('<<skulduggerycheck "silent">>');
    if (V.skulduggerysuccess !== 1) return false;
    wiki.wikifyEval('<<skulduggeryuse>>');
    return true;
  }

  public begin(id: Id): void {
    if (V.passage !== table || this.next !== id || !this.open(id) || !this.street.available) return;
    V.StreetLife.raid = { id, step: 'plan' };
    if (id === 'tools') V.StreetLife.raid.route = this.trail.owner;
  }

  public cancel(outcome?: 'drop' | 'lost'): void {
    const raid = V.StreetLife.raid;
    if (!raid || raid.step === 'ready' || V.combat) return;
    if (outcome || raid.step !== 'plan') this.street.core.npc.memory('Landry').record('deadwood-reblooms:botched', raid.id);
    if (outcome) this.street.reputation -= outcome === 'drop' ? 1 : 2;
    if (raid.id === 'box' && outcome === 'lost') this.tables.boxTheft();
    V.StreetLife.raid = null;
  }

  public secure(result: string, gross?: number): void {
    const raid = V.StreetLife.raid;
    if (!raid || raid.stage || raid.step === 'ready') return;
    raid.step = 'ready';
    raid.gross = gross ?? terms[raid.id].price;
    raid.result = result;
  }

  public rates(id: Id, partner: boolean) {
    const term = terms[id];
    const discount = term.standing && this.street.reputation >= term.standing && !this.street.inquiry.poster ? term.discount! : 0;
    return { broker: term.broker - discount, wren: partner ? (term.wren ?? 0) : 0, relief: partner ? 0 : (term.relief ?? 0) };
  }

  public get sale() {
    const raid = V.StreetLife.raid;
    if (raid?.step !== 'ready') return;
    const { broker, wren, relief } = this.rates(raid.id, !!raid.wren);
    const gross = raid.gross!;
    const share = (rate: number) => Math.round((gross * rate) / 100);
    const landry = share(broker);
    const partner = share(wren);
    const hired = share(relief);
    const envelopes = gross - landry - hired;
    const net = envelopes - partner - share(this.street.crew.cut);
    return { gross, landry, partner, hired, envelopes, net };
  }

  public split(betray = false): void {
    const { street } = this;
    const raid = V.StreetLife.raid;
    const sale = this.sale;
    if (V.passage !== table || !street.landry || !street.available || !raid || !sale || (betray && raid.id !== 'bank')) return;
    const { id, result } = raid;
    const { npc, SugarCube } = street.core;
    // 兰德里只知道有没有收到东西。把通行证给伦恩看过，只有伦恩记得。
    const outcome = betray ? 'betrayed' : !sale.gross ? 'empty' : id === 'box' ? 'delivered' : result;
    if (!npc.memory('Landry').record(`deadwood-reblooms:${id}`, outcome, 'paid')) return;
    V.StreetLife.raid = null;
    if (id === 'tools' && raid.rescued) {
      const porter = street.crew.members.find(mate => mate.role === 'carrier')!;
      npc.memory('per:' + porter.key).add('deadwood-reblooms:shed');
    }
    if (id === 'bank') {
      for (const mate of street.crew.members) {
        if (mate.role) npc.memory('per:' + mate.key).record('deadwood-reblooms:bank', outcome, mate.role);
      }
      if (sale.partner) npc.memory('Wren').record('deadwood-reblooms:bank', outcome);
    }
    if (betray) {
      SugarCube.Wikifier.wikifyEval('<<crimeUp 1500 "thievery">>');
      street.reputation -= 30;
      C.npc.Landry.love = Math.max(0, C.npc.Landry.love - 10);
      if (sale.partner) C.npc.Wren.trust = Math.max(-100, C.npc.Wren.trust - 25);
    } else if (!sale.gross) {
      street.reputation -= id === 'box' ? 1 : 6;
      C.npc.Landry.love = Math.max(0, C.npc.Landry.love - (id === 'box' ? 1 : 5));
    } else {
      if (result !== 'short') street.crew.grow();
      street.reputation += result === 'abandoned' || result === 'short' ? -5 : terms[id].rep;
    }
    if (sale.gross) SugarCube.Wikifier.wikifyEval(`<<money ${betray ? sale.envelopes : sale.net} '${id === 'files' ? 'pub' : 'pubStolenGoods'}'>>`);
    if (id === 'tools' && sale.gross) street.core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Warehouse Side');
    if (sale.gross && !betray && result !== 'abandoned' && result !== 'short') street.checkBothSides();
    if (id === 'bank' && sale.gross) V.StreetLife.retirement = { since: Time.date.timeStamp, crimes: window.crimeSumCountHistory() };
  }
}
