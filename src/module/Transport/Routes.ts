import yaml from '@/assets/Transport/routes.yaml';

export interface Route {
  id: string;
  distance: number;
  trail: boolean;
}

const { stops, roads } = maplebirch.yaml.load(yaml) as { stops: Record<string, [string, string, string?]>; roads: [string, string, number][] };
const forest = ['danube', 'wolf', 'nightingale'];

export default class Routes {
  private readonly points = new Map(Object.entries(stops).map(([id, [passage]]) => [passage, id]));
  public readonly passages = [...this.points.keys(), 'Forest', 'Moor'];
  private readonly links: Record<string, [string, number][]> = {};

  public constructor() {
    for (const [a, b, minutes] of roads) {
      (this.links[a] ??= []).push([b, minutes]);
      (this.links[b] ??= []).push([a, minutes]);
    }
  }

  public static road(from: string, to: string): Route {
    const [, , distance] = roads.find(([a, b]) => (a === from && b === to) || (b === from && a === to))!;
    return { id: to, distance, trail: false };
  }

  public get origin(): string | null {
    return V.passage === 'Deadwood Reblooms Transport Parking' ? this.point(V.passagePrev) : null;
  }

  public point(passage: string): string | null {
    if (passage === 'Forest') return `forest:${V.forest}`;
    if (passage === 'Moor') return `moor:${V.moor}`;
    return this.points.get(passage) ?? null;
  }

  public passage(id: string): string {
    if (id.startsWith('forest:')) return 'Forest';
    if (id.startsWith('moor:')) return 'Moor';
    return stops[id][0];
  }

  public name(id: string): string {
    if (stops[id]) {
      const [passage, cn, en] = stops[id];
      return lanSwitch(en ?? passage, cn);
    }
    const [area, depth] = id.split(':');
    if (area === 'forest') return depth === '0' ? lanSwitch('Forest outskirts', '森林边缘') : lanSwitch(`Forest trail (${depth})`, `森林小径（${depth}）`);
    return depth === '0' ? lanSwitch('Moor edge', '荒原边缘') : lanSwitch(`Moor track (${depth})`, `荒原土路（${depth}）`);
  }

  private get paved(): boolean {
    return V.town_projects.road >= 4;
  }

  public canUse(passage: string): boolean {
    if (passage === 'Lake Bus') return this.paved;
    if (passage === 'Forest' || passage === 'Moor') return !!document.querySelector('#passage-content .travelTime');
    if (passage === 'Farmland' || passage.startsWith('Farm Road ')) {
      const links = document.querySelectorAll<HTMLAnchorElement>('#passage-content a[data-passage^="Farm Road "]');
      return [...links].some(link => link.dataset.passage !== passage && this.points.has(link.dataset.passage!));
    }
    // 地图移动会隐藏文字链接，原版仍在 link_table 生成本次允许的出口。
    return this.points.has(passage) && V.link_table.some((entry: string) => entry.includes('|Bus]]') || entry.includes(' Street]]'));
  }

  private roads(from: string, park: boolean): Map<string, number> {
    const distances = new Map([[from, 0]]);
    const queue = [from];
    for (const id of queue) {
      const adjacent: string[] = V.map.available[this.passage(id)] ?? [];
      const links = [...(this.links[id] ?? [])];
      for (const passage of adjacent) {
        const to = this.points.get(passage);
        if (to && (park || to !== 'park')) links.push([to, 5]);
      }
      for (const [to, minutes] of links) {
        const distance = distances.get(id)! + minutes;
        if (distance >= (distances.get(to) ?? Infinity)) continue;
        distances.set(to, distance);
        queue.push(to);
      }
    }
    return distances;
  }

  public midway(from: string, to: string) {
    const outward = this.roads(from, false);
    const back = this.roads(to, false);
    const total = outward.get(to)!;
    let best: { id: string; share: number } | undefined;
    for (const [id, distance] of outward) {
      if (id === from || id === to || distance + back.get(id)! !== total) continue;
      const share = distance / total;
      if (!best || Math.abs(share - 0.5) < Math.abs(best.share - 0.5)) best = { id, share };
    }
    return best;
  }

  // 回收从车行出发，允许抵达停在小径上的车辆，不给正常出行增加直达深处的选项。
  public distance(from: string, to: string): number | null {
    const distances = this.roads(from, true);
    const [area, depth] = to.split(':');
    if (area === 'forest') return Math.min(...forest.map(id => distances.get(id)!)) + 10 + 2 * Number(depth);
    if (area === 'moor') return distances.get('farmland')! + 5 + 2 * Number(depth);
    return distances.get(to) ?? null;
  }

  public options(from: string, terrain: readonly string[]): Route[] {
    const bicycle = terrain.includes('park');
    const moor = terrain.includes('moor_track') && !Weather.isSnow && Weather.precipitation === 'none';
    const [area, value] = from.split(':');
    if (area === 'forest' || area === 'moor') {
      const woods = area === 'forest';
      const depth = Number(value);
      let limit = 0;
      if (woods && terrain.includes('forest_trail')) limit = 50;
      else if (woods && bicycle && this.paved) limit = 25;
      else if (!woods && moor) limit = 20;
      const routes: Route[] = [];
      const step = (next: number) => {
        const paved = woods && this.paved && Math.max(depth, next) <= 25;
        routes.push({ id: `${area}:${next}`, distance: paved ? 5 : 10, trail: !paved });
      };
      if (depth < limit) step(Math.min(limit, depth + 5));
      if (depth > 0) step(Math.max(0, depth - 5));
      else for (const id of woods ? forest : ['farmland']) routes.push({ id, distance: woods ? 10 : 5, trail: true });
      return routes;
    }

    const distances = this.roads(from, bicycle);
    distances.delete(from);
    if (!this.paved) distances.delete('lakeside');
    const routes = Array.from(distances, ([id, distance]) => ({ id, distance, trail: false }));
    if (bicycle && forest.includes(from)) routes.push({ id: 'forest:0', distance: 10, trail: true });
    if (from === 'farmland' && moor) routes.push({ id: 'moor:0', distance: 5, trail: true });
    return routes.sort((a, b) => a.distance - b.distance);
  }

  public arrive(from: string, to: string): void {
    // Farm Road 的 phase 1/2 会在抵达后另算一次步行时间。
    if (to.startsWith('farmroad')) V.phase = 0;
    if (to.startsWith('forest:')) {
      const depth = Number(to.slice(7));
      const entering = !from.startsWith('forest:');
      const paved = !entering && this.paved && Math.max(depth, Number(from.slice(7))) <= 25;
      V.forest = depth;
      V.forestmod = paved ? 1 : 1.5;
      V.forestmove = 0;
      V.eventskip = entering || paved ? 1 : 0;
      if (!entering && V.foresthunt >= 1) V.foresthunt++;
    } else if (from.startsWith('forest:')) V.foresthunt = 0;
    if (to.startsWith('moor:')) {
      V.moor = Number(to.slice(5));
      V.forestmod = 1;
      V.eventskip = from === 'farmland' ? 1 : 0;
      if (from === 'farmland') delete V.moor_hunt;
      else if (V.moor_hunt >= 1) V.moor_hunt++;
    } else if (from.startsWith('moor:')) {
      V.moor = 0;
      V.forestmod = 1;
      delete V.moor_hunt;
    }
  }
}
