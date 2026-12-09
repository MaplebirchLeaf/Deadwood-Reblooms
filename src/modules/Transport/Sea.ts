import seaData from '../../assets/transport/sea.json';
import type Transport from '../Transport';
import Random from '../DeadwoodReblooms/Random';
import Facilities from './Sea/Facilities';

const { courses, sailings, prices } = seaData;

export const seaFishing = { passage: 'Deadwood Reblooms Sea Fishing', location: 'fishingDeadwoodOffshore' } as const;

type Port = 'Mer Pier' | 'Beach';
type Vessel = keyof typeof sailings;
type Deck = 'rail' | 'saloon' | 'dance';
type Course = keyof typeof courses;

export type PassingShipKind = 'zephyr' | 'smuggler' | 'merchant';
export type CrossingScene = 'deckhand' | 'wind' | 'helm' | 'foredeck';

export interface SeaState {
  berth: Port | null;
  liner?:
    | 'Mer Pier'
    | {
        course: Course;
        due: number;
        zephyr?: 'sail' | 'day' | 'night' | 'told';
        encounter?: PassingShipKind;
        reply?: {
          action: 'smuggler_signal' | 'smuggler_watch' | 'merchant_salute' | 'merchant_news' | 'zephyr_toast' | 'zephyr_rumor';
          instinct?: true;
        };
      };
  zephyr_meeting?: 'hailed' | 'owner';
  liner_companions: string[];
  daily?: Record<string, number>;
  voyage: {
    vessel: Vessel;
    from: Port;
    to: Port;
    deck?: Deck;
    scene?: CrossingScene;
    companion?: string;
  } | null;
}

const companionNames: Record<string, string> = {
  Robin: '罗宾',
  Whitney: '惠特尼',
  Kylar: '凯拉尔',
  Sydney: '悉尼',
  Avery: '艾弗里',
  Alex: '艾利克斯',
  Eden: '伊甸',
  Remy: '雷米',
  Mason: '梅森',
  Wren: '伦恩',
  Gwylan: '格威岚',
  Tsukihan: '月羽'
};

export default class Sea {
  public readonly sailings = sailings;
  public readonly price = prices.berth;
  public readonly linerPrice = prices.liner;
  public readonly courses = courses;
  public readonly facilities = new Facilities(this);
  public readonly seats = 6;

  constructor(private readonly transport: Transport) {}

  public get state(): SeaState {
    return this.transport.state.sea;
  }

  public get port(): Port | undefined {
    const passage = this.transport.core.passage.title;
    if (passage === 'Deadwood Reblooms Mer Landing') return 'Mer Pier';
    if (passage === 'Deadwood Reblooms Beach Landing') return 'Beach';
  }

  public get open(): boolean {
    return this.transport.ready && !this.interrupted;
  }

  public get free(): boolean {
    return this.transport.free && !this.interrupted;
  }

  public get calm(): boolean {
    return !['storm', 'thunderstorm'].includes(Weather.name);
  }

  public get fishingDeck(): string | undefined {
    const voyage = this.state.voyage;
    if (voyage?.vessel === 'cabin-launch' && !voyage.deck) return 'Deadwood Reblooms Sea Crossing';
    if (!voyage && this.state.liner) return 'Deadwood Reblooms Liner Deck';
  }

  public get canFish(): boolean {
    const deck = this.fishingDeck;
    const cruise = this.cruise;
    return !!deck && this.free && this.calm && V.stress < V.stressmax && window.canStartFishing() && (deck === 'Deadwood Reblooms Sea Crossing' || (!!cruise && Time.date.timeStamp < cruise.due));
  }

  public offered(vessel: Vessel): boolean {
    if (!this.open || !this.port || this.state.voyage || !this.calm) return false;
    if (vessel === 'cabin-launch') return this.state.berth === this.port;
    if (vessel === 'ocean-liner') return this.port === 'Mer Pier' && Time.hour >= 16 && Time.hour < 19;
    return vessel === 'coastal-ferry' && Time.hour >= 7 && Time.hour < 21;
  }

  public canPay(pennies: number): boolean {
    return this.transport.core.get('Finance')?.canPay(pennies, 'transport') ?? V.money >= pennies;
  }

  private pay(pennies: number): boolean {
    if (!this.canPay(pennies)) return false;
    this.transport.core.SugarCube.Wikifier.wikifyEval(`<<money -${pennies} 'transport'>>`);
    return true;
  }

  public buy(boat: 'berth' | 'liner' = 'berth'): boolean {
    if (this.port !== 'Mer Pier' || !this.open || this.state.voyage || this.state[boat] || !this.pay(boat === 'liner' ? this.linerPrice : this.price)) return false;
    this.state[boat] = 'Mer Pier';
    return true;
  }

  public board(vessel: Vessel): boolean {
    const from = this.port;
    if (!from || !this.offered(vessel) || !this.pay(sailings[vessel].fare)) return false;
    const to = vessel === 'ocean-liner' ? from : from === 'Mer Pier' ? 'Beach' : 'Mer Pier';
    this.state.voyage = { vessel, from, to };
    return true;
  }

  public canDoDaily(key: string): boolean {
    return this.state.daily?.[key] !== Time.days;
  }

  public markDaily(key: string): void {
    (this.state.daily ??= {})[key] = Time.days;
  }

  public npcLabel(name: string, cn = false): string {
    return cn ? (companionNames[name] ?? name) : name;
  }

  private isCompanionAvailable(name: string): boolean {
    if (!window.isLoveInterest(name)) return false;
    const npc = C.npc[name];
    if (!npc || npc.init !== 1 || !['active', 'rescued'].includes(npc.state)) return false;
    if (name === 'Robin' && (V.robinmissing || V.robin?.timer?.hurt !== 0 || V.Romance?.robin?.asylum?.status === 'admitted')) return false;
    if (name === 'Sydney' && V.daily?.sydney?.punish === 1) return false;
    return true;
  }

  public get availableCompanions(): string[] {
    const candidates = ((setup.loveInterestNpc as string[] | undefined) ?? Object.keys(companionNames)).filter(name => !['Black Wolf', 'Great Hawk'].includes(name));
    return candidates.filter(name => this.isCompanionAvailable(name));
  }

  public get companions(): string[] {
    if (!this.state.liner) return [];
    return this.state.liner_companions.filter(name => this.isCompanionAvailable(name));
  }

  public get companion(): string | undefined {
    return this.companions[0];
  }

  public conflict(name: string, list = this.companions): string | undefined {
    if (name === 'Whitney') return list.find(guest => guest === 'Robin' || guest === 'Kylar');
    if ((name === 'Robin' || name === 'Kylar') && list.includes('Whitney')) return 'Whitney';
  }

  public invite(name: string): boolean {
    if (this.state.liner !== 'Mer Pier' || !this.open || !this.availableCompanions.includes(name)) return false;
    const guests = this.companions;
    if (guests.includes(name)) this.state.liner_companions = guests.filter(guest => guest !== name);
    else if (guests.length < this.seats && !this.conflict(name, guests)) this.state.liner_companions = [...guests, name];
    else return false;
    return true;
  }

  public get canDance(): boolean {
    const voyage = this.state.voyage;
    return this.open && voyage?.vessel === 'ocean-liner' && !voyage.deck && V.tiredness < C.tiredness.max;
  }

  public sail(deck: Deck = 'rail', scene?: CrossingScene, companion?: string): boolean {
    const voyage = this.state.voyage;
    if (!voyage || voyage.deck || this.interrupted || this.transport.core.passage.title !== 'Deadwood Reblooms Sea Crossing') return false;
    const available = deck === 'rail' || (deck === 'saloon' && voyage.vessel === 'ocean-liner') || (deck === 'dance' && this.canDance);
    if (!available) return false;
    voyage.deck = deck;
    if (scene) voyage.scene = scene;
    if (companion && this.isCompanionAvailable(companion)) voyage.companion = companion;
    if (voyage.vessel === 'cabin-launch') this.state.berth = voyage.to;
    if (deck === 'dance') this.transport.core.SugarCube.Wikifier.wikifyEval('<<danceskill 1>><<tiredness 6>>');
    if (scene === 'helm' && voyage.vessel === 'cabin-launch') {
      this.transport.core.SugarCube.Wikifier.wikifyEval('<<athletics 1>><<stress -2>>');
    } else if (scene === 'wind' && voyage.vessel === 'coastal-ferry') {
      this.transport.core.SugarCube.Wikifier.wikifyEval('<<exhibitionism1>><<arousal 150>>');
    } else if (scene === 'deckhand' && voyage.vessel === 'coastal-ferry' && this.canDoDaily('ferry_rumor')) {
      this.markDaily('ferry_rumor');
      if (V.StreetLife?.alley_instinct !== undefined) V.StreetLife.alley_instinct += 1;
    } else if (scene === 'foredeck' && voyage.vessel === 'cabin-launch' && voyage.companion && this.canDoDaily('launch_companion_' + voyage.companion)) {
      this.markDaily('launch_companion_' + voyage.companion);
      this.transport.core.SugarCube.Wikifier.wikifyEval(`<<npcincr '${voyage.companion}' love 1>>`);
    }
    this.transport.core.SugarCube.Wikifier.wikifyEval(`<<pass ${sailings[voyage.vessel].minutes}>>`);
    return true;
  }

  public land(): Port | undefined {
    const voyage = this.state.voyage;
    if (!voyage?.deck || this.interrupted || this.transport.core.passage.title !== 'Deadwood Reblooms Sea Landing') return;
    this.state.voyage = null;
    return voyage.to;
  }

  public get cruise() {
    const liner = this.state.liner;
    return liner && typeof liner === 'object' ? liner : undefined;
  }

  /** 到外湾航程中点还剩几分钟，驶过后为负。 */
  public get minutesToBay(): number | undefined {
    const cruise = this.cruise;
    if (cruise?.course !== 'bay' || this.interrupted) return;
    return Math.ceil((cruise.due - Time.date.timeStamp) / TimeConstants.secondsPerMinute) - courses.bay.minutes / 2;
  }

  public get passingShipKind(): PassingShipKind | undefined {
    const cruise = this.cruise;
    if (!cruise) return;
    if (cruise.encounter) return cruise.encounter;
    if (cruise.zephyr) return 'zephyr';
  }

  public get sailInSight(): boolean {
    const minutes = this.minutesToBay;
    const cruise = this.cruise;
    if (!cruise || !this.calm || minutes === undefined || minutes > 0 || minutes <= -15) return false;
    return cruise.zephyr === 'sail' || cruise.encounter !== undefined;
  }

  private get interrupted(): boolean {
    return !!(V.nextPassage || V.nextPassageCheck || V.eventforced || V.replayScene || V.statFreeze || V.frozenValues);
  }

  public castOff(course: Course): boolean {
    if (this.transport.core.passage.title !== 'Deadwood Reblooms Liner Bridge' || this.state.liner !== 'Mer Pier' || !this.open || !this.calm || !Object.hasOwn(courses, course)) return false;
    const { cost, minutes } = courses[course];
    if (!this.pay(cost)) return false;
    this.state.liner_companions = this.companions;
    this.state.liner = { course, due: Time.date.timeStamp + minutes * TimeConstants.secondsPerMinute };
    if (course === 'bay') {
      if (!V.pirate_journey && Random.current.roll(1, 3) === 1) {
        this.state.liner.zephyr = 'sail';
        this.state.liner.encounter = 'zephyr';
      } else if (Random.current.roll(1, 3) === 1) {
        this.state.liner.encounter = 'smuggler';
      } else if (Random.current.roll(1, 2) === 1) {
        this.state.liner.encounter = 'merchant';
      }
    }
    return true;
  }

  /** 船员按预计时间靠港，途中在客舱度过的时间也计入航程。 */
  public dock(): boolean {
    const cruise = this.cruise;
    if (!cruise || this.transport.core.passage.title !== 'Deadwood Reblooms Liner Bridge' || this.interrupted) return false;
    const minutes = Math.max(0, Math.ceil((cruise.due - Time.date.timeStamp) / TimeConstants.secondsPerMinute));
    this.state.liner = 'Mer Pier';
    if (minutes) this.transport.core.SugarCube.Wikifier.wikifyEval(`<<pass ${minutes}>>`);
    return true;
  }

  public enter(passage: string): void {
    const sea = this.state;
    if (passage !== seaFishing.passage && V.bus === seaFishing.location) {
      window.resetFishingCatchState();
      window.fishingMinigameEnd();
    }
    if (sea.voyage && !['Deadwood Reblooms Sea Crossing', 'Deadwood Reblooms Sea Landing', seaFishing.passage].includes(passage)) sea.voyage = null;
    if (sea.liner && typeof sea.liner === 'object' && Time.date.timeStamp >= sea.liner.due) sea.liner = 'Mer Pier';
    if (sea.liner_companions.length && !passage.startsWith('Deadwood Reblooms Liner') && passage !== seaFishing.passage) sea.liner_companions = [];
  }
}
