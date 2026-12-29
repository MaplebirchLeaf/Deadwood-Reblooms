import source from '@/assets/Equipment/Phone/meetings.yaml';
import type { Invitation } from './Agenda';
import type { Partner } from '../../Romance/Courtship';
import Debug from '../../DeadwoodReblooms/Debug';
import courtship from '../../Romance/Courtship/Debug';

const lines = maplebirch.yaml.load(source) as Record<Partner, Record<string, [string, string]>>;
const memories = { Charlie: ['duet'], Remy: ['yard', 'date'], Wren: ['hand', 'date'], Mason: ['date'] };

export default class Meeting implements Invitation {
  public constructor(private readonly name: Partner) {}

  private get hours(): [number, number] | undefined {
    if (!maplebirch.get('Romance')?.courtship.interested(this.name)) return;
    switch (this.name) {
      case 'Charlie':
        if (Time.weekDay === 6) return [16, 18];
        return;
      case 'Remy':
        if (Time.weekDay === 1) return [10, 12];
        return;
      case 'Wren':
        if (![1, 7].includes(Time.weekDay) || V.wren.heist.tonight || maplebirch.get('StreetLife')?.jobs.moved) return;
        break;
      case 'Mason':
        if (Weather.isFrozen('lake') || !(V.daily.mason.metPcAtLake || (!Time.schoolDay && Weather.precipitation === 'rain'))) return;
    }
    return [18, 21];
  }

  private get nearby(): boolean {
    if (V.NPCList.some((npc: { fullDescription?: string }) => npc?.fullDescription === this.name)) return true;
    switch (this.name) {
      case 'Charlie':
        return V.location === 'dance_studio';
      case 'Remy':
        return V.location === 'riding_school';
      case 'Wren':
        return V.passage.startsWith('Smuggler Pub');
      case 'Mason':
        return V.passage.startsWith('Mason Pond');
    }
  }

  public offer(): string | undefined {
    if (Time.hour < 8 || Time.hour >= 20) return;
    if (!Debug.testing('Phone') && this.nearby) return;
    const hours = this.hours;
    if (hours && Time.hour >= hours[0] - 2 && Time.hour < hours[1] - 1) return this.name + '-' + Time.date.midnight.timeStamp;
  }

  public valid(key: string, waiting = false): boolean {
    const plan = this.schedule(key);
    if (!plan || (waiting && Time.date.timeStamp < plan.at)) return false;
    return plan.until - Time.date.timeStamp >= 900;
  }

  public call(key: string): string | undefined {
    const court = maplebirch.get('Romance')?.courtship;
    if (!court?.together(this.name) || this.nearby || !this.valid(key, true)) return;
    return lanSwitch(...lines[this.name].call);
  }

  public retry(_: string): string {
    return lanSwitch(...lines[this.name].retry);
  }

  public recall(key: string): string {
    const memory = maplebirch.npc.memory(this.name);
    for (const tag of memories[this.name]) {
      const event = memory.history(`deadwood-reblooms:${tag}`).find(entry => key === this.name + '-' + entry.id);
      if (!event) continue;
      const variant = 'after_' + event.data;
      if (lines[this.name][variant]) return variant;
    }
    return 'after';
  }

  public after(variant: string): string {
    const script = lines[this.name];
    return lanSwitch(...(script[variant] ?? script.after));
  }

  public schedule(key?: string) {
    if (key !== this.name + '-' + Time.date.midnight.timeStamp) return;
    const hours = this.hours;
    if (!hours || Time.hour >= hours[1] || Time.hour < 7) return;
    const script = lines[this.name];
    return {
      at: Time.date.midnight.addHours(hours[0]).timeStamp,
      until: Time.date.midnight.addHours(hours[1]).timeStamp,
      title: lanSwitch(...script.title),
      detail: lanSwitch(...script.place)
    };
  }

  public text(_: string, part: Parameters<Invitation['text']>[1]): string {
    return lanSwitch(...lines[this.name][part]);
  }

  public debug(): string {
    return courtship({ Wren: 'wrenSupper', Remy: 'remyTea', Mason: 'masonDate', Charlie: 'charlieDate' }[this.name]);
  }
}
