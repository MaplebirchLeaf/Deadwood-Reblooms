import Payment from '../Finance/Banking/Payment';
import Catalog, { type Vehicle, type VehicleModel } from './Catalog';
import type { default as Transport, TransportState } from '../Transport';

export default class Shop {
  public static centreOpen(minutes = 0): boolean {
    return Time.dayState !== 'night' && new DateTime(Time.date.timeStamp + minutes * 60).dayState !== 'night';
  }

  public constructor(private readonly transport: Transport) {}

  private get state(): TransportState {
    return this.transport.state;
  }

  public get point(): string {
    return this.state.shop === 'bicycle' ? 'high' : this.state.shop === 'school' ? 'elk' : 'harvest';
  }

  public get passage(): string {
    switch (this.state.shop) {
      case 'motors':
        return 'Deadwood Reblooms Transport Motors';
      case 'garage':
        return 'Deadwood Reblooms Transport Service';
      case 'petrol':
        return 'Deadwood Reblooms Transport Petrol';
      case 'school':
        return 'Deadwood Reblooms Transport School';
      default:
        return 'Deadwood Reblooms Transport Dealer';
    }
  }

  public opens(outlet: TransportState['shop'], travel = 0): boolean {
    if (outlet === 'petrol') return true;
    if (outlet === 'bicycle') return Shop.centreOpen(travel);
    const minutes = Time.hour * 60 + Time.minute + travel;
    if (outlet === 'school') return Time.weekDay !== 1 && minutes >= 9 * 60 && minutes < 17 * 60;
    return minutes >= 8 * 60 && minutes < 18 * 60;
  }

  public get open(): boolean {
    return (
      this.state.shop !== null &&
      this.transport.point === this.point &&
      !this.transport.atGarage &&
      [
        'Deadwood Reblooms Transport Motors',
        'Deadwood Reblooms Transport Dealer',
        'Deadwood Reblooms Transport Buy',
        'Deadwood Reblooms Transport Service',
        'Deadwood Reblooms Transport Sell',
        'Deadwood Reblooms Transport Petrol'
      ].includes(this.transport.core.passage.title) &&
      this.opens(this.state.shop)
    );
  }

  public get dealerOpen(): boolean {
    return ['bicycle', 'motorcycle', 'car'].includes(this.state.shop ?? '') && this.open;
  }

  public get models(): readonly VehicleModel[] {
    return Catalog.models.filter(model => model.outlet === this.state.shop && (!this.transport.external_bicycle || model.kind !== 'bicycle'));
  }

  public get vehicles(): Vehicle[] {
    return this.state.vehicles.filter(vehicle => {
      const model = Catalog.model(vehicle.model);
      if (!model) return false;
      if (this.state.shop === 'garage') return true;
      if (this.state.shop === 'petrol') return model.tank > 0 && vehicle.point === this.point && vehicle.garage === null;
      return model.outlet === this.state.shop;
    });
  }

  public get vehicleHere(): boolean {
    const { vehicle } = this.transport;
    return !!vehicle && !vehicle.stolen && this.vehicles.includes(vehicle) && vehicle.point === this.point && vehicle.garage === null;
  }

  public get vehicleBusy(): boolean {
    const id = this.transport.vehicle?.id;
    return id !== undefined && this.transport.vehicleInUse(id);
  }

  public get offer(): VehicleModel | null {
    return this.models.find(model => model.id === this.state.offer) ?? null;
  }

  public price(model: VehicleModel): number {
    const price = Payment.price(model.price, 'transport');
    // 只使用 DoLX 自带资金时，money 会在通胀价超出余额的情况下按原价扣款。
    return !this.transport.core.get('Finance') && (setup.hbsc?.paymentBalance('transport') ?? V.money) < price ? model.price : price;
  }

  public buy(): boolean {
    const { transport } = this;
    const model = this.offer;
    if (
      transport.core.passage.title !== 'Deadwood Reblooms Transport Buy' ||
      !transport.ready ||
      !this.dealerOpen ||
      !model ||
      this.state.vehicles.some(vehicle => vehicle.model === model.id) ||
      (model.kind !== 'bicycle' && V.id <= 0) ||
      !transport.canPay(model.price)
    )
      return false;
    this.state.offer = null;
    transport.core.SugarCube.Wikifier.wikifyEval(`<<money -${model.price} 'transport'>>`);
    const id = this.state.next_id++;
    this.state.vehicles.push({ id, model: model.id, point: this.point, garage: null, condition: 100, fuel: model.tank, upkeep_day: Math.floor(Time.days), arrears: 0 });
    this.state.selected = id;
    this.state.notice = 'bought';
    transport.core.SugarCube.Wikifier.wikifyEval(`<<pass ${model.kind === 'bicycle' ? 5 : 15}>>`);
    return true;
  }

  public get repairQuote(): { gross: number; cover: number; cost: number } {
    const { vehicle, model } = this.transport;
    if (!vehicle || !model) return { gross: 0, cover: 0, cost: 0 };
    const gross = Math.ceil((100 - vehicle.condition) * model.price * 0.0008);
    const cover = model.kind === 'bicycle' ? 0 : (this.transport.core.get('Finance')?.insurance.motor.repairCover(vehicle, gross) ?? 0);
    return { gross, cover, cost: gross - cover };
  }

  public get repairMinutes(): number {
    const { vehicle } = this.transport;
    return vehicle ? Math.max(10, Math.ceil((100 - vehicle.condition) / 10) * 5 + 10) : 0;
  }

  public get recoveryMinutes(): number {
    return this.transport.vehicle?.stolen ? 180 : 60;
  }

  public get fuelCost(): number {
    const { vehicle, model } = this.transport;
    return vehicle && model ? Math.ceil((model.tank - vehicle.fuel) * this.transport.fuel.terms.price_per_litre) : 0;
  }

  public get recoveryCost(): number {
    const { vehicle, model } = this.transport;
    if (!vehicle || !model || (!vehicle.stolen && vehicle.point === this.point && vehicle.garage === null)) return 0;
    const [area, depth] = vehicle.point.split(':');
    const distance = Catalog.distance(this.point, vehicle.point) ?? (area === 'forest' ? 30 + Number(depth) * 2 : 165 + Number(depth) * 2);
    return (model.kind === 'bicycle' ? 1500 : model.kind === 'motorcycle' ? 3500 : 10000) + distance * 50 + (vehicle.stolen ? 5000 : 0);
  }

  public service(action: 'repair' | 'fuel' | 'sell' | 'recover'): boolean {
    const { transport } = this;
    if (!transport.ready || !this.open) return false;
    const passage = transport.core.passage.title;
    const vehicle = transport.vehicle;
    const model = transport.model;
    if (!vehicle || !model || !this.vehicles.includes(vehicle)) return false;
    if (action === 'repair' || action === 'recover') {
      if (passage !== 'Deadwood Reblooms Transport Service' || !['bicycle', 'garage'].includes(this.state.shop!)) return false;
    } else if (action === 'fuel') {
      if (passage !== 'Deadwood Reblooms Transport Petrol' || this.state.shop !== 'petrol' || model.tank <= 0) return false;
    } else if (passage !== 'Deadwood Reblooms Transport Sell' || !['bicycle', 'motorcycle', 'car'].includes(this.state.shop!) || model.outlet !== this.state.shop) return false;
    if (action === 'recover') {
      const cost = this.recoveryCost;
      const minutes = this.recoveryMinutes;
      if (!cost || !transport.canPay(cost)) return false;
      transport.core.SugarCube.Wikifier.wikifyEval(`<<money -${cost} 'transport'>>`);
      this.state.notice = vehicle.stolen ? 'retrieved' : 'recovered';
      if (vehicle.stolen) vehicle.condition = Math.max(0, vehicle.condition - 8);
      delete vehicle.stolen;
      vehicle.point = this.point;
      vehicle.garage = null;
      transport.core.SugarCube.Wikifier.wikifyEval(`<<pass ${minutes}>>`);
      return true;
    }
    if (!this.vehicleHere) return false;
    if ((action === 'repair' || action === 'sell') && this.vehicleBusy) return false;
    if (action === 'sell') {
      if ((vehicle.arrears ?? 0) > 0) return false;
      transport.core.SugarCube.Wikifier.wikifyEval(`<<money ${Math.floor((model.price * vehicle.condition) / 200)}>>`);
      transport.core.get('Finance')?.insurance.motor.close(vehicle);
      this.state.vehicles = this.state.vehicles.filter(item => item.id !== vehicle.id);
      this.state.selected = null;
      this.state.notice = 'sold';
      return true;
    }
    const repair = action === 'repair' ? this.repairQuote : null;
    const cost = repair?.cost ?? this.fuelCost;
    const minutes = repair ? this.repairMinutes : 5;
    if ((repair?.gross ?? cost) <= 0 || !transport.canPay(cost)) return false;
    if (cost > 0) {
      const spent = V.moneyStats.transport?.spentCount ?? 0;
      transport.core.SugarCube.Wikifier.wikifyEval(`<<money -${cost} 'transport'>>`);
      if (repair && (V.moneyStats.transport?.spentCount ?? 0) <= spent) return false;
    }
    if (repair) {
      // 理赔仍需读取维修前的车况。先确认扣款，再核销事故记录。
      transport.core.get('Finance')?.insurance.motor.settleRepair(vehicle, repair.gross);
      vehicle.condition = 100;
    } else {
      vehicle.fuel = model.tank;
    }
    this.state.notice = repair ? 'repaired' : 'fuelled';
    transport.core.SugarCube.Wikifier.wikifyEval(`<<pass ${minutes}>>`);
    return true;
  }
}
