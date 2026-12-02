import type RealEstate from './RealEstate';
import Catalog from '../../Transport/Catalog';
import Shopping, { type ShoppingVisit } from './Outings/Shopping';

export type OutingActivity = 'meal' | 'shopping' | 'walk';
const meetingWindow = 1800;
const rebookingWindow = 7 * 86400;
const cafeOrders = ['Cafe Coffee', 'Cafe Eat', 'Cafe Pancakes', 'Cafe Cream Bun'];
export interface OutingMemory {
  name: string;
  property: string;
  activity: OutingActivity;
  at: number;
  short: boolean;
  wet: boolean;
  seen: boolean;
  cafe_chat?: true;
  on_foot?: true;
  shopping?: ShoppingVisit;
}
export interface PropertyOutingState {
  plan: {
    name: string;
    property: string;
    day: number;
    hour: number;
    at: number;
    activity: OutingActivity;
    stage: 'offered' | 'booked' | 'postponed' | 'out' | 'visit' | 'return' | 'done' | 'cancelled' | 'missed';
    vehicle: number | null;
    enjoyed: boolean;
    intimate?: boolean;
    source?: 'partner';
    offered_at?: number;
    rescheduled_for_conflict?: boolean;
    wet?: boolean;
    cafe_chat?: true;
    cafe_result?: 'order' | 'chat';
    shopping?: ShoppingVisit;
  } | null;
  visits: Record<string, { property: string; until: number; at: string }>;
  note: { name: string; property: string; day: number; kind: 'ride' | 'outing' | 'temple'; short: boolean; done: boolean; on_foot?: true; shopping?: ShoppingVisit } | null;
  offer_day: number;
  memories: Record<string, OutingMemory>;
}

/** 房屋只保存约定和短暂来访，道路、车辆、费用与正文沿用已有模块。 */
export default class PropertyOutings {
  public static readonly defaults: PropertyOutingState = { plan: null, visits: {}, note: null, offer_day: -7, memories: {} };
  public readonly shopping = new Shopping(this);

  public constructor(
    private readonly estate: RealEstate,
    private readonly core: typeof maplebirch
  ) {}

  public get state(): PropertyOutingState {
    return V.Finance.real_estate.outings;
  }

  public get plan(): PropertyOutingState['plan'] {
    return this.state.plan;
  }

  public preInit(): void {
    this.core.on(':passagestart', passage => this.advance(passage.title));
  }

  public valid(name: string, property: string): boolean {
    const npc = C.npc[name];
    if (V.replayScene || V.statFreeze || npc?.init !== 1 || !['active', 'rescued'].includes(npc.state) || this.estate.residenceOf(name)?.id !== property) return false;
    if (name === 'Robin') return !V.robinmissing && V.robin.timer.hurt === 0 && V.Romance?.robin?.asylum?.status !== 'admitted';
    if (name === 'Sydney') {
      const festival = (Time.month === 10 && Time.monthDay === 31) || (Time.month === 12 && Time.monthDay === 25);
      return V.daily.sydney.punish !== 1 && !festival && !this.core.get('Romance')?.sydney.estateVisitTonight;
    }
    return ['Whitney', 'Kylar'].includes(name);
  }

  public get live(): boolean {
    return !!this.plan && ['offered', 'booked', 'postponed', 'out', 'visit', 'return'].includes(this.plan.stage) && this.valid(this.plan.name, this.plan.property);
  }

  public get travelling(): boolean {
    return this.live && ['out', 'visit', 'return'].includes(this.plan!.stage);
  }

  public get target(): string | null {
    if (!this.travelling || this.cafeWalk || this.plan!.stage === 'visit' || this.parking) return null;
    return this.plan!.stage === 'return' ? 'home:' + this.plan!.property : { meal: 'cliff', shopping: 'high', walk: 'starfish' }[this.plan!.activity];
  }

  public get days(): number[] {
    const today = this.day(Time.date.timeStamp);
    return Array.from({ length: 7 }, (_, index) => today + index + 1).filter(day => [1, 7].includes(new DateTime(Time.startDate).addDays(day).weekDay));
  }

  private hour(name: string, day: number): number | null {
    const date = new DateTime(this.at(day, 18));
    const weekDay = date.weekDay;
    // 原版在午夜扣减演出倒计时，罗宾和悉尼在演出当晚 17:00–21:00 有安排。
    if (name === 'Robin' && this.core.get('Romance')?.robin && V.Romance?.robin?.shop) return 21;
    if (['Robin', 'Sydney'].includes(name) && V.englishPlay === 'ongoing' && V.englishPlayDays === day - this.day(Time.date.timeStamp)) return null;
    if (name !== 'Sydney') return 18;
    if ((date.month === 10 && date.day === 31) || (date.month === 12 && date.day === 25)) return null;
    if ((weekDay === 7 && V.adultshopopeningsydney) || (weekDay === 1 && V.sydney.rank === 'initiate')) return null;
    return weekDay === 7 ? 20 : 19;
  }

  private isCafeWalk(name: string, property: string | undefined, activity: OutingActivity): boolean {
    return name === 'Robin' && property === 'cliff' && activity === 'meal';
  }

  public walksToCafe(name: string, activity: OutingActivity): boolean {
    return this.isCafeWalk(name, this.estate.current?.id, activity);
  }

  public get cafeWalk(): boolean {
    const plan = this.plan;
    return !!plan && plan.vehicle === null && this.isCafeWalk(plan.name, plan.property, plan.activity);
  }

  public get canPlan(): boolean {
    return this.partners.length > 0;
  }

  public get partners(): string[] {
    const property = this.estate.current;
    if (!property) return [];
    return this.estate.household.home.map(resident => resident.id).filter(name => (this.core.get('Transport') || this.isCafeWalk(name, property.id, 'meal')) && this.present(name, property.id));
  }

  public slots(name: string, day: number): { activity: OutingActivity; hour: number }[] {
    const hour = this.hour(name, day);
    if (hour === null) return [];
    const slots: { activity: OutingActivity; hour: number }[] = [];
    if (this.walksToCafe(name, 'meal')) {
      if (V.englishPlay !== 'ongoing' || V.englishPlayDays !== day - this.day(Time.date.timeStamp)) slots.push({ activity: 'meal', hour: hour === 21 ? 17 : hour });
    } else if (hour < 20 && this.core.get('Transport')) {
      slots.push({ activity: 'meal', hour });
    }
    if (this.core.get('Transport')) {
      if (hour < 21) slots.push({ activity: 'shopping', hour });
      slots.push({ activity: 'walk', hour });
    }
    return slots;
  }

  private at(day: number, hour: number): number {
    const date = new DateTime(Time.startDate).addDays(day);
    return new DateTime(date.year, date.month, date.day, hour).timeStamp;
  }

  private day(at: number): number {
    const start = Time.startDate;
    const midnight = new DateTime(start.year, start.month, start.day).timeStamp;
    return Math.floor((at - midnight) / 86400);
  }

  private present(name: string, property: string): boolean {
    const end = name === 'Sydney' ? 6 : 7;
    return (
      !V.combat &&
      !V.possessed &&
      !V.eventforced &&
      !V.frozenValues &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      this.valid(name, property) &&
      this.estate.current?.id === property &&
      this.estate.residentsHome(property).some(resident => resident.id === name) &&
      (Time.hour >= end || Time.hour * 60 + Time.minute + 5 <= end * 60)
    );
  }

  public get choices(): OutingActivity[] {
    const plan = this.plan;
    if (!plan) return [];
    return this.slots(plan.name, this.day(plan.at))
      .filter(slot => slot.hour === plan.hour)
      .map(slot => slot.activity);
  }

  public get cafeOpen(): boolean {
    return V.chef_state !== 8 && !(V.chef_state === 7 && V.chef_rework <= 30);
  }

  public get offer(): PropertyOutingState['plan'] {
    const plan = this.plan;
    return plan?.stage === 'offered' &&
      plan.at > Time.date.timeStamp &&
      Time.date.timeStamp < (plan.offered_at ?? 0) + 86400 &&
      this.choices.includes(plan.activity) &&
      this.present(plan.name, plan.property)
      ? plan
      : null;
  }

  /** 由既有的居家日常入口提出邀约，刷新正文不会重新抽选。 */
  public propose(): boolean {
    const property = this.estate.current;
    const transport = this.core.get('Transport');
    if (
      !property ||
      this.core.passage.title !== 'Deadwood Reblooms Property Home' ||
      this.live ||
      this.canReschedule ||
      this.note ||
      this.memory ||
      this.estate.banquet.active ||
      this.state.offer_day > Math.floor(Time.days) - 7
    )
      return false;
    const canDrive =
      transport?.state.school.motor_vehicle.licensed &&
      transport.state.vehicles.some(vehicle => !vehicle.stolen && Catalog.models.some(model => model.id === vehicle.model && model.kind === 'motor_vehicle' && model.seats > 0));
    const candidates = this.estate.residentsHome(property.id).flatMap(resident => {
      const name = resident.id;
      if (!window.isLoveInterest(name) || !this.present(name, property.id) || (name === 'Robin' && C.npc.Robin.trauma >= 80)) return [];
      for (const day of this.days) {
        const slots = this.slots(name, day);
        const preferred = name === 'Robin' ? 'meal' : name === 'Sydney' || name === 'Whitney' ? 'shopping' : 'walk';
        const slot = slots.find(slot => slot.activity === preferred) ?? slots.find(slot => slot.activity === 'walk');
        if (slot && (canDrive || this.isCafeWalk(name, property.id, slot.activity))) return [{ name, day, ...slot }];
      }
      return [];
    });
    if (!candidates.length) return false;
    const pick = this.core.SugarCube.Scripting.evalJavaScript('random') as (min: number, max: number) => number;
    const { name, day, hour, activity } = candidates[pick(0, candidates.length - 1)];
    this.state.plan = { name, property: property.id, day, hour, at: this.at(day, hour), activity, stage: 'offered', source: 'partner', offered_at: Time.date.timeStamp, vehicle: null, enjoyed: false };
    this.state.offer_day = Math.floor(Time.days);
    return true;
  }

  public accept(activity: OutingActivity): boolean {
    const plan = this.offer;
    if (V.passage !== 'Deadwood Reblooms Property Outing Invitation' || !plan || !this.choices.includes(activity)) return false;
    // 邀约跨过 07:00 后重算游戏日标签，约好的实际日期保持不变。
    plan.day = this.day(plan.at);
    plan.activity = activity;
    plan.stage = 'booked';
    return true;
  }

  public decline(): boolean {
    if (V.passage !== 'Deadwood Reblooms Property Outing Invitation' || !this.offer) return false;
    this.plan!.stage = 'cancelled';
    return true;
  }

  public get weather(): boolean {
    return this.waiting && this.plan!.activity === 'walk' && Weather.precipitation !== 'none';
  }

  public get canReschedule(): boolean {
    const plan = this.plan;
    if (!plan || (!['booked', 'postponed'].includes(plan.stage) && !(this.cafeWalk && plan.stage === 'missed')) || this.estate.banquet.active) return false;
    return Time.date.timeStamp < plan.at + (plan.stage === 'booked' ? meetingWindow : rebookingWindow) && this.present(plan.name, plan.property);
  }

  public get alternatives(): OutingActivity[] {
    return this.weather ? this.choices.filter(activity => activity !== 'walk' && this.indoor(activity)) : [];
  }

  public reschedule(day: number, activity: OutingActivity): boolean {
    const plan = this.plan;
    if (V.passage !== 'Deadwood Reblooms Property Outing Weather' || !this.canReschedule || !plan || !['meal', 'shopping', 'walk'].includes(activity)) return false;
    const today = day === this.day(Time.date.timeStamp);
    const hour = today ? plan.hour : this.slots(plan.name, day).find(slot => slot.activity === activity)?.hour;
    if (hour === undefined || (!today && (day === plan.day || !this.days.includes(day)))) return false;
    if (today && !this.alternatives.includes(activity)) return false;
    if (plan.stage === 'postponed') plan.rescheduled_for_conflict = true;
    plan.stage = 'booked';
    if (!today) {
      plan.day = day;
      plan.hour = hour;
      plan.at = this.at(day, hour);
    } else {
      plan.at = Time.date.timeStamp + 120;
      plan.day = day;
      plan.hour = new DateTime(plan.at).hour;
    }
    plan.activity = activity;
    plan.enjoyed = false;
    delete plan.cafe_chat;
    delete plan.cafe_result;
    delete plan.shopping;
    return true;
  }

  private indoor(activity: OutingActivity): boolean {
    if (activity === 'meal' && !this.cafeOpen) return false;
    const property = this.estate.current;
    const transport = this.core.get('Transport');
    const from = property?.street === 'Office Lobby' ? 'high' : property && Catalog.point(property.street);
    const distance = from ? Catalog.distance(from, activity === 'meal' ? 'cliff' : 'high') : null;
    if (!property || !transport || distance === null) return false;
    return transport.state.vehicles.some(vehicle => {
      const model = Catalog.models.find(model => model.id === vehicle.model);
      if (
        !model ||
        model.kind !== 'motor_vehicle' ||
        !model.seats ||
        vehicle.stolen ||
        transport.vehicleInUse(vehicle.id) ||
        vehicle.condition <= 0 ||
        (vehicle.arrears ?? 0) > 0 ||
        !transport.hasRoadCover(vehicle) ||
        vehicle.fuel < Math.ceil((distance * 2 + 4) * model.fuel_use * 100) / 100 ||
        (vehicle.garage !== property.id && !(vehicle.garage === null && vehicle.point === from))
      )
        return false;
      const drive = transport.journeyMinutes(model, distance + 2);
      const now = Time.hour * 60 + Time.minute + 3;
      const canEnter = activity === 'meal' ? now + drive + 20 < 20 * 60 : this.shopping.open(new DateTime(Time.date.timeStamp + (3 + drive + 2) * 60));
      return canEnter && (this.plan!.name !== 'Sydney' || now + drive * 2 + 20 < 21 * 60);
    });
  }

  public get memory(): OutingMemory | undefined {
    if (this.note || this.waiting || this.travelling || this.estate.banquet.active) return;
    const midnight = new DateTime(Time.year, Time.month, Time.monthDay).timeStamp;
    return Object.values(this.state.memories).find(memory => !memory.seen && memory.at < midnight && Time.date.timeStamp - memory.at < 259200 && this.present(memory.name, memory.property));
  }

  public recall(name: string): boolean {
    const memory = this.memory;
    if (V.passage !== 'Deadwood Reblooms Property Outing Recall' || memory?.name !== name) return false;
    memory.seen = true;
    return true;
  }

  public book(name: string, day: number, activity: OutingActivity): boolean {
    const property = this.estate.current;
    const hour = this.slots(name, day).find(slot => slot.activity === activity)?.hour;
    if (V.passage !== 'Deadwood Reblooms Property Outing Plan' || !property || this.live || !this.days.includes(day) || hour === undefined || !this.present(name, property.id)) return false;
    const at = this.at(day, hour);
    this.state.plan = { name, property: property.id, day, hour, at, activity, stage: 'booked', vehicle: null, enjoyed: false };
    return true;
  }

  public canCancel(name: string): boolean {
    const plan = this.plan;
    if (!plan || plan.name !== name || !['booked', 'postponed'].includes(plan.stage) || !this.valid(name, plan.property)) return false;
    return Time.date.timeStamp < plan.at + (plan.stage === 'booked' ? meetingWindow : rebookingWindow);
  }

  public cancel(name?: string): boolean {
    const plan = this.plan;
    if (!plan) return false;
    if (name === undefined) {
      if (!['offered', 'booked', 'postponed'].includes(plan.stage) && !(plan.stage === 'missed' && this.cafeWalk && this.canReschedule)) return false;
    } else if (!this.canCancel(name)) return false;
    plan.stage = 'cancelled';
    if (name !== undefined) {
      // 发短信不会切换段落，只同步同一份约定的退约结果。
      const finance = this.core.SugarCube.State.current?.variables.Finance as typeof V.Finance | undefined;
      const saved = finance?.real_estate?.outings?.plan;
      if (saved?.name === plan.name && saved.property === plan.property && saved.at === plan.at && saved.activity === plan.activity) saved.stage = plan.stage;
    }
    return true;
  }

  public abandon(): void {
    const plan = this.plan;
    if (!plan || !['out', 'visit', 'return'].includes(plan.stage)) return;
    plan.stage = 'cancelled';
    if (plan.vehicle !== null) this.releasePassenger(plan.name);
  }

  private releasePassenger(name: string): void {
    const transport = V.Transport;
    if (transport?.passengers?.includes(name)) transport.passengers = transport.passengers.filter(passenger => passenger !== name);
    const trip = transport?.trip;
    if (trip?.passengers?.includes(name)) trip.passengers = trip.passengers.filter(passenger => passenger !== name);
  }

  public get waiting(): boolean {
    return this.live && this.plan!.stage === 'booked' && Time.date.timeStamp >= this.plan!.at && Time.date.timeStamp < this.plan!.at + meetingWindow;
  }

  public get due(): boolean {
    return this.waiting && this.home(this.plan!.name, this.plan!.property) === true;
  }

  /** 到住处赴约时才核对在场情况，遇上临时日程可在对方回来后改约一次。 */
  public checkMeeting(): void {
    const plan = this.plan;
    if (
      !plan ||
      !this.waiting ||
      plan.rescheduled_for_conflict ||
      (!this.cafeWalk && !this.core.get('Transport')) ||
      V.combat ||
      V.possessed ||
      V.eventforced ||
      V.frozenValues ||
      V.nextPassage ||
      V.nextPassageCheck
    )
      return;
    const atHome = ['Deadwood Reblooms Property Home', 'Deadwood Reblooms Property Outing Plan'].includes(V.passage) && this.estate.current?.id === plan.property;
    if ((atHome || this.canLeave(plan.property)) && !this.due) plan.stage = 'postponed';
  }

  public canLeave(id: string): boolean {
    if (!['Deadwood Reblooms Property Garage', 'Deadwood Reblooms Transport Menu'].includes(V.passage)) return false;
    const transport = this.core.get('Transport');
    const property = this.estate.properties.find(item => item.id === id);
    if (!transport || !property) return false;
    if (transport.atGarage) return this.estate.current?.id === id;
    const street = property.street === 'Office Lobby' ? 'High Street' : property.street;
    return V.passage === 'Deadwood Reblooms Transport Menu' && !transport.state.shop && transport.state.return_passage === street && transport.point === Catalog.point(street);
  }

  public get departureCars() {
    const transport = this.core.get('Transport');
    if (!transport || !this.plan || this.cafeWalk || !this.due || !this.canLeave(this.plan.property)) return [];
    return transport.nearby.filter(vehicle => !transport.vehicleInUse(vehicle.id) && Catalog.models.some(model => model.id === vehicle.model && model.kind === 'motor_vehicle' && model.seats > 0));
  }

  public get canWalk(): boolean {
    return (
      this.cafeWalk &&
      this.waiting &&
      V.passage === 'Deadwood Reblooms Property Home' &&
      this.present('Robin', 'cliff') &&
      this.cafeOpen &&
      Time.openingHours(3) &&
      V.exposed < 1 &&
      V.stress < V.stressmax
    );
  }

  public beginWalk(): boolean {
    if (!this.canWalk) return false;
    this.plan!.stage = 'out';
    return true;
  }

  private get robinWalking(): boolean {
    return this.cafeWalk && this.travelling && window.getRobinLocation() === 'deadwood_outing';
  }

  public get parking(): 'cliff' | 'high' | null {
    const plan = this.plan;
    if (!plan || plan.activity === 'walk' || plan.vehicle === null || !['out', 'visit'].includes(plan.stage) || !this.travelling) return null;
    const transport = this.core.get('Transport');
    const vehicle = transport?.vehicle;
    const trip = transport?.state.trip;
    const point = plan.activity === 'meal' ? 'cliff' : 'high';
    if (
      transport &&
      vehicle &&
      vehicle.id === plan.vehicle &&
      vehicle.point === point &&
      vehicle.garage === null &&
      !vehicle.stolen &&
      trip?.vehicle === vehicle.id &&
      trip.to === point &&
      trip.settled &&
      !trip.interrupted &&
      trip.passengers.includes(plan.name) &&
      transport.state.passengers.includes(plan.name)
    )
      return point;
    return null;
  }

  public get cafeParked(): boolean {
    return this.parking === 'cliff';
  }

  public seatCafe(): boolean {
    const plan = this.plan;
    if (
      V.passage !== 'Ocean Breeze' ||
      !plan ||
      !['out', 'visit'].includes(plan.stage) ||
      !(this.robinWalking || this.cafeParked) ||
      !this.cafeOpen ||
      !Time.openingHours() ||
      V.exposed >= 1 ||
      V.combat ||
      V.possessed ||
      V.frozenValues ||
      this.returnInterrupted ||
      !this.timeToStay(20)
    )
      return false;
    plan.stage = 'visit';
    return true;
  }

  public chatCafe(): boolean {
    const plan = this.plan;
    if (!plan || plan.stage !== 'visit' || plan.enjoyed || !this.seatCafe()) return false;
    plan.enjoyed = true;
    plan.cafe_result = 'chat';
    if (this.cafeWalk) plan.stage = 'return';
    return true;
  }

  public venueHome(): string | undefined {
    const plan = this.plan;
    if (
      !plan ||
      plan.activity === 'walk' ||
      V.passage !== 'Deadwood Reblooms Property Home' ||
      !this.travelling ||
      this.estate.current?.id !== plan.property ||
      this.returnInterrupted ||
      V.combat ||
      V.possessed ||
      V.frozenValues
    )
      return;
    const onFoot = this.robinWalking;
    if (!onFoot) {
      const trip = this.core.get('Transport')?.state.trip;
      if (plan.stage !== 'return' || !trip?.settled || trip.interrupted || trip.vehicle !== plan.vehicle || trip.to !== 'home:' + plan.property || !trip.passengers.includes(plan.name)) return;
    }
    this.complete(plan);
    // 旧约会已在自制场景里加过好感。只有原版店内的新进展在到家时加一次。
    if (plan.shopping?.browsed || plan.cafe_result || (onFoot && plan.enjoyed)) return plan.name;
  }

  public begin(vehicleId: number): boolean {
    const plan = this.plan;
    const transport = this.core.get('Transport');
    const vehicle = this.departureCars.find(item => item.id === vehicleId);
    if (
      !vehicle ||
      !plan ||
      (plan.activity === 'meal' && !this.cafeOpen) ||
      !transport ||
      transport.taxi.active ||
      transport.state.commute ||
      !transport.ready ||
      V.nextPassageCheck ||
      V.worn.feet.type.includes('shackle') ||
      V.drunk > 0 ||
      V.drugged > 0 ||
      V.stress >= V.stressmax ||
      !transport.state.school.motor_vehicle.licensed
    )
      return false;
    const model = Catalog.models.find(item => item.id === vehicle.model);
    const destination = { meal: 'cliff', shopping: 'high', walk: 'starfish' }[plan.activity];
    const distance = Catalog.distance(vehicle.point, destination);
    if (
      !model ||
      vehicle.condition <= 0 ||
      (vehicle.arrears ?? 0) > 0 ||
      !transport.hasRoadCover(vehicle) ||
      distance === null ||
      vehicle.fuel < Math.ceil((distance * 2 + 4) * model.fuel_use * 100) / 100 ||
      (plan.activity === 'walk' && Weather.precipitation !== 'none')
    )
      return false;
    if (plan.name === 'Sydney' && Time.hour * 60 + Time.minute + 1 + transport.journeyMinutes(model, distance + 2) * 2 + 20 >= 21 * 60) return false;
    const visitEnds = Time.hour * 60 + Time.minute + 1 + transport.journeyMinutes(model, distance + 2) + 20;
    if (plan.activity === 'meal' && visitEnds + 1 > 20 * 60) return false;
    if (plan.activity === 'shopping' && !this.shopping.open()) return false;
    if (V.passage === 'Deadwood Reblooms Property Garage') {
      if (!transport.open(vehicleId)) return false;
    } else {
      transport.state.selected = vehicleId;
      transport.state.trip = null;
    }
    vehicle.garage = null;
    plan.stage = 'out';
    plan.vehicle = vehicleId;
    transport.state.passengers = [plan.name];
    return true;
  }

  public arrive(destination: string): void {
    const plan = this.plan;
    // 原版商铺在对应地点入场，回家在家门事件检查完后结算。
    if (!this.travelling || plan?.activity !== 'walk' || destination !== this.target) return;
    if (plan.stage === 'out') plan.stage = 'visit';
    else if (plan.stage === 'return' && this.estate.current?.id === plan.property) this.complete(plan);
  }

  private complete(plan: NonNullable<PropertyOutingState['plan']>): void {
    const onFoot = this.cafeWalk;
    plan.stage = 'done';
    if (!onFoot) this.releasePassenger(plan.name);
    this.receive(plan.name, plan.property, 'outing');
    if (onFoot && this.state.note) this.state.note.on_foot = true;
    if (plan.shopping && this.state.note) this.state.note.shopping = plan.shopping;
    this.state.memories[plan.name] = {
      name: plan.name,
      property: plan.property,
      activity: plan.activity,
      at: Time.date.timeStamp,
      short: !plan.enjoyed,
      wet: !!plan.wet,
      seen: false,
      ...(plan.cafe_result === 'chat' || plan.cafe_chat ? { cafe_chat: true } : {}),
      ...(onFoot ? { on_foot: true } : {}),
      ...(plan.shopping ? { shopping: plan.shopping } : {})
    };
  }

  public get canStay(): boolean {
    const plan = this.plan;
    const transport = this.core.get('Transport');
    return this.travelling && plan?.stage === 'visit' && plan.vehicle !== null && transport?.vehicle?.id === plan.vehicle && this.timeToStay(20);
  }

  private timeToStay(minutes: number): boolean {
    const plan = this.plan!;
    if (plan.name !== 'Sydney') return true;
    const transport = this.core.get('Transport');
    if (!transport?.model || !transport.vehicle) return false;
    const property = this.estate.properties.find(item => item.id === plan.property);
    const point = property?.street === 'Office Lobby' ? 'high' : property && Catalog.point(property.street);
    const distance = point ? Catalog.distance(transport.vehicle.point, point) : null;
    return distance !== null && Time.date.timeStamp + (minutes + transport.journeyMinutes(transport.model, distance + 2)) * 60 < this.at(this.day(plan.at), 21);
  }

  public get canIntimate(): boolean {
    const plan = this.plan;
    return this.canStay && !V.combat && !V.nextPassageCheck && !plan!.intimate && window.isLoveInterest(plan!.name) && (plan!.name !== 'Robin' || C.npc.Robin.trauma < 50);
  }

  public back(enjoyed = false): boolean {
    const transport = this.core.get('Transport');
    const plan = this.plan;
    const onStreet = (V.passage === 'Cliff Street' && this.cafeParked) || (V.passage === 'High Street' && this.shopping.parked);
    if (
      !this.travelling ||
      !plan ||
      !transport ||
      (!onStreet && !['Deadwood Reblooms Property Outing', 'Deadwood Reblooms Transport Travel', 'Deadwood Reblooms Transport Menu'].includes(V.passage)) ||
      !['visit', 'out'].includes(plan.stage) ||
      this.returnInterrupted ||
      transport.state.trip?.interrupted ||
      !transport.ready ||
      transport.vehicle?.id !== plan.vehicle ||
      transport.vehicle.stolen
    )
      return false;
    if ((enjoyed && !this.canStay) || (plan.stage === 'out' && !transport.state.trip?.settled)) return false;
    if (this.shopping.parked) this.shopping.return();
    plan.stage = 'return';
    if (plan.activity === 'walk') plan.enjoyed = enjoyed;
    plan.wet = !enjoyed && plan.activity === 'walk' && Weather.precipitation !== 'none';
    transport.state.trip = null;
    transport.state.return_passage = Catalog.passage(transport.vehicle.point);
    return true;
  }

  public receive(name: string, property: string, kind: 'ride' | 'outing' | 'temple'): void {
    if (!this.valid(name, property)) return;
    const end = name === 'Sydney' ? 21 : kind === 'temple' && Time.hour >= 20 ? 31 : kind === 'ride' && name === 'Robin' && Time.hour < 16 ? 16 : 24;
    this.state.visits[name] = { property, until: Time.date.timeStamp + Math.max(0, end * 60 - Time.hour * 60 - Time.minute) * 60, at: 'deadwood_home' };
    this.state.note = { name, property, day: Math.floor(Time.days), kind, short: kind === 'outing' && !this.plan?.enjoyed, done: false };
  }

  public drop(name: string, property: string, destination: 'school' | 'temple'): void {
    if (!this.valid(name, property)) return;
    const end = destination === 'temple' ? 7 : name === 'Robin' ? 8 : 9;
    this.state.visits[name] = { property, until: Time.date.timeStamp + Math.max(0, end * 60 - Time.hour * 60 - Time.minute) * 60, at: name === 'Kylar' ? 'front_courtyard' : destination };
  }

  public get note(): PropertyOutingState['note'] {
    const note = this.state.note;
    return note && !note.done && note.property === this.estate.current?.id && note.day === Math.floor(Time.days) && this.home(note.name, note.property) === true ? note : null;
  }

  private get returnInterrupted(): boolean {
    return !!(V.eventforced || V.nextPassage || V.nextPassageCheck);
  }

  public get canLinger(): boolean {
    const note = this.note;
    return !!note && !this.returnInterrupted && (note.name !== 'Sydney' || Time.hour * 60 + Time.minute + 5 < 21 * 60);
  }

  public finish(): boolean {
    if (V.passage !== 'Deadwood Reblooms Property Return' || V.combat || V.possessed || this.returnInterrupted) return false;
    const note = this.note;
    if (!note) return false;
    note.done = true;
    return true;
  }

  public home(name: string, property: string): boolean | null {
    const plan = this.plan;
    if (!this.valid(name, property)) return null;
    if (this.travelling && plan!.name === name) return false;
    if (this.core.get('Transport')?.companions.aboard.includes(name)) return false;
    const visit = this.state.visits[name];
    const held = visit?.property === property && visit.until > Time.date.timeStamp;
    if (held && visit.at !== 'deadwood_home') return false;
    if (!held && (plan?.name !== name || plan.property !== property || !this.waiting)) return null;
    if (name === 'Robin') return window.getRobinLocation() === 'deadwood_home';
    if (name === 'Kylar') return window.getKylarLocation().area === 'deadwood_home';
    if (name === 'Sydney') {
      window.sydneySchedule?.();
      return T.sydney_location === 'deadwood_home';
    }
    return true;
  }

  /** 在原版函数返回位置前应用约定，囚禁、伤病和节庆安排仍有优先权。 */
  public location(name: string, original: string): string {
    if (!V.Finance?.real_estate) return original;
    const property = this.estate.residenceOf(name)?.id;
    if (!property || !this.valid(name, property)) return original;
    const transport = this.core.get('Transport');
    const ride = transport?.state.commute;
    if (ride?.boarded && !ride.arrived && ride.npc === name && (ride.property === property || ride.home === property) && transport?.commute.active) return 'deadwood_outing';
    if (this.travelling && this.plan!.name === name) return this.plan!.activity !== 'meal' || name !== 'Robin' || original === 'orphanage' || original === 'sleep' ? 'deadwood_outing' : original;
    if (transport?.companions.aboard.includes(name)) return 'deadwood_outing';
    const visit = this.state.visits[name];
    if (visit?.property === property && visit.until > Time.date.timeStamp) {
      // 接回家只覆盖空闲时段，店铺、家教、排练和神殿事务仍按原日程进行。
      // 放学后 15 点这一小时，原版仍把罗宾标记为在学校。
      const free =
        name === 'Robin'
          ? ['orphanage', 'sleep'].includes(original) || (original === 'school' && Time.hour === 15)
          : name === 'Kylar'
            ? ['unknown', 'park', 'arcade', 'manor_bedroom'].includes(original)
            : original === 'home' || (original === 'library' && Time.hour >= 16) || (original === 'temple' && V.sydney_templeWork === 'quarters');
      return visit.at !== 'deadwood_home' || free ? visit.at : original;
    }
    const plan = this.plan;
    if (plan?.name !== name || !this.waiting) return original;
    const free =
      name === 'Robin'
        ? ['orphanage', 'sleep'].includes(original)
        : name === 'Kylar'
          ? original === 'unknown' && Time.hour >= 18
          : original === 'temple' && Time.hour >= 17 && Time.hour <= 20 && !(Time.weekDay === 1 && V.sydney.rank === 'initiate');
    return free ? 'deadwood_home' : original;
  }

  private advance(title: string): void {
    if (!V.Finance?.real_estate || V.replayScene || V.statFreeze) return;
    for (const [name, visit] of Object.entries(this.state.visits)) if (visit.until <= Time.date.timeStamp || !this.valid(name, visit.property)) delete this.state.visits[name];
    for (const [name, memory] of Object.entries(this.state.memories)) if (Time.date.timeStamp - memory.at >= 259200 || !this.valid(name, memory.property)) delete this.state.memories[name];
    const plan = this.plan;
    if (!plan || !['offered', 'booked', 'postponed', 'out', 'visit', 'return'].includes(plan.stage)) return;
    if (plan.stage === 'offered' && Time.date.timeStamp >= Math.min(plan.at, (plan.offered_at ?? 0) + 86400)) {
      plan.stage = 'cancelled';
      return;
    }
    if (!this.valid(plan.name, plan.property) || (!this.cafeWalk && !this.core.get('Transport'))) {
      this.abandon();
      plan.stage = 'cancelled';
    } else if (plan.stage !== 'offered' && Time.date.timeStamp >= plan.at + (plan.stage === 'postponed' ? rebookingWindow : plan.stage === 'booked' ? meetingWindow : 21600)) {
      this.abandon();
      plan.stage = 'missed';
    } else if (plan.activity !== 'walk' && this.travelling && !V.frozenValues) {
      this.advanceVenue(plan, title);
    }
  }

  private advanceVenue(plan: NonNullable<PropertyOutingState['plan']>, title: string): void {
    const walking = this.cafeWalk;
    if ((plan.name === 'Sydney' && Time.date.timeStamp >= this.at(this.day(plan.at), 21)) || (plan.activity === 'meal' && plan.name === 'Robin' && window.getRobinLocation() !== 'deadwood_outing')) {
      this.abandon();
      return;
    }
    if (!walking) {
      if (
        /^Deadwood Reblooms Transport (?:Menu|Travel|Road Fight(?: Finish)?|Repair|Police Handover)$/.test(title) ||
        title === 'Deadwood Reblooms Motor Insurance' ||
        (plan.stage === 'return' && title === 'Deadwood Reblooms Property Home') ||
        (this.parking && (title === 'Deadwood Reblooms Property Outing' || title.startsWith('Deadwood Reblooms Property Outing Closeness')))
      )
        return;
    }
    if (plan.activity === 'shopping') {
      if (V.combat || V.possessed || !this.shopping.enter(title)) this.abandon();
      return;
    }
    const onRoute = ['Cliff Street', 'Ocean Breeze', 'Ocean Breeze Slime Defy'].includes(title) || title.startsWith('Cafe ') || (walking && title === 'Deadwood Reblooms Property Home');
    if (V.combat || V.possessed || !onRoute || (!walking && !this.cafeParked)) {
      this.abandon();
      return;
    }
    const previous = this.core.SugarCube.State.peek(1)?.title;
    if (walking && title === 'Cliff Street' && (previous === 'Ocean Breeze' || plan.stage === 'visit')) {
      plan.stage = 'return';
    } else if (plan.stage === 'visit' && !plan.enjoyed && previous === 'Ocean Breeze' && cafeOrders.includes(title) && V.daily.cafeEaten === 1) {
      plan.enjoyed = true;
      plan.cafe_result = 'order';
    }
  }

  public clear(property: string): void {
    if (this.plan?.property === property) {
      this.abandon();
      this.plan.stage = 'cancelled';
    }
    if (this.state.note?.property === property) this.state.note = null;
    for (const [name, visit] of Object.entries(this.state.visits)) if (visit.property === property) delete this.state.visits[name];
    for (const [name, memory] of Object.entries(this.state.memories)) if (memory.property === property) delete this.state.memories[name];
  }
}
