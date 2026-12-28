import Guests from './Guests';
import type Sea from '../Sea';

export type Course = 'headland' | 'bay' | 'light' | 'island';
type Sight = 'zephyr' | 'merchant' | 'smuggler' | 'dolphins' | 'ghost' | 'light' | 'island';
type Return = 'storm' | 'ashore' | 'recall' | 'ghost';
const replies = { owner: 'zephyr', hail: 'zephyr', toast: 'zephyr', apology: 'zephyr', watch: 'smuggler', salute: 'merchant', follow: 'dolphins', bell: 'ghost', beam: 'light' } as const;
type Reply = keyof typeof replies;

interface Cruise {
  course: Course;
  due: number;
  guests?: string[];
  partner?: string;
  ship?: Sight;
  returning?: Return;
  reply?: Reply;
}

export interface LinerState {
  cruise?: Cruise;
  pool?: number;
  supper?: number;
  champagne?: number;
}

export default class Liner {
  public readonly guests = new Guests(this);

  public constructor(public readonly sea: Sea) {}

  public get cruise() {
    return this.sea.transport.state?.boats.liner?.cruise;
  }

  public get day(): number {
    return Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay);
  }

  public get remaining(): number {
    return this.cruise ? Math.max(0, Math.ceil((this.cruise.due - Time.date.timeStamp) / TimeConstants.secondsPerMinute)) : 0;
  }

  public get island(): boolean {
    return !!V.island?.home && V.island.tide === undefined && V.pirate_journey === undefined && V.pirate_attack === undefined;
  }

  public update(entering = false): void {
    const liner = this.sea.transport.state?.boats.liner;
    if (!liner?.cruise || V.replayScene || V.statFreeze || V.frozenValues) return;
    if (!this.remaining) {
      const completed = !liner.cruise.returning;
      delete liner.cruise;
      if (completed) this.sea.transport.core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Private Liner');
    } else if (entering && !V.passage.startsWith('Deadwood Reblooms Transport ')) this.turn('ashore');
    else if (!this.sea.calm) this.turn('storm');
  }

  // 出港多久，折返最多就走多久。已经过了折返点时保持原靠岸时间。
  public turn(reason: Return): void {
    const cruise = this.cruise;
    if (!cruise) return;
    if (reason === 'ashore') {
      delete cruise.guests;
      delete cruise.partner;
      delete cruise.reply;
    }
    if (cruise.returning) return;
    const elapsed = this.sea.config.courses[cruise.course].minutes - this.remaining;
    cruise.due = Math.min(cruise.due, Time.date.timeStamp + Math.max(5, elapsed) * TimeConstants.secondsPerMinute);
    cruise.returning = reason;
    delete cruise.ship;
  }

  public depart(course: Course, names: string[] = []): boolean {
    const { transport, config } = this.sea;
    const { liner } = transport.state.boats;
    if (!liner || liner.cruise || !this.sea.calm || !transport.ready || V.passage !== 'Deadwood Reblooms Transport Bridge') return false;
    if (course === 'island' && (names.length || !this.island)) return false;
    const { fare, minutes } = config.courses[course];
    if (names.length) {
      if (!this.guests.fits(course, names) || !transport.canPay(fare)) return false;
      transport.core.SugarCube.Wikifier.wikifyEval(`<<pass ${this.guests.wait}>>`);
      if (V.passage !== 'Deadwood Reblooms Transport Bridge' || !this.sea.calm || !transport.ready || !names.every(name => transport.passengers.free(name, minutes))) return false;
    }
    if (!transport.pay(fare)) return false;
    const cruise: Cruise = { course, due: Time.date.timeStamp + minutes * TimeConstants.secondsPerMinute };
    if (names.length) cruise.guests = [...names];
    if (course === 'bay') {
      const roll = transport.core.get('DeadwoodReblooms')!.random.int(1, 6);
      if (roll <= 2 && V.pirate_journey === undefined && V.pirate_attack === undefined) cruise.ship = 'zephyr';
      else if (roll === 3) cruise.ship = 'smuggler';
      else if (roll === 4) cruise.ship = 'merchant';
      else cruise.ship = roll === 6 && transport.core.get('MoreTransformations') ? 'ghost' : 'dolphins';
    } else if (course === 'light' || course === 'island') cruise.ship = course;
    liner.cruise = cruise;
    return true;
  }

  public get leg() {
    const cruise = this.cruise;
    if (cruise?.course !== 'bay' || cruise.returning) return;
    const { courses, bay } = this.sea.config;
    const elapsed = courses.bay.minutes - this.remaining;
    let current = bay[0];
    for (const next of bay) {
      if (next.at > elapsed) return { ...current, next, wait: next.at - elapsed };
      current = next;
    }
    return { ...current, next: null, wait: this.remaining };
  }

  public get midpoint(): number {
    const cruise = this.cruise;
    if (!cruise || cruise.returning || cruise.course === 'headland') return 0;
    const { courses, bay } = this.sea.config;
    const minutes = courses[cruise.course].minutes;
    const at = cruise.course === 'bay' ? bay.find(leg => leg.id === 'channel')!.at : minutes / 2;
    return this.remaining - minutes + at;
  }

  public get sight(): Sight | undefined {
    const ship = this.cruise?.ship;
    if (!ship) return;
    const minutes = this.midpoint;
    if (minutes > 0 || minutes <= -15 || !this.sea.calm || !this.sea.transport.ready) return;
    if (ship === 'island') return this.island ? ship : undefined;
    if (this.cruise?.course === 'bay' && (Weather.bloodMoon || (ship === 'ghost' && Weather.dayState === 'night')) && this.sea.transport.core.get('MoreTransformations')) return 'ghost';
    if (Number(Weather.fog) >= 0.6 && !(ship === 'light' && V.transformationParts.traits.sharpEyes !== 'disabled')) return;
    if (ship === 'ghost' || ship === 'dolphins') return Weather.dayState === 'night' ? undefined : 'dolphins';
    if (ship === 'zephyr' && (V.pirate_journey !== undefined || V.pirate_attack !== undefined)) return;
    return ship;
  }

  public answer(reply?: Reply): boolean {
    const cruise = this.cruise;
    const ship = this.sight;
    if (!cruise || !ship || V.passage !== 'Deadwood Reblooms Transport Passing Ship') return false;
    if (reply) {
      if (replies[reply] !== ship) return false;
      if (ship === 'zephyr' && (Time.dayState === 'night') !== (reply === 'apology')) return false;
      cruise.reply = reply;
    }
    if (reply === 'owner' || reply === 'hail') {
      for (const guest of cruise.guests ?? []) this.sea.transport.core.npc.memory(guest).add('deadwood-reblooms:heard-zephyr');
      const memory = this.sea.transport.core.npc.memory('Zephyr');
      const key = 'deadwood-reblooms:liner';
      if (reply === 'owner' || !memory.has(key)) memory.record(key, reply === 'owner' ? 'owner' : 'hailed');
    }
    if (reply === 'beam') this.turn('recall');
    if (reply === 'bell') {
      V.MoreTransformations.harbour.ship = true;
      this.turn('ghost');
    }
    delete cruise.ship;
    return true;
  }

  public partner(name: string): boolean {
    const voyage = this.cruise;
    if (!voyage?.guests?.includes(name) || voyage.returning || this.remaining <= 20 || !this.sea.transport.ready || window.pcAreArmsBound('any')) return false;
    const dance = this.sea.transport.core.npc.memory(name).recall('deadwood-reblooms:waltz');
    return dance?.id !== this.day && dance?.data !== voyage.due;
  }

  public dance(name: string): boolean {
    const cruise = this.cruise;
    if (!cruise || V.passage !== 'Deadwood Reblooms Transport Ballroom' || !this.partner(name)) return false;
    const memory = this.sea.transport.core.npc.memory(name);
    if (!memory.record('deadwood-reblooms:waltz', cruise.due, this.day)) return false;
    cruise.partner = name;
    return true;
  }
}
