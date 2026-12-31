import type Phone from '../Phone';
import type { Notice } from '../../Finance';

export type Message = (Notice | { topic: string; data?: never }) & {
  at: number;
  reply?: string;
  outgoing?: true;
  pending?: true;
  retry?: true;
  start?: number;
  until?: number;
  met?: string;
  unread?: true;
};

export default class Messages {
  public constructor(private readonly phone: Phone) {}
  public onIncoming?: (id: string) => void;

  public thread(id: string): Message[] {
    const now = Time.date.timeStamp;
    return (V.Equipment.phone.threads[id] ?? []).filter(message => message.at <= now);
  }

  public available(id: string): boolean {
    return id === 'Finance'
      ? !!maplebirch.get('Finance') && V.Equipment.phone.threads.Finance?.[0]?.at <= Time.date.timeStamp
      : this.phone.has(id) && this.phone.contacts.get(id)?.exchange !== 'service';
  }

  private get conversations(): string[] {
    return this.phone.owned ? Object.keys(V.Equipment.phone.threads).filter(id => this.available(id)) : [];
  }

  public notify(notice: Notice): void {
    if (!this.phone.owned || V.statFreeze || V.frozenValues || V.replayScene) return;
    const thread = (V.Equipment.phone.threads.Finance ??= []);
    // 侧栏已读会同步到段落起点。读档重演结算时，按原凭据辨认同一条通知。
    if (
      thread.some(m => {
        if (!m.data || m.day !== notice.day || m.topic !== notice.topic) return false;
        if ('id' in m.data && 'id' in notice.data) return m.data.id === notice.data.id;
        if (m.topic === 'dividend' && notice.topic === 'dividend') return m.data.company === notice.data.company;
        return true;
      })
    )
      return;
    thread.push({ ...notice, at: Time.date.timeStamp, unread: true });
    if (thread.length > 24) thread.shift();
    this.onIncoming?.('Finance');
  }

  public get inbox() {
    return this.conversations
      .map(contact => {
        const thread = this.thread(contact);
        return { ...thread.at(-1)!, contact, threadUnread: thread.some(message => message.unread) };
      })
      .sort((a, b) => b.at - a.at);
  }

  public get hasUnread(): boolean {
    return this.conversations.some(id => V.Equipment.phone.threads[id].some(message => message.unread && message.at <= Time.date.timeStamp));
  }

  public get unread() {
    return this.inbox.filter(item => item.threadUnread).reverse();
  }

  public read(id: string): void {
    const unread = this.thread(id).filter(message => message.unread);
    if (!unread.length) return;
    for (const message of unread) delete message.unread;
    this.phone.remember();
  }

  public questions(id: string): string[] {
    if (!this.phone.ready || !this.available(id) || id === 'Finance') return [];
    const thread = this.thread(id);
    const last = thread.at(-1)!;
    if (last.pending || this.phone.agenda.pending(id)) return [];
    const justAnswered = last.at === Time.date.timeStamp && !last.outgoing;
    const topics = this.phone.contacts.questions(id, justAnswered ? last.reply : undefined);
    if (thread.length === 1) topics.unshift('got_it');
    return justAnswered ? topics.filter(topic => topic !== last.topic) : topics;
  }

  public send(id: string, topic: string): boolean {
    if (!this.questions(id).includes(topic)) return false;
    this.append(id, { at: Time.date.timeStamp, topic, outgoing: true, ...(topic !== 'got_it' && { pending: true }) });
    this.phone.remember();
    return true;
  }

  public receive(id: string): void {
    const thread = V.Equipment.phone.threads[id];
    const last = thread.at(-1)!;
    const at = Time.date.timeStamp;
    if (!last.pending || at - last.at < 300) return;
    // 等待回信时关系可能已改变。保留发出的原话，不替对方补一条亲密回复。
    if (last.topic === 'flirt' && !this.phone.contacts.get(id)?.known?.flirt()) {
      delete last.pending;
      return;
    }
    const reply = this.phone.contacts.reply(id, last.topic, thread);
    if (!reply) return;
    delete last.pending;
    this.append(id, { at, topic: last.topic, reply, unread: true });
  }

  public append(id: string, ...messages: Message[]): void {
    const thread = V.Equipment.phone.threads[id];
    thread.push(...messages);
    // 保留交换号码的首条。整组移除旧问答，避免只剩半截对话。
    while (thread.length > 49) {
      // 最后一份邀约还能决定会面地点，聊天再多也不能把它挤掉。
      const latest = thread.map(m => m.topic).lastIndexOf('invite');
      const start = latest === 1 ? (thread[2]?.topic === 'yes' || thread[2]?.topic === 'no' ? 4 : 2) : 1;
      let end = start + 1;
      while (end < thread.length && !thread[end].outgoing && thread[end].topic !== 'invite') end++;
      if (thread[start].topic === 'invite' && ['yes', 'no'].includes(thread[end]?.topic)) end += 2;
      thread.splice(start, end - start);
    }
    if (messages.some(m => m.unread)) this.onIncoming?.(id);
  }
}
