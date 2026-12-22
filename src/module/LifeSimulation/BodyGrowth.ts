import type Gym from './Gym';

export interface BodyGrowthState {
  mode: 'gym' | 'clinic' | null;
  base: number;
  progress: number;
  training_day: number;
  settled_day: number;
  notice: 'grown' | 'interrupted' | null;
}

export default class BodyGrowth {
  public constructor(
    private readonly core: typeof maplebirch,
    private readonly gym: Gym,
    private readonly physique: number[]
  ) {}

  public preInit(): void {
    const { dynamic } = this.core;
    dynamic.Time.add('onDay', ':deadwood-reblooms-body-growth', { exact: true, action: () => this.settle() });
    dynamic.Time.add('onTimeTravel', ':deadwood-reblooms-body-growth-travel', {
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

  public get duration(): number {
    return this.state.mode === 'clinic' ? 14 : 30;
  }

  public get remaining(): number {
    return Math.max(0, this.duration - this.state.progress);
  }

  public get canVisitClinic(): boolean {
    return V.location === 'hospital' && V.combat !== 1 && V.exposed <= 0 && V.stress < V.stressmax;
  }

  public get canStart(): boolean {
    return !this.active && this.physique[V.bodysize + 1] !== undefined;
  }

  public get canAffordClinic(): boolean {
    const finance = this.core.get('Finance');
    return finance ? finance.payment.canPay(this.clinicPrice, 'hospitalBodyGrowth') : V.money >= this.clinicPrice;
  }

  public start(mode: 'gym' | 'clinic'): boolean {
    if (!this.canStart) return false;
    if (mode === 'gym' ? !this.gym.canConsult : !this.canVisitClinic || !this.canAffordClinic) return false;
    if (mode === 'clinic') this.core.SugarCube.Wikifier.wikifyEval(`<<money -${this.clinicPrice} 'hospitalBodyGrowth'>>`);
    Object.assign(this.state, { mode, base: V.bodysize, progress: 0, settled_day: this.gym.day, notice: null });
    return true;
  }

  public stop(): void {
    this.state.mode = null;
    this.state.progress = 0;
  }

  public train(): void {
    if (this.state.mode !== 'gym' || this.state.training_day === this.gym.day) return;
    this.state.training_day = this.gym.day;
    this.advance(1);
  }

  private settle(): void {
    if (this.state.mode !== 'clinic' || this.gym.day <= this.state.settled_day) return;
    const days = this.gym.day - this.state.settled_day;
    this.state.settled_day = this.gym.day;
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
    const previous = V.physiquesize;
    V.bodysize++;
    V.physiquesize = this.physique[V.bodysize];
    V.physique *= V.physiquesize / previous;
    this.stop();
    this.state.notice = 'grown';
  }
}
