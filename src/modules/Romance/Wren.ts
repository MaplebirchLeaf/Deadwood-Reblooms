import Courtship from './Courtship';

export default class Wren extends Courtship {
  public constructor(core: typeof maplebirch) {
    super(core, 'Wren', [15, 30, 45], 60);
  }

  public override preInit(): void {
    super.preInit({ important: () => C.npc.Wren?.trust > 0 || this.state?.together === true });
    this.core.npc.addStats({
      trust: {
        position: 1,
        name: () => lanSwitch('Trust', '信任') + (V.settings.blindStatsEnabled ? '' : ' · ' + T.npcData.trust),
        value: () => T.npcData.trust,
        minValue: -100,
        maxValue: 300,
        activeIcon: 'img/misc/icon/wren/trust.png',
        color: 'gold',
        requirements: () => T.npcData.nam === 'Wren' && !(V.wraith.revealed && V.wraith.mimic === 'Wren')
      }
    });
  }

  private get onJob(): boolean {
    return !!this.core.get('StreetLife')?.heist.wrenAway || (!!V.wrenHeist && !V.wrenHeistDance?.attended && Time.hour >= 19 && Time.hour < 21);
  }

  private get pubHours(): boolean {
    return !!V.smuggler_pub_wren && [1, 7].includes(Time.weekDay) && Time.dayState === 'dusk';
  }

  protected get here(): boolean {
    return V.location === 'underground' && this.pubHours && !this.onJob;
  }

  public get workKnown(): boolean {
    const street = this.core.get('StreetLife');
    const house = street?.heist.state.house_job;
    return !!V.wrenSeen?.includes('heist') || street?.stories.state.wren.stage === 4 || (house?.stage === 'paid' && house.helped);
  }

  public get bountiesDone(): number {
    return this.core.get('StreetLife')?.bounties.state.completed ?? 0;
  }

  public get canFollow(): boolean {
    return this.ready && this.here && V.NPCList[0]?.fullDescription === 'Wren' && this.workKnown && this.state?.together === true && !this.state.followup;
  }

  public get atBar(): boolean {
    return this.ready && this.here && this.state?.together === true;
  }

  public get atDocks(): boolean {
    return (
      this.ready &&
      this.state?.together === true &&
      V.location === 'docks' &&
      ['dusk', 'night'].includes(Time.dayState) &&
      V.exposed <= 0 &&
      !this.onJob &&
      !this.pubHours &&
      !this.core.get('LifeSimulation')?.casino.wrenExpected &&
      this.state.docks_day !== Time.days
    );
  }

  public visitDocks(): boolean {
    if (!this.atDocks || !this.state) return false;
    this.state.docks_day = Time.days;
    return true;
  }

  public visitEstate(): boolean {
    const state = this.state;
    if (!this.ready || !state?.together || V.passage !== 'Estate Cards Intro' || this.core.get('StreetLife')?.heist.wrenAway || state.estate_day === Time.days) return false;
    state.estate_day = Time.days;
    return true;
  }

  public changeTrust(delta: number): void {
    const wren = C.npc.Wren;
    if (wren?.init === 1) wren.trust = Math.clamp(wren.trust + delta, -100, 300);
  }
}
