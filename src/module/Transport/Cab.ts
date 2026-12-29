import type { Property } from '../Finance/Property/Catalog';
import type Transport from '../Transport';

interface Stop {
  id: string;
  point: string;
  name: string;
}

const home = 'Deadwood Reblooms Property Home';

export default class Cab {
  public constructor(private readonly transport: Transport) {}

  private address(property: Property): Stop | undefined {
    const point = this.transport.routes.point(property.street === 'Office Lobby' ? 'Elk Street' : property.street);
    if (point) return { id: 'home:' + property.id, point, name: lanSwitch(property.name.EN, property.name.CN) };
  }

  public get pickup(): Stop | undefined {
    const { core, routes, taxi } = this.transport;
    const phone = core.get('Equipment')?.phone;
    if (!taxi.available || taxi.active || !phone?.ready || !phone.has('Town Taxis')) return;
    const estate = core.get('Finance')?.realEstate;
    const passage = core.passage.title;
    if (passage !== V.passage) return;
    if (passage === home || passage === 'Deadwood Reblooms Property Outdoor') {
      if (!estate || estate.outings.waiting) return;
      const property = estate.current;
      if (property && !estate.mortgage.baileyAtDoor(property.id)) return this.address(property);
      return;
    }
    const point = routes.point(passage);
    if (point && point !== 'park' && !point.includes(':') && routes.canUse(passage)) return { id: point, point, name: routes.name(point) };
  }

  public routes(pickup = this.pickup) {
    if (!pickup) return [];
    const { core, routes, taxi } = this.transport;
    const { pickup_minutes, travel_ratio } = taxi.config.passenger;
    const slow = Weather.isSnow ? 1.5 : Weather.precipitation === 'rain' ? 1.2 : 1;
    const distances = new Map(routes.options(pickup.point, ['road']).map(route => [route.id, route.distance]));
    distances.set(pickup.point, 0);
    const stops: Stop[] = [];
    for (const point of distances.keys()) {
      if (point !== pickup.id) stops.push({ id: point, point, name: routes.name(point) });
    }
    const estate = core.get('Finance')?.realEstate;
    if (estate) {
      for (const property of estate.properties) {
        if (!estate.canVisit(property.id)) continue;
        const stop = this.address(property);
        if (stop && stop.id !== pickup.id && distances.has(stop.point)) stops.push(stop);
      }
    }
    return stops
      .map(stop => {
        const distance = distances.get(stop.point)! + (pickup.id === pickup.point ? 0 : 2) + (stop.id === stop.point ? 0 : 2);
        const price = taxi.fare(distance, true);
        return { ...stop, price, fare: this.transport.price(price), minutes: pickup_minutes + Math.ceil(distance * travel_ratio * slow) };
      })
      .sort((a, b) => a.fare - b.fare);
  }

  public book(origin: string, quote: { id: string; fare: number; minutes: number }) {
    const pickup = this.pickup;
    if (!pickup || pickup.id !== origin) return;
    const ride = this.routes(pickup).find(stop => stop.id === quote.id);
    if (ride && ride.fare === quote.fare && ride.minutes === quote.minutes && this.transport.pay(ride.price)) return ride;
  }

  public arrive(from: string, stop: Stop): string {
    const { core, routes } = this.transport;
    if (stop.id !== stop.point && core.get('Finance')?.realEstate.visit(stop.id.slice(5))) return home;
    routes.arrive(from, stop.point);
    if (stop.point === 'lakeside') V.forest = 0;
    return routes.passage(stop.point);
  }
}
