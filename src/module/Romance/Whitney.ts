export interface WhitneyState {
  aftercare_day: number;
  pier_day: number;
  music_day: number;
  park_day: number;
}
class Whitney {
  private get active(): boolean {
    const whitney = C.npc.Whitney;
    return whitney?.init === 1 && (whitney.state === 'active' || whitney.state === 'rescued');
  }

  private get ready(): boolean {
    return this.active && !(V.nextPassage || V.nextPassageCheck || V.combat || V.possessed || V.eventforced || V.replayScene || V.statFreeze || V.frozenValues);
  }

  public atPier(minutes = 0): boolean {
    const phase = V.daily.fishing?.fishingPier?.whitney?.phase;
    return (
      this.ready &&
      V.whitneyromance === 1 &&
      V.location === 'docks' &&
      V.exposed <= 0 &&
      V.Romance.whitney.pier_day !== Time.days &&
      Time.hour >= 9 &&
      Time.hour * 60 + Time.minute + minutes <= 17 * 60 &&
      Time.dayState !== 'night' &&
      !Time.schoolTime &&
      !isInPark('whitney') &&
      phase !== 'bet' &&
      (phase !== 'idle' || ['dusk', 'night'].includes(Weather.dayState))
    );
  }

  public get park(): boolean {
    return this.ready && V.location === 'park' && Time.dayState === 'day' && V.exposed <= 0 && V.Romance.whitney.park_day !== Time.days;
  }

  public get room(): boolean {
    return this.ready && V.whitneyromance === 1 && V.location === 'flats' && (Time.dayState === 'dawn' || Time.dayState === 'day') && !whitneyHasFriendsOver();
  }

  public reunite(): void {
    const memory = maplebirch.npc.memory('Whitney');
    if (V.Romance.whitney.aftercare_day >= 0 && memory.has('deadwood-reblooms:rescued') && memory.add('deadwood-reblooms:reunited')) {
      maplebirch.SugarCube.Wikifier.wikifyEval("<<earnFeat 'Deadwood Reblooms Whitney Even Now'>>");
    }
  }
}
export default Whitney;
