// ./src/modules/Breakthroughs/Physique.ts

import type Breakthroughs from '../Breakthroughs';

class Physique {
  public constructor(private readonly breakthroughs: Breakthroughs) {}

  public get requirements(): boolean[] {
    return [
      V.physique >= this.breakthroughs.normalCeiling('physique'),
      V.feats?.currentSave?.['Panic Room'] != null,
      V.feats?.currentSave?.['Heroic Victory'] != null,
      V.feats?.currentSave?.['Farm Protector'] != null,
      V.feats?.currentSave?.['Pound Liberator'] != null
    ];
  }

  public get unlock(): boolean {
    return !V.Breakthroughs.lock.physique && this.requirements.every(Boolean);
  }

  public get max(): boolean {
    return V.Breakthroughs.lock.physique && V.physique >= this.breakthroughs.ceiling('physique');
  }

  public get canBreakBindings(): boolean {
    return V.Breakthroughs.traits.physique && !V.Breakthroughs.physique.break_used;
  }

  public outsideBreak(): boolean {
    if (V.combat === 1 || !V.Breakthroughs.traits.physique) return false;
    V.Breakthroughs.physique.break_used = false;
    return window.breakableSoftBinding();
  }

  public preInit(): void {
    this.breakthroughs.core.dynamic.regStateEvent('gate', 'physique-unlock', {
      output: 'deadwood-reblooms-unlock "physique"',
      cond: () => V.Breakthroughs != null && this.unlock
    });

    this.breakthroughs.core.dynamic.regStateEvent('gate', 'physique-break-bindings', {
      output: 'deadwood-reblooms-physique-break-bindings',
      cond: () => V.Breakthroughs != null && this.outsideBreak()
    });
  }
}

export default Physique;
