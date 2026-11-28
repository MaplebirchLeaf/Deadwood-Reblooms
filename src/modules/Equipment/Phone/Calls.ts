import type Phone from './index';
import type { PhoneReply } from './Contacts';

export interface CallOffer {
  key: string;
  line: PhoneReply;
}

export interface PhoneCall extends CallOffer {
  at: number;
  status: 'ringing' | 'answered' | 'declined' | 'missed' | 'returned';
}

export default class Calls {
  public constructor(private readonly phone: Phone) {}

  public record(contact: string): PhoneCall | undefined {
    const call = this.phone.state?.calls?.[contact];
    return call && call.at <= Time.date.timeStamp ? call : undefined;
  }

  /** 拨通才清掉未接记录。仍待处理的事和签收单沿用那通来电的对白。 */
  public dial(contact: string): string | undefined {
    const call = this.record(contact);
    if (!call || !this.phone.ready || !this.phone.has(contact)) return;
    if (call.status === 'ringing') return this.respond(contact, call.key, 'answered') ? call.key : undefined;
    const entry = this.phone.contacts.get(contact);
    if ((call.status !== 'missed' && call.status !== 'declined') || !entry?.reply()) return;
    const offer = entry.callback?.(call.key) ? call : entry.incoming?.();
    const pending = offer?.key === call.key;
    if (pending) call.line = offer.line;
    call.status = 'returned';
    this.phone.remember();
    if (pending) return call.key;
  }

  public ask(contact: string, topic: string, offered: PhoneReply): string {
    const contacts = this.phone.contacts;
    const entry = contacts.get(contact);
    if (entry && this.phone.ready && this.phone.has(contact) && contacts.questions(contact).includes(topic)) {
      const reply = topic === 'chat' ? entry.reply() && offered : entry.reply(topic);
      if (reply) return contacts.line(contact, topic, entry.spoken?.(topic, reply) ?? reply);
    }
    return lanSwitch('The line goes quiet.', '电话那头没了声音。');
  }

  private offer(contact: string): CallOffer | undefined {
    return this.phone.contacts.get(contact)?.incoming?.();
  }

  private live(contact: string, call: PhoneCall): CallOffer | undefined {
    const elapsed = Time.date.timeStamp - call.at;
    if (elapsed < 0 || elapsed >= 15 * 60 || !this.phone.has(contact)) return;
    const offer = this.offer(contact);
    if (offer?.key === call.key) return offer;
  }

  public get ringing(): string | undefined {
    if (!this.phone.ready) return;
    return Object.entries(this.phone.state?.calls ?? {}).find(([name, call]) => call.status === 'ringing' && this.live(name, call))?.[0];
  }

  /** 每人只留最近一次来电。同一笔订单或同一次约定不会重新拨号。 */
  public receive(): boolean {
    const state = this.phone.state;
    if (!state?.owned || V.replayScene || V.statFreeze || V.frozenValues) return false;
    let changed = false;
    for (const [contact, call] of Object.entries(state.calls ?? {})) {
      if (call.status !== 'ringing' || call.at > Time.date.timeStamp) continue;
      if (this.live(contact, call)) return changed;
      call.status = 'missed';
      // 原版读档会重演段落。只结束入口里同一通响铃，防止把段落内新来的电话写回过去。
      const saved = this.phone.passageEntry?.calls?.[contact];
      if (saved?.status === 'ringing' && saved.at === call.at && saved.key === call.key) saved.status = 'missed';
      changed = true;
    }
    if (this.phone.ready) {
      for (const contact of this.phone.numbers) {
        const offer = this.offer(contact);
        if (!offer || state.calls?.[contact]?.key === offer.key) continue;
        (state.calls ??= {})[contact] = { ...offer, at: Time.date.timeStamp, status: 'ringing' };
        return true;
      }
    }
    return changed;
  }

  public respond(contact: string, key: string, status: 'answered' | 'declined'): boolean {
    const call = this.record(contact);
    if (!this.phone.ready || !call || call.status !== 'ringing' || call.key !== key) return false;
    const offer = this.live(contact, call);
    if (!offer) return false;
    call.line = offer.line;
    call.status = status;
    this.phone.remember();
    return true;
  }
}
