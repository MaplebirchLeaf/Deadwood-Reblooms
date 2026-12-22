import { home } from '../Rules';
import DailyEvents from './DailyEvents';
import type RealEstate from './RealEstate';
import type { ResidentProfile } from './Residents/Profiles';
import type { StaffRole } from './Staff';

export type Activity = 'meal' | 'tea' | 'wash' | 'tidy' | 'music' | 'film' | 'wine' | 'rehearse';

export interface PropertyLifeState {
  days: Record<string, number>;
  bonds: Record<string, number>;
  bath: {
    property_id: string;
    partner: string;
    at: number;
    until: number;
    action: 'knock' | 'towel' | 'ask' | 'wait' | 'join' | 'barge' | 'sneak' | 'greet' | 'apologise';
    first: boolean;
    hidden?: boolean;
    intruded?: boolean;
  } | null;
  scene: {
    property_id: string;
    action: Activity;
    partner: string | null;
    quality: number;
    first: boolean;
    item: string | null;
    origin: string;
    floor: number;
    at?: number;
    followup?: 'talk' | 'close';
    cast?: { name: string; role: string; first: boolean }[];
  } | null;
  daily_day: number;
  daily: {
    day: number;
    property: string;
    kind: 'resident' | 'staff' | 'house';
    variant: number;
    partner: string | null;
    role: StaffRole | null;
    choice: 'join' | 'help' | 'read' | 'leave' | null;
  } | null;
  recollections: Partial<Record<string, { property_id: string; day: number; choice: 'join' | 'leave' }>>;
}

const wineRooms = ['Home', 'Lounge', 'Kitchen', 'Wine Cellar'].map(room => `Deadwood Reblooms Property ${room}`);
const rooms = [...wineRooms, 'Deadwood Reblooms Property Landing', 'Deadwood Reblooms Property Reception Room', 'Deadwood Reblooms Property Screening Room'];
const companyRooms: Partial<Record<string, 'common' | 'bedroom' | 'guest'>> = {
  'Deadwood Reblooms Property Home': 'common',
  'Deadwood Reblooms Property Bedroom': 'bedroom',
  'Deadwood Reblooms Property Guest Bedroom': 'guest'
};
const { minutes, wines } = home;

/** 保存居家活动与当天机会，原版食物、技能与时间由点击回调结算。 */
export default class PropertyLife {
  public readonly events: DailyEvents;

  public constructor(
    private readonly estate: RealEstate,
    private readonly core: typeof maplebirch
  ) {
    this.events = new DailyEvents(core);
  }

  // 居家相处不使用企业柜台的身份证与着装限制。
  public get available(): boolean {
    const property = this.estate.current;
    return (
      !!property &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues &&
      !V.combat &&
      !V.possessed &&
      !V.eventforced &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      V.stress < V.stressmax &&
      this.estate.managementFor(property.id).auction_day === null
    );
  }

  public preInit(): void {
    this.core.on(':passagestart', () => {
      if (V.replayScene || V.statFreeze || V.frozenValues) return;
      if (!this.core.passage.title.startsWith('Deadwood Reblooms Property Resident Bath') && V.Finance?.real_estate?.life) V.Finance.real_estate.life.bath = null;
    });
  }

  public get bathing() {
    return this.atBath();
  }

  public atBath(residents?: ResidentProfile[]): { partner: string; until: number; minutes: number } | undefined {
    const property = this.estate.current;
    if (!property || V.replayScene || V.statFreeze || V.combat || V.possessed || V.nextPassage || V.nextPassageCheck) return;
    const now = Time.hour * 60 + Time.minute;
    const resident = (residents ?? this.estate.residents.home(property.id)).find(profile => {
      const start = profile.bath.hour * 60 + profile.bath.minute;
      return now >= start && now < start + profile.bath.duration && V.Finance.real_estate.life.days[`bath-finished:${property.id}:${profile.id}`] !== Math.floor(Time.days);
    });
    if (!resident) return;
    const minutes = resident.bath.hour * 60 + resident.bath.minute + resident.bath.duration - now;
    return { partner: resident.id, until: Time.date.timeStamp + minutes * 60 - Time.date.second, minutes };
  }

  public get bath(): PropertyLifeState['bath'] | undefined {
    const bath = V.Finance.real_estate.life.bath;
    if (!bath || bath.property_id !== this.estate.current?.id || V.replayScene || V.statFreeze || V.combat || V.possessed || V.nextPassage || V.nextPassageCheck) return;
    if (Time.date.timeStamp < bath.at || Time.date.timeStamp > bath.until + 600 || !this.estate.residents.home(bath.property_id).some(profile => profile.id === bath.partner)) return;
    return bath;
  }

  public get daily(): PropertyLifeState['daily'] {
    return V.Finance.real_estate.life.daily;
  }

  public get pending(): boolean {
    const daily = this.daily;
    const property = this.estate.current;
    if (!daily || daily.choice || !property || daily.property !== property.id || daily.day !== Math.floor(Time.days) || !this.available) return false;
    const outings = this.estate.outings;
    if (outings.note || outings.memory || outings.offer || outings.waiting || outings.travelling || this.estate.banquet.active) return false;
    if (daily.kind === 'staff') return !!daily.role && this.estate.staff.active(daily.role) && !!V.per_npc?.[this.estate.staff.key(daily.role)];
    if (daily.kind === 'resident') return this.present(daily.partner, property.id, 10);
    return true;
  }

  public arrive(): void {
    const property = this.estate.current;
    if (!property || !this.available) return;
    const outings = this.estate.outings;
    if (outings.note || outings.memory || outings.offer || outings.waiting || outings.travelling || this.estate.banquet.active || outings.propose()) return;
    if (V.Finance.real_estate.life.daily_day >= Math.floor(Time.days)) return;
    const residents = this.estate.household.home.filter(resident => (Time.hour >= 17 || Time.hour < 7) && this.free(resident.id, 10));
    const roles = this.estate.staff.roles.filter(role => this.estate.staff.active(role) && V.per_npc?.[this.estate.staff.key(role)]);
    const kinds: Array<'resident' | 'staff' | 'house'> = ['house'];
    if (residents.length) kinds.push('resident');
    if (roles.length) kinds.push('staff');
    const pick = this.core.SugarCube.Scripting.evalJavaScript('random') as (min: number, max: number) => number;
    const kind = kinds[pick(0, kinds.length - 1)];
    V.Finance.real_estate.life.daily_day = Math.floor(Time.days);
    V.Finance.real_estate.life.daily = {
      day: V.Finance.real_estate.life.daily_day,
      property: property.id,
      kind,
      variant: pick(0, (kind === 'house' ? this.events.house.length : kind === 'resident' ? this.events.variants : 3) - 1),
      partner: kind === 'resident' ? residents[pick(0, residents.length - 1)].id : null,
      role: kind === 'staff' ? roles[pick(0, roles.length - 1)] : null,
      choice: null
    };
  }

  public finish(choice: NonNullable<PropertyLifeState['daily']>['choice']): boolean {
    const daily = this.daily;
    const property = this.estate.current;
    if (!daily || daily.choice || !property || daily.property !== property.id || daily.day !== Math.floor(Time.days) || !this.available) return false;
    const outings = this.estate.outings;
    if (outings.note || outings.memory || outings.offer || outings.waiting || outings.travelling || this.estate.banquet.active) return false;
    if (!choice || !['join', 'help', 'read', 'leave'].includes(choice)) return false;
    if (choice !== 'leave' && choice !== ({ resident: 'join', staff: 'read', house: 'help' } as const)[daily.kind]) return false;
    // 开始前由 pending 预留完整时间，完成后只确认本人仍在场，不再要求额外空闲十分钟。
    if (daily.kind === 'resident' && !this.present(daily.partner, property.id, 0)) return false;
    if (daily.kind === 'staff' && (!daily.role || !this.estate.staff.active(daily.role) || !V.per_npc?.[this.estate.staff.key(daily.role)])) return false;
    if (choice === 'help' && window.pcAreArmsBound('both')) return false;
    daily.choice = choice;
    return true;
  }

  private present(partner: string | null, property: string, minutes: number): boolean {
    if (!partner) return false;
    const residents = this.estate.residents.home(property);
    return residents.some(resident => resident.id === partner) && this.atBath(residents)?.partner !== partner && this.free(partner, minutes);
  }

  public free(name: string, duration: number): boolean {
    if (this.estate.residents.config.rural[name]) return this.estate.rural.present(name, duration);
    const until = Time.date.timeStamp + duration * 60;
    const outings = this.estate.outings;
    const visit = outings.state.visits[name];
    if (visit && visit.property === this.estate.current?.id && visit.at === 'deadwood_reblooms_home' && visit.until > Time.date.timeStamp && visit.until <= until) return false;
    const plan = outings.plan;
    if (outings.live && plan?.name === name && plan.stage === 'booked' && (plan.at > Time.date.timeStamp ? plan.at : plan.at + 1800) <= until) return false;
    const end = name === 'Adrian' ? (Time.isWeekEnd() ? 24 : 9) : ['Sydney', 'Avery'].includes(name) ? 6 : 7;
    const now = Time.hour * 60 + Time.minute;
    if (Time.hour < end && now + duration >= end * 60) return false;
    const bath = this.estate.residents.config.town[name]?.bath;
    if (!bath) return true;
    let start = bath.hour * 60 + bath.minute;
    if (start + bath.duration <= now) start += 1440;
    return now + duration < start;
  }

  public canSit(name: string, property: string): boolean {
    const room = companyRooms[this.core.passage.title];
    return this.available && !!room && this.estate.current?.id === property && this.estate.household[room].some(profile => profile.id === name) && this.free(name, 20);
  }

  public get scene(): PropertyLifeState['scene'] {
    return V.Finance.real_estate.life.scene;
  }

  public dishes(portions: number, drink = false): string[] {
    return Object.keys(setup.foodstuff).filter(key => this.hasPortions(key, portions, drink));
  }

  public dishName(key: string): string {
    const food = setup.foodstuff[key];
    return lanSwitch(food.name, food.singular);
  }

  private hasPortions(key: string, portions: number, drink: boolean): boolean {
    const food = setup.foodstuff[key];
    const tags = food?.food?.tags ?? [];
    if (food?.category !== 'dish' || tags.includes('tainted') || tags.includes('aphrodisiac')) return false;
    return (V.foodstuff[key]?.amount ?? 0) >= portions && tags.includes('drink') === drink && !(drink && tags.includes('alcohol'));
  }

  public wine(key: string | null) {
    return wines.find(wine => wine.key === key);
  }

  public readonly wineRooms = wineRooms;

  public get wineOptions() {
    return wines.filter(({ key }) => {
      return V.foodstuff[key]?.amount >= 1;
    });
  }

  public canContinueWine(choice: 'talk' | 'close' | 'bedroom'): boolean {
    const scene = this.scene;
    if (this.core.passage.title !== 'Deadwood Reblooms Property Life Finish' || scene?.action !== 'wine' || !scene.partner) return false;
    if (scene.followup !== (choice === 'bedroom' ? 'close' : undefined)) return false;
    if (!this.available || scene.property_id !== this.estate.current?.id || !window.isLoveInterest(scene.partner)) return false;
    if (V.worn.face.type.includes('gag') || V.drugged > 0 || V.hallucinogen > 0) return false;
    if (choice !== 'talk') {
      if (V.drunk >= 240 || (choice === 'close' && !V.drunk)) return false;
      if ((scene.partner === 'Robin' && C.npc.Robin.trauma >= 50) || (scene.partner === 'Kylar' && C.npc.Kylar.rage >= 60)) return false;
    }
    if (choice === 'bedroom') return this.estate.canIntimate(scene.partner, scene.property_id) && this.free(scene.partner, 0);
    return this.present(scene.partner, scene.property_id, choice === 'talk' ? 15 : 30);
  }

  public ready(action: Activity, duration = minutes[action], partner = V.Finance.real_estate.room_companion): boolean {
    if (!this.available || window.pcAreArmsBound('both')) return false;
    const passage = this.core.passage.title;
    if (action === 'wine') {
      if (passage !== 'Deadwood Reblooms Property Choose Wine' && !this.wineRooms.includes(passage)) return false;
    } else if (action === 'rehearse' ? passage !== 'Deadwood Reblooms Property Desk' : !rooms.includes(passage)) return false;
    if (action === 'wash') {
      return (
        passage === 'Deadwood Reblooms Property Kitchen' &&
        !!partner &&
        V.Finance.real_estate.life.days[`${partner}:wash`] !== Time.days &&
        this.estate.household.kitchen.some(profile => profile.id === partner) &&
        this.free(partner, duration)
      );
    }
    const property = this.estate.current!;
    if (partner && partner === this.bathing?.partner) return false;
    if (partner && !this.estate.residents.home(property.id).some(resident => resident.id === partner)) return false;
    if (partner && !this.free(partner, duration)) return false;
    if (action === 'rehearse') {
      return (
        V.englishPlay === 'ongoing' &&
        !V.englishPlayLate &&
        ['Cass', 'Taylor', 'Sterling'].includes(V.englishPlayRoles?.Player) &&
        !(V.englishPlayDays === 0 && Time.hour * 60 + Time.minute + minutes.rehearse >= 17 * 60)
      );
    }
    if (action === 'meal' || action === 'tea') return !!partner && !V.worn.face.type.includes('gag');
    if (action === 'wine') return !V.worn.face.type.includes('gag') && (duration === 0 || ((V.drunk ?? 0) < 240 && (V.drugged ?? 0) <= 0 && (V.hallucinogen ?? 0) <= 0));
    if (action === 'film') return this.estate.facilities.some(room => room.id === 'cinema');
    return action === 'tidy' || action === 'music';
  }

  public begin(action: Activity, item: string | null = null, partner = V.Finance.real_estate.room_companion): boolean {
    // 同一个开酒链接在页面跳转前不能再次消费，返回房间时由酒菜单结束旧场景。
    if (action === 'wine' && this.scene?.action === 'wine') return false;
    if (!this.ready(action, minutes[action], partner)) return false;
    if (action === 'wine') {
      const wine = this.wineOptions.find(option => option.key === item);
      if (!wine) return false;
      const bottle = V.foodstuff[wine.key];
      bottle.amount--;
    } else if ((action === 'meal' || action === 'tea') && (!item || !this.hasPortions(item, 2, action === 'tea'))) return false;
    const property = this.estate.current!;
    const key = `${partner ?? 'pc'}:${action}`;
    const first = V.Finance.real_estate.life.days[key] !== Time.days;
    // 活动完成后再由原有日记录占用首次收益，开始时只保留本次场景。
    const supported = this.estate.staff.active(action === 'tidy' ? 'housekeeper' : 'cook') && ['meal', 'tea', 'tidy'].includes(action);
    V.Finance.real_estate.life.scene = {
      property_id: property.id,
      action,
      partner,
      quality: Math.min(2, Number(this.estate.managementFor(property.id).condition >= 60) + Number(supported)),
      first,
      item,
      origin: this.core.passage.title,
      floor: this.estate.state.floor,
      at: Time.date.timeStamp
    };
    return true;
  }

  public clear(id: string): void {
    if (V.Finance.real_estate.life.bath?.property_id === id) V.Finance.real_estate.life.bath = null;
    if (V.Finance.real_estate.life.scene?.property_id === id) V.Finance.real_estate.life.scene = null;
    if (V.Finance.real_estate.life.daily?.property === id) V.Finance.real_estate.life.daily = null;
  }
}
