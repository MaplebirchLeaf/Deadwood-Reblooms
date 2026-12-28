import type StreetLife from '../StreetLife';

export default class Hunters {
  public constructor(private readonly street: StreetLife) {}

  public get active(): boolean {
    const street = this.street;
    return !V.companion && V.passage.endsWith(' Street') && street.inquiry.poster && street.available && !street.busy && Time.date.timeStamp >= V.StreetLife.hunted_until;
  }

  // 只在对方还没堵住去路时，才有机会开走停在这条街上的车。
  public get rides() {
    const transport = this.street.core.get('Transport');
    if (!transport?.ready || transport.state.trip || V.drunk || window.pcAreArmsBound('any')) return [];
    const { garage, routes, travel } = transport;
    const cars = garage.at(V.bus);
    if (!cars.length) return [];
    const exit = routes.options(V.bus, ['road']).find(route => route.id !== 'barb' && route.id !== 'lakeside');
    if (!exit) return [];
    return cars.flatMap(car => {
      const model = garage.model(car.model);
      if (model.kind !== 'motor_vehicle' || garage.loaded(car.id) || travel.blocked(car)) return [];
      const leg = travel.estimate(model)(exit);
      if (leg.fuel > car.fuel || leg.wear >= car.condition) return [];
      return [{ car, leg, label: garage.label(car), icon: model.icon, destination: routes.name(leg.id) }];
    });
  }

  public drive(id: number): string | undefined {
    if (!V.passage.endsWith(' Street') && V.passage !== 'Deadwood Reblooms Street Wanted') return;
    const ride = this.rides.find(option => option.car.id === id);
    if (!ride) return;
    const { travel, routes } = this.street.core.get('Transport')!;
    if (travel.move(ride.car, ride.leg)) return routes.passage(ride.leg.id);
  }
}
