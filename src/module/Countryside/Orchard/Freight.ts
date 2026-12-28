import type Orchard from '../Orchard';

export interface Shipment {
  vehicle: number;
  damaged: number;
  share?: number;
}

export default class Freight {
  public constructor(private readonly orchard: Orchard) {}

  private get transport() {
    return this.orchard.core.get('Transport');
  }

  public get vehicles() {
    const transport = this.transport;
    const order = this.orchard.state.farm_contract;
    if (!transport?.ready || !this.orchard.market.receiving || order?.status !== 'pending' || order.freight || Time.days > order.deadline) return [];
    return transport.garage.at('farmland').filter(vehicle => {
      const model = transport.garage.model(vehicle.model);
      return model.capacity >= order.amount && !transport.garage.loaded(vehicle.id) && !transport.travel.blocked(vehicle) && (!model.tank || vehicle.fuel > 0);
    });
  }

  public load(day: number, id: number, assisted = false): boolean {
    const { farm_contract: order, contract_day } = this.orchard.state;
    if (!order || day !== contract_day || !this.vehicles.some(vehicle => vehicle.id === id) || this.orchard.inventory.forOrder(order) < order.amount) return false;
    const freight = this.orchard.core.get('StreetLife')?.freight;
    if (assisted && !freight?.available) return false;
    V.foodstuff[order.type].amount -= order.amount;
    order.freight = { vehicle: id, damaged: 0, ...(assisted && freight ? { share: freight.share } : {}) };
    return true;
  }

  /** 过期仍可卸货。停用交通后，可以在农场收回留在车上的水果。 */
  public unload(day: number, id: number): boolean {
    const { farm_contract: order, contract_day } = this.orchard.state;
    if (!order?.freight || day !== contract_day || order.freight.vehicle !== id) return false;
    const transport = this.transport;
    if (transport) {
      const point = transport.routes.origin;
      if (!transport.ready || !point || !transport.garage.get(id, point)) return false;
    } else if (!this.orchard.market.receiving) return false;
    const sound = order.amount - order.freight.damaged;
    delete order.freight;
    if (sound) this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<tending_give '${order.type}' ${sound}>>`);
    return true;
  }

  public get docked(): boolean {
    const id = this.orchard.state.farm_contract?.freight?.vehicle;
    return !!id && this.orchard.core.passage.title === 'Docks' && V.location === 'docks' && !!this.transport?.ready && !!this.transport.garage.get(id, 'mer');
  }

  public receiving(minutes = 0): boolean {
    const order = this.orchard.state.farm_contract;
    return order?.status === 'pending' && Time.days <= order.deadline && this.docked && Time.hour >= 8 && Time.hour * 60 + Time.minute + minutes < 17 * 60;
  }
}
