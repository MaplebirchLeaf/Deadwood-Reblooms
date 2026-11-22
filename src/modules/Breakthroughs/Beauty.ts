// ./src/modules/Breakthroughs/Beauty.ts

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
    return V.Breakthroughs.lock.beauty && V.beauty >= this.breakthroughs.ceiling('beauty');
  }

  public get floor(): number {
    if (V.Breakthroughs.traits.incorrigible) return this.breakthroughs.divineTransformations.beautyCeiling(this.breakthroughs.ceiling('beauty'));
    return V.Breakthroughs.traits.beauty ? this.breakthroughs.divineTransformations.beautyCeiling(this.breakthroughs.normalCeiling('beauty')) : 0;
  }

  public preInit(): void {
    this.breakthroughs.core.dynamic.regStateEvent('gate', 'beauty-unlock', {
      output: 'deadwood-reblooms-unlock "beauty"',
      cond: () => V.Breakthroughs != null && this.unlock
    });
  }
}

export default Beauty;
