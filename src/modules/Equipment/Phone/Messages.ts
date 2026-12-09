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
    return Math.max(message.sent_at, message.replied_at ?? message.sent_at, message.answered_at ?? message.sent_at);
  }

  /** 读档从段落入口重演，手机只能显示游戏时钟已经走到的那一步。 */
  private visible(message: Message, now = Time.date.timeStamp): Message | undefined {
    if (message.sent_at > now) return;
    if (message.replied_at !== undefined && message.replied_at > now) {
      return { ...message, reply: null, replied_at: undefined, unread: undefined, answer: undefined, answered_at: undefined };
    }
    if (message.answered_at !== undefined && message.answered_at > now) return { ...message, answer: undefined, answered_at: undefined };
    return message;
  }

  public outgoing(message: Message): boolean {
    return this.phone.contacts.get(this.owner(message))?.questions.includes(message.topic) ?? false;
  }

  private history(contact: string): Message[] {
    return this.phone.state?.messages.filter(message => this.owner(message) === contact).sort((a, b) => a.sent_at - b.sent_at) ?? [];
  }

  public thread(contact: string, history = this.history(contact)): Message[] {
    const now = Time.date.timeStamp;
    return history.filter(message => !message.by_call).flatMap(message => this.visible(message, now) ?? []);
  }

  /** 按实际收发时间排列，迟来的回信可能在另一条邀约之后。 */
  public bubbles(contact: string) {
    const questions = this.phone.contacts.get(contact)?.questions;
    const bubbles: { at: number; outgoing: boolean; topic: string; reply?: PhoneReply | null; pending?: boolean }[] = [];
    for (const message of this.thread(contact)) {
      const outgoing = questions?.includes(message.topic) ?? false;
      bubbles.push({ at: message.sent_at, outgoing, topic: message.topic, pending: outgoing && !message.reply });
      if (outgoing && message.reply) bubbles.push({ at: Math.max(message.sent_at, message.replied_at ?? message.sent_at), outgoing: false, topic: message.topic, reply: message.reply });
      if (message.answer) bubbles.push({ at: this.time(message), outgoing: true, topic: message.answer, reply: message.reply });
    }
    return bubbles.sort((a, b) => a.at - b.at);
  }

  /** 保留剧情来信和仍有效的约定。 */
  public add(contact: string, message: Message): void {
    const messages = this.phone.state!.messages;
    const previous = this.history(contact);
    if (previous.length >= 12) {
      const entry = this.phone.contacts.get(contact);
      const oldest = previous.find(
        text =>
          text.topic !== 'number' &&
          !entry?.scheduled?.includes(text.topic) &&
          !(entry?.actions?.[text.topic] && new DateTime(text.sent_at).dayDifference(Time.date) === 0) &&
          !(text.answer === 'coming' && this.invited(contact, text))
      );
      if (oldest) messages.splice(messages.indexOf(oldest), 1);
    }
    messages.push({ ...message, contact });
    if (message.unread) this.onIncoming?.(contact);
  }

  private *texts(unreadOnly = false): Generator<Message> {
    const now = Time.date.timeStamp;
    let numbers: Set<string> | undefined;
    for (const message of this.phone.state?.messages ?? []) {
      if (message.by_call || (unreadOnly && !message.unread)) continue;
      const visible = this.visible(message, now);
      if (!visible || (unreadOnly && !visible.unread)) continue;
      numbers ??= new Set(this.phone.numbers);
      if (numbers.has(this.owner(visible))) yield visible;
    }
  }

  public get inbox() {
    const recent = new Map<string, Message>();
    const unread = new Set<string>();
    for (const message of this.texts()) {
      const contact = this.owner(message);
      const last = recent.get(contact);
      if (message.unread) unread.add(contact);
      if (!last || this.time(message) >= this.time(last)) recent.set(contact, message);
    }
    return Array.from(recent, ([contact, message]) => ({ ...message, threadUnread: unread.has(contact) }))
      .reverse()
      .sort((a, b) => this.time(b) - this.time(a));
  }

  public get unread(): Message[] {
    return [...this.texts(true)].sort((a, b) => this.time(a) - this.time(b));
  }

  public read(contact: string): void {
    if (!this.phone.ready || !this.phone.has(contact)) return;
    const entry = this.phone.contacts.get(contact);
    let changed = false;
    for (const message of this.history(contact)) {
      if (message.by_call || !message.unread) continue;
      const visible = this.visible(message);
      if (!visible?.unread) continue;
      entry?.read?.(visible);
      delete message.unread;
      changed = true;
    }
    if (changed) this.phone.remember();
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

  private date(contact: string, topic: string): Message | undefined {
    if (!this.phone.has(contact)) return;
    const now = Time.date.timeStamp;
    const plan = this.history(contact)
      .reverse()
      .find(message => message.sent_at <= now && (message.topic === topic || message.topic === 'cancel_date'));
    if (plan?.topic === topic && this.visible(plan, now)?.reply === 'yes') return plan;
  }

  public dateToday(contact: string, topic: string): boolean {
    const plan = this.date(contact, topic);
    return !!plan && new DateTime(plan.sent_at).dayDifference(Time.date) === 0;
  }

  public missed(contact: string, topic: string, completedDay: number, cutoff = 22): Message | undefined {
    const plan = this.date(contact, topic);
    if (!plan || plan.discussed) return;
    const days = new DateTime(plan.sent_at).dayDifference(Time.date);
    if (days < 0 || days > 3 || (days === 0 && Time.hour < cutoff)) return;
    if (completedDay < Time.days - days) return plan;
  }

  public questions(contact: string, byCall = false): readonly string[] {
    if (!this.phone.ready || !this.phone.has(contact)) return [];
    const history = this.history(contact);
    const thread = this.thread(contact, history);
    const latest = thread.at(-1);
    if (latest && !latest.answer && this.invited(contact, latest)) return [];
    if (!byCall && thread.some(message => this.outgoing(message) && !message.reply)) return [];
    const today = history.filter(message => message.sent_at <= Time.date.timeStamp && this.outgoing(message) && new DateTime(message.sent_at).dayDifference(Time.date) === 0);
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

  private flirt(contact: string): Message | undefined {
    if (!this.phone.has(contact) || !(['Mason', 'Remy', 'Gwylan', 'Wren'].includes(contact) ? this.phone.contacts.questions(contact).includes('flirt') : window.isLoveInterest(contact))) return;
    for (const stored of this.history(contact).reverse()) {
      if (stored.by_call || stored.topic !== 'flirt') continue;
      const latest = this.visible(stored);
      if (latest?.reply) return latest.answer !== 'brush_off' && !latest.discussed && new DateTime(latest.sent_at).dayDifference(Time.date) <= 1 ? stored : undefined;
    }
  }

  public flirtReady(contact: string): boolean {
    return !!this.flirt(contact);
  }

  public consumeFlirt(contact: string): boolean {
    const message = this.flirt(contact);
    if (!message) return false;
    message.discussed = true;
    this.phone.remember();
    return true;
  }

  public answers(contact: string, last = this.lastText(contact)): readonly Answer[] {
    if (!last || last.answer || this.time(last) > Time.date.timeStamp || !this.phone.ready || !this.phone.has(contact)) return [];
    if (last.topic === 'number') return ['got_it'];
    if ((last.topic === 'chat' || last.topic === 'flirt') && last.reply) {
      return (['follow_up', 'brush_off'] as const).filter(answer => this.phone.contacts.line(contact, answer, last.reply));
    }
    return this.invited(contact, last) ? ['coming', 'busy'] : [];
  }

  public answer(contact: string, choice: string, sentAt?: number): boolean {
    const last = this.lastText(contact);
    if (!last || (sentAt !== undefined && last.sent_at !== sentAt)) return false;
    const answer = this.answers(contact, last).find(option => option === choice);
    if (!answer) return false;
    const invitation = this.phone.contacts.get(contact)?.invitation;
    if ((answer === 'coming' || answer === 'busy') && invitation?.answer && !invitation.answer(last, answer === 'coming')) return false;
    last.answer = answer;
    last.answered_at = Time.date.timeStamp;
    delete last.unread;
    this.phone.remember();
    return true;
  }

  private lastText(contact: string): Message | undefined {
    return this.history(contact)
      .reverse()
      .find(message => !message.by_call && message.sent_at <= Time.date.timeStamp);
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
    const threads = new Map(this.phone.numbers.map(contact => [contact, [] as Message[]]));
    if (!threads.size) return;
    for (const message of this.phone.state!.messages) {
      if (!message.by_call) threads.get(this.owner(message))?.push(message);
    }
    for (const [contact, thread] of threads) {
      thread.sort((a, b) => a.sent_at - b.sent_at);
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
      .find(message => ['chat', 'flirt', 'tease'].includes(message.topic) && !!message.answer && !!message.reply && !!this.phone.contacts.line(contact, 'meet_' + message.answer, message.reply));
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
