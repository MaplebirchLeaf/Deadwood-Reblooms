import type Orchard from '../Orchard';
import { trellis, moisture_days, fruiting_days, type Grape } from './Species';

export interface Vine {
  growth: number;
  moisture: number;
  ripe: number;
}

export default class Trellis {
  public readonly config = trellis;
  public readonly days = fruiting_days;

  public constructor(private readonly orchard: Orchard) {}

  public get affordable(): boolean {
    return this.orchard.core.get('Finance')?.payment.canPay(trellis.price, 'orchard') ?? V.money >= trellis.price;
  }

  public get canWork(): boolean {
    return this.orchard.winery.available && this.orchard.canWork && !this.orchard.farmInterrupted && V.passage === 'Deadwood Reblooms Orchard Trellis';
  }

  public act(type: Grape, action: 'plant' | 'water' | 'pick'): boolean {
    if (!this.canWork) return false;
    this.orchard.advance();
    const { vines } = this.orchard.state;
    const vine = vines[type];
    if (action === 'plant') {
      if (vine || !trellis.plant_seasons.includes(Time.season) || !this.affordable) return false;
      this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<money -${trellis.price} 'orchard'>>`);
      this.orchard.state.seed_expenses += trellis.price;
      vines[type] = { growth: 0, moisture: moisture_days, ripe: 0 };
      return true;
    }
    if (!vine) return false;
    if (action === 'pick') {
      if (!this.pick(type, vine)) return false;
      this.orchard.core.get('MoreTransformations')?.shrine.fulfil('harvest');
      return true;
    }
    if (vine.moisture || vine.ripe || Time.season === 'winter') return false;
    vine.moisture = moisture_days;
    return true;
  }

  public pick(type: Grape, vine: Vine): number {
    const amount = vine.ripe;
    if (amount) {
      vine.ripe = 0;
      vine.growth = trellis.mature_days;
      this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<tending_give '${type}' ${amount}>>`);
    }
    return amount;
  }

  /** 先长藤，夏秋再结果。冬季保留进度，架上未摘的葡萄不叠加。 */
  public overnight(season: string, watered: boolean): void {
    for (const vine of Object.values(this.orchard.state.vines)) {
      if (watered) vine.moisture = moisture_days;
      if (!vine.moisture) continue;
      vine.moisture--;
      if (season === 'winter' || vine.ripe) continue;
      if (vine.growth < trellis.mature_days) vine.growth++;
      else if (trellis.fruit_seasons.includes(season) && ++vine.growth >= trellis.mature_days + fruiting_days) {
        vine.ripe = this.orchard.countryside.yield(trellis.yield);
      }
    }
  }
}
