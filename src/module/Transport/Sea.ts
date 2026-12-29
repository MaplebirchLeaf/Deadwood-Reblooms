import yaml from '@/assets/Transport/sea.yaml';
import Liner, { type Course, type LinerState } from './Sea/Liner';
import type Transport from '../Transport';

type Sailing = { fare: number; minutes: number };
type Boat = { name: [string, string]; icon: string; price: number };
type Craft = 'launch' | 'cutter' | 'yacht';
export type Port = 'Mer Pier' | 'Beach' | 'Rocks';
export type Fleet = Partial<Record<Craft, Port>> & { liner?: LinerState };

export default class Sea {
  public readonly liner = new Liner(this);
  public readonly config = maplebirch.yaml.load(yaml) as {
    ferry: Sailing;
    boats: Record<Craft, Boat & Sailing> & { liner: Boat };
    courses: Record<Course, Sailing & { name: [string, string]; icon: string }>;
    bay: { id: 'coast' | 'banks' | 'channel' | 'cape'; at: number; name: [string, string]; icon: string }[];
    fishing: Record<string, Record<string, number>>;
  };

  public constructor(public readonly transport: Transport) {}

  public get port(): Port | undefined {
    if (V.bus === 'searocks') return 'Rocks';
    if (V.bus === 'merPier') return 'Mer Pier';
    if (V.bus === 'beach') return 'Beach';
  }

  public get calm(): boolean {
    return !['storm', 'thunderstorm'].includes(Weather.name);
  }

  public get open(): boolean {
    return Time.hour >= 7 && Time.hour < 21;
  }

  public get sale(): boolean {
    return this.port === 'Mer Pier' && this.transport.ready && this.open && this.calm;
  }

  public buy(boat: keyof Fleet): boolean {
    const { boats } = this.transport.state;
    if (V.passage !== 'Deadwood Reblooms Transport Boatyard' || !this.sale || boats[boat] || !this.transport.pay(this.config.boats[boat].price)) return false;
    if (boat === 'liner') {
      boats.liner = {};
      this.transport.core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Private Liner');
    } else boats[boat] = 'Mer Pier';
    return true;
  }

  public offered(vessel: 'ferry' | Craft): boolean {
    const port = this.port;
    if (!port || (port === 'Rocks' && vessel !== 'yacht') || !this.transport.ready || !this.calm) return false;
    if (vessel === 'ferry') return this.open;
    return this.transport.state.boats[vessel] === port && V.drugged <= 0 && V.stress < V.stressmax;
  }

  public minutes(from: Port, to: Port): number {
    const pier = this.config.boats.yacht.minutes;
    if (from !== 'Rocks' && to !== 'Rocks') return pier;
    return from === 'Beach' || to === 'Beach' ? 10 : pier + 10;
  }

  public sail(vessel: 'ferry' | 'launch' | 'yacht', from: Port, to: Port): boolean {
    const passage = vessel === 'yacht' ? 'Deadwood Reblooms Transport Yacht' : 'Deadwood Reblooms Transport Landing';
    if (V.passage !== passage || this.port !== from || from === to || (to === 'Rocks' && vessel !== 'yacht') || !this.offered(vessel)) return false;
    const { fare, minutes } = vessel === 'ferry' ? this.config.ferry : this.config.boats[vessel];
    if (fare && !this.transport.pay(fare)) return false;
    this.transport.core.SugarCube.Wikifier.wikifyEval(`<<pass ${vessel === 'yacht' ? this.minutes(from, to) : minutes}>>`);
    if (V.passage !== passage || !this.transport.ready || this.port !== from || !this.calm) return false;
    if (vessel !== 'ferry') this.transport.state.boats[vessel] = to;
    if (to === 'Rocks') V.phase = 0;
    return true;
  }

  public get spot(): string {
    const course = this.transport.state.boats.liner?.cruise?.course;
    if (V.location === 'deadwood_private_liner' && course && course !== 'headland') {
      const leg = this.liner.leg?.id;
      if (leg !== 'coast' && leg !== 'cape') return 'fishingDeadwoodBanks';
    }
    return V.location === 'deadwood_fishing_cutter' ? 'fishingDeadwoodBanks' : 'fishingDeadwoodOffshore';
  }

  public get fishing(): boolean {
    if (!this.transport.ready || !this.calm || V.stress >= V.stressmax || !window.canStartFishing()) return false;
    const { boats } = this.transport.state;
    if (V.location === 'deadwood_private_liner') return this.liner.remaining > 0 && !boats.liner?.cruise?.returning;
    return V.drugged <= 0 && !!(V.location === 'deadwood_fishing_cutter' ? boats.cutter : boats.launch);
  }

  public cast(boat: 'launch' | 'cutter'): boolean {
    if (V.passage !== 'Deadwood Reblooms Transport Landing' || !this.offered(boat) || !window.canStartFishing()) return false;
    const { fare, minutes } = this.config.boats[boat];
    if (!this.transport.pay(fare)) return false;
    V.location = boat === 'cutter' ? 'deadwood_fishing_cutter' : 'deadwood_cabin_launch';
    this.transport.core.SugarCube.Wikifier.wikifyEval(`<<pass ${minutes / 2}>>`);
    return true;
  }
}
