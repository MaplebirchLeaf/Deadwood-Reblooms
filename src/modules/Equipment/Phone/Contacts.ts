import source from '@/assets/equipment/phone.yaml';
import type { Message } from './Messages';
import type { CallOffer } from './Calls';

type Line = { EN: string; CN: string };
type Script = { lines: Record<string, Line>; replies: Record<string, Record<string, Line>> };
/** 对话引用单据时，只随这条记录保存当时的数字，读档或切换语言仍能对上。 */
export type PhoneReply = string | { line: string; values: Record<string, number> };

interface Contact {
  name: string;
  questions: readonly string[];
  /** 这些来信由游戏时钟触发，读档重演到发送时刻才进入收件箱。 */
  scheduled?: readonly string[];
  known?: Record<string, () => boolean>;
  avatar?: string;
  reaction?(id: string, change: number): boolean;
  call?: string;
  incoming?(): CallOffer | undefined;
  plan?(): string | undefined;
  callback?(key: string): boolean;
  exchange?: 'gift' | 'either';
  present(): boolean;
  reply(topic?: string): PhoneReply | undefined;
  /** 玩家在通话中实际问起时执行，可换成当面能接上的答复。 */
  spoken?(topic: string, reply: PhoneReply): PhoneReply | undefined;
  read?(message: Message): void;
  actions?: Record<string, { available(): boolean; send(): string }>;
  invitation?: { next?(last: Message): string | undefined; open(message: Message): boolean; answer?(message: Message, coming: boolean): boolean };
  recording?: { topic: string; file: string };
}

const shared: Record<string, Line> = {
  got_it: { EN: 'Yep, got you saved.', CN: '是我，存好了。' },
  coming: { EN: 'I’ll be there.', CN: '一会儿到。' },
  busy: { EN: 'Can’t today.', CN: '今天不行。' }
};

export default class Contacts {
  private readonly entries = new Map<string, Contact & { script: Script }>();
  private scripts?: Record<string, Script>;

  public constructor(private readonly core: typeof maplebirch) {}

  /** 各玩法在自身启用时提供号码、见面条件和对白。存档只记玩家取得的号码。 */
  public add(definitions: Record<string, Contact>): void {
    const scripts = (this.scripts ??= this.core.yaml.load(source) as Record<string, Script>);
    for (const [id, contact] of Object.entries(definitions)) {
      const script = scripts[id];
      if (!script) throw new Error(`Missing phone dialogue for ${id}`);
      this.entries.set(id, { ...contact, script });
    }
  }

  public get ids(): string[] {
    return [...this.entries.keys()];
  }

  public get(id: string) {
    return this.entries.get(id);
  }

  public questions(id: string): readonly string[] {
    const entry = this.get(id);
    return entry?.questions.filter(topic => entry.known?.[topic]?.() ?? true) ?? [];
  }

  /** 电话只谈已知话题，需要确认或结算的操作走各自的入口。 */
  public callQuestions(id: string) {
    const entry = this.get(id)!;
    const options: { topic: string; reply: PhoneReply }[] = [];
    for (const topic of this.questions(id)) {
      if (topic === 'chat' || entry.actions?.[topic]) continue;
      const reply = entry.reply(topic);
      if (reply && this.line(id, topic, reply)) options.push({ topic, reply });
    }
    if (!options.length) {
      const reply = this.chat(id);
      if (reply) options.push({ topic: 'chat', reply });
    }
    return options;
  }

  public name(id: string): string {
    return lanSwitch(id, this.get(id)?.name ?? id);
  }

  public line(id: string, topic: string, reply?: PhoneReply | null): string {
    const script = this.get(id)?.script;
    if (reply && typeof reply === 'object') {
      const line = script?.lines[reply.line];
      return line ? lanSwitch(line.EN, line.CN).replace(/\{(\w+)\}/g, (match, key: string) => (Object.hasOwn(reply.values, key) ? String(reply.values[key]) : match)) : '';
    }
    const text = reply ? script?.replies[topic]?.[reply] : (script?.lines[topic] ?? shared[topic]);
    return text ? lanSwitch(text.EN, text.CN) : '';
  }

  public chat(id: string, previous?: PhoneReply | null): string | undefined {
    const keys = Object.keys(this.get(id)?.script.replies.chat ?? {});
    return this.core.get('DeadwoodReblooms')!.random.pick(keys.filter(key => key !== previous)) ?? keys[0];
  }
}
