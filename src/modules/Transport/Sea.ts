import type Transport from '../Transport';
import Random from '../DeadwoodReblooms/Random';

type Port = 'Mer Pier' | 'Beach';
type Vessel = 'coastal-ferry' | 'cabin-launch' | 'ocean-liner';
type Deck = 'rail' | 'saloon' | 'dance';
const courses = {
  headland: { cost: 18000, minutes: 45 },
  bay: { cost: 42000, minutes: 120 }
} as const;
type Course = keyof typeof courses;

export interface SeaState {
  berth: Port | null;
  liner?: 'Mer Pier' | { course: Course; due: number; zephyr?: 'sail' | 'day' | 'night' | 'told' };
  zephyr_meeting?: 'hailed' | 'owner';
  voyage: { vessel: Vessel; from: Port; to: Port; deck?: Deck } | null;
}

const sailings = {
  'coastal-ferry': { fare: 600, minutes: 25 },
  'cabin-launch': { fare: 250, minutes: 15 },
  'ocean-liner': { fare: 12000, minutes: 100 }
} as const;

export default class Sea {
  public readonly sailings = sailings;
  public readonly price = 1800000;
  public readonly linerPrice = 240000000;
  public readonly courses = courses;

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

  public get calm(): boolean {
    return !['storm', 'thunderstorm'].includes(Weather.name);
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

  public get canDance(): boolean {
    const voyage = this.state.voyage;
    return this.open && voyage?.vessel === 'ocean-liner' && !voyage.deck && V.tiredness < C.tiredness.max;
  }

  public sail(deck: Deck = 'rail'): boolean {
    const voyage = this.state.voyage;
    if (!voyage || voyage.deck || this.interrupted || this.transport.core.passage.title !== 'Deadwood Reblooms Sea Crossing') return false;
    const available = deck === 'rail' || (deck === 'saloon' && voyage.vessel === 'ocean-liner') || (deck === 'dance' && this.canDance);
    if (!available) return false;
    voyage.deck = deck;
    if (voyage.vessel === 'cabin-launch') this.state.berth = voyage.to;
    if (deck === 'dance') this.transport.core.SugarCube.Wikifier.wikifyEval('<<danceskill 1>><<tiredness 6>>');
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

  public get sailInSight(): boolean {
    const minutes = this.minutesToBay;
    return this.cruise?.zephyr === 'sail' && this.calm && minutes !== undefined && minutes <= 0 && minutes > -15;
  }

  private get interrupted(): boolean {
    return !!(V.nextPassage || V.nextPassageCheck || V.eventforced || V.replayScene || V.statFreeze || V.frozenValues);
  }

  public castOff(course: Course): boolean {
    if (this.transport.core.passage.title !== 'Deadwood Reblooms Liner Bridge' || this.state.liner !== 'Mer Pier' || !this.open || !this.calm || !Object.hasOwn(courses, course)) return false;
    const { cost, minutes } = courses[course];
    if (!this.pay(cost)) return false;
    this.state.liner = { course, due: Time.date.timeStamp + minutes * TimeConstants.secondsPerMinute };
    if (course === 'bay' && !V.pirate_journey && Random.current.roll(1, 3) === 1) this.state.liner.zephyr = 'sail';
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
    const sea = V.Transport?.sea;
    if (!sea) return;
    if (sea.voyage && !['Deadwood Reblooms Sea Crossing', 'Deadwood Reblooms Sea Landing'].includes(passage)) sea.voyage = null;
    if (sea.liner && typeof sea.liner === 'object' && Time.date.timeStamp >= sea.liner.due) sea.liner = 'Mer Pier';
  }
}
