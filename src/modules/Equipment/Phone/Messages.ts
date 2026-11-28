import type Phone from './index';
import type { PhoneReply } from './Contacts';

type Answer = 'got_it' | 'coming' | 'busy' | 'follow_up' | 'brush_off';

export interface Message {
  contact?: string;
  sent_at: number;
  topic: string;
  by_call?: true;
  reply?: PhoneReply | null;
  replied_at?: number;
  unread?: true;
  answer?: Answer;
  discussed?: true;
  answered_at?: number;
}

export default class Messages {
  public onIncoming?: (contact: string) => void;

  public constructor(private readonly phone: Phone) {}

  public owner(message: Message): string {
    return message.contact ?? this.phone.state?.contacts[0] ?? '';
  }

  public time(message: Message): number {
    return message.answered_at ?? message.replied_at ?? message.sent_at;
  }

  public outgoing(message: Message): boolean {
    return this.phone.contacts.get(this.owner(message))?.questions.includes(message.topic) ?? false;
  }

  private history(contact: string): Message[] {
    return this.phone.state?.messages.filter(message => this.owner(message) === contact) ?? [];
  }

  public thread(contact: string): Message[] {
    return this.history(contact).filter(message => !message.by_call);
  }

  /** 按实际收发时间排列，迟来的回信可能在另一条邀约之后。 */
  public bubbles(contact: string) {
    const bubbles: { at: number; outgoing: boolean; topic: string; reply?: PhoneReply | null; pending?: boolean }[] = [];
    for (const message of this.thread(contact)) {
      const outgoing = this.outgoing(message);
      bubbles.push({ at: message.sent_at, outgoing, topic: message.topic, pending: outgoing && !message.reply });
      if (outgoing && message.reply) bubbles.push({ at: message.replied_at ?? message.sent_at, outgoing: false, topic: message.topic, reply: message.reply });
      if (message.answer) bubbles.push({ at: message.answered_at ?? message.sent_at, outgoing: true, topic: message.answer, reply: message.reply });
    }
    return bubbles.sort((a, b) => a.at - b.at);
  }

  /** 保留录音和仍有效的约定，后来的闲聊不能挤掉赴约凭据。 */
  public add(contact: string, message: Message): void {
    const messages = this.phone.state!.messages;
    const previous = this.history(contact);
    if (previous.length >= 12) {
      const entry = this.phone.contacts.get(contact);
      const oldest = previous.find(
        text =>
          text.topic !== entry?.recording?.topic &&
          !(entry?.actions?.[text.topic] && new DateTime(text.sent_at).dayDifference(Time.date) === 0) &&
          !(text.answer === 'coming' && this.invited(contact, text))
      );
      if (oldest) messages.splice(messages.indexOf(oldest), 1);
    }
    messages.push({ ...message, contact });
    if (message.unread) this.onIncoming?.(contact);
  }

  public get inbox(): Message[] {
    const recent = new Map<string, Message>();
    for (const message of this.phone.state?.messages ?? []) {
      if (message.by_call) continue;
      const contact = this.owner(message);
      const last = recent.get(contact);
      if (this.phone.has(contact) && (!last || this.time(message) >= this.time(last))) recent.set(contact, message);
    }
    return [...recent.values()].reverse().sort((a, b) => this.time(b) - this.time(a));
  }

  public get unread(): Message[] {
    return (this.phone.state?.messages ?? []).filter(message => message.unread && this.phone.has(this.owner(message))).sort((a, b) => this.time(a) - this.time(b));
  }

  public read(contact: string): void {
    const unread = this.thread(contact).filter(message => message.unread);
    if (!this.phone.ready || !this.phone.has(contact) || !unread.length) return;
    for (const message of unread) {
      this.phone.contacts.get(contact)?.read?.(message);
      delete message.unread;
    }
    this.phone.remember();
  }

  private invited(contact: string, message: Message): boolean {
    return !!this.phone.contacts.get(contact)?.invitation?.open(message);
  }

  public arrangement(contact: string): string | undefined {
    if (!this.phone.has(contact)) return;
    return (
      this.phone.contacts.get(contact)?.plan?.() ??
      this.thread(contact)
        .reverse()
        .find(message => message.answer === 'coming' && this.time(message) <= Time.date.timeStamp && this.invited(contact, message))?.topic
    );
  }

  public dateToday(contact: string, topic: string): boolean {
    if (!this.phone.has(contact)) return false;
    const plan = this.history(contact)
      .reverse()
      .find(message => message.sent_at <= Time.date.timeStamp && (message.topic === topic || message.topic === 'cancel_date'));
    return plan?.topic === topic && plan.reply === 'yes' && new DateTime(plan.sent_at).dayDifference(Time.date) === 0;
  }

  public questions(contact: string, byCall = false): readonly string[] {
    if (!this.phone.ready || !this.phone.has(contact)) return [];
    const thread = this.thread(contact);
    const latest = thread.at(-1);
    if (latest && !latest.answer && this.invited(contact, latest)) return [];
    if (!byCall && thread.some(message => this.outgoing(message) && !message.reply)) return [];
    const today = this.history(contact).filter(message => this.outgoing(message) && new DateTime(message.sent_at).dayDifference(Time.date) === 0);
    const entry = this.phone.contacts.get(contact)!;
    if (byCall && (!entry.actions || !entry.reply())) return [];
    return this.phone.contacts.questions(contact).filter(topic => {
      const action = entry.actions?.[topic];
      if (byCall && !action) return false;
      if (action && !action.available()) return false;
      if (action || topic === 'chat') return !today.some(message => message.topic === topic);
      return !today.some(message => message.topic !== 'chat' && !entry.actions?.[message.topic]);
    });
  }

  public answers(contact: string): readonly Answer[] {
    const last = this.thread(contact).at(-1);
    if (!last || last.answer || !this.phone.ready || !this.phone.has(contact)) return [];
    if (last.topic === 'number') return ['got_it'];
    if (last.topic === 'chat' && last.reply) {
      return (['follow_up', 'brush_off'] as const).filter(answer => this.phone.contacts.line(contact, answer, last.reply));
    }
    return this.invited(contact, last) ? ['coming', 'busy'] : [];
  }

  public answer(contact: string, choice: string, sentAt?: number): boolean {
    const last = this.thread(contact).at(-1);
    const answer = this.answers(contact).find(option => option === choice);
    if (!last || !answer || (sentAt !== undefined && last.sent_at !== sentAt)) return false;
    const invitation = this.phone.contacts.get(contact)?.invitation;
    if ((answer === 'coming' || answer === 'busy') && invitation?.answer && !invitation.answer(last, answer === 'coming')) return false;
    last.answer = answer;
    last.answered_at = Time.date.timeStamp;
    delete last.unread;
    this.phone.remember();
    return true;
  }

  public send(contact: string, choice: string): boolean {
    return !!this.request(contact, choice, false);
  }

  public arrange(contact: string, choice: string): string | undefined {
    const message = this.request(contact, choice, true);
    if (message) return this.phone.contacts.line(contact, choice, message.reply);
  }

  private request(contact: string, choice: string, byCall: boolean): Message | undefined {
    const topic = this.questions(contact, byCall).find(option => option === choice);
    if (!topic) return;
    const action = this.phone.contacts.get(contact)?.actions?.[topic];
    const reply = action ? action.send() : this.reply(contact, topic);
    const message: Message = { topic, sent_at: Time.date.timeStamp, reply: reply ?? null };
    if (byCall) message.by_call = true;
    this.add(contact, message);
    if (reply && !byCall) this.phone.contacts.get(contact)?.read?.(message);
    this.phone.remember();
    return message;
  }

  public receive(): void {
    if (!this.phone.owned || V.replayScene || V.statFreeze || V.frozenValues) return;
    const now = Time.date.timeStamp;
    let delivered = false;
    for (const contact of this.phone.numbers) {
      const thread = this.thread(contact);
      const last = thread.at(-1);
      if (!last || this.time(last) >= now) continue;
      const pending = thread.find(message => this.outgoing(message) && !message.reply);
      if (pending) {
        const reply = this.reply(contact, pending.topic);
        if (!reply) continue;
        Object.assign(pending, { reply, replied_at: now, unread: true });
        this.onIncoming?.(contact);
        delivered = true;
      } else if (this.phone.ready) {
        const topic = this.phone.contacts.get(contact)?.invitation?.next?.(last);
        if (!topic) continue;
        this.add(contact, { topic, sent_at: now, unread: true });
        delivered = true;
      }
    }
    if (delivered) this.phone.remember();
  }

  private reply(contact: string, topic: string): PhoneReply | undefined {
    const available = this.phone.contacts.get(contact)?.reply(topic);
    if (!available || topic !== 'chat') return available;
    const last = this.thread(contact)
      .filter(message => message.topic === 'chat' && message.reply)
      .at(-1);
    return this.phone.contacts.chat(contact, last?.reply);
  }

  /** 当面接上最近一次有后续的对话。旧话题不会在新话题用完后重新出现。 */
  public memory(contact: string): Message | undefined {
    if (!this.phone.ready || !this.phone.has(contact) || !this.phone.contacts.get(contact)?.present()) return;
    const last = this.thread(contact)
      .reverse()
      .find(message => message.topic === 'chat' && !!message.answer && !!message.reply && !!this.phone.contacts.line(contact, 'meet_' + message.answer, message.reply));
    if (!last || last.discussed || last.answered_at === undefined || last.answered_at > Time.date.timeStamp) return;
    if (new DateTime(last.answered_at).dayDifference(Time.date) <= 3) return last;
  }

  public discuss(contact: string): string | undefined {
    const message = this.memory(contact);
    if (!message) return;
    const text = this.phone.contacts.line(contact, 'meet_' + message.answer, message.reply);
    const reaction = this.phone.contacts.get(contact)?.reaction;
    if (reaction && !reaction(contact, message.answer === 'brush_off' ? -1 : 1)) return;
    message.discussed = true;
    this.phone.remember();
    return text;
  }
}
