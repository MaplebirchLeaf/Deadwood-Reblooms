import type MoreTransformations from '../MoreTransformations';
import yaml from '@/assets/MoreTransformations/vampire.yaml';
import Appearance from './Vampire/Appearance';
import Blood from './Vampire/Blood';
import Bottles from './Vampire/Bottles';
import Donors from './Vampire/Donors';
import Witness from './Vampire/Witness';
import Moor, { type Outcome } from './Vampire/Moor';

export interface VampireState {
  infection: { until: number; roll: number; bread: number; wine: number } | null;
  blood: number;
  cellar: boolean;
  hunt: number;
  thrall: boolean;
  bottles: { farm: number; hospital: number };
  holy_water: boolean;
  trail: number;
  watch: 'invited' | 'partner' | null;
  cutting: { outcome: Outcome; until: number } | null;
}

interface Rules {
  incubation: number;
  hearts: number;
  supplies: Record<string, number>;
  communion: number[];
  drain: number[];
  hunt: Record<'field' | 'scent' | 'territory', number>;
  update: number[];
  message: Parameters<typeof Appearance.apply>[2];
}

export default class Vampire {
  public readonly moor: Moor;
  public readonly bottles: Bottles;
  public readonly witness = new Witness(this);
  public readonly donors = new Donors(this);
  public config!: Rules;
  public since = 0;

  public constructor(private readonly forms: MoreTransformations) {
    this.moor = new Moor(forms);
    this.bottles = new Bottles(forms);
  }

  public get level(): number {
    return V.maplebirch?.transformation?.vampire?.level ?? 0;
  }

  public get active(): boolean {
    return this.level > 0;
  }

  public get uncovered(): boolean {
    const face = V.worn.face.type;
    return !face.includes('face_covering') && !face.includes('gag');
  }

  public get fangs(): boolean {
    return this.level >= 2 && V.transformationParts.traits.fangs !== 'disabled' && this.uncovered;
  }

  public get infected(): boolean {
    return !this.active && !!V.MoreTransformations?.vampire.infection;
  }

  public get remaining(): number {
    return Math.max(0, Math.ceil(((V.MoreTransformations.vampire.infection?.until ?? 0) - Time.date.timeStamp) / 60));
  }

  public get blood(): number {
    return V.MoreTransformations.vampire.blood;
  }

  public set blood(amount: number) {
    V.MoreTransformations.vampire.blood = Math.clamp(amount, 0, 1000);
  }

  public get burning(): boolean {
    return this.level >= 2 && Blood.sun() > 0;
  }

  public bite(): void {
    if (this.active || this.infected) return;
    V.MoreTransformations.vampire.infection = { until: Time.date.timeStamp + this.config.incubation * 3600, roll: random(1, 100), bread: 0, wine: 0 };
  }

  public communion(bread: number, wine: number): void {
    const { infection } = V.MoreTransformations.vampire;
    if (!infection || V.statFreeze || V.frozenValues || V.replayScene) return;
    infection.bread += bread;
    infection.wine += wine;
    const chances = this.config.communion;
    const pairs = Math.floor(Math.min(infection.bread, infection.wine, chances.length - 1));
    if (infection.roll <= chances[pairs]) this.cure();
  }

  public cure(): void {
    V.MoreTransformations.vampire.infection = null;
  }

  private change(level: number): void {
    const old = this.level;
    maplebirch.char.transformation.setTransform('vampire', level);
    V.timeMessages.pushUnique('vampire' + (old < level ? 'Up' + level : 'Down' + old));
  }

  public recede(): void {
    if (!this.active) return;
    this.change(this.level - 1);
    V.MoreTransformations.vampire.thrall = false;
    if (!this.active) this.blood = 0;
  }

  public get ready(): boolean {
    return (this.level === 3 || this.level === 4) && V.maplebirch.transformation.vampire.build >= this.config.update[this.level] - 1;
  }

  public get ritual(): boolean {
    return this.ready && this.blood >= 750 && Weather.dayState === 'night' && (this.level === 3 || V.foodstuff.vampire_heart.amount >= this.config.hearts);
  }

  public rise(): boolean {
    if (!this.ritual || (this.level === 4 && !maplebirch.tool.patch.foodstuff.consume('vampire_heart', this.config.hearts))) return false;
    this.blood -= 250;
    this.change(this.level + 1);
    return true;
  }

  public victory(): void {
    if (this.level !== 5) return;
    this.change(6);
    this.blood = 1000;
  }

  public feed(amount: number): void {
    if (!this.active || V.statFreeze || V.replayScene || V.frozenValues) return;
    const gain = Math.min(1000 - this.blood, amount * (Time.isBloodMoon() ? 1.25 : 1));
    this.blood += gain;
    if (this.level >= 5) return;
    const form = V.maplebirch.transformation.vampire;
    const limit = this.config.update[Math.max(3, this.level)] - 1;
    form.build = Math.min(limit, form.build + Math.floor(gain));
    maplebirch.char.transformation.updateTransform('vampire');
  }

  public apply(core: typeof maplebirch): void {
    this.config = core.yaml.load(yaml) as Rules;
    Appearance.apply(core, this.config.update, this.config.message);
    core.dynamic.Time.add('onThread', 'deadwood-reblooms-vampire', {
      cond: ({ passed }) => !!passed && !V.statFreeze && !V.replayScene && !V.frozenValues && (this.active || this.infected),
      action: ({ prevDate, currentDate }) => {
        const start = prevDate!.timeStamp;
        const end = currentDate!.timeStamp;
        const { infection } = V.MoreTransformations.vampire;
        // 仅本次推进时间需要分界点，供随后结算的饮食事件读取。
        this.since = start;
        if (infection && !this.active) {
          const fever = Math.min(end, infection.until) - Math.max(start, infection.until - 86400);
          if (fever > 0) window.statChange.stress(fever / 7200);
          if (end < infection.until) return;
          this.since = Math.max(start, infection.until);
          this.cure();
          this.change(1);
          this.blood = 500;
        }
        Blood.pass(this, this.since, end, this.config.drain[this.level - 1], this.forms.undead.active);
      }
    });
  }
}
