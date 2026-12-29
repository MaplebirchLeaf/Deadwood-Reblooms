import yaml from '@/assets/Transport/vehicles.yaml';
import type Transport from '../Transport';

export type Terrain = 'road' | 'park' | 'forest_trail' | 'moor_track';

type Service = 'recover' | 'repair' | 'fuel';

export interface VehicleModel {
  id: string;
  name: [string, string];
  kind: 'bicycle' | 'motorcycle' | 'motor_vehicle';
  icon: string;
  point: 'high' | 'harvest';
  minutes: number;
  learner: boolean;
  price: number;
  capacity: number;
  seats?: number;
  travel_ratio: number;
  wear_per_hour: number;
  trail_wear?: number;
  fuel_use: number;
  tank: number;
  terrain: Terrain[];
}

export interface Vehicle {
  id: number;
  serial: number;
  model: string;
  point: string;
  condition: number;
  fuel: number;
  garage?: string | null;
  stolen?: boolean;
  arrears?: number;
}

export default class Garage {
  public readonly models: VehicleModel[] = (maplebirch.yaml.load(yaml) as VehicleModel[]).map(model => ({
    ...model,
    point: model.kind === 'bicycle' ? 'high' : 'harvest',
    minutes: model.kind === 'bicycle' ? 5 : 15,
    learner: model.learner ?? false,
    icon: `transport/${model.id.replaceAll('_', '-')}.png`
  }));

  public constructor(private readonly transport: Transport) {}

  public model(id: string): VehicleModel {
    return this.models.find(model => model.id === id)!;
  }

  public get(id: number, point?: string): Vehicle | undefined {
    const vehicle = this.transport.state.vehicles.find(item => item.id === id);
    if (vehicle && (!point || this.parked(vehicle, point))) return vehicle;
  }

  private parked(vehicle: Vehicle, point: string): boolean {
    return vehicle.point === point && !vehicle.garage && !vehicle.stolen;
  }

  public at(point: string): Vehicle[] {
    return this.transport.state.vehicles.filter(vehicle => this.parked(vehicle, point));
  }

  public fleet(bicycle: boolean): Vehicle[] {
    return this.transport.state.vehicles.filter(vehicle => (this.model(vehicle.model).kind === 'bicycle') === bicycle);
  }

  // 暂停委托模块时车上的货仍然占位，不能重复装货或卖车。
  public loaded(id: number): boolean {
    return V.Countryside?.orchard.farm_contract?.freight?.vehicle === id || V.StreetLife?.freight?.vehicle === id;
  }

  public cargo(id: number) {
    const { core } = this.transport;
    const order = core.get('Countryside')?.orchard.state.farm_contract;
    if (order?.freight?.vehicle === id) return { ...order, point: 'mer', destination: ['Docks', '码头'] };
    const route = core.get('StreetLife')?.freight.route;
    if (route && V.StreetLife.freight?.vehicle === id) return { ...route, freight: V.StreetLife.freight, status: 'pending' };
  }

  public label(vehicle: Vehicle): string {
    const model = this.model(vehicle.model);
    const name = lanSwitch(model.name[0], model.name[1]);
    return vehicle.serial && this.transport.state.serials[vehicle.model] > 1 ? `${name} - ${vehicle.serial}` : name;
  }

  public add(modelId: string, point: string): Vehicle {
    const { state } = this.transport;
    const model = this.model(modelId);
    const serial = (state.serials[modelId] ?? 0) + 1;
    state.serials[modelId] = serial;
    const vehicle = { id: state.next_id++, serial, model: model.id, point, condition: 100, fuel: model.tank };
    // 买入时排在同款车后面，车行、停车点和日志共用这个顺序。
    const last = state.vehicles.map(item => item.model).lastIndexOf(modelId);
    if (last < 0) state.vehicles.push(vehicle);
    else state.vehicles.splice(last + 1, 0, vehicle);
    return vehicle;
  }

  public open(shop: 'bicycle' | 'motors', minutes = 0): boolean {
    if (shop === 'bicycle') return Time.dayState !== 'night' && (!minutes || new DateTime(Time.date.timeStamp + minutes * 60).dayState !== 'night');
    return Time.hour >= 8 && Time.hour * 60 + Time.minute + minutes < 18 * 60;
  }

  private workshop(model: VehicleModel, minutes = 0): boolean {
    const bicycle = model.kind === 'bicycle';
    return (
      this.transport.ready &&
      this.transport.core.passage.title === 'Deadwood Reblooms Transport Service' &&
      V.location === (bicycle ? 'shopping_centre' : 'deadwood_transport_motors') &&
      this.open(bicycle ? 'bicycle' : 'motors', Math.max(0, minutes - 1))
    );
  }

  public offer(model: VehicleModel): boolean {
    const bicycle = model.kind === 'bicycle';
    return (
      this.transport.ready &&
      (bicycle || V.id > 0) &&
      this.transport.core.passage.title === (bicycle ? 'Deadwood Reblooms Transport Bicycle' : 'Deadwood Reblooms Transport Motors') &&
      this.open(bicycle ? 'bicycle' : 'motors', model.minutes - 1)
    );
  }

  public buy(modelId: string, next: number): boolean {
    const model = this.model(modelId);
    if (next !== this.transport.state.next_id || !this.offer(model) || !this.transport.pay(model.price)) return false;
    this.add(model.id, model.point);
    return true;
  }

  public minutes(vehicle: Vehicle, action: Service): number {
    if (action === 'recover') return vehicle.stolen ? 180 : 60;
    if (action === 'repair') return Math.ceil((100 - vehicle.condition) / 10) * 5 + 10;
    return 5;
  }

  public quote(vehicle: Vehicle, action: Service): number {
    const model = this.model(vehicle.model);
    if (!this.workshop(model, this.minutes(vehicle, action))) return 0;
    const local = this.parked(vehicle, model.point);
    if (action === 'recover') {
      if (local) return 0;
      const distance = this.transport.routes.distance(model.point, vehicle.point);
      if (distance === null) return 0;
      const base = model.kind === 'bicycle' ? 1500 : model.kind === 'motorcycle' ? 3500 : 10000;
      return base + distance * 50 + (vehicle.stolen ? 5000 : 0);
    }
    if (!local) return 0;
    if (action === 'repair') {
      // 车况保留三位小数，先按千分点计算，避免浮点误差多收一便士。
      const wear = Math.round((100 - vehicle.condition) * 1000);
      return Math.ceil((wear * model.price * 0.0008) / 1000) + (vehicle.arrears ?? 0);
    }
    return Math.ceil((Math.round((model.tank - vehicle.fuel) * 100) * 170) / 100);
  }

  public service(id: number, action: Service): boolean {
    const vehicle = this.get(id);
    if (!vehicle) return false;
    const cost = this.quote(vehicle, action);
    if (cost <= 0 || !this.transport.pay(cost)) return false;
    const model = this.model(vehicle.model);
    if (action === 'recover') {
      if (vehicle.stolen) vehicle.condition = Math.max(0, Math.round((vehicle.condition - 8) * 1000) / 1000);
      vehicle.point = model.point;
      delete vehicle.stolen;
      delete vehicle.garage;
    } else if (action === 'repair') {
      vehicle.condition = 100;
      delete vehicle.arrears;
    } else vehicle.fuel = model.tank;
    return true;
  }

  public value(vehicle: Vehicle): number {
    const model = this.model(vehicle.model);
    if (this.loaded(vehicle.id) || vehicle.arrears || !this.parked(vehicle, model.point) || !this.workshop(model)) return 0;
    return Math.floor((model.price * vehicle.condition) / 200);
  }

  public sell(id: number): boolean {
    const vehicle = this.get(id);
    if (!vehicle) return false;
    const value = this.value(vehicle);
    if (!value) return false;
    const { state } = this.transport;
    state.vehicles = state.vehicles.filter(item => item.id !== id);
    this.transport.core.SugarCube.Wikifier.wikifyEval(`<<money ${value}>>`);
    return true;
  }
}
