import type Phone from '../Phone';

export interface Offer {
  key: string;
  line: string;
  group?: string;
  values?: Record<string, number>;
}

export interface Call extends Offer {
  at: number;
  other?: Record<string, string>;
  status: 'ringing' | 'answered' | 'declined' | 'missed' | 'returned';
}

export default class Calls {
  public constructor(private readonly phone: Phone) {}

  public record(id: string): Call | undefined {
    const call = V.Equipment.phone.calls[id];
    return call && call.at <= Time.date.timeStamp ? call : undefined;
  }

  public get ringing(): string | undefined {
    if (!this.phone.ready) return;
    return this.phone.numbers.find(id => {
      const call = this.record(id);
      return call?.status === 'ringing' && this.live(id, call);
    });
  }

  public get missed(): number {
    return this.phone.numbers.filter(id => this.record(id)?.status === 'missed').length;
  }

  private offer(id: string, key?: string, seen?: (key: string) => boolean): Offer | undefined {
    if (key?.startsWith('date:')) return this.phone.agenda.call(id);
    const story = this.phone.contacts.get(id)?.incoming?.(key, seen);
    if (key || (story && !seen?.(story.key))) return story;
    return this.phone.agenda.call(id);
  }

  private live(id: string, call: Call): Offer | undefined {
    if (Time.date.timeStamp - call.at >= 900) return;
    const offer = this.offer(id, call.key);
    if (offer?.key === call.key) return offer;
  }

  public receive(numbers: string[]): boolean {
    let changed = false;
    for (const id of numbers) {
      const call = this.record(id);
      if (call?.status !== 'ringing') continue;
      if (this.live(id, call)) return changed;
      call.status = 'missed';
      changed = true;
    }
    return (this.phone.ready && numbers.some(id => this.ring(id))) || changed;
  }

  public ring(id: string): boolean {
    if (!this.phone.has(id)) return false;
    const previous = this.record(id);
    if (previous?.status === 'missed' && this.offer(id, previous.key)?.key === previous.key) return false;
    const seen = (key: string) => previous?.key === key || (!!previous?.other && Object.values(previous.other).includes(key));
    const offer = this.offer(id, undefined, seen);
    if (!offer || seen(offer.key)) return false;
    const call: Call = { ...offer, at: Time.date.timeStamp, status: 'ringing' };
    // 每条并行任务只记上一次来电，换题后也不会再为同一张悬赏打来。
    if (previous) {
      const other = { ...previous.other, [previous.group ?? 'story']: previous.key };
      delete other[offer.group ?? 'story'];
      if (Object.keys(other).length) call.other = other;
    }
    V.Equipment.phone.calls[id] = call;
    return true;
  }

  public respond(id: string, key: string, status: 'answered' | 'declined'): boolean {
    const call = this.record(id);
    if (!this.phone.ready || call?.status !== 'ringing' || call.key !== key) return false;
    const offer = this.live(id, call);
    if (!offer) return false;
    Object.assign(call, offer, { status });
    this.phone.remember();
    return true;
  }

  public dial(id: string): string | undefined {
    const call = this.record(id);
    if (!call || !this.phone.ready || !this.phone.has(id)) return;
    if (call.status === 'ringing') {
      if (this.respond(id, call.key, 'answered')) return call.key;
      call.status = 'missed';
    }
    if (!['missed', 'declined'].includes(call.status)) return;
    const offer = this.offer(id, call.key);
    if (!(offer?.group === 'date' && offer.key === call.key) && !this.phone.contacts.get(id)!.reply()) return;
    call.status = 'returned';
    if (offer?.key === call.key) Object.assign(call, offer);
    this.phone.remember();
    if (offer?.key === call.key) return call.key;
  }

  public ask(id: string, topic: string, key?: string): string {
    const { contacts } = this.phone;
    if (!this.phone.ready || !this.phone.has(id)) return '';
    if (key && (topic === 'coming' || topic === 'cancel')) {
      const call = this.record(id);
      if (call?.key === key && call.group === 'date' && (call.status === 'answered' || call.status === 'returned') && this.offer(id, key)?.key === key)
        return this.phone.agenda.respond(id, key, topic);
    } else if (contacts.questions(id).includes(topic)) {
      const reply = contacts.reply(id, topic);
      if (reply?.startsWith('met:')) this.phone.remember();
      if (reply) return contacts.line(id, topic, reply);
    }
    return lanSwitch('The line goes quiet.', '电话那头没了声音。');
  }
}
