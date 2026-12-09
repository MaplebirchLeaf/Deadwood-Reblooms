import Courtship from './Courtship';
import Gifts from './Gifts';

export default class Wren extends Courtship {
  public readonly gifts = new Gifts(this.core, this.name, () => this.available);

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

  public static shift(core: typeof maplebirch, address?: string): 'away' | 'busy' | 'pub' | 'casino' | 'sluice' | 'home' | 'docks' | 'free' {
    const heist = core.get('StreetLife')?.heist;
    if (heist?.wrenAway || V.location === 'prison') return 'away';
    const casino = core.get('LifeSimulation')?.casino;
    const job = heist?.house.state;
    // 庄园牌局按进门触发，赌馆的私局则能延续到午夜以后。
    if (V.passage.startsWith('Estate Cards ') || V.passage.startsWith('Wren Heist ') || heist?.inAction) return 'busy';
    if ((job?.stage === 'table' || job?.stage === 'boxes') && job.night === casino?.night) return 'busy';
    if (V.wrenHeist && !V.wrenHeistDance?.attended && Time.hour >= 19 && Time.hour < 21) return 'busy';
    if (V.smuggler_pub_wren && [1, 7].includes(Time.weekDay) && Time.dayState === 'dusk') return 'pub';
    if (casino?.wrenExpected) return 'casino';
    if (Time.hour >= 22 || Time.hour < 7) {
      const estate = core.get('Finance')?.realEstate;
      const home = address ?? estate?.residents.address('Wren')?.id;
      if (home && estate?.canVisit(home)) return home === 'sluice' ? 'sluice' : 'home';
    }
    const wren = core.get('Romance')?.wren;
    if (wren?.ready && wren.state?.together && wren.state.docks_day !== Time.days && ['dusk', 'night'].includes(Time.dayState) && V.exposed <= 0) return 'docks';
    return 'free';
  }

  protected get here(): boolean {
    return V.location === 'underground' && Wren.shift(this.core) === 'pub';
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
    return V.location === 'docks' && Wren.shift(this.core) === 'docks';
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

  public get available(): boolean {
    return this.ready && this.here && !V.worn.face.type.includes('gag');
  }

  public get canTalk(): boolean {
    return this.available && !V.DeadwoodReblooms.daily.wren.talk;
  }

  public get ace(): boolean {
    return !!this.state?.together && !!this.state.followup && C.npc.Wren?.init === 1 && C.npc.Wren.trust >= this.minTrust!;
  }

  public get trust(): number {
    return C.npc.Wren?.init === 1 ? C.npc.Wren.trust : 0;
  }

  public trusts(minimum = this.minTrust ?? 60): boolean {
    return this.ready && this.trust >= minimum;
  }

  public get settled(): boolean {
    return !!this.state?.together && this.trust >= 80;
  }

  public get heatFee(): number {
    if (this.trust >= 180) return 0;
    return this.trust >= 100 ? 25000 : 50000;
  }

  public get stash(): number {
    return this.trust >= 150 ? 120000 : 50000;
  }

  public get trouble(): boolean {
    return V.crime > 0 || (this.core.get('Finance')?.underworld.state.heat ?? 0) > 0;
  }

  public get canHelp(): boolean {
    return this.atBar && this.trusts() && this.trouble && !V.DeadwoodReblooms.daily.wren.favour && V.money >= this.heatFee;
  }

  public help(): number | undefined {
    if (!this.canHelp) return;
    const fee = this.heatFee;
    V.DeadwoodReblooms.daily.wren.favour = true;
    const underworld = this.core.get('Finance')?.underworld;
    if (underworld && underworld.state.heat > 0) underworld.changeHeat(-25);
    if (fee) this.core.SugarCube.Wikifier.wikifyEval(`<<money ${-fee}>>`);
    if (V.crime > 0) this.core.SugarCube.Wikifier.wikifyEval('<<crimeDown 500>>');
    return fee;
  }

  public preference(type: string): 'favourite' | 'beef_wellington' | 'alcohol' | 'sweet' | 'spicy' | 'drink' | 'ordinary' {
    if (type === 'sausage_roll') return 'favourite';
    if (type === 'beef_wellington') return 'beef_wellington';
    const tags = setup.foodstuff[type]?.food?.tags;
    if (tags?.includes('alcohol')) return 'alcohol';
    if (tags?.includes('sweet')) return 'sweet';
    if (tags?.includes('spicy')) return 'spicy';
    return tags?.includes('drink') ? 'drink' : 'ordinary';
  }

  public talk(): boolean {
    if (this.core.passage.title !== 'Deadwood Reblooms Wren Talk' || !this.canTalk) return false;
    V.DeadwoodReblooms.daily.wren.talk = true;
    if (this.ace) window.statChange.stress(-4);
    return true;
  }

  public changeTrust(delta: number, job = false): void {
    const wren = C.npc.Wren;
    if (wren?.init === 1) wren.trust = Math.clamp(wren.trust + delta + (job && delta > 0 && this.ace ? 2 : 0), -100, 300);
  }
}
