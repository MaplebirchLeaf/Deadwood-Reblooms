import type Breakthroughs from '../Breakthroughs';

class Exhibitionism {
  public constructor(private readonly breakthroughs: Breakthroughs) {}

  public get comfortable(): boolean {
    if (!V.Breakthroughs || !V.Breakthroughs.traits.exhibitionism || V.exposedRaw < 1) return false;
    return V.exposedRaw >= 2 ? V.uncomfortable.nude === false : V.uncomfortable.underwear === false;
  }

  public get temple(): boolean {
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

  public get max(): boolean {
    return V.Breakthroughs.lock.exhibitionism && V.exhibitionism >= this.breakthroughs.ceiling('exhibitionism');
  }
}

export default Exhibitionism;
