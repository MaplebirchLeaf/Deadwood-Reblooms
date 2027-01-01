import type MoreTransformations from '../../MoreTransformations';

export type Outcome = 'escort' | 'stake' | 'bind' | 'ford' | 'lost';

export default class Moor {
  public constructor(private readonly forms: MoreTransformations) {}

  private get state() {
    return V.MoreTransformations.vampire;
  }

  public get pursued(): boolean {
    return this.state.trail > Time.date.timeStamp;
  }

  public trace(): void {
    this.state.watch = null;
    const visit = this.state.cutting;
    if (visit?.outcome === 'escort' || visit?.outcome === 'ford') visit.outcome = 'lost';
    this.state.trail = Time.date.timeStamp + 3 * TimeConstants.secondsPerDay;
  }

  public lose(): void {
    this.state.trail = 0;
  }

  public get outcome(): Outcome | undefined {
    const visit = this.state.cutting;
    if (visit && visit.until > Time.date.timeStamp) return visit.outcome;
  }

  public get safe(): boolean {
    return this.outcome === 'escort';
  }

  public get clear(): boolean {
    const outcome = this.outcome;
    return this.human && (outcome === 'ford' || outcome === 'stake');
  }

  public get territory(): boolean {
    const { outcome } = this;
    return outcome === 'stake' || outcome === 'bind';
  }

  public get human(): boolean {
    return !this.forms.vampire.active && !this.forms.undead.active;
  }

  public get hunting(): boolean {
    const foe = V.NPCList[0];
    return V.enemytype === 'man' && V.enemyno === 1 && this.human && (foe.per === 'deadwood_reblooms_vampire' || foe.per === 'deadwood_reblooms_moor_vampire');
  }

  public mark(item: { type: string[]; deadwood_reblooms_blessed?: boolean }): string {
    if (item.type.includes('holy')) return setup.shopDetails.holy.name;
    return item.deadwood_reblooms_blessed ? lanSwitch('Blessed', '已洗礼') : '';
  }

  public blessed(hand: 'left' | 'right'): boolean {
    const item = V.worn[hand === 'right' ? 'handheld' : 'handheld_left'];
    return item.integrity > 0 && (item.type.includes('holy') || !!item.deadwood_reblooms_blessed);
  }

  public get offerings() {
    const street = maplebirch.get('StreetLife')?.weapons;
    const hands = maplebirch.get('Equipment') ? (['right', 'left'] as const) : (['right'] as const);
    return hands.flatMap(hand => {
      const item = V.worn[hand === 'right' ? 'handheld' : 'handheld_left'];
      if (!item.index || item.integrity <= 0 || item.temp || item.deadwood_reblooms_loan || this.blessed(hand)) return [];
      const weapon = street?.held(hand);
      return item.name === 'cane' || (weapon && street!.melee[weapon.variable]) ? [item] : [];
    });
  }

  public get ward(): boolean {
    const { neck } = V.worn;
    return this.human && neck.integrity > 0 && neck.type.includes('holy');
  }

  public get patrol(): boolean {
    return this.state.cellar && this.human && !this.forms.vampire.infected && !this.pursued && !this.outcome && Weather.dayState === 'night';
  }

  public get quarry(): boolean {
    return this.forms.vampire.level >= 4 && Weather.dayState === 'night' && !this.outcome;
  }

  public invite(): void {
    if (!this.human) return;
    this.state.cellar = true;
    this.state.watch ??= 'invited';
  }

  public resolve(outcome: Outcome): void {
    const days = { lost: 1, bind: 1, escort: 2, ford: 2, stake: 3 };
    if (this.human) {
      if (outcome === 'escort' || outcome === 'stake') this.invite();
      if (outcome === 'ford') this.state.watch = 'partner';
      if (outcome === 'stake' || outcome === 'ford') this.state.holy_water = true;
    }
    this.state.cutting = { outcome, until: Time.date.timeStamp + days[outcome] * TimeConstants.secondsPerDay };
    if (outcome === 'bind') this.state.thrall = true;
    if (outcome === 'escort') {
      if (!this.human) this.state.cutting.until = Time.date.midnight.timeStamp + (Time.hour >= 12 ? 30 : 6) * TimeConstants.secondsPerHour;
      this.lose();
      this.state.cellar = true;
    }
  }

  public get ready(): boolean {
    return this.forms.vampire.level === 6 && this.state.thrall && this.state.hunt !== this.forms.day;
  }

  public pair(name: string, leaving = false): boolean {
    const kin = maplebirch.get('NPCTransformations')?.kin;
    if (!kin || !this.forms.vampire.fangs || this.state.hunt === this.forms.day) return false;
    // 走到荒原需要一小时，按抵达时的日落判定。
    const arrival = Time.hour + Time.minute / 60 + (leaving ? 1 : 0);
    if (arrival < Weather.activeRenderer.orbitals.sun.settings.setTime) return false;
    const stage = kin.stage(name);
    return (stage === 'hungry' || stage === 'starved' || (stage === 'fangs' && this.forms.vampire.blood < 1000)) && kin.exchange(name);
  }

  public get hunt(): boolean {
    const { vampire } = this.forms;
    return vampire.active && vampire.uncovered && vampire.blood < 1000 && this.state.hunt !== this.forms.day;
  }

  public send(task: 'hunt' | 'decoy' | 'escort', guest?: string): boolean {
    if (guest) {
      if (
        task !== 'hunt' ||
        V.passage !== 'Deadwood Reblooms Vampire Walk' ||
        V.NPCList[0]?.fullDescription !== guest ||
        !this.pair(guest) ||
        this.pursued ||
        V.nextPassage ||
        V.nextPassageCheck ||
        V.statFreeze ||
        V.replayScene ||
        V.frozenValues
      )
        return false;
      maplebirch.npc.memory(guest).record('deadwood-reblooms:kin', 'hunted');
    } else if (task === 'hunt' ? !this.hunt : !this.ready) return false;
    this.state.hunt = this.forms.day;
    if (task === 'hunt') {
      const { vampire } = this.forms;
      const { hunt } = vampire.config;
      const blood = this.territory ? hunt.territory : vampire.level >= 5 ? hunt.scent : hunt.field;
      vampire.feed(blood - (guest ? maplebirch.get('NPCTransformations')!.kin.sip : 0));
    } else if (task === 'escort') this.resolve('escort');
    else this.lose();
    return true;
  }
}
