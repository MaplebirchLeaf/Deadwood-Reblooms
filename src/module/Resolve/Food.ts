import type { default as Resolve, ResolveState } from '../Resolve';

export type Serving = Portion & { key: string };

export type Portion = {
  satiety: number;
  hydration: number;
  portable?: boolean;
  drink?: boolean;
  drunk?: number;
  stress?: number;
  tiredness?: number;
  pain?: number;
};

export default class Food {
  private readonly menu: Record<string, Portion>;

  public constructor(
    private readonly core: typeof maplebirch,
    private readonly resolve: Resolve,
    yaml: string
  ) {
    this.menu = core.yaml.load(yaml) as Record<string, Portion>;
  }

  public get free(): boolean {
    return (
      this.resolve.active &&
      !V.combat &&
      !V.dancing &&
      !V.possessed &&
      !V.eventforced &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      V.stress < V.stressmax &&
      !V.worn.face.type.includes('gag') &&
      !pcAreArmsBound('both')
    );
  }

  public profile(key: string): Portion | undefined {
    const item = setup.foodstuff[key];
    const portion = (item?.food?.nutrition as Portion | undefined) ?? this.menu[key];
    const drink = item?.prop_folder === 'drink' || item?.food?.tags?.includes('drink');
    if (portion) return drink && !portion.drink ? { ...portion, drink: true } : portion;
    if (item?.category === 'fruit') return { satiety: 80, hydration: 120 };
    if (item?.category === 'dish') return drink ? { satiety: 0, hydration: 350, drink: true } : { satiety: 300, hydration: 80 };
  }

  public portable(key: string) {
    const item = setup.foodstuff[key];
    const tags = item?.food?.tags ?? [];
    if (!item || tags.includes('tainted') || tags.includes('aphrodisiac')) return;
    const serving = this.profile(key);
    if (serving?.portable || item.category === 'dish' || item.category === 'fruit') return serving;
  }

  public portion(key: string) {
    const serving = this.portable(key);
    if (!serving) return;
    const { drink } = serving;
    const reserved = (this.core.get('Countryside')?.inventory.available(key) ?? V.foodstuff[key].amount) < 1;
    const blocked = serving.drunk && playerIsPregnant() && playerAwareTheyArePregnant();
    // 连同这次进食的实际效果一起重放，读档时不根据当前的诅咒状态重新判定。
    if (!this.resolve.health.diet) return { drink, effects: { key, satiety: 0, hydration: 0 }, reserved, blocked };
    const primary = drink ? 'hydration' : 'satiety';
    const gap = 1000 - V.Resolve[primary];
    const recovery = serving[primary] > 0 && !Food.discomfort(serving) ? Math.min(1, gap / serving[primary]) : 0;
    const effects = { ...serving, key };
    // 吃得下多少就恢复多少。酒劲和辣味照常生效。
    if (effects.stress && effects.stress < 0) effects.stress *= recovery;
    if (effects.tiredness && effects.tiredness < 0) effects.tiredness *= recovery;
    return { drink, effects, reserved, blocked };
  }

  public consume(key: string): boolean {
    if (!this.free) return false;
    const portion = this.portion(key);
    if (!portion || portion.reserved || portion.blocked) return false;
    // 存档从当前段落的入口重演。只把点击顺序记在入口，正文里刚拿到的食物也能正确扣除。
    const entry = (this.core.SugarCube.State.current!.variables.Resolve ??= clone(this.resolve.defaults)) as ResolveState;
    (entry.servings ??= []).push(portion.effects);
    Food.apply(portion.effects);
    return true;
  }

  public static restore(): string {
    const servings = V.Resolve?.servings;
    if (!servings) return '';
    delete V.Resolve.servings;
    for (const serving of servings) {
      if (V.foodstuff[serving.key]?.amount >= 1) Food.apply(serving);
    }
    return '';
  }

  public static discomfort(serving: Portion, portions = 1): number {
    // 正餐能吃下半份就不算硬塞。完全吃撑时仍按整份食量计算不适。
    const stat = serving.drink ? 'hydration' : 'satiety';
    return Math.max(0, Math.round((serving[stat] * portions - 2 * (1000 - V.Resolve[stat])) / 4) / 100);
  }

  public static meal(serving: Portion, portions = 1): void {
    const r = V.Resolve;
    const discomfort = Food.discomfort(serving, portions);
    if (discomfort) {
      r.stomach = Math.min(8 * 3600, r.stomach + Math.round(discomfort * 3600));
      if (V.gamemode === 'soft') window.statChange.stress(discomfort);
      else window.statChange.pain(discomfort);
    }
    const food = serving.satiety * portions;
    const absorbed = Math.clamp(food, 0, 1000 - r.satiety);
    r.deficit = Math.max(0, Math.round((r.deficit - absorbed * 0.4) * 100) / 100);
    const excess = r.satiety + food - 1000;
    if (excess > 0) r.excess = Math.min(650, Math.round((r.excess + excess) * 100) / 100);
    Food.adjust(food, serving.hydration * portions);
  }

  public static adjust(food: number, water: number): void {
    const r = V.Resolve;
    r.satiety = Math.clamp(Math.round((r.satiety + food) * 100) / 100, 0, 1000);
    const before = r.hydration;
    r.hydration = Math.clamp(Math.round((before + water) * 100) / 100, 0, 1000);
    if (r.hydration > before) r.dehydration = Math.max(0, Math.round((r.dehydration - (r.hydration - before)) * 100) / 100);
  }

  private static apply(serving: Serving): void {
    V.foodstuff[serving.key].amount--;
    this.meal(serving);
    let extra = '';
    for (const stat of ['drunk', 'pain', 'stress', 'tiredness'] as const) {
      if (serving[stat]) extra += `<<${stat} ${serving[stat]}>>`;
    }
    if (extra) maplebirch.SugarCube.Wikifier.wikifyEval(extra);
    if (serving.key === 'bread' || serving.key === 'red_wine') maplebirch.get('MoreTransformations')?.vampire.communion(serving.key === 'bread' ? 1 : 0, serving.key === 'red_wine' ? 1 : 0);
  }
}
