import type Transport from '../Transport';

type Port = 'Mer Pier' | 'Beach';
type Vessel = 'coastal-ferry' | 'cabin-launch' | 'ocean-liner';
export interface SeaState {
  berth: Port | null;
  voyage: { vessel: Vessel; from: Port; to: Port; deck?: 'rail' | 'saloon' } | null;
}

const sailings = {
  'coastal-ferry': { fare: 600, minutes: 25 },
  'cabin-launch': { fare: 250, minutes: 15 },
  'ocean-liner': { fare: 12000, minutes: 100 }
} as const;

export default class Sea {
  public readonly sailings = sailings;
  public readonly price = 1800000;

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
    return this.transport.ready && !V.nextPassage && !V.nextPassageCheck && !V.eventforced && !V.frozenValues;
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

  private pay(pennies: number): boolean {
    if (V.money < pennies) return false;
    this.transport.core.SugarCube.Wikifier.wikifyEval(`<<money -${pennies} 'transport'>>`);
    return true;
  }

  public buy(): boolean {
    if (this.port !== 'Mer Pier' || !this.open || this.state.berth || this.state.voyage || !this.pay(this.price)) return false;
    this.state.berth = 'Mer Pier';
    return true;
  }

  public board(vessel: Vessel): boolean {
    const from = this.port;
    if (!from || !this.offered(vessel) || !this.pay(sailings[vessel].fare)) return false;
    const to = vessel === 'ocean-liner' ? from : from === 'Mer Pier' ? 'Beach' : 'Mer Pier';
    this.state.voyage = { vessel, from, to };
    return true;
  }

  public sail(deck: 'rail' | 'saloon' = 'rail'): boolean {
    const voyage = this.state.voyage;
    if (!voyage || voyage.deck || (deck !== 'rail' && (deck !== 'saloon' || voyage.vessel !== 'ocean-liner')) || this.transport.core.passage.title !== 'Deadwood Reblooms Sea Crossing') return false;
    voyage.deck = deck;
    if (voyage.vessel === 'cabin-launch') this.state.berth = voyage.to;
    this.transport.core.SugarCube.Wikifier.wikifyEval(`<<pass ${sailings[voyage.vessel].minutes}>>`);
    return true;
  }

  public land(): Port | undefined {
    const voyage = this.state.voyage;
    if (!voyage?.deck || this.transport.core.passage.title !== 'Deadwood Reblooms Sea Landing') return;
    this.state.voyage = null;
    return voyage.to;
  }

  /** 强制剧情带离海面时保留小艇最后靠泊处，并释放未完成的船程。 */
  public enter(passage: string): void {
    if (V.Transport?.sea?.voyage && !['Deadwood Reblooms Sea Crossing', 'Deadwood Reblooms Sea Landing'].includes(passage)) this.state.voyage = null;
  }
}
