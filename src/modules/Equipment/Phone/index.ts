import type Carry from '../Carry';
import type { EquipmentState } from '../../Equipment';
import Shop from '../../Transport/Shop';
import Payment from '../../Finance/Banking/Payment';
import Apps from './Apps';
import Calls, { type PhoneCall } from './Calls';
import Contacts from './Contacts';
import Messages, { type Message } from './Messages';

export interface PhoneState {
  owned: boolean;
  spare: boolean;
  contacts: string[];
  messages: Message[];
  calls?: Record<string, PhoneCall>;
  alex_break?: { day: number; shift: number; greeted?: true };
  gifts?: string[];
  invited_after_shift?: number;
}

type Purchase = 'own' | 'spare';
const basePrice = 100000;
const source = 'shopping';

export default class Phone {
  public readonly shopOpen = Shop.centreOpen;
  public readonly apps = new Apps();
  public readonly calls = new Calls(this);
  public readonly contacts: Contacts;
  public readonly sms: Messages;

  public constructor(
    readonly core: typeof maplebirch,
    private readonly carry: Carry
  ) {
    this.contacts = new Contacts(core);
    this.sms = new Messages(this);
  }

  public get state(): PhoneState | undefined {
    return V.Equipment?.phone;
  }

  public get price(): number {
    return Payment.cashPrice(basePrice, source);
  }

  public get passageEntry(): PhoneState | undefined {
    return (this.core.SugarCube.State.current?.variables.Equipment as EquipmentState | undefined)?.phone;
  }

  public get owned(): boolean {
    return this.state?.owned === true;
  }

  public get spare(): boolean {
    return this.state?.spare === true;
  }

  public get ready(): boolean {
    return this.owned && this.carry.ready;
  }

  public get numbers(): string[] {
    const state = this.state;
    if (!state?.contacts.length) return [];
    const exchanged = new Map<string, number>();
    for (const message of state.messages) {
      if (message.topic !== 'number') continue;
      const contact = this.sms.owner(message);
      if (!exchanged.has(contact)) exchanged.set(contact, message.sent_at);
    }
    const now = Time.date.timeStamp;
    return state.contacts.filter(contact => this.contacts.get(contact) && (exchanged.get(contact) ?? now) <= now);
  }

  private introduction(contact: string): Message | undefined {
    return this.state?.messages.find(message => message.topic === 'number' && this.sms.owner(message) === contact);
  }

  public has(name: string): boolean {
    if (!this.state?.contacts.includes(name) || !this.contacts.get(name)) return false;
    const introduction = this.introduction(name);
    return !introduction || introduction.sent_at <= Time.date.timeStamp;
  }

  public get stock(): Purchase | 'money' | undefined {
    if (!this.state || !this.carry.ready || V.passage !== 'Deadwood Reblooms Phone Shop' || V.exposed > 0 || !this.shopOpen(5)) return;
    if (this.owned && !this.canStockSpare) return;
    if (!(V.money >= this.price)) return 'money';
    return this.owned ? 'spare' : 'own';
  }

  public get canStockSpare(): boolean {
    return this.owned && !this.spare && this.contacts.ids.some(contact => this.wantsGift(contact));
  }

  public buy(kind: Purchase): boolean {
    const state = this.state;
    if (!state || this.stock !== kind) return false;
    Payment.debitCash(this.price, source);
    if (kind === 'own') state.owned = true;
    else state.spare = true;
    this.core.get('Finance')?.realEstate.outings.shopping.paid(source);
    return true;
  }

  private wantsGift(contact: string): boolean {
    const method = this.contacts.get(contact)?.exchange;
    return method === 'gift' ? !this.has(contact) : method === 'either' && !this.state?.gifts?.includes(contact);
  }

  public canConnect(contact: string, gift = this.contacts.get(contact)?.exchange === 'gift'): boolean {
    if (!this.ready || !this.contacts.get(contact)?.present()) return false;
    return gift ? this.spare && this.wantsGift(contact) : this.contacts.get(contact)?.exchange !== 'gift' && !this.has(contact);
  }

  public connect(contact: string, gift = this.contacts.get(contact)?.exchange === 'gift'): boolean {
    const state = this.state;
    if (!state || !this.canConnect(contact, gift)) return false;
    if (gift) {
      state.spare = false;
      if (this.contacts.get(contact)?.exchange === 'either') (state.gifts ??= []).push(contact);
    }
    if (!this.has(contact)) {
      const introduction = this.introduction(contact);
      if (introduction) state.messages.splice(state.messages.indexOf(introduction), 1);
      state.contacts.pushUnique(contact);
      this.sms.add(contact, { topic: 'number', sent_at: Time.date.timeStamp, unread: true });
    }
    this.remember();
    return true;
  }

  /** 玩家在段落内操作手机，存档的段落入口需保留收发、已读和交换过的号码。 */
  public remember(): void {
    const entry = this.passageEntry;
    const state = this.state;
    const variables = this.core.SugarCube.State.current?.variables;
    if (!entry || !state || !variables) return;
    Object.assign(entry, clone(state));
    const at = Number(variables.startDate) + Number(variables.timeStamp);
    if (at < Time.date.timeStamp) {
      entry.messages = entry.messages.filter(message => message.sent_at <= at || !this.contacts.get(this.sms.owner(message))?.scheduled?.includes(message.topic));
    }
  }
}
