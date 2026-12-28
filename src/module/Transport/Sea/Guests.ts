import Invitations from '../../DeadwoodReblooms/Invitations';
import type Liner from './Liner';
import type { Course } from './Liner';

export default class Guests {
  public readonly wait = 30;

  public constructor(private readonly liner: Liner) {}

  public conflict(names: string[]): boolean {
    return names.length > 2 || (names.length === 2 && names[0] === names[1]) || !!Invitations.conflict(names);
  }

  public fits(course: Course, names: string[]): boolean {
    const minutes = this.liner.sea.config.courses[course].minutes + this.wait;
    return !this.conflict(names) && names.every(name => this.liner.sea.transport.passengers.free(name, minutes, this.wait));
  }

  public get available(): string[] {
    const minutes = this.wait + this.liner.sea.config.courses.headland.minutes;
    const { passengers } = this.liner.sea.transport;
    return passengers.sea.names.filter(name => passengers.free(name, minutes, this.wait));
  }

  public get telescope(): boolean {
    const { liner } = this;
    const leg = liner.leg;
    if (leg?.id !== 'banks' || leg.wait <= 5 || !liner.sea.transport.ready || !liner.sea.calm || Weather.dayState === 'night' || Number(Weather.fog) >= 0.6 || window.pcAreArmsBound('both'))
      return false;
    return !!liner.cruise?.guests?.every(name => liner.sea.transport.core.npc.memory(name).recall('deadwood-reblooms:telescope')?.id !== liner.day);
  }

  public share(): boolean {
    if (V.passage !== 'Deadwood Reblooms Transport Lookout' || !this.telescope) return false;
    const cruise = this.liner.cruise!;
    for (const name of cruise.guests!) this.liner.sea.transport.core.npc.memory(name).record('deadwood-reblooms:telescope', cruise.due, this.liner.day);
    return true;
  }
}
