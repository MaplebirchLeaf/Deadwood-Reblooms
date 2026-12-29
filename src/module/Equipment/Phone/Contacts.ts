import { dates } from './Agenda';
import type { Offer } from './Calls';
import type { Message } from './Messages';

export interface Contact {
  name: string;
  questions: string[];
  avatar?: string;
  exchange?: 'gift' | 'service';
  known?: Record<string, () => boolean>;
  present(): boolean;
  reply(topic?: string): string | undefined;
  incoming?(key?: string, seen?: (key: string) => boolean): Offer | undefined;
}

type Text = { EN: string; CN: string };
type Script = { answered?: Record<string, string>; lines: Record<string, Text>; replies: Record<string, Record<string, Text>> };

export default class Contacts {
  private readonly entries = new Map<string, Contact & { script: Script }>();

  public add(source: string, entries: Record<string, Contact>): void {
    const scripts = maplebirch.yaml.load(source) as Record<string, Script>;
    for (const [id, entry] of Object.entries(entries)) this.entries.set(id, { ...entry, script: scripts[id] });
  }

  public get needsPhone(): boolean {
    return [...this.entries].some(([id, entry]) => entry.exchange === 'gift' && !V.Equipment.phone.threads[id]);
  }

  public get(id: string) {
    return this.entries.get(id);
  }

  public name(id: string): string {
    return id === 'Finance' ? lanSwitch('Account alerts', '账户通知') : lanSwitch(id, this.get(id)?.name ?? id);
  }

  public line(id: string, topic: string, reply?: string): string {
    if (topic === 'incoming' && reply === 'date') return dates[id].call!(V.Equipment.phone.calls[id].key.slice(5)) ?? '';
    if (reply?.startsWith('met:')) return dates[id].after(reply.slice(4));
    if (topic === 'got_it') return lanSwitch('Got it. It’s me.', '是我，存好了。');
    const script = this.get(id)?.script;
    const text = reply ? (script?.replies[topic]?.[reply] ?? script?.lines[reply]) : script?.lines[topic];
    if (!text) return '';
    const line = lanSwitch(text.EN, text.CN);
    const values = topic === 'incoming' && V.Equipment.phone.calls[id]?.values;
    return values ? line.replace(/\{(\w+)\}/g, (_, key) => (key === 'refund' ? window.formatMoney(values[key]) : String(values[key]))) : line;
  }

  public reply(id: string, topic: string, thread?: Message[]): string | undefined {
    const entry = this.get(id)!;
    const reply = entry.reply(topic);
    const date = dates[id];
    // 忙碌、创伤、吃醋等专属答复优先。只替换普通闲聊，发出后按当时的选择回看。
    if (date && topic === 'chat' && reply && ['chat', 'company', 'reading', 'keys'].includes(reply) && maplebirch.get('Romance')) {
      const last = (thread ?? V.Equipment.phone.threads[id])
        .slice()
        .reverse()
        .find(m => m.topic === 'accepted' && m.at <= Time.date.timeStamp);
      if (last?.met && Time.date.timeStamp - last.at < 7 * TimeConstants.secondsPerDay) {
        const key = date.recall?.(last.reply!) ?? last.met;
        delete last.met;
        return 'met:' + key;
      }
    }
    if (reply !== 'chat') return reply;
    const previous = thread
      ?.slice()
      .reverse()
      .find(message => message.topic === 'chat' && message.reply)?.reply;
    const keys = Object.keys(entry.script.replies.chat);
    return maplebirch.get('DeadwoodReblooms')!.random.pick(keys.filter(key => key !== previous)) ?? keys[0];
  }

  public questions(id: string, line?: string): string[] {
    const entry = this.get(id);
    if (!entry) return [];
    const answered = line && entry.script.answered?.[line];
    return entry.questions.filter(topic => topic !== answered && (!entry.known?.[topic] || entry.known[topic]()));
  }
}
