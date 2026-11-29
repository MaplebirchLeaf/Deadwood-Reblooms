import type Breakthroughs from '../Breakthroughs';

class Beauty {
  public constructor(private readonly breakthroughs: Breakthroughs) {}

  public get seductionBonus(): number {
    return V.Breakthroughs?.traits.beauty ? 2000 : 0;
  }

  private get unadorned(): boolean {
    const makeup = V.makeup ?? {};
    return !makeup.lipstick && !makeup.eyeshadow && !makeup.mascara && !makeup.blusher && !makeup.concealer && !makeup.eyelenses?.left && !makeup.eyelenses?.right;
  }

  public get alluring(): boolean {
    return V.baseAllure >= 7000 && V.outside === 1 && !Time.isBloodMoon();
  }

  public get requirements(): boolean[] {
    return [
      V.beauty >= this.breakthroughs.normalCeiling('beauty'),
      Boolean(V.feats?.currentSave?.Alluring != null || this.alluring),
      V.fame.model >= 1000,
      this.unadorned,
      !V.worn.face.type.includes('mask')
    ];
  }

  public get unlock(): boolean {
    return !V.Breakthroughs.lock.beauty && this.requirements.every(Boolean);
  }

  public get max(): boolean {
    return V.Breakthroughs.lock.beauty && V.beauty >= this.ceiling;
  }

  private get baseFloor(): number {
    if (V.Breakthroughs?.traits.incorrigible) return this.breakthroughs.ceiling('beauty');
    return V.Breakthroughs?.traits.beauty ? this.breakthroughs.normalCeiling('beauty') : 0;
  }

  private get baseCeiling(): number {
    return V.Breakthroughs?.lock.beauty ? this.breakthroughs.ceiling('beauty') : this.breakthroughs.normalCeiling('beauty');
  }

  public get floor(): number {
    return this.breakthroughs.divineTransformations.beautyCeiling(this.baseFloor);
  }

  public get ceiling(): number {
    return this.breakthroughs.divineTransformations.beautyCeiling(this.baseCeiling);
  }

  /** 原版增减落在基础值，当前形态的加成随本次结算替换。 */
  public change(amount = 0): boolean {
    const state = V.Breakthroughs?.divine_transformations;
    const current = Number(V.beauty);
    if (!state || !Number.isFinite(current)) return false;
    const base = Math.clamp(current - (Number(state.beauty_bonus) || 0) + amount, this.baseFloor, this.baseCeiling);
    const total = this.breakthroughs.divineTransformations.beautyCeiling(base);
    V.beauty = total;
    state.beauty_bonus = Math.round(total - base);
    return true;
  }

  public preInit(): void {
    this.breakthroughs.core.dynamic.regStateEvent('gate', 'beauty-unlock', {
      output: 'deadwood-reblooms-unlock "beauty"',
      cond: () => V.Breakthroughs != null && this.unlock
    });
  }
}

export default Beauty;
