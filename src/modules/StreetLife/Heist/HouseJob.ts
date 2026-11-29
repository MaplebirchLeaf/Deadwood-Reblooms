import type Heist from '../Heist';

type Role = 'seat' | 'rail';
export type HouseStage =
  | { stage: 'invited' }
  | { stage: 'ready'; role: Role }
  | { stage: 'table' | 'boxes'; role: Role; night: number }
  | { stage: 'away' | 'paid'; helped: boolean; spoke?: boolean }
  | { stage: 'warned'; thanked_visit?: number }
  | { stage: 'withdrawn' };

export default class HouseJob {
  public constructor(private readonly heist: Heist) {}

  public get state() {
    return this.heist.state.house_job;
  }

  private get casino() {
    return maplebirch.get('LifeSimulation')?.casino;
  }

  public get landry(): boolean {
    if (!this.heist.atLandry) return false;
    if (this.state?.stage === 'away') return true;
    return (
      this.heist.casinoJob &&
      !!this.casino &&
      !this.state &&
      !this.heist.state.betrayed &&
      this.heist.contacts.landryTier > 0 &&
      ['paid', 'returned'].includes(this.heist.state.casino) &&
      !!V.smuggler_pub_wren
    );
  }

  public invite(): void {
    if (this.landry && !this.state && V.passage === 'Deadwood Reblooms House Job') this.heist.state.house_job = { stage: 'invited' };
  }

  private get wrenAtPub(): boolean {
    return !this.heist.wrenAway && V.location === 'underground' && !!V.smuggler_pub_wren && !V.wrenHeist && C.npc.Wren?.state === 'active' && [1, 7].includes(Time.weekDay) && Time.dayState === 'dusk';
  }

  public get withWren(): boolean {
    return this.state?.stage === 'invited' && !!this.casino && this.heist.casinoJob && this.wrenAtPub;
  }

  public agree(role: Role): void {
    if (this.withWren && V.passage === 'Deadwood Reblooms House Partners') this.heist.state.house_job = { stage: 'ready', role };
  }

  public get meeting(): boolean {
    const casino = this.casino;
    const state = this.state;
    if (!casino?.available || !this.heist.casinoJob || !state || !('role' in state)) return false;
    if (state.stage !== 'ready' && state.night === casino.night) return true;
    return casino.wrenPresent && !casino.holdem.state.joined;
  }

  public sit(): void {
    const state = this.state;
    const casino = this.casino;
    if (V.passage !== 'Deadwood Reblooms Casino Salon' || !casino || !state || !('role' in state) || !this.meeting) return;
    if (state.stage === 'ready' || state.night !== casino.night) this.heist.state.house_job = { stage: 'table', role: state.role, night: casino.night };
  }

  public advance(choice: 'take' | 'warn' | 'quit'): boolean {
    const state = this.state;
    if (V.passage !== 'Deadwood Reblooms House Floor' || state?.stage !== 'table' || state.night !== this.casino?.night || !this.meeting) return false;
    if (choice === 'take') this.heist.state.house_job = { ...state, stage: 'boxes' };
    else this.heist.state.house_job = { stage: choice === 'warn' ? 'warned' : 'withdrawn' };
    return true;
  }

  public leave(helped: boolean): boolean {
    const casino = this.casino;
    if (!casino || V.passage !== 'Deadwood Reblooms House Floor' || this.state?.stage !== 'boxes' || this.state.night !== casino.night || !this.meeting) return false;
    this.heist.state.house_job = { stage: 'away', helped };
    casino.state.banned_night = casino.night;
    casino.leave();
    return true;
  }

  public talk(): 'helped' | 'alone' | null {
    const state = this.state;
    if (!state || !('helped' in state) || state.spoke || !this.wrenAtPub || V.passage !== 'Smuggler Pub Wren Approach' || V.replayScene || V.statFreeze || V.frozenValues) return null;
    state.spoke = true;
    return state.helped ? 'helped' : 'alone';
  }

  public get haul(): number {
    const state = this.state;
    return state && 'helped' in state ? (state.helped ? 60000000 : 120000000) : 0;
  }

  public collect(): number {
    const state = this.state;
    if (V.passage !== 'Deadwood Reblooms House Job' || state?.stage !== 'away' || !this.landry) return 0;
    const share = this.haul / 3;
    this.heist.state.house_job = { ...state, stage: 'paid' };
    return share;
  }
}
