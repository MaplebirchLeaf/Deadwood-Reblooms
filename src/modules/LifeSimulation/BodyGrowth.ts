import type Gym from './Gym';
import type { BodyGrowthState } from '../constants/life-simulation';

export default class BodyGrowth {
  public constructor(
    private readonly core: typeof maplebirch,
    private readonly gym: Gym
  ) {}

  public preInit(): void {
    const { dynamic } = this.core;
    dynamic.regTimeEvent('onDay', ':deadwood-reblooms-body-growth', { exact: true, action: () => this.settle() });
    dynamic.regTimeEvent('onTimeTravel', ':deadwood-reblooms-body-growth-travel', {
      cond: data => data.direction === 'forward',
      action: () => this.settle()
    });
  }

  public readonly clinicPrice = 500000;

  public get state(): BodyGrowthState {
    return V.LifeSimulation.body_growth;
  }

  public get active(): boolean {
    return this.state.mode !== null;
  }

  private get duration(): number {
    return this.state.mode === 'clinic' ? 14 : 30;
  }

  public get remaining(): number {
    return Math.max(0, this.duration - this.state.progress);
  }

  public get canVisitClinic(): boolean {
    return V.location === 'hospital' && V.combat !== 1 && V.exposed <= 0 && V.stress < V.stressmax;
  }

  public get canStart(): boolean {
    return !this.active && this.nextSize(this.sizeRules) !== undefined;
  }

  private get sizeRules(): string | undefined {
    return this.core.SugarCube.Story.getAllWidget()
      .find((passage: { title: string; text: string }) => passage.title === 'Widgets variablesStart2')
      ?.text.match(/<<switch \$bodysize>>[\s\S]*?<<\/switch>>/)?.[0];
  }

  private nextSize(rules: string | undefined): number | undefined {
    const sizes = [...(rules?.matchAll(/<<case\s+(-?\d+(?:\.\d+)?)\s*>>/g) ?? [])].map(match => Number(match[1])).sort((a, b) => a - b);
    return sizes.includes(V.bodysize) ? sizes.find(size => size > V.bodysize) : undefined;
  }

  public get canAffordClinic(): boolean {
    const finance = this.core.get('Finance');
    return finance ? finance.canPay(this.clinicPrice, 'hospitalBodyGrowth') : V.money >= this.clinicPrice;
  }

  public start(mode: 'gym' | 'clinic'): boolean {
    if (!this.canStart || (mode !== 'gym' && mode !== 'clinic')) return false;
    if (mode === 'gym' ? !this.gym.canTrain : !this.canVisitClinic || !this.canAffordClinic) return false;
    if (mode === 'clinic') this.core.SugarCube.Wikifier.wikifyEval(`<<money -${this.clinicPrice} 'hospitalBodyGrowth'>>`);
    Object.assign(this.state, { mode, base: V.bodysize, progress: 0, settled_day: Time.days, notice: null });
    return true;
  }

  public stop(): void {
    this.state.mode = null;
    this.state.progress = 0;
  }

  /** 只由成功完成的训练调用，同日多个项目或重进页面不能重复累计。 */
  public train(activity: string, day: number): void {
    // 入场资格在训练开始前检查，完成时不再用营业时间、到期卡或训练后的压力否定结果。
    if (this.state.mode !== 'gym' || !['weights', 'run', 'deck-run'].includes(activity) || day <= this.state.training_day) return;
    const today = Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay);
    if (day !== today && day !== today - 1) return;
    this.state.training_day = day;
    this.advance(1);
  }

  /** 医美按原版游戏日推进，保存游标使读档与同日事件保持幂等。 */
  private settle(): void {
    if (this.state.mode !== 'clinic' || Time.days <= this.state.settled_day) return;
    const days = Time.days - this.state.settled_day;
    this.state.settled_day = Time.days;
    this.advance(days);
  }

  private advance(amount: number): void {
    // 原版事件或作弊已改变体型时，不把旧疗程的目标强行覆盖回去。
    if (V.bodysize !== this.state.base) {
      this.stop();
      this.state.notice = 'interrupted';
      return;
    }
    this.state.progress = Math.min(this.duration, this.state.progress + amount);
    if (this.state.progress < this.duration) return;
    // 复用原版开局的体型结算，不维护另一份上限表，找不到时保留进度。
    const calculation = this.sizeRules;
    const next = this.nextSize(calculation);
    if (!calculation || next === undefined) return;
    const oldMaximum = V.physiquesize;
    V.bodysize = next;
    this.core.SugarCube.Wikifier.wikifyEval(calculation);
    if (oldMaximum > 0) V.physique *= V.physiquesize / oldMaximum;
    this.stop();
    this.state.notice = 'grown';
  }
}
