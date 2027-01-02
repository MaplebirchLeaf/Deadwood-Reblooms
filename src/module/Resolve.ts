import type { Module } from '@scml-dol-maplebirch/types';
import bindState from './DeadwoodReblooms/State';
import yaml from '@/assets/State/Resolve.yaml';
import menu from '@/assets/Resolve/food.yaml';
import modifiers from '@/assets/Resolve/modifiers.yaml';
import Food, { type Serving } from './Resolve/Food';
import Debug from './Resolve/Debug';
import Health from './Resolve/Health';

export interface ResolveState {
  satiety: number;
  hydration: number;
  deficit: number;
  dehydration: number;
  strain: number;
  warm_until: number;
  stomach: number;
  excess: number;
  weight: number;
  chill: number;
  meal: number;
  servings?: Serving[];
}

type Modifier = { name: [string, string]; physique: number; athletics: number };

// 这些地点有独立的饥渴机制，或在限制行动期间无法正常用餐。
// 矿坑入口设为 mines，地下场所的 Underground Dance 单独用了大写。
const restricted = new Set(['asylum', 'island', 'tower', 'deadwood_reblooms_ghost_ship', 'pirate_ship', 'prison_beach', 'wolf_cave', 'mines', 'underground', 'Underground']);

export default class Resolve implements Module {
  public readonly defaults: ResolveState;
  public readonly food: Food;
  public readonly debug = Debug;
  public readonly health = Health;
  private readonly modifiers: Record<string, Modifier>;

  public constructor(private readonly core: typeof maplebirch) {
    this.defaults = core.yaml.load(yaml) as ResolveState;
    this.modifiers = core.yaml.load(modifiers) as Record<string, Modifier>;
    this.food = new Food(core, this, menu);
  }

  public preInit(): void {
    bindState(this.core, 'Resolve', this.defaults);
  }

  public get frozen(): boolean {
    return !V.Resolve || !!(V.statFreeze || V.replayScene || V.frozenValues);
  }

  public get restricted(): boolean {
    return (
      restricted.has(V.location) ||
      (V.location === 'farm' && V.bus === 'livestock') ||
      /^(?:Asylum|Island(?:er)?|Bird (?:Tower|Hunt)|Great Hawk|Moor Bird|Deadwood Reblooms Bird ?Tower|Livestock|Pregnancy Birth Livestock|Tie Stall Barn Release|Hospital Bed)\b/.test(V.passage)
    );
  }

  public get active(): boolean {
    return !this.frozen && !this.restricted;
  }

  public modifier(skill: 'physique' | 'athletics', value: number, types?: { good: string[]; bad: string[] }): number {
    if (!this.active) return value;
    let change = 0;
    for (const key of Health.effects) {
      const effect = this.modifiers[key];
      const points = effect[skill];
      if (!points) continue;
      change += points;
      types?.[points > 0 ? 'good' : 'bad'].pushUnique(`<bdi class="deadwood-reblooms-resolve-effect">${lanSwitch(...effect.name)}</bdi>`);
    }
    return change ? Math.floor((value * (100 + Math.max(-30, change))) / 100) : value;
  }

  public eat(key: string, portions = 1, straw = false): void {
    if (!this.active || !Health.diet || (!straw && V.worn.face.type.includes('gag'))) return;
    const serving = this.food.profile(key.replaceAll(' ', '_'));
    if (serving) Food.meal(serving, portions);
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Resolve: Resolve;
  }
}
