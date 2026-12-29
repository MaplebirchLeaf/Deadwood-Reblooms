export interface WhitneyState {
  arc_stage: number;
  turf_choice: '' | 'speak' | 'fight' | 'watch';
  arc_day: number;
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

  public get pier(): boolean {
    return (
      this.ready &&
      V.whitneyromance === 1 &&
      V.location === 'mer_pier' &&
      V.exposed <= 0 &&
      V.Romance.whitney.pier_day !== Time.days &&
      V.daily.fishing?.fishingPier?.whitney?.phase === 'idle' &&
      !['dusk', 'night'].includes(Weather.dayState)
    );
  }

  public get park(): boolean {
    return this.ready && V.location === 'park' && Time.dayState === 'day' && V.exposed <= 0 && V.Romance.whitney.park_day !== Time.days;
  }

  public get room(): boolean {
    return this.ready && V.whitneyromance === 1 && V.location === 'flats' && (Time.dayState === 'dawn' || Time.dayState === 'day') && !whitneyHasFriendsOver();
  }

  public get sheds(): boolean {
    if (!this.ready || !Time.schoolDay || V.schoolstate !== 'afternoon' || V.location !== 'school' || !V.outside || V.exposed > 0 || V.whitneyReunionScene !== undefined) return false;
    const { arc_stage, arc_day } = V.Romance.whitney;
    if (Time.hour >= 17 || (Time.hour === 16 && Time.minute >= 55) || isInPark('whitney')) return false;
    if (arc_stage === 2) return Time.hour >= 16 || Weather.precipitation === 'rain';
    return arc_stage === 3 && arc_day < Time.days && C.npc.Whitney.love >= 25;
  }
}
export default Whitney;
