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
  garden_day?: number;
  pool_day?: number;
  safety_walk?: 'agreed' | 'done';
  lake_day?: number;
  docks_day?: number;
  dock_receipt?: 'owed' | 'returned';
  estate_day?: number;
  talk_topics?: string[];
}

export default abstract class Courtship {
  private readonly id: Lowercase<Partner>;

  protected constructor(
    protected readonly core: typeof maplebirch,
    public readonly name: Partner,
    private readonly love: readonly [first: number, close: number, ask: number],
    public readonly minTrust?: number
  ) {
    this.id = name.toLowerCase() as Lowercase<Partner>;
  }

  public preInit(config: Parameters<typeof maplebirch.npc.add>[1] = {}): void {
    this.core.npc.add({ nam: this.name }, { ...config, loveInterest: true, romance: [() => this.state?.together === true] });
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
    const { love, trust } = C.npc[this.name];
    if (!state) return love >= this.love[0] ? 'first' : undefined;
    if (state.together || state.stage === 'together') return state.story ? 'together' : 'story';
    if (love < this.love[1]) return;
    const trusted = this.minTrust === undefined || trust >= this.minTrust;
    if (state.paused) return trusted ? 'friends' : 'close';
    if (state.stage !== 'close') return 'close';
    if (love >= this.love[2] && !state.story) return 'story';
    if (!trusted) return 'close';
    if (love >= this.love[2]) return 'ask';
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
    if (!this.ready || V.passage !== `Deadwood Reblooms ${this.name} Date Ask` || state?.pending !== 'ask' || state.day !== Time.days) return false;
    if (yes && this.minTrust !== undefined && C.npc[this.name].trust < this.minTrust) return false;
    delete state.pending;
    if (yes) {
      state.together = true;
      state.stage = 'together';
      this.core.SugarCube.Wikifier.wikifyEval(`<<loveInterestAdd '${this.name}'>>`);
    } else state.paused = true;
    return true;
  }

  public get canResume(): boolean {
    const state = this.state;
    if (!this.ready || !state?.paused || state.day !== Time.days) return false;
    const { love, trust } = C.npc[this.name];
    return love >= this.love[2] && (this.minTrust === undefined || trust >= this.minTrust);
  }

  public resume(): boolean {
    const state = this.state;
    if (!state || !this.canResume || V.passage !== `Deadwood Reblooms ${this.name} Date Friends`) return false;
    delete state.paused;
    state.pending = 'ask';
    return true;
  }
}
