import foods from '../../assets/resolve/nutrition.json';
import { NUTRITION_CAPACITY as capacity, type NutritionState, type ResolveState } from '../constants/resolve';

export interface FoodEffects {
  satiety: number;
  hydration: number;
  stress?: number;
  tiredness?: number;
  drunk?: number;
  pain?: number;
}

interface FoodProfile extends FoodEffects {
  portable?: boolean;
  drink?: boolean;
}

export type Serving = FoodEffects & { key: string };

const foodProfiles: Record<string, FoodProfile> = foods;
const nativeEffects = ['stress', 'tiredness', 'drunk', 'pain'] as const;

export default class Nutrition {
  public constructor(private readonly core: typeof maplebirch) {}

  public get state(): NutritionState {
    return V.Resolve.nutrition;
  }

  public get active(): boolean {
    return this.core.get('Resolve')?.nutrition === this && Boolean(V.Resolve?.nutrition);
  }

  /** 海岛、巨鹰塔和牲畜区仍使用各自的原版需求。 */
  public get availableHere(): boolean {
    return (
      this.active &&
      !['island', 'tower'].includes(V.location) &&
      !(V.location === 'farm' && V.bus === 'livestock') &&
      !/^(?:Island(?:er)?|Bird|Great Hawk|Moor Bird|Deadwood Reblooms BirdTower|Livestock|Pregnancy Birth Livestock|Tie Stall Barn Release)\b/.test(this.core.passage.title)
    );
  }

  public get canEat(): boolean {
    return (
      this.availableHere &&
      !V.statFreeze &&
      !V.replayScene &&
      !V.combat &&
      !V.dancing &&
      !V.possessed &&
      !V.eventforced &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      V.stress < V.stressmax &&
      !V.worn.face.type.includes('gag') &&
      !window.pcAreArmsBound('both')
    );
  }

  public get percent() {
    return { satiety: (100 * this.state.satiety) / capacity.satiety, hydration: (100 * this.state.hydration) / capacity.hydration };
  }

  private change(satiety: number, hydration: number): void {
    const state = this.state;
    state.satiety = Math.clamp(state.satiety + satiety, 0, capacity.satiety);
    state.hydration = Math.clamp(state.hydration + hydration, 0, capacity.hydration);
  }

  private nourish(satiety: number, hydration: number): void {
    this.change((capacity.satiety * satiety) / 100, (capacity.hydration * hydration) / 100);
  }

  public advance(seconds: number): void {
    if (seconds > 0 && this.availableHere && !V.statFreeze && !V.replayScene) this.change(-seconds, -seconds);
  }

  public init(): void {
    for (const [key, profile] of Object.entries(foodProfiles)) {
      const item = setup.foodstuff[key];
      if (item?.food) item.food.nutrition ??= profile;
    }
  }

  private profile(key: string): FoodProfile | undefined {
    const profile = (setup.foodstuff[key]?.food?.nutrition ?? foodProfiles[key]) as FoodProfile | undefined;
    if (profile && [profile.satiety, profile.hydration].every(value => Number.isFinite(value) && Math.abs(value) <= 100)) return profile;
  }

  /** 场景已有饮食动作和人物收益时，只补同一份食物的饱腹与饮水。 */
  public restore(key: string, count = 1): void {
    if (!this.availableHere || V.statFreeze || V.replayScene) return;
    const profile = this.profile(key.replaceAll(' ', '_'));
    if (profile) this.nourish(profile.satiety * count, profile.hydration * count);
  }

  public name(key: string): string {
    const { name, recipe, singular } = setup.foodstuff[key];
    const translated = [recipe?.recipe_name, singular, name].find(value => value && /\p{Script=Han}/u.test(value));
    return lanSwitch(name, translated ?? this.core.auto(name));
  }

  public portable(key: string): boolean {
    const item = setup.foodstuff[key];
    if (!item || item.food?.tags?.some(tag => tag === 'aphrodisiac' || tag === 'tainted')) return false;
    const profile = this.profile(key);
    return Boolean(profile && (profile.portable || item.category === 'dish' || item.category === 'fruit'));
  }

  public portion(key: string) {
    const item = setup.foodstuff[key];
    const profile = this.profile(key);
    if (!profile || !this.portable(key)) return;
    const drink = !!profile.drink || item.prop_folder === 'drink' || !!item.food?.tags?.includes('drink');
    const percent = this.percent;
    // 疲劳和压力恢复只计算实际吃下或喝下的部分，避免在已经饱足时靠连点清空状态。
    const needs = profile.satiety > 0 ? 'satiety' : 'hydration';
    const recovery = profile[needs] > 0 ? Math.clamp((100 - percent[needs]) / profile[needs], 0, 1) : 0;
    const effects: FoodEffects = { satiety: profile.satiety, hydration: profile.hydration };
    for (const stat of nativeEffects) {
      const value = profile[stat];
      if (!Number.isFinite(value) || !value) continue;
      if (stat === 'stress' && value < 0 && this.core.get('MoreTransformations')?.Undead.active) continue;
      effects[stat] = (stat === 'tiredness' || stat === 'stress') && value < 0 ? value * recovery : value;
    }
    return { effects, drink, blocked: (effects.drunk ?? 0) > 0 && playerIsPregnant() && playerAwareTheyArePregnant() };
  }

  public available(key: string): number {
    return this.core.get('Countryside')?.orchard.unpromisedFruit(key) ?? V.foodstuff[key]?.amount ?? 0;
  }

  private consumePortion({ key, satiety, hydration, ...effects }: Serving): void {
    if (!(this.available(key) >= 1)) return;
    V.foodstuff[key].amount--;
    this.nourish(satiety, hydration);
    const changes = nativeEffects
      .filter(stat => effects[stat])
      .map(stat => `<<${stat} ${effects[stat]}>>`)
      .join('');
    if (changes) this.core.SugarCube.Wikifier.wikifyEval(changes);
  }

  public consume(key: string): boolean {
    if (!this.canEat || !(this.available(key) >= 1)) return false;
    const portion = this.portion(key);
    if (!portion || portion.blocked) return false;
    const { State } = this.core.SugarCube;
    const entry = State.history[State.activeIndex]?.variables.Resolve as ResolveState | undefined;
    if (!entry?.nutrition) return false;
    // 每次按下链接各记一份。恢复顺序决定了状态上限和醉酒溢出怎样结算。
    const serving = { key, ...portion.effects };
    (entry.nutrition.servings ??= []).push(serving);
    this.consumePortion(serving);
    return true;
  }

  public replayInventory(): void {
    const servings = V.Resolve?.nutrition?.servings;
    if (!servings) return;
    delete this.state.servings;
    if (this.availableHere && !V.statFreeze && !V.replayScene) for (const serving of servings) this.consumePortion(serving);
  }
}
