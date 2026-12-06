import Module from './Module';
import stages from '../assets/resolve/stages.json';
import Medicine from './Resolve/Medicine';
import Nutrition from './Resolve/Nutrition';
import templates from './StateTemplates';

const defaults = templates.Resolve;

export default class Resolve extends Module {
  public readonly nutrition = new Nutrition(this.core);
  public readonly medicine = new Medicine(this.core);

  public constructor(core: typeof maplebirch) {
    super(core, 'Resolve');
  }

  public override preInit(): void {
    super.preInit();
    this.medicine.preInit();
    this.core.dynamic.regTimeEvent('onAfter', ':deadwood-reblooms-nutrition', { action: ({ sec = 0 }) => this.nutrition.advance(sec) });
  }

  protected override fill(variables: Record<string, any>): void {
    super.fill(variables);
    const state = variables.Resolve;
    if (!Number.isFinite(state.sanity)) state.sanity = defaults.sanity;
    if (!Number.isFinite(state.mood)) state.mood = defaults.mood;
  }

  public get state() {
    return V.Resolve;
  }

  public get active(): boolean {
    return this.core.get('Resolve') === this;
  }

  public get free(): boolean {
    return this.active && !V.statFreeze && !V.replayScene && !V.combat && !V.possessed && !V.eventforced && !V.nextPassage && !V.nextPassageCheck && V.stress < V.stressmax;
  }

  public readonly stages = stages;

  public get stage() {
    return stages.reduce((current, stage) => (this.state.sanity >= stage.min ? stage : current), stages[0]);
  }

  public get learning(): number {
    return this.active ? this.stage.learning * this.nutrition.focus : 1;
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

  public get steadyMind(): boolean {
    return (V.Resolve?.recovery?.comebacks ?? 0) >= 3;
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
    const protection = this.steadyMind ? Math.min(resistance, 0.9) : resistance;
    this.state.sanity = Math.clamp(this.state.sanity + sanity * (sanity < 0 ? protection : 1), -500, 1000);
    if (sanity < 0 && this.state.sanity <= 0 && !this.steadyMind && !V.replayScene && !V.statFreeze) this.state.recovery.shaken = true;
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
    if (base > 0 && recovery.shaken && this.state.sanity >= 400 && !V.replayScene && !V.statFreeze) {
      recovery.shaken = false;
      recovery.comebacks++;
    }
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Resolve: Resolve;
  }
}
