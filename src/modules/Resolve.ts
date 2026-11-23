import Module from './Module';
import Meals from './Resolve/Meals';
import stages from '../assets/resolve.json';

const needsCapacity = { satiety: 16 * 3600, hydration: 12 * 3600 };

/** 理智承受超自然经历，恐惧与入迷共用心绪，压力与创伤沿用原版。 */
export default class Resolve extends Module {
  public readonly meals = new Meals(this);

  public constructor(core: typeof maplebirch) {
    super(core, 'Resolve', {
      sanity: 1000,
      mood: 0,
      recovery: { day: -1, spent: 0 },
      cooldown_until: 0,
      mirror: false,
      insight: -1,
      needs: { ...needsCapacity, lunch_day: -1, cafe_day: -1 },
      episode: null as null | { passage: string; mood: number; needs_effects?: boolean }
    });
  }

  public override preInit(): void {
    super.preInit();
    this.core.dynamic.regTimeEvent('onAfter', ':deadwood-resolve-needs', {
      action: ({ sec = 0 }) => {
        if (sec > 0 && this.needsAvailable && !V.statFreeze && !V.replayScene) this.nourish(-sec, -sec);
      }
    });
  }

  public get state() {
    return V.Resolve;
  }

  public get active(): boolean {
    return Boolean(this.core.get('Resolve') === this && this.state && Number.isFinite(this.state.sanity) && Number.isFinite(this.state.mood));
  }

  public get free(): boolean {
    return this.active && !V.statFreeze && !V.replayScene && !V.combat && !V.possessed && !V.eventforced && !V.nextPassage && !V.nextPassageCheck && V.stress < V.stressmax;
  }

  /** 海岛、巨鹰塔与牲畜区沿用原版的局部需求，普通农场仍按日常结算。 */
  public get needsAvailable(): boolean {
    return (
      this.active &&
      !['island', 'tower'].includes(V.location) &&
      !(V.location === 'farm' && V.bus === 'livestock') &&
      !/^(?:Island(?:er)?|Bird|Great Hawk|Moor Bird|Deadwood Reblooms BirdTower|Livestock|Pregnancy Birth Livestock|Tie Stall Barn Release)\b/.test(this.core.passage.title)
    );
  }

  public get needsPercent() {
    const { satiety, hydration } = this.state.needs;
    return { satiety: (100 * satiety) / needsCapacity.satiety, hydration: (100 * hydration) / needsCapacity.hydration };
  }

  /** 以剩余秒数计，短动作、长休息和跨日共用一次结算。 */
  public nourish(food: number, water: number): void {
    const needs = this.state.needs;
    needs.satiety = Math.clamp(needs.satiety + food, 0, needsCapacity.satiety);
    needs.hydration = Math.clamp(needs.hydration + water, 0, needsCapacity.hydration);
  }

  public nourishPercent(satiety: number, hydration: number): void {
    this.nourish((needsCapacity.satiety * satiety) / 100, (needsCapacity.hydration * hydration) / 100);
  }

  public readonly stages = stages;

  public get stage() {
    return stages.reduce((current, stage) => (this.state.sanity >= stage.min ? stage : current), stages[0]);
  }

  public get learning(): number {
    return this.active ? this.stage.learning : 1;
  }

  public get knowledge(): number {
    return this.active ? this.stage.judgement : 1;
  }

  public get intensity(): number {
    return Math.abs(this.state.mood);
  }

  public get distraction(): number {
    return this.active ? Math.clamp((this.intensity - 200) / 800, 0, 1) : 0;
  }

  public get willpower(): number {
    return 1 - 0.25 * this.distraction;
  }

  public get alertness(): number {
    return this.active ? Math.clamp((this.state.mood - 200) / 800, 0, 1) : 0;
  }

  public get stressGain(): number {
    return 1 + 0.25 * this.alertness;
  }

  public get controlRecovery(): number {
    return 1 - 0.25 * this.alertness;
  }

  /** 保持自控时，恐惧让人留意动静，沿用原版听觉判断。 */
  public get vigilant(): boolean {
    return this.active && this.state.mood >= 400 && V.controlled === 1;
  }

  /** 入迷只加快明确的异常研究。 */
  public get research(): number {
    return this.active ? 1 - 0.25 * Math.clamp((-this.state.mood - 200) / 800, 0, 1) : 1;
  }

  public get escape(): number {
    return 1 - 0.25 * this.alertness;
  }

  /** 显示与检定共用倍率，不改原始能力，也不在查询时消耗心绪。 */
  public skill(skill: string): number {
    if (skill === 'willpower') return this.willpower;
    if (['science', 'maths', 'english', 'history'].includes(skill)) return this.knowledge;
    if (['athletics', 'skulduggery'].includes(skill) && V.stalk && V.NPCList[0]?.state === 'stalk') return 1 / this.escape;
    return 1;
  }

  public get canCalm(): boolean {
    return this.free && this.intensity >= 400 && Time.date.timeStamp >= this.state.cooldown_until;
  }

  private get ascended(): boolean {
    return Boolean(this.core.get('Finance')?.company.ascension.active);
  }

  /** 三位一体减轻四分之一，飞升减半，取较强一项而不叠加。 */
  private get resistance(): number {
    if (this.ascended) return 0.5;
    return this.core.get('Breakthroughs')?.divineTransformations.trinity ? 0.75 : 1;
  }

  private get sensitivity(): number {
    return 1.25 - (this.state.sanity + 500) / 3000;
  }

  public get modifier(): number {
    return this.sensitivity * this.resistance;
  }

  /** 先按当时理智抵消已有心绪，抗性只减轻新增负担，不削弱平复与恢复。 */
  public change(sanity = 0, mood = 0): void {
    if (!this.active || !Number.isFinite(sanity) || !Number.isFinite(mood)) return;
    const resistance = this.resistance;
    const incoming = mood * this.sensitivity;
    const cancelled = this.state.mood * incoming < 0 ? Math.min(this.intensity, Math.abs(incoming)) : 0;
    this.state.mood = Math.clamp(this.state.mood + Math.sign(incoming) * (cancelled + (Math.abs(incoming) - cancelled) * resistance), -1000, 1000);
    this.state.sanity = Math.clamp(this.state.sanity + sanity * (sanity < 0 ? resistance : 1), -500, 1000);
  }

  /** 日常恢复共用每日额度，心绪只向零平复，不占额度。 */
  public rest(sanity = 0, mood = 0): void {
    if (!this.active || !Number.isFinite(sanity) || sanity < 0 || !Number.isFinite(mood)) return;
    const day = Math.floor(Time.days);
    const recovery = this.state.recovery;
    if (recovery.day !== day) Object.assign(recovery, { day, spent: 0 });
    const base = Math.min(sanity, Math.max(0, (this.ascended ? 60 : 30) - recovery.spent), 1000 - this.state.sanity);
    recovery.spent += base;
    this.change(base);
    this.state.mood -= Math.sign(this.state.mood) * Math.min(this.intensity, Math.max(0, -mood));
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Resolve: Resolve;
  }
}
