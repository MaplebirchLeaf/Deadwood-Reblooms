import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/Transport.yaml';
import feats from '@/assets/Transport/achievements.json';
import Payment from './Finance/Banking/Payment';
import Garage, { type Vehicle } from './Transport/Garage';
import Routes from './Transport/Routes';
import School, { type SchoolState } from './Transport/School';
import Travel from './Transport/Travel';
import Passengers from './Transport/Passengers';
import Drive, { type Excursion } from './Transport/Drive';
import Rides from './Transport/Rides';
import Roadside, { type Check, type Stop } from './Transport/Roadside';
import Sea, { type Fleet } from './Transport/Sea';
import Cab from './Transport/Cab';
import Taxi, { type TaxiState } from './Transport/Taxi';
import Debug from './Transport/Debug';

export interface TransportState {
  vehicles: Vehicle[];
  next_id: number;
  serials: Record<string, number>;
  boats: Fleet;
  driving: number;
  trip: Stop | Check | Excursion | null;
  event_day: number;
  school: SchoolState;
  taxi: TaxiState;
}

export default class Transport implements Module {
  public readonly passengers = new Passengers();
  public readonly drive = new Drive(this);
  public readonly rides = new Rides(this);
  public readonly garage = new Garage(this);
  public readonly routes = new Routes();
  public readonly school = new School(this);
  public readonly roadside = new Roadside(this);
  public readonly travel = new Travel(this);
  public readonly cab = new Cab(this);
  public readonly taxi = new Taxi(this);
  public readonly sea = new Sea(this);
  public readonly debug = new Debug(this);
  public readonly defaults: TransportState;

  public constructor(public readonly core: typeof maplebirch) {
    this.defaults = core.yaml.load(yaml) as TransportState;
  }

  public preInit(): void {
    for (const { id, ...config } of feats) this.core.tool.patch.feats.add(id, config);
    this.core.on(':variable', () => {
      this.core.utils.fill(V, { Transport: this.defaults });
    });
    this.debug.register();
  }

  public get state(): TransportState {
    return V.Transport;
  }

  public get nightDriver(): boolean {
    return !!this.core.get('StreetLife') && this.state?.driving >= 600 && V.StreetLife?.races.handicap_wins > 0;
  }

  public get free(): boolean {
    return !V.replayScene && !V.statFreeze && !V.frozenValues && !V.eventforced && !V.combat && !V.possessed && !V.nextPassage && !V.nextPassageCheck && !window.pcAreArmsBound('both');
  }

  public get ready(): boolean {
    return V.exposed <= 0 && this.free;
  }

  public price(amount: number): number {
    return Payment.price(amount, 'transport');
  }

  public canPay(amount: number): boolean {
    return this.core.get('Finance')?.payment.canPay(amount, 'transport') ?? V.money >= this.price(amount);
  }

  public pay(amount: number): boolean {
    if (!this.canPay(amount)) return false;
    this.core.SugarCube.Wikifier.wikifyEval(`<<money -${amount} 'transport'>>`);
    return true;
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Transport: Transport;
  }
}
