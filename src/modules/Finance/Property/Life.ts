import wineryTerms from '../../../assets/countryside/orchard/winery.json';
import type RealEstate from './RealEstate';
import type { StaffRole } from './Staff';
import type { WineRecipe } from '../../Countryside/Orchard/Winery';

type Activity = 'meal' | 'tea' | 'wash' | 'tidy' | 'music' | 'film' | 'wine' | 'rehearse';

export interface PropertyLifeState {
  days: Record<string, number>;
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
    /** 酒局前戏分层：0 未开始，1 已坐到一起，2 已有肢体接触，可转入卧室。 */
    stage?: number;
    /** 第二层由玩家选的那条路：嘴或手。 */
    tone?: 'mouth' | 'hands';
    /** 家中对戏的分工与当日陪伴收益，学校演员计数仍由原版维护。 */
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
  recollections: { Robin?: { property_id: string; day: number; choice: 'join' | 'leave' } };
}

const rooms = ['Home', 'Landing', 'Lounge', 'Kitchen', 'Reception Room', 'Wine Cellar', 'Screening Room'].map(room => `Deadwood Reblooms Property ${room}`);
const companyRooms: Partial<Record<string, 'common' | 'bedroom' | 'guest'>> = {
  'Deadwood Reblooms Property Home': 'common',
  'Deadwood Reblooms Property Bedroom': 'bedroom',
  'Deadwood Reblooms Property Guest Bedroom': 'guest'
};
const minutes: Record<Activity, number> = { meal: 20, tea: 15, wash: 10, tidy: 20, music: 20, film: 45, wine: 20, rehearse: 120 };

const wines: { key: string; name: readonly string[]; drunk: number; recipe?: WineRecipe; mushroom?: true }[] = [
  { key: 'red_wine', name: ['Red wine', '红葡萄酒'], drunk: 60 },
  { key: 'white_wine', name: ['White wine', '白葡萄酒'], drunk: 60 },
  { key: 'ghostbrew', name: ['Ghostbrew', '幽灵菇酒'], drunk: 60, mushroom: true },
  { key: 'wolfbrew', name: ['Wolfbrew', '狼菇酒'], drunk: 60, mushroom: true },
  ...wineryTerms.recipes.map(({ product, id, name, nutrition }) => ({ key: product, recipe: id as WineRecipe, name, drunk: nutrition.drunk }))
];

/** 保存居家活动与当天机会，原版食物、技能与时间由点击回调结算。 */
export default class PropertyLife {
  public static readonly defaults: PropertyLifeState = { days: {}, bath: null, scene: null, daily_day: -1, daily: null, recollections: {} };

  public constructor(
    private readonly estate: RealEstate,
    private readonly core: typeof maplebirch
  ) {}

  private get state(): PropertyLifeState {
    return V.Finance.real_estate.life;
  }

  // 居家相处不使用企业柜台的身份证与着装限制。
  private get available(): boolean {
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

  public get bathing(): { partner: string; until: number; minutes: number } | undefined {
    const property = this.estate.current;
    if (!property || V.replayScene || V.statFreeze || V.combat || V.possessed || V.nextPassage || V.nextPassageCheck) return;
    const now = Time.hour * 60 + Time.minute;
    const resident = this.estate.residentsHome(property.id).find(profile => {
      if (C.npc[profile.id]?.init !== 1 || !['active', 'rescued'].includes(C.npc[profile.id].state)) return false;
      if (profile.id === 'Robin' && (V.robinmissing || V.robin.timer.hurt > 0)) return false;
      const start = profile.bath.hour * 60 + profile.bath.minute;
      return now >= start && now < start + profile.bath.duration && this.state.days[`bath-finished:${property.id}:${profile.id}`] !== Math.floor(Time.days);
    });
    if (!resident) return;
    const minutes = resident.bath.hour * 60 + resident.bath.minute + resident.bath.duration - now;
    return { partner: resident.id, until: Time.date.timeStamp + minutes * 60 - Time.date.second, minutes };
  }

  public get bath(): PropertyLifeState['bath'] | undefined {
    const bath = this.state.bath;
    if (!bath || bath.property_id !== this.estate.current?.id || V.replayScene || V.statFreeze || V.combat || V.possessed || V.nextPassage || V.nextPassageCheck) return;
    if (C.npc[bath.partner]?.init !== 1 || !['active', 'rescued'].includes(C.npc[bath.partner].state) || (bath.partner === 'Robin' && (V.robinmissing || V.robin.timer.hurt > 0))) return;
    if (Time.date.timeStamp < bath.at || Time.date.timeStamp > bath.until + 600 || !this.estate.residentsHome(bath.property_id).some(profile => profile.id === bath.partner)) return;
    return bath;
  }

  public get daily(): PropertyLifeState['daily'] {
    return this.state.daily;
  }

  public get pending(): boolean {
    const daily = this.daily;
    const property = this.estate.current;
    if (!daily || daily.choice || !property || daily.property !== property.id || daily.day !== Math.floor(Time.days) || !this.available) return false;
    const outings = this.estate.outings;
    if (outings.note || outings.memory || outings.offer || outings.waiting || outings.travelling || this.estate.banquet.active) return false;
    if (daily.kind === 'staff') return !!daily.role && this.estate.staff.active(daily.role) && !!V.per_npc?.[this.estate.staff.key(daily.role)];
    if (daily.kind === 'resident')
      return !!daily.partner && daily.partner !== this.bathing?.partner && this.estate.residentsHome(property.id).some(resident => resident.id === daily.partner) && this.free(daily.partner, 10);
    return true;
  }

  public arrive(): void {
    const property = this.estate.current;
    if (!property || !this.available) return;
    const outings = this.estate.outings;
    if (outings.note || outings.memory || outings.offer || outings.waiting || outings.travelling || this.estate.banquet.active || outings.propose()) return;
    if (this.state.daily_day >= Math.floor(Time.days)) return;
    const residents = this.estate.household.home.filter(resident => (Time.hour >= 21 || (Time.hour >= 5 && Time.hour < 7)) && this.free(resident.id, 10));
    const roles = this.estate.staff.roles.filter(role => this.estate.staff.active(role) && V.per_npc?.[this.estate.staff.key(role)]);
    const kinds: Array<'resident' | 'staff' | 'house'> = ['house'];
    if (residents.length) kinds.push('resident');
    if (roles.length) kinds.push('staff');
    const pick = this.core.SugarCube.Scripting.evalJavaScript('random') as (min: number, max: number) => number;
    const kind = kinds[pick(0, kinds.length - 1)];
    this.state.daily_day = Math.floor(Time.days);
    this.state.daily = {
      day: this.state.daily_day,
      property: property.id,
      kind,
      variant: pick(0, 2),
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
    if (
      daily.kind === 'resident' &&
      (!daily.partner || daily.partner === this.bathing?.partner || !this.estate.residentsHome(property.id).some(resident => resident.id === daily.partner) || !this.free(daily.partner, 0))
    )
      return false;
    if (daily.kind === 'staff' && (!daily.role || !this.estate.staff.active(daily.role) || !V.per_npc?.[this.estate.staff.key(daily.role)])) return false;
    if (choice === 'help' && window.pcAreArmsBound('both')) return false;
    daily.choice = choice;
    return true;
  }

  public free(name: string, duration: number): boolean {
    const until = Time.date.timeStamp + duration * 60;
    const outings = this.estate.outings;
    const visit = outings.state.visits[name];
    if (visit && visit.property === this.estate.current?.id && visit.at === 'deadwood_home' && visit.until > Time.date.timeStamp && visit.until <= until) return false;
    const plan = outings.plan;
    if (outings.live && plan?.name === name && plan.stage === 'booked' && (plan.at > Time.date.timeStamp ? plan.at : plan.at + 1800) <= until) return false;
    const end = name === 'Sydney' ? 6 : 7;
    const now = Time.hour * 60 + Time.minute;
    if (Time.hour < end && now + duration >= end * 60) return false;
    const bath = this.estate.residentProfiles.find(profile => profile.id === name)?.bath;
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
    return this.state.scene;
  }

  public dishes(portions: number, drink = false): string[] {
    return Object.keys(setup.foodstuff).filter(key => this.hasPortions(key, portions, drink));
  }

  public dishName(key: string): string {
    const food = setup.foodstuff[key];
    return this.core.get('Resolve')?.nutrition.name(key) ?? lanSwitch(food.name, food.singular);
  }

  private hasPortions(key: string, portions: number, drink: boolean): boolean {
    const food = setup.foodstuff[key];
    const tags = food?.food?.tags ?? [];
    return food?.category === 'dish' && (V.foodstuff[key]?.amount ?? 0) >= portions && !tags.includes('tainted') && tags.includes('drink') === drink && !(drink && tags.includes('alcohol'));
  }

  public wine(key: string | null) {
    return wines.find(wine => wine.key === key || wine.recipe === key);
  }

  public get wineOptions() {
    const countryside = this.core.get('Countryside');
    const winery = countryside?.orchard.winery;
    return wines.filter(({ key, recipe, mushroom }) => {
      const food = setup.foodstuff[key];
      if (!food || (mushroom ? !countryside : food.food?.tags?.includes('tainted'))) return false;
      return (V.foodstuff[key]?.amount ?? 0) >= 1 || !!(recipe && winery?.state.installed && winery.state.stock[recipe] >= 1);
    });
  }

  public ready(action: Activity, duration = minutes[action], partner = V.Finance.real_estate.room_companion): boolean {
    if (!this.available || window.pcAreArmsBound('both')) return false;
    const passage = this.core.passage.title;
    if (action === 'rehearse' ? passage !== 'Deadwood Reblooms Property Desk' : !rooms.includes(passage)) return false;
    if (action === 'wash') {
      return (
        passage === 'Deadwood Reblooms Property Kitchen' &&
        !!partner &&
        this.state.days[`${partner}:wash`] !== Time.days &&
        this.estate.household.kitchen.some(profile => profile.id === partner) &&
        this.free(partner, duration)
      );
    }
    const property = this.estate.current!;
    if (partner && partner === this.bathing?.partner) return false;
    if (partner && !this.estate.residentsHome(property.id).some(resident => resident.id === partner)) return false;
    if (partner && !this.free(partner, duration)) return false;
    if (action === 'rehearse') {
      return (
        V.englishPlay === 'ongoing' &&
        !V.englishPlayLate &&
        ['Cass', 'Taylor', 'Sterling'].includes(V.englishPlayRoles?.Player) &&
        !(V.englishPlayDays === 0 && Time.hour * 60 + Time.minute + minutes.rehearse >= 17 * 60)
      );
    }
    if (['meal', 'tea'].includes(action) && !partner) return false;
    if (action === 'film') return this.estate.facilities.some(room => room.id === 'cinema');
    if (action === 'wine') {
      return (
        ['Home', 'Lounge', 'Kitchen', 'Wine Cellar'].some(room => this.core.passage.title === `Deadwood Reblooms Property ${room}`) &&
        !V.worn.face.type.includes('gag') &&
        (duration === 0 || ((V.drunk ?? 0) < 240 && (V.drugged ?? 0) <= 0 && (V.hallucinogen ?? 0) <= 0))
      );
    }
    return ['meal', 'tea', 'tidy', 'music'].includes(action);
  }

  public begin(action: Activity, item: string | null = null, partner = V.Finance.real_estate.room_companion): boolean {
    // 同一个开酒链接在页面跳转前不能再次消费，返回房间时由酒菜单结束旧场景。
    if (action === 'wine' && this.scene?.action === 'wine') return false;
    if (!this.ready(action, minutes[action], partner)) return false;
    if (action === 'wine') {
      const wine = this.wineOptions.find(option => option.key === item);
      if (!wine) return false;
      const bottle = V.foodstuff[wine.key];
      if (bottle?.amount >= 1) bottle.amount--;
      else if (!wine.recipe || !this.core.get('Countryside')?.orchard.winery.take(wine.recipe)) return false;
    } else if ((action === 'meal' || action === 'tea') && (!item || !this.hasPortions(item, 2, action === 'tea'))) return false;
    const property = this.estate.current!;
    const key = `${partner ?? 'pc'}:${action}`;
    const first = this.state.days[key] !== Time.days;
    // 活动完成后再由原有日记录占用首次收益，开始时只保留本次场景。
    const supported = this.estate.staff.active(action === 'tidy' ? 'housekeeper' : 'cook') && ['meal', 'tea', 'tidy'].includes(action);
    this.state.scene = {
      property_id: property.id,
      action,
      partner,
      quality: Math.min(2, Number(this.estate.managementFor(property.id).condition >= 60) + Number(supported)),
      first,
      item,
      origin: this.core.passage.title,
      floor: this.estate.currentFloor,
      at: Time.date.timeStamp
    };
    return true;
  }

  public clear(id: string): void {
    if (this.state.bath?.property_id === id) this.state.bath = null;
    if (this.state.scene?.property_id === id) this.state.scene = null;
    if (this.state.daily?.property === id) this.state.daily = null;
  }
}
