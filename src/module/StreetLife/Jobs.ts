import yaml from '@/assets/StreetLife/terms.yaml';
import type StreetLife from '../StreetLife';

type Result = 'found' | 'paid' | 'both' | 'people' | 'cargo' | 'witness' | 'rumour';
export type Stage = 'offer' | 'dock' | 'yard' | 'wren' | 'load' | 'cart' | 'mickey' | 'cafe' | 'alley' | Result | 'done';
export interface Shift {
  due: number;
  stage: 'pickup' | 'delivery' | 'delivered';
}

interface Terms {
  reputation: number;
  sales: number;
  close: number;
  balance: number;
  pay: Record<Result | 'delivered', { cash: number; rep: number; trust?: number; cut?: boolean }>;
}

const terms = maplebirch.yaml.load(yaml) as Terms;
const round = 'deadwood-reblooms:round';

export default class Jobs {
  public constructor(private readonly street: StreetLife) {}

  public get known(): boolean {
    return V.StreetLife.stage !== 'offer' || (C.npc.Landry.love >= 0 && (this.street.reputation >= terms.reputation || (V.moneyStats.pubStolenGoods?.earned ?? 0) >= terms.sales));
  }

  public get piano(): boolean {
    return V.StreetLife.stage === 'wren' && !this.street.busy && C.npc.Wren.love >= 20 && this.street.crew.ready;
  }

  public get moved(): boolean {
    return ['people', 'cargo', 'both'].includes(V.StreetLife.stage);
  }

  public get open(): boolean {
    return Time.hour >= 9 && Time.hour < terms.close;
  }

  public get cafe(): boolean {
    return Time.openingHours() && Time.openingHours(5) && V.chef_state !== 8 && !(V.chef_state === 7 && V.chef_rework <= 30);
  }

  public get steady(): boolean {
    return this.street.crew.score >= terms.balance;
  }

  // 原版 Time.days 在午夜后仍可能是昨天，货场按日历上的关门时间算。
  public get closing(): number {
    return new DateTime(Time.year, Time.month, Time.monthDay, terms.close, 0).timeStamp;
  }

  public get offer(): boolean {
    return (
      !this.street.busy &&
      Time.date.timeStamp >= this.street.raids.until &&
      ['wren', 'mickey', 'done'].includes(V.StreetLife.stage) &&
      this.street.crew.ready &&
      this.open &&
      Time.hour < terms.close - 1 &&
      this.street.core.npc.memory('Landry').recall(round)?.id !== this.closing
    );
  }

  public get late(): boolean {
    const shift = V.StreetLife.shift;
    return !!shift && shift.stage !== 'delivered' && Time.date.timeStamp >= shift.due;
  }

  public get haul(): boolean {
    const shift = V.StreetLife.shift;
    return !!shift && this.street.crew.ready && this.open && Time.date.timeStamp + (shift.stage === 'pickup' ? 1800 : 900) <= shift.due;
  }

  public start(): void {
    if (V.passage !== 'Deadwood Reblooms Street Round' || !this.offer || !this.street.available || !this.street.landry) return;
    const due = this.closing;
    if (this.street.core.npc.memory('Landry').record(round, undefined, due)) V.StreetLife.shift = { due, stage: 'pickup' };
  }

  public move(step: 'pickup' | 'delivery'): void {
    const shift = V.StreetLife.shift;
    if (!shift || shift.stage !== step || !this.haul || !this.street.available || V.passage !== (step === 'pickup' ? 'Docks' : 'Industrial Alleyways')) return;
    const start = Time.date.timeStamp;
    this.street.core.SugarCube.Wikifier.wikifyEval('<<pass 15>>');
    if (Time.date.timeStamp !== start + 900 || !this.street.available || shift !== V.StreetLife.shift) return;
    shift.stage = step === 'pickup' ? 'delivery' : 'delivered';
  }

  public cancel(): void {
    const job = V.StreetLife;
    if (!this.street.available || !this.street.landry) return;
    if (V.passage === 'Deadwood Reblooms Street Landry' && job.shift && job.shift.stage !== 'delivered') {
      this.street.reputation -= job.shift.stage === 'delivery' ? 2 : 1;
      job.shift = null;
    } else if (V.passage === 'Deadwood Reblooms Street Crew' && (job.stage === 'load' || job.stage === 'cart')) {
      job.stage = 'wren';
    }
  }

  public get result(): Result | 'delivered' | undefined {
    const { shift, stage } = V.StreetLife;
    if (shift) return shift.stage === 'delivered' ? shift.stage : undefined;
    if (Object.hasOwn(terms.pay, stage)) return stage as Result;
  }

  public get pay(): number {
    const result = this.result;
    if (!result) return 0;
    const { cash, cut } = terms.pay[result];
    return cut ? (cash * (100 - this.street.crew.cut)) / 100 : cash;
  }

  public collect(result: Result | 'delivered'): void {
    const { street } = this;
    if (!street.available || this.result !== result) return;
    const { rep, trust, cut } = terms.pay[result];
    const amount = this.pay;
    const job = V.StreetLife;
    if (trust !== undefined) {
      if (!street.wren || V.passage !== 'Deadwood Reblooms Street Wren') return;
      job.stage = 'mickey';
      C.npc.Wren.trust = Math.clamp(C.npc.Wren.trust + trust, -100, 300);
      street.core.npc.memory('Wren').record('deadwood-reblooms:cart', result);
    } else {
      if (!street.landry || V.passage !== 'Deadwood Reblooms Street Landry') return;
      if (result === 'delivered') job.shift = null;
      else if (result === 'witness' || result === 'rumour') {
        if (!street.mickey) return;
        job.stage = 'done';
      } else {
        job.stage = 'wren';
        street.core.npc.memory('Landry').record('deadwood-reblooms:crate', result);
      }
    }
    if (cut && result !== 'cargo') street.crew.grow();
    street.reputation += rep;
    street.core.SugarCube.Wikifier.wikifyEval(`<<money ${amount} 'pub'>>`);
  }
}
