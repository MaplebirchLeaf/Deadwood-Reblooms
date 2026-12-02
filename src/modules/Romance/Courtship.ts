type Partner = 'Mason' | 'Wren';
export type Visit = 'first' | 'close' | 'story' | 'ask' | 'friends' | 'together';
type StoryChoice = 'open' | 'private';

export interface DateProgress {
  day: number;
  together: boolean;
  stage?: 'pursued' | 'close' | 'together';
  story?: StoryChoice;
  pending?: 'story' | 'ask';
  paused?: true;
  followup?: true;
  trust?: number;
  garden_day?: number;
  pool_day?: number;
  lake_day?: number;
  docks_day?: number;
  estate_day?: number;
}

export default abstract class Courtship {
  private readonly id: Lowercase<Partner>;

  protected constructor(
    protected readonly core: typeof maplebirch,
    public readonly name: Partner,
    private readonly love: readonly [first: number, close: number, ask: number]
  ) {
    this.id = name.toLowerCase() as Lowercase<Partner>;
  }

  public preInit(): void {
    this.core.npc.add({ nam: this.name }, { loveInterest: true, romance: [() => this.state?.together === true] });
  }

  public get state(): DateProgress | undefined {
    return V.Romance?.dates?.[this.id];
  }

  protected get ready(): boolean {
    const npc = C.npc[this.name];
    return !!V.Romance && npc?.init === 1 && npc.state === 'active' && !V.combat && !V.replayScene && !V.statFreeze && !V.frozenValues && !V.nextPassage && !V.nextPassageCheck;
  }

  protected abstract get here(): boolean;

  public offer(): Visit | undefined {
    if (!this.ready || !this.here) return;
    const state = this.state;
    if (state?.day === Time.days) return;
    const love = C.npc[this.name].love;
    if (!state) return love >= this.love[0] ? 'first' : undefined;
    if (state.together || state.stage === 'together') return state.story ? 'together' : 'story';
    if (state.paused) return love >= this.love[1] ? 'friends' : undefined;
    if (!state.stage || state.stage === 'pursued') return love >= this.love[1] ? 'close' : undefined;
    if (love >= this.love[2]) return state.story ? 'ask' : 'story';
  }

  public meet(visit: Visit): boolean {
    if (this.offer() !== visit) return false;
    const dates = (V.Romance.dates ??= {});
    const previous = dates[this.id];
    const together = previous?.together === true || previous?.stage === 'together';
    const next: DateProgress = { ...previous, day: Time.days, together, stage: together ? 'together' : visit === 'first' ? 'pursued' : 'close' };
    if (visit === 'story' || visit === 'ask') next.pending = visit;
    else delete next.pending;
    dates[this.id] = next;
    return true;
  }

  public remember(choice: StoryChoice): boolean {
    const state = this.state;
    if (!this.ready || V.passage !== `Deadwood Reblooms ${this.name} Date Story` || state?.pending !== 'story' || state.story) return false;
    state.story = choice;
    delete state.pending;
    return true;
  }

  public decide(yes: boolean): boolean {
    const state = this.state;
    if (!this.ready || V.passage !== `Deadwood Reblooms ${this.name} Date Ask` || !state || state.together || state.paused || state.day !== Time.days) return false;
    if (state.story && state.pending !== 'ask') return false;
    delete state.pending;
    if (yes) {
      state.together = true;
      state.stage = 'together';
      this.core.SugarCube.Wikifier.wikifyEval(`<<loveInterestAdd '${this.name}'>>`);
    } else state.paused = true;
    return true;
  }

  public get canResume(): boolean {
    return this.ready && this.state?.paused === true && this.state.day === Time.days && C.npc[this.name].love >= this.love[2];
  }

  public resume(): boolean {
    const state = this.state;
    if (!state || !this.canResume || V.passage !== `Deadwood Reblooms ${this.name} Date Friends`) return false;
    delete state.paused;
    state.pending = 'ask';
    return true;
  }
}
