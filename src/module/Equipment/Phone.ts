import Payment from '../Finance/Banking/Payment';
import type Carry from './Carry';
import Contacts from './Phone/Contacts';
import Calls, { type Call } from './Phone/Calls';
import Messages, { type Message } from './Phone/Messages';
import Agenda from './Phone/Agenda';
import Debug from './Phone/Debug';

export interface PhoneState {
  owned: boolean;
  spare: boolean;
  threads: Record<string, Message[]>;
  calls: Record<string, Call>;
}

export default class Phone {
  public readonly cost = 100000;
  public readonly contacts = new Contacts();
  public readonly calls = new Calls(this);
  public readonly sms = new Messages(this);
  public readonly agenda = new Agenda(this);
  public readonly debug = new Debug(this);

  public constructor(private readonly carry: Carry) {}

  public get owned(): boolean {
    return V.Equipment.phone.owned;
  }

  public get ready(): boolean {
    return this.owned && this.carry.ready;
  }

  public has(id: string): boolean {
    const first = V.Equipment.phone.threads[id]?.[0];
    return !!first && first.at <= Time.date.timeStamp && !!this.contacts.get(id);
  }

  public get numbers(): string[] {
    if (!this.owned) return [];
    // 存读档会重排对象键。按交换时间排列，同一刻交换的号码按姓名排序。
    const { threads } = V.Equipment.phone;
    return Object.keys(threads)
      .filter(id => this.has(id))
      .sort((a, b) => threads[a][0].at - threads[b][0].at || a.localeCompare(b));
  }

  public exchange(id: string): boolean {
    const entry = this.contacts.get(id);
    return this.ready && !!entry && !V.Equipment.phone.threads[id] && (entry.exchange !== 'gift' || V.Equipment.phone.spare) && entry.present();
  }

  public connect(id: string): boolean {
    if (!this.exchange(id)) return false;
    const kind = this.contacts.get(id)!.exchange;
    if (kind === 'gift') V.Equipment.phone.spare = false;
    const number: Message = { topic: 'number', at: Time.date.timeStamp };
    V.Equipment.phone.threads[id] = [number];
    if (kind !== 'service') {
      number.unread = true;
      this.sms.onIncoming?.(id);
    }
    this.remember();
    return true;
  }

  // 侧栏操作不切换段落。仅同步手机记录，不触碰原版重演时会结算的金钱或时间。
  public remember(): void {
    const equipment = maplebirch.SugarCube.State.current?.variables.Equipment as typeof V.Equipment | undefined;
    if (equipment) equipment.phone = clone(V.Equipment.phone);
  }

  public get price(): number {
    return Payment.price(this.cost, 'shopping');
  }

  public get open(): boolean {
    return Time.dayState !== 'night' && new DateTime(Time.date.timeStamp + 300).dayState !== 'night' && Time.hour !== V.closinghour;
  }

  public get stock(): 'owned' | 'spare' | 'money' | undefined {
    if (!this.open || V.exposed > 0 || V.Equipment.phone.spare || (this.owned && !this.contacts.needsPhone)) return;
    if (!(maplebirch.get('Finance')?.payment.canPay(this.cost, 'shopping') ?? V.money >= this.price)) return 'money';
    return this.owned ? 'spare' : 'owned';
  }
}
