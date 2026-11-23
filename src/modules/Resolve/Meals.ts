import type Resolve from '../Resolve';
import nutrition from '../../assets/food-nutrition.json';

type Nutrition = { satiety: number; hydration: number };

export default class Meals {
  public constructor(private readonly resolve: Resolve) {}

  public init(): void {
    for (const [key, [satiety, hydration]] of Object.entries(nutrition)) {
      const item = setup.foodstuff[key];
      if (!item) continue;
      const food = (item.food ??= { tags: [] });
      food.nutrition ??= { satiety, hydration } satisfies Nutrition;
    }
  }

  private profile(key: string): Nutrition | undefined {
    const food = setup.foodstuff?.[key]?.food;
    // 原版苹果、面包等也能当鱼饵，食用只看营养配置与食品标签。
    if (!food || food.tags?.some(tag => ['alcohol', 'aphrodisiac', 'tainted'].includes(tag))) return;
    const profile = food.nutrition as Nutrition | undefined;
    if (profile && [profile.satiety, profile.hydration].every(value => Number.isFinite(value) && value >= 0 && value <= 100)) return profile;
  }

  public restore(key: string): void {
    const profile = this.profile(key);
    if (profile && this.resolve.needsAvailable && !V.statFreeze && !V.replayScene) this.resolve.nourishPercent(profile.satiety, profile.hydration);
  }
}
