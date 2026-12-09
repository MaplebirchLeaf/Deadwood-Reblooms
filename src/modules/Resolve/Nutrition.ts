import foods from '../../assets/resolve/nutrition.json';
import type { NutritionState, ResolveState } from '../constants/resolve';
import templates from '../StateTemplates';

const { satiety, hydration } = templates.Resolve.nutrition;
const capacity = { satiety, hydration };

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
type Need = keyof typeof capacity;

const foodProfiles: Record<string, FoodProfile> = foods;
const nativeEffects = ['stress', 'tiredness', 'drunk', 'pain'] as const;

const hour = 3600;
const shortage = {
  satiety: { limit: capacity.satiety * 0.15, grace: 4 * hour, fatigue: 20 },
  hydration: { limit: capacity.hydration * 0.15, grace: 4 * hour, fatigue: 30 }
};

function setLevel(state: NutritionState, need: Need, value: number): void {
  state[need] = Math.clamp(value, 0, capacity[need]);
  if (state.low_time && state[need] >= shortage[need].limit) state.low_time[need] = 0;
}

function nourish(state: NutritionState, satiety: number, hydration: number): void {
  setLevel(state, 'satiety', state.satiety + (capacity.satiety * satiety) / 100);
  setLevel(state, 'hydration', state.hydration + (capacity.hydration * hydration) / 100);
}

function consumePortion(core: typeof maplebirch, state: NutritionState, serving: Serving): boolean {
  const item = V.foodstuff?.[serving.key];
  if (!item || !(item.amount >= 1)) return false;
  item.amount--;
  nourish(state, serving.satiety, serving.hydration);
  let changes = '';
  for (const stat of nativeEffects) {
    const value = serving[stat];
    if (value) changes += `<<${stat} ${value}>>`;
  }
  if (changes) core.SugarCube.Wikifier.wikifyEval(changes);
  return true;
}

export function registerInventoryReplay(core: typeof maplebirch): void {
  let activation: typeof core.SugarCube.State.active | undefined;
  let pending: Serving[] | undefined;
  $(document).on(':historyupdate.deadwood-reblooms-nutrition', () => {
    // 入口快照留作重演，但活动副本不能把记录复制进下一段，即使正文提前跳转。
    const state = V.Resolve?.nutrition;
    pending = state?.servings;
    activation = undefined;
    if (!state || !pending) return;
    delete state.servings;
    activation = core.SugarCube.State.active;
  });
  core.on(':passagerender', () => {
    if (!pending) return;
    const portions = pending;
    const moment = activation;
    pending = undefined;
    activation = undefined;
    const state = V.Resolve?.nutrition;
    // 正文先还原库存。停用模块只禁止新操作，不撤销已经吃下的份量。
    if (!state || moment !== core.SugarCube.State.active) return;
    for (const serving of portions) consumePortion(core, state, serving);
  });
}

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

  public get tracking(): boolean {
    return this.availableHere && !V.statFreeze && !V.replayScene;
  }

  public get canEat(): boolean {
    return (
      this.tracking &&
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

  public get canBeg(): boolean {
    const street: unknown = V.bus;
    return (street === 'domus' || street === 'danube') && this.tracking && !V.nextPassage && !V.nextPassageCheck && this.state.doorstep_days[street] !== Time.date.midnight.timeStamp;
  }

  public tiring(need: Need): boolean {
    return this.tracking && this.state[need] < shortage[need].limit && (this.state.low_time?.[need] ?? 0) >= shortage[need].grace;
  }

  public get focus(): number {
    return 1 - (Number(this.tiring('satiety')) + Number(this.tiring('hydration'))) * 0.05;
  }

  public setPercent(need: Need, percent: number): void {
    if (!this.tracking || !Object.hasOwn(capacity, need) || !Number.isFinite(percent)) return;
    setLevel(this.state, need, (capacity[need] * percent) / 100);
    this.core.SugarCube.UIBar.update();
  }

  private drain(need: Need, seconds: number): number {
    const state = this.state;
    const low = (state.low_time ??= { satiety: 0, hydration: 0 });
    const { limit, grace } = shortage[need];
    const rate = capacity[need] / (24 * hour);
    const previous = state[need];
    const alreadyLow = previous >= limit ? 0 : low[need];
    const newlyLow = Math.max(0, seconds - Math.max(0, (previous - limit) / rate));
    state[need] = Math.clamp(previous - seconds * rate, 0, capacity[need]);
    low[need] = Math.min(grace, alreadyLow + newlyLow);
    return Math.max(0, newlyLow - (grace - alreadyLow));
  }

  public advance(seconds: number): void {
    if (!Number.isFinite(seconds) || seconds <= 0 || !this.tracking) return;
    const hunger = this.drain('satiety', seconds);
    const thirst = this.drain('hydration', seconds);
    const fatigue = (hunger * shortage.satiety.fatigue + thirst * shortage.hydration.fatigue) / hour;
    // 原版疲劳溢出会变成压力和创伤，只把额外负担加到上限为止。
    if (fatigue > 0 && Number.isFinite(V.tiredness) && V.tiredness < C.tiredness.max) V.tiredness = Math.min(C.tiredness.max, V.tiredness + fatigue);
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
  public restore(key: string, count = 1): boolean {
    if (!this.tracking) return false;
    const profile = this.profile(key.replaceAll(' ', '_'));
    if (!profile) return false;
    nourish(this.state, profile.satiety * count, profile.hydration * count);
    return true;
  }

  public meal(key: string, count = 1) {
    const lunch = key === 'school_lunch';
    if (!this.tracking || (lunch ? V.daily.school.lunchEaten : V.daily.cafeEaten) !== 1) return;
    const field = lunch ? 'lunch_day' : 'cafe_day';
    const day = Time.date.midnight.timeStamp;
    if (this.state[field] === day) return;
    const before = this.percent;
    if (!this.restore(key, count)) return;
    this.state[field] = day;
    const after = this.percent;
    return { satiety: after.satiety - before.satiety, hydration: after.hydration - before.hydration };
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
    const needs = (drink && profile.hydration > 0) || profile.satiety <= 0 ? 'hydration' : 'satiety';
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
    return this.core.get('Countryside')?.inventory.available(key) ?? V.foodstuff[key]?.amount ?? 0;
  }

  public consume(key: string): boolean {
    if (!this.canEat || !(this.available(key) >= 1)) return false;
    const portion = this.portion(key);
    if (!portion || portion.blocked) return false;
    const { State } = this.core.SugarCube;
    const entry = State.current?.variables.Resolve as ResolveState | undefined;
    if (!entry?.nutrition) return false;
    const serving = { key, ...portion.effects };
    if (!consumePortion(this.core, this.state, serving)) return false;
    // 只记入当前入口。按点击顺序重演，保留状态上限和醉酒溢出的结算。
    (entry.nutrition.servings ??= []).push(serving);
    return true;
  }
}
