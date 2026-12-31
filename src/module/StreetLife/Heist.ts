import yaml from '@/assets/StreetLife/heist.yaml';
import type StreetLife from '../StreetLife';

type Success = 'clean' | 'escape' | 'win';
type Outcome = Success | 'lost' | 'drop';

export interface Heist {
  stage: 'plan' | 'alarm' | 'chase' | 'fight' | Outcome;
  extra?: boolean;
}

const { bell } = maplebirch.yaml.load(yaml) as {
  bell: { price: number; extra: number; repair: number; capacity: number; difficulty: number; tip: number; reputation: Record<Success, number> };
};
const table = 'Deadwood Reblooms Street Bell';
const warehouse = 'Deadwood Reblooms Street Warehouse';
const result = 'Deadwood Reblooms Street Dock Result';
const combat = 'Deadwood Reblooms Street Dock Combat';
const job = 'deadwood-reblooms:bell';

export default class DockHeist {
  public readonly prices = bell;

  public constructor(private readonly street: StreetLife) {}

  public get offer(): boolean {
    const street = this.street;
    return V.StreetLife.stage === 'done' && !street.busy && street.landry && street.crew.ready && !street.raids.cooling && !street.core.npc.memory('Landry').has(job);
  }

  public get open(): boolean {
    if (V.StreetLife.heist?.stage !== 'plan' || !this.street.crew.ready || !this.street.available) return false;
    // 夜间只从原版潜行地图的岸边仓库进来，不能绕开门锁与巡逻。
    if (Time.dayState === 'night') return V.bus === 'NE' && (V.passage === 'Docks Sneak' || V.passage === warehouse) && new DateTime(Time.date.timeStamp + 600).dayState === 'night';
    return (V.passage === 'Docks' || V.passage === warehouse) && this.street.jobs.open && Time.date.timeStamp + 600 <= this.street.jobs.closing;
  }

  public get tips() {
    const { npc } = this.street.core;
    return {
      wren: npc.memory('Wren').has(job),
      mickey: !!npc.get('per:hacker') && npc.memory('per:hacker').has(job)
    };
  }

  public difficulty({ wren, mickey } = this.tips): number {
    const tips = Number(wren) + Number(mickey);
    const alert = Math.min(4, Time.dayState === 'night' ? V.dock_security : V.docks.suspicion);
    return bell.difficulty - Math.floor(this.street.crew.score / 200) * 100 - tips * bell.tip + alert * 100;
  }

  public get pickup() {
    const transport = this.street.core.get('Transport');
    if (!transport?.ready) return;
    const { garage, travel } = transport;
    return garage.at('mer').find(car => garage.model(car.model).capacity >= bell.capacity && !garage.loaded(car.id) && car.fuel > 0 && !travel.blocked(car));
  }

  public get quote() {
    const raid = V.StreetLife.heist;
    if (!raid || !Object.hasOwn(bell.reputation, raid.stage)) return;
    const gross = bell.price + (raid.extra ? bell.extra : 0) - (raid.stage === 'win' ? bell.repair : 0);
    const cut = (gross * this.street.crew.cut) / 100;
    return { gross, net: gross - cut, rep: bell.reputation[raid.stage as Success] };
  }

  public take(): void {
    if (V.passage === table && this.offer && this.street.available) V.StreetLife.heist = { stage: 'plan' };
  }

  public enter(force: boolean): void {
    if (V.passage !== warehouse || !this.open) return;
    const raid = V.StreetLife.heist!;
    const wiki = this.street.core.SugarCube.Wikifier;
    const start = Time.date.timeStamp;
    const difficulty = force ? 0 : this.difficulty();
    wiki.wikifyEval('<<pass 10>>');
    if (Time.date.timeStamp !== start + 600 || raid !== V.StreetLife.heist || !this.street.available) return;
    if (force) {
      raid.stage = 'fight';
      wiki.wikifyEval('<<crimeUp 300 "destruction">><<dock_security 2>>');
      return;
    }
    V.skulduggerydifficulty = difficulty;
    wiki.wikifyEval('<<skulduggerycheck "silent">>');
    if (V.skulduggerysuccess === 1) {
      raid.stage = 'clean';
      wiki.wikifyEval('<<crimeUp 1000 "thievery" "deadwood-reblooms:bell">><<skulduggeryuse>>');
    } else {
      raid.stage = 'alarm';
      wiki.wikifyEval('<<dock_security 1>>');
    }
  }

  public run(): void {
    const raid = V.StreetLife.heist;
    if (V.passage !== result || !raid || !this.street.available) return;
    if (raid.stage === 'clean' && this.pickup) raid.extra = true;
    else if (raid.stage !== 'alarm') return;
    raid.stage = 'chase';
    this.street.core.SugarCube.Wikifier.wikifyEval('<<dock_security 1>>');
  }

  public finish(outcome: Exclude<Outcome, 'clean'>): void {
    const raid = V.StreetLife.heist;
    if (V.passage !== combat || !raid || !['chase', 'fight'].includes(raid.stage)) return;
    raid.stage = outcome;
    if (outcome === 'escape' || outcome === 'win') {
      // 贪拿第二箱时，第一箱已在调包成功时记过罪。
      this.street.core.SugarCube.Wikifier.wikifyEval(`<<crimeUp ${raid.extra ? '500 "thievery"' : '1000 "thievery" "deadwood-reblooms:bell"'}>>`);
    } else this.street.reputation -= outcome === 'lost' ? 2 : 1;
  }

  public cancel(): void {
    const stage = V.StreetLife.heist?.stage;
    if (!stage || !['plan', 'alarm', 'drop', 'lost'].includes(stage)) return;
    if (stage !== 'plan') this.street.core.npc.memory('Landry').record('deadwood-reblooms:botched', 'bell');
    V.StreetLife.heist = null;
  }

  public split(): void {
    const { street } = this;
    const sale = this.quote;
    if (!sale || V.passage !== table || !street.landry || !street.available) return;
    if (!street.core.npc.memory('Landry').record(job, V.StreetLife.heist, 'paid')) return;
    V.StreetLife.heist = null;
    street.crew.grow();
    street.reputation += sale.rep;
    street.core.SugarCube.Wikifier.wikifyEval(`<<money ${sale.net} 'pubStolenGoods'>>`);
    street.checkBothSides();
  }
}
