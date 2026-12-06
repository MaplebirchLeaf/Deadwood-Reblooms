import Payment from '../Finance/Banking/Payment';
import type { Property } from '../Finance/Property/Catalog';
import type Transport from '../Transport';
import Catalog from './Catalog';

export default class Cab {
  public constructor(private readonly transport: Transport) {}

  private static roadside(property: Property) {
    if (property.street === 'Lake Shore') return;
    const point = Catalog.homePoint(property);
    return Catalog.routes.find(stop => stop.terrain === 'road' && stop.id === point);
  }

  public get pickup() {
    const { transport } = this;
    const title = transport.core.passage.title;
    if (!V.Transport || !transport.core.get('Equipment')?.phone.ready || !transport.ready || V.worn.feet.type.includes('shackle')) return;
    const { trip, commute } = transport.state;
    if (
      V.nextPassage ||
      V.nextPassageCheck ||
      V.eventforced ||
      V.frozenValues ||
      transport.taxi.active ||
      commute ||
      (trip && !trip.settled) ||
      transport.core.get('Finance')?.realEstate.outings.travelling ||
      transport.core.get('StreetLife')?.bounties.state.active?.stage === 'escort'
    )
      return;
    if (['Deadwood Reblooms Property Home', 'Deadwood Reblooms Property Outdoor'].includes(title)) {
      const property = transport.core.get('Finance')?.realEstate.current;
      if (!property) return;
      const stop = Cab.roadside(property);
      return stop && { id: `home:${property.id}`, point: stop.id, passage: title };
    }
    const stop = Catalog.routes.find(route => route.terrain === 'road' && route.passage === title);
    if (!stop || !transport.accessible) return;
    return { id: stop.id, point: stop.id, passage: stop.passage };
  }

  public routes(pickup = this.pickup) {
    if (!pickup) return [];
    const taxi = this.transport.taxi;
    const estate = this.transport.core.get('Finance')?.realEstate;
    const { distance_fare, pickup_minutes, travel_ratio } = taxi.terms.passenger;
    const slow = Weather.isSnow ? 1.5 : Weather.precipitation === 'rain' ? 1.2 : 1;
    const quote = (id: string, passage: string, road: number) => {
      const distance = road + (pickup.id.startsWith('home:') ? 2 : 0) + (id.startsWith('home:') ? 2 : 0);
      const fare = Payment.price(taxi.fare(distance, { rate: distance_fare }), 'transport');
      return { id, name: Catalog.name(id), passage, fare, minutes: pickup_minutes + Math.ceil(distance * travel_ratio * slow) };
    };
    const roadRoutes = Catalog.routes.flatMap(stop => {
      if (stop.id === pickup.id || stop.terrain !== 'road') return [];
      const distance = Catalog.distance(pickup.point, stop.id);
      return distance === null ? [] : [quote(stop.id, stop.passage, distance)];
    });
    const homeRoutes = (estate?.properties ?? []).flatMap(property => {
      const id = `home:${property.id}`;
      if (id === pickup.id || !estate?.canVisit(property.id)) return [];
      const stop = Cab.roadside(property);
      if (!stop) return [];
      const distance = Catalog.distance(pickup.point, stop.id);
      return distance === null ? [] : [quote(id, stop.passage, distance)];
    });
    return [...roadRoutes, ...homeRoutes].sort((a, b) => a.fare - b.fare);
  }

  public get funds() {
    const finance = this.transport.core.get('Finance');
    return {
      personal: Math.max(V.money, finance?.state.bank.opened && finance.state.bank.debit_card ? finance.availableBank : 0),
      company: finance?.company.operations.travelFunds ?? 0
    };
  }

  public book(id: string, fare: number, origin: string, company: boolean) {
    const pickup = this.pickup;
    if (!pickup || pickup.id !== origin) return;
    const route = this.routes(pickup).find(stop => stop.id === id);
    if (!route || route.fare !== fare || !Number.isSafeInteger(fare) || fare <= 0) return;
    const finance = this.transport.core.get('Finance');
    if (company) {
      if (!finance?.company.operations.payTravel(fare)) return;
    } else if (finance?.payFromBankPennies(fare) === 'ok') {
      window.statChange.money(-fare, 'transport', { recordOnly: true });
    } else {
      if (V.money < fare) return;
      Payment.debitCash(fare, 'transport');
    }
    return route;
  }

  public arrive(id: string, street: string): string {
    if (id.startsWith('home:') && this.transport.core.get('Finance')?.realEstate.visit(id.slice(5))) return 'Deadwood Reblooms Property Home';
    return street;
  }
}
