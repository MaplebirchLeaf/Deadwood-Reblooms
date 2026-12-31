import Invitations from '@/module/DeadwoodReblooms/Invitations';
import type Phone from '../Phone';
import type { Offer } from './Calls';
import type { Message } from './Messages';
import Meeting from './Meetings';
import { sydney } from './Sydney';
import { kylar, robin, whitney } from './Outings';

export interface Plan {
  at: number;
  until?: number;
  allDay?: boolean;
  title: string;
  detail: string;
  contact?: string;
}

type Part = 'coming' | 'cancel' | 'invite' | 'yes' | 'no' | 'accepted' | 'declined';

export interface Invitation {
  offer(): string | undefined;
  call?(key: string): string | undefined;
  retry(key: string): string | undefined;
  after(key: string): string;
  variant?(key: string): string;
  recall?(key: string): string;
  valid(key: string): boolean;
  answer?(key: string, yes: boolean): boolean;
  cancel?(): void;
  sync?(): void;
  text(key: string, part: Part): string;
  schedule(key?: string): Plan | undefined;
  debug(change?: boolean): string;
}

export const dates: Record<string, Invitation> = {
  Robin: robin,
  Kylar: kylar,
  Sydney: sydney,
  Whitney: whitney,
  Charlie: new Meeting('Charlie'),
  Remy: new Meeting('Remy'),
  Wren: new Meeting('Wren'),
  Mason: new Meeting('Mason')
};

export default class Agenda {
  public tasks!: () => Plan[];

  public constructor(private readonly phone: Phone) {}

  public plan(id: string): Plan | undefined {
    const last = this.latest(id);
    return dates[id]?.schedule(last?.until && Time.date.timeStamp < last.until ? last.reply : undefined);
  }

  // 邀请与答复留在原会话里。日程只投影当前的约定和任务，不另存倒计时。
  public get plans(): Plan[] {
    const plans = this.tasks();
    if (maplebirch.get('Romance')) {
      for (const contact of Object.keys(dates)) {
        const plan = this.plan(contact);
        if (plan) plans.push({ ...plan, contact });
      }
    }
    return plans.sort((a, b) => a.at - b.at);
  }

  private latest(id: string): Message | undefined {
    return this.phone.sms
      .thread(id)
      .reverse()
      .find(m => ['invite', 'accepted', 'declined'].includes(m.topic));
  }

  private due(id: string, message: Message, at: number): boolean {
    if (!message.until || at < (message.start ?? message.at) || at >= message.until) return false;
    // 查理等人的邀约可以发生在交往前，四位学生的短信约会要求双方仍是恋人。
    return dates[id] instanceof Meeting ? Invitations.available(id) : Invitations.partner(id);
  }

  public accepted(id: string): string | undefined {
    const last = this.latest(id);
    // 现场对白在赴约结算后仍会读取本次答复。
    if (last?.met && dates[id] instanceof Meeting && last.at >= Time.date.midnight.timeStamp) return last.reply;
    if (last && this.due(id, last, Time.date.timeStamp)) return last.reply;
  }

  public call(id: string): Offer | undefined {
    const date = dates[id];
    if (!date?.call || !maplebirch.get('Romance')) return;
    const last = this.latest(id);
    const now = Time.date.timeStamp;
    if (last?.until && now < last.until && now - last.at >= 600 && date.call(last.reply!)) return { group: 'date', key: 'date:' + last.reply, line: 'date' };
  }

  // 赴约只认现场剧情，接听、回拨和查看日程都不结算。
  public attend(id: string, started = Time.date.timeStamp): void {
    if (V.statFreeze || V.frozenValues || V.replayScene) return;
    const last = this.latest(id);
    if (!last || !this.due(id, last, started)) return;
    delete last.until;
    last.met = dates[id].variant?.(last.reply!) ?? 'after';
  }

  public respond(id: string, key: string, answer: 'coming' | 'cancel'): string {
    const date = dates[id];
    if (answer === 'cancel') {
      const last = this.latest(id);
      if (last?.until) delete last.until;
      date.cancel?.();
      date.sync?.();
      this.phone.remember();
    }
    return date.text(key, answer);
  }

  public pending(id: string): string | undefined {
    const date = dates[id];
    if (!date || !maplebirch.get('Romance')) return;
    const last = this.latest(id);
    if (last?.topic !== 'invite') return;
    const key = last.reply!;
    if (date.valid(key)) return key;
  }

  public receive(id: string): void {
    const date = dates[id];
    if (!date || !maplebirch.get('Romance') || !this.phone.owned || !this.phone.has(id) || V.statFreeze || V.frozenValues || V.replayScene) return;
    const key = date.offer();
    if (!key) return;
    const thread = V.Equipment.phone.threads[id];
    if (thread.at(-1)?.pending || thread.some(m => m.topic === 'invite' && m.reply === key)) return;
    const last = this.latest(id);
    const at = Time.date.timeStamp;
    const retry = last?.until && at >= last.until && date.retry(key);
    if (last?.until) delete last.until;
    this.phone.sms.append(id, { at, topic: 'invite', reply: key, unread: true, ...(retry && { retry: true }) });
  }

  public answer(id: string, key: string, yes: boolean): boolean {
    if (!this.phone.ready || !this.phone.has(id) || this.pending(id) !== key) return false;
    const date = dates[id];
    if (date.answer && !date.answer(key, yes)) return false;
    const at = Time.date.timeStamp;
    const plan = yes ? date.schedule(key) : undefined;
    this.phone.sms.append(
      id,
      { at, topic: yes ? 'yes' : 'no', reply: key, outgoing: true },
      { at, topic: yes ? 'accepted' : 'declined', reply: key, ...(plan?.until && { start: Math.max(at, plan.at), until: plan.until }) }
    );
    date.sync?.();
    this.phone.remember();
    return true;
  }

  public line(id: string, message: Message): string {
    const { topic, reply } = message;
    if (message.retry) return dates[id].retry(reply!)!;
    if (['invite', 'yes', 'no', 'accepted', 'declined'].includes(topic)) return dates[id].text(reply!, topic as Part);
    return this.phone.contacts.line(id, topic, reply);
  }

  public choice(id: string, key: string, yes: boolean): string {
    return dates[id].text(key, yes ? 'yes' : 'no');
  }
}
