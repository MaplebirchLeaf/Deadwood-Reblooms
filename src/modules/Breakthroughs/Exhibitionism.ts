// ./src/modules/Breakthroughs/Exhibitionism.ts

import type Breakthroughs from '../Breakthroughs';

class Exhibitionism {
  public constructor(private readonly breakthroughs: Breakthroughs) {}

  public get comfortable(): boolean {
    if (!V.Breakthroughs || !V.Breakthroughs.traits.exhibitionism || V.exposedRaw < 1) return false;
    return V.exposedRaw >= 2 ? V.uncomfortable.nude === false : V.uncomfortable.underwear === false;
  }

  public get canRoamTown(): boolean {
    return this.comfortable;
  }

  public get canRoamTemple(): boolean {
    const aid = this.breakthroughs.core.get('Finance')?.donations.aid;
    return (
      this.comfortable &&
      ['initiate', 'monk', 'priest'].includes(V.temple_rank) &&
      aid?.has('temple') === true &&
      aid.state('temple').privacy === true &&
      V.stress < V.stressmax &&
      !V.combat &&
      !V.possessed &&
      !V.nextPassageCheck &&
      !V.replayScene &&
      !V.statFreeze &&
      !window.isPregnancyEnding()
    );
  }

  public get requirements(): boolean[] {
    return [V.exhibitionism >= this.breakthroughs.normalCeiling('exhibitionism'), (V.swimnudecounter ?? 0) >= 5, V.feats?.currentSave?.['A Lewd Adventure'] != null];
  }

  public get unlock(): boolean {
    return !V.Breakthroughs.lock.exhibitionism && this.requirements.every(Boolean);
  }

  public get max(): boolean {
    return V.Breakthroughs.lock.exhibitionism && V.exhibitionism >= this.breakthroughs.ceiling('exhibitionism');
  }

  public preInit(): void {
    this.breakthroughs.core.dynamic.regStateEvent('gate', 'exhibitionism-unlock', {
      output: 'deadwood-reblooms-unlock "exhibitionism"',
      cond: () => V.Breakthroughs != null && this.unlock
    });
  }
}

export default Exhibitionism;
