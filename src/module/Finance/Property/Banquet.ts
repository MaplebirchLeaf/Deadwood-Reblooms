import type Finance from '../../Finance';
import { earn } from '../Achievements';
import { rentals } from '../Rules';
import Guests, { type Guest } from './Banquet/Guests';
import type RealEstate from './RealEstate';

export type BanquetTopic = 'conversation' | 'history' | 'business' | 'service' | 'singing';
const memoryKey = 'deadwood-reblooms:banquet';
interface BanquetMemory {
  day: number;
  result: 'good' | 'mixed' | 'poor' | 'early' | 'cancelled';
}
type Stage = 'none' | 'plan' | 'prepared' | 'reception' | 'dinner' | 'farewell' | 'finished';

export interface PropertyBanquetState {
  property: string | null;
  room: string | null;
  floor: number;
  last_day: number;
  stage: Stage;
  formal: boolean;
  invited: Guest[];
  accepted: Guest[];
  refused: Guest[];
  arrived: Guest[];
  left: Guest[];
  topic: BanquetTopic | null;
  result: 'good' | 'mixed' | 'poor' | null;
  interrupted: boolean;
}

const passages = ['Plan', 'Preparation', 'Reception', 'Dinner', 'Farewell', 'End'].map(name => `Deadwood Reblooms Property Banquet ${name}`);

/** 保存宴会进度与宾客记忆，房间、产权、付款、员工和名望沿用既有模块。 */
export default class PropertyBanquet {
  public readonly guests: Guests;

  public constructor(
    private readonly core: typeof maplebirch,
    private readonly finance: Finance,
    private readonly estate: RealEstate
  ) {
    this.guests = new Guests(finance, estate);
  }

  public preInit(): void {
    this.core.on(':passagestart', () => {
      if (!V.Finance?.real_estate || V.replayScene || V.statFreeze || V.frozenValues || !this.active || passages.includes(this.core.passage.title)) return;
      V.Finance.real_estate.banquet.stage = 'finished';
      V.Finance.real_estate.banquet.interrupted = true;
    });
  }

  public recall(name: Guest): BanquetMemory | undefined {
    const memory = this.core.npc.memory(name).recall(memoryKey)?.data as BanquetMemory | undefined;
    if (
      !memory ||
      (!window.isLoveInterest(name) && !this.estate.residents.address(name)) ||
      Math.floor(Time.days) < memory.day ||
      Time.days - memory.day > 14 ||
      V.nextPassageCheck ||
      V.worn.face.type.includes('gag') ||
      !this.finance.company.available ||
      !this.guests.present(name)
    )
      return;
    const here =
      V.passage === 'Deadwood Reblooms Property Banquet Reception'
        ? this.valid && V.Finance.real_estate.banquet.stage === 'reception' && this.guests.seated.includes(name)
        : Array.isArray(V.npc) && V.npc.includes(name);
    return here ? memory : undefined;
  }

  public take(name: Guest): BanquetMemory | undefined {
    const memory = this.recall(name);
    if (memory) this.core.npc.memory(name).delete(memoryKey);
    return memory;
  }

  public get room() {
    return this.estate.facilities.find(room => String(room.id) === 'reception') ?? this.estate.facilities.find(room => room.id === 'lounge' && !room.inline);
  }

  public get ready(): boolean {
    const property = this.estate.current;
    return !!property && !!this.room && this.estate.managementFor(property.id).auction_day === null && this.finance.company.available;
  }

  public get active(): boolean {
    return ['prepared', 'reception', 'dinner', 'farewell'].includes(V.Finance.real_estate.banquet.stage);
  }

  public get housewarming(): boolean {
    const { property, formal, interrupted, result, accepted } = V.Finance.real_estate.banquet;
    if (!property || formal || interrupted || result !== 'good' || accepted.length < 3 || this.guests.seated.length !== accepted.length) return false;
    return this.estate.managementFor(property).renovation >= rentals.max_renovation_level && accepted.some(name => this.estate.residents.address(name)?.id === property);
  }

  public get canPlan(): boolean {
    return this.ready && !this.active && Math.floor(Time.days) >= V.Finance.real_estate.banquet.last_day + 7;
  }

  public get valid(): boolean {
    return (
      this.ready &&
      V.Finance.real_estate.banquet.property === this.estate.current?.id &&
      this.estate.facilities.some(room => room.id === V.Finance.real_estate.banquet.room && room.floor === V.Finance.real_estate.banquet.floor)
    );
  }

  public get cost(): number {
    const { banquet } = V.Finance.real_estate;
    const count = banquet.stage === 'plan' ? banquet.invited.length : banquet.accepted.length;
    return this.price(count);
  }

  private price(count: number): number {
    return V.Finance.real_estate.banquet.formal ? 45000 + count * 12500 : 15000 + count * 7500;
  }

  public get canStart(): boolean {
    const minute = Time.hour * 60 + Time.minute;
    return this.canPlan && this.valid && V.Finance.real_estate.banquet.stage === 'plan' && V.Finance.real_estate.banquet.invited.length > 0 && minute >= 18 * 60 && minute <= 21 * 60;
  }

  public get returnPassage(): string {
    if (!this.estate.current || this.estate.current.id !== V.Finance.real_estate.banquet.property) return 'Deadwood Reblooms Property Office';
    return V.Finance.real_estate.banquet.room === 'lounge' ? 'Deadwood Reblooms Property Lounge' : 'Deadwood Reblooms Property Reception Room';
  }

  public staff(role: 'cook' | 'housekeeper' | 'steward' | 'guard'): boolean {
    return this.estate.staff.active(role) && !!V.per_npc?.[this.estate.staff.key(role)];
  }

  public plan(): boolean {
    if (!this.canPlan || !this.room) return false;
    Object.assign(V.Finance.real_estate.banquet, {
      property: this.estate.current!.id,
      room: this.room.id,
      floor: this.room.floor,
      stage: 'plan',
      invited: [],
      accepted: [],
      refused: [],
      arrived: [],
      left: [],
      topic: null,
      result: null,
      interrupted: false
    });
    this.estate.setFloor(this.room.floor);
    return true;
  }

  public begin(): boolean {
    const { banquet } = V.Finance.real_estate;
    if (!this.canStart) return false;
    const accepted = banquet.invited.filter(name => this.guests.willing(name, 150));
    banquet.accepted = accepted;
    banquet.refused = banquet.invited.filter(name => !accepted.includes(name));
    if (!accepted.length || this.finance.payFromBankPennies(this.price(accepted.length)) !== 'ok') return false;
    banquet.last_day = Math.floor(Time.days);
    banquet.stage = 'prepared';
    return true;
  }

  public arrive(): boolean {
    if (!this.valid || V.Finance.real_estate.banquet.stage !== 'prepared') return false;
    V.Finance.real_estate.banquet.arrived = V.Finance.real_estate.banquet.accepted.filter(name => this.guests.willing(name, 90));
    V.Finance.real_estate.banquet.left = V.Finance.real_estate.banquet.accepted.filter(name => !V.Finance.real_estate.banquet.arrived.includes(name));
    V.Finance.real_estate.banquet.stage = 'reception';
    return true;
  }

  public serve(): boolean {
    if (!this.valid || V.Finance.real_estate.banquet.stage !== 'reception') return false;
    this.guests.check();
    if (!this.guests.seated.length) return false;
    V.Finance.real_estate.banquet.stage = 'dinner';
    return true;
  }

  public host(topic: BanquetTopic, skill: number): boolean {
    const { banquet } = V.Finance.real_estate;
    if (!this.valid || banquet.stage !== 'dinner' || !['conversation', 'history', 'business', 'service', 'singing'].includes(topic) || !Number.isFinite(skill)) return false;
    if (topic === 'business' && !banquet.formal) return false;
    banquet.topic = topic;
    const support = this.staff(topic === 'service' ? 'cook' : 'steward') ? 80 : 0;
    const condition = this.estate.managementFor(banquet.property!).condition;
    const score = Math.max(0, Math.min(1000, skill)) + support - (condition < 50 ? 150 : 0);
    banquet.result = score >= 600 ? 'good' : score >= 300 ? 'mixed' : 'poor';
    banquet.stage = 'farewell';
    return true;
  }

  public close(early = false): boolean {
    const estate = V.Finance.real_estate;
    if (!this.active || (!early && estate.banquet.stage !== 'farewell')) return false;
    // 离场重新检查产权、人物状态与原版安排。缺席者不会获关系收益。
    if (this.valid) this.guests.check();
    else estate.banquet.left = [...estate.banquet.accepted];
    const present = this.guests.seated;
    estate.banquet.interrupted = early || !present.length;
    estate.banquet.stage = 'finished';
    if (!V.replayScene && !V.statFreeze && estate.banquet.property) {
      for (const name of estate.banquet.arrived) {
        if (!['Robin', 'Kylar', 'Whitney', 'Sydney'].includes(name) || (!window.isLoveInterest(name) && !this.estate.residents.address(name))) continue;
        this.core.npc.memory(name).record(memoryKey, {
          day: Math.floor(Time.days),
          result: !present.includes(name) ? 'early' : early ? 'cancelled' : (estate.banquet.result ?? 'poor')
        } satisfies BanquetMemory);
      }
    }
    if (estate.banquet.interrupted || estate.banquet.result === 'poor' || !estate.banquet.result) return true;
    const housewarming = this.housewarming;
    if (housewarming) earn(this.core, 'Deadwood Reblooms Housewarming');
    this.finance.recognition.award('social', 'private-banquet', housewarming ? 5 : estate.banquet.result === 'good' ? 2 : 1);
    if (estate.banquet.formal && present.some(name => ['Avery', 'Harper', 'Leighton', 'Quinn'].includes(name))) this.finance.recognition.award('business', 'private-banquet-business', 1);
    for (const name of present) {
      if (window.isLoveInterest(name)) this.core.SugarCube.Wikifier.wikifyEval(`<<npcincr '${name}' love 1>>`);
    }
    return true;
  }

  public cancel(id: string): void {
    const { banquet } = V.Finance.real_estate;
    if (banquet.property !== id) return;
    if (this.active) {
      banquet.stage = 'finished';
      banquet.interrupted = true;
    } else if (banquet.stage === 'plan') banquet.stage = 'none';
  }
}
