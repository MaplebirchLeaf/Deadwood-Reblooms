import type Breakthroughs from '../Breakthroughs';

class Physique {
  public constructor(private readonly breakthroughs: Breakthroughs) {}

  public get canBreakBindings(): boolean {
    return V.Breakthroughs.traits.physique && !V.Breakthroughs.physique.break_used;
  }

  public preInit(): void {
    this.breakthroughs.core.dynamic.State.add('gate', 'physique-break-bindings', {
      output: 'deadwood-reblooms-physique-break-bindings',
      cond: () => V.Breakthroughs != null && V.combat !== 1 && V.Breakthroughs.traits.physique && window.breakableSoftBinding()
    });
  }
}

export default Physique;
