import models from '../../assets/transport/vehicles.json';
import routes from '../../assets/transport/routes.json';
import type { Property } from '../Finance/Property/Catalog';

export type VehicleKind = 'bicycle' | 'motorcycle' | 'motor_vehicle';
export type VehicleOutlet = 'bicycle' | 'motorcycle' | 'car';
export type Terrain = 'road' | 'park' | 'forest_trail' | 'moor_track';

export interface VehicleModel {
  id: string;
  kind: VehicleKind;
  name: string;
  outlet: VehicleOutlet;
  learner: boolean;
  price: number;
  weekly_upkeep: number;
  wear_per_hour: number;
  trail_wear?: number;
  travel_ratio: number;
  tank: number;
  fuel_use: number;
  seats: number;
  cargo: number;
  terrain: Terrain[];
}

export interface Vehicle {
  id: number;
  model: string;
  point: string;
  garage: string | null;
  condition: number;
  fuel: number;
  arrears?: number;
  upkeep_day?: number;
  stolen?: boolean;
}

export default class Catalog {
  public static readonly models = models as VehicleModel[];
  public static readonly routes = routes;
  public static readonly roads = Array.from({ length: 6 }, (_, index) => ({
    id: `farmroad${index + 1}`,
    passage: `Farm Road ${index + 1}`,
    name: `deadwood-reblooms:transport:route:farmroad${index + 1}`,
    terrain: 'road' as const,
    position: 5 + index * 30
  }));

  public static model(id: string | undefined): VehicleModel | undefined {
    return this.models.find(model => model.id === id);
  }

  private static stop(key: 'id' | 'passage', value: string) {
    return this.routes.find(route => route[key] === value) ?? this.roads.find(route => route[key] === value);
  }

  public static point(passage: string): string | null {
    if (passage === 'Forest') return `forest:${V.forest ?? 0}`;
    if (passage === 'Moor') return `moor:${V.moor ?? 0}`;
    return this.stop('passage', passage)?.id ?? null;
  }

  public static homePoint(property: Property): string | null {
    return property.transport_point ?? this.point(property.street);
  }

  public static name(point: string): string {
    if (point.startsWith('home:')) {
      const property = maplebirch.get('Finance')?.realEstate.config(point.slice(5));
      if (property) return lanSwitch(property.name.EN, property.name.CN);
    }
    const route = this.stop('id', point);
    if (route) return maplebirch.t(route.name);
    const [area, depth] = point.split(':');
    const section = Number(depth) === 0 ? 'edge' : Number(depth) <= (area === 'forest' ? 50 : 20) ? (area === 'forest' ? 'trail' : 'track') : 'deep';
    return maplebirch.t(`deadwood-reblooms:transport:route:${area}_${section}`);
  }

  public static passage(point: string): string {
    if (point.startsWith('home:')) return 'Deadwood Reblooms Property Home';
    if (point.startsWith('forest:')) return 'Forest';
    if (point.startsWith('moor:')) return 'Moor';
    return this.stop('id', point)?.passage ?? 'Harvest Street';
  }

  /** 道路权重沿用原版步行时间，车辆再按车型换算。 */
  public static distance(from: string, to: string, park = false): number | null {
    if ((from === 'lakeside' || to === 'lakeside') && V.town_projects.road < 4) return null;
    const start = this.roads.find(road => road.id === from);
    const end = this.roads.find(road => road.id === to);
    if (start && end) return Math.abs(start.position - end.position);
    if (start || end) {
      const road = (start ?? end)!;
      const other = start ? to : from;
      const town = this.distance('harvest', other, park);
      const farm = this.distance('farmland', other, park);
      return town == null || farm == null ? null : Math.min(road.position + town, 160 - road.position + farm);
    }
    const remaining = new Map(routes.filter(route => park || route.terrain !== 'park').map(route => [route.id, route.edges]));
    if (!remaining.has(from) || !remaining.has(to)) return null;
    const distances = new Map([[from, 0]]);
    while (distances.size) {
      let point = from;
      let distance = Infinity;
      for (const [id, minutes] of distances) {
        if (minutes < distance) {
          point = id;
          distance = minutes;
        }
      }
      if (point === to) return distance;
      const edges = remaining.get(point)!;
      remaining.delete(point);
      distances.delete(point);
      for (const [next, minutes] of Object.entries(edges)) {
        if (remaining.has(next) && minutes != null && distance + minutes < (distances.get(next) ?? Infinity)) distances.set(next, distance + minutes);
      }
    }
    return null;
  }
}
