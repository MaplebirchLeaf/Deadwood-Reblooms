import Rental from './Rental';
import properties, { type Property } from './Catalog';
import Gardens from './Gardens';
import Residents, { type Invitation } from './Residents';
import type { ResidentProfile } from './Residents/Profiles';
import Finance from '../../Finance';
import Mortgage, { type MortgageState } from './Mortgage';
import { rentals as rentalTerms, sales, intimacy as intimacyPlaces } from '../Rules';
import PropertyLife, { type PropertyLifeState } from './Life';
import PropertyStaff, { type PropertyStaffState, type StaffRole } from './Staff';
import PropertyBanquet, { type PropertyBanquetState } from './Banquet';
import PropertyOutings, { type PropertyOutingState } from './Outings';
import RuralHousehold, { type HouseholdMeal } from './RuralHousehold';
import PropertyFurniture, { type FurnitureKind, type FurnitureRoom, type FurnitureState } from './Furniture';

type PropertyId = string;
type PropertyRoom = keyof Property['rooms'] | Property['extensions'][number]['id'];
/** 亲密场景可选的地点。泳池与浴室不需要双人床，卧室仍按家具判断。 */
export type IntimacyPlace = keyof typeof intimacyPlaces;

export interface RealEstateState {
  // 每次从当前存档的 V 读取。房产表放在配置中，这里只保留产权与房屋的可变状态。
  lake_watch_night: number;
  owned: Partial<Record<PropertyId, boolean>>;
  overnight_stays: PropertyId[];
  visiting: PropertyId | null;
  floor: number;
  mortgage: MortgageState | null;
  mortgage_term: number;
  collateral_property: PropertyId | null;
  tenant_property: PropertyId | null;
  management: Record<PropertyId, PropertyManagement>;
  last_managed_day: number;
  last_auction: AuctionRecord | null;
  residents: Record<PropertyId, string[]>;
  invitation: { name: string; origin: string } | null;
  household_message: { name: string; result: Invitation | 'left' | 'agreed' | 'moved'; refused_by: string | null; property?: string } | null;
  meeting_resident: string | null;
  daily_evening: string[];
  daily_night_wake: boolean;
  furniture_property: PropertyId | null;
  furniture_room: FurnitureRoom;
  furniture_category: FurnitureKind;
  room_companion: string | null;
  solo_room: 'bedroom' | 'bathroom' | null;
  pool_clothing: 'clothed' | 'nude' | 'swimwear';
  /** 单人亲密场景的地点，泳池与浴室入口据此把同一段遭遇战放进水里。 */
  intimacy_place: IntimacyPlace;
  /** 已答应一起亲近的两位恋人，连同他们同意的地点，交给亲密场景读取。 */
  pair_request: { names: string[]; place: IntimacyPlace } | null;
  life: PropertyLifeState;
  staff_role: StaffRole;
  banquet: PropertyBanquetState;
  outings: PropertyOutingState;
}

interface PropertyManagement extends FurnitureState {
  /** 凯拉尔与悉尼分别答应的共同住址，搬离后重新商量。 */
  sharing?: string[];
  staff?: PropertyStaffState;
  upgrades: string[];
  rest_day: number;
  affection_days: Record<string, number>;
  meal?: HouseholdMeal;
  condition: number;
  renovation: number;
  rented: boolean;
  lease_end_day: number | null;
  auction_day: number | null;
  ready_day?: number;
  next_settlement_day: number;
  vacancy_until: number;
  rental_issue: { type: 'leak' | 'arrears'; rent: number; day: number } | null;
  managed?: boolean;
  management_report?: { day: number; fee: number; repairs: number; recovered: number; blocked: boolean };
}

interface AuctionRecord {
  property_id: PropertyId;
  kind: 'voluntary' | 'foreclosure';
  proceeds: number;
  debt: number;
  surplus: number;
  shortfall: number;
  day: number;
}

class RealEstate {
  public readonly properties = properties;
  private loadedResidents?: Residents;
  public readonly rural: RuralHousehold;
  public readonly mortgage: Mortgage;
  public readonly life: PropertyLife;
  public readonly furniture: PropertyFurniture;
  public readonly staff: PropertyStaff;
  public readonly banquet: PropertyBanquet;
  public readonly outings: PropertyOutings;
  public readonly rental: Rental;
  public readonly sales = sales;

  public constructor(
    private readonly core: typeof maplebirch,
    private readonly finance: Finance
  ) {
    this.rental = new Rental(this, finance);
    this.rural = new RuralHousehold(this, core);
    this.mortgage = new Mortgage(finance, (id, debt, day) => this.sellByAuction(id, 'foreclosure', debt, day));
    this.life = new PropertyLife(this, core);
    this.furniture = new PropertyFurniture(this, finance, core);
    this.staff = new PropertyStaff(this, finance);
    this.banquet = new PropertyBanquet(core, finance, this);
    this.outings = new PropertyOutings(this, core);
  }

  public config(id: PropertyId | null | undefined): Property | undefined {
    return this.properties.find(property => property.id === id);
  }

  public get residents(): Residents {
    return (this.loadedResidents ??= new Residents(this, this.core));
  }

  public preInit(): void {
    // 恋人模块已把同住接在罗宾、悉尼各自的特殊日程之后。
    const names = this.core.get('Romance') ? ['Kylar'] : ['Kylar', 'Robin', 'Sydney'];
    for (const name of names) {
      let location: string;
      this.core.npc.Schedule.get(name)
        .bind()
        .when(
          ({ original }) => {
            if (!original || original.activity === 'mass' || original.activity === 'anguish') return false;
            location = this.residents.location(name, original.location);
            return location !== original.location;
          },
          ({ original }) => {
            if (name !== 'Kylar') return location;
            return { location, activity: location === 'deadwood_reblooms_home' && original!.activity === 'sleeping' ? 'sleeping' : 'visiting' };
          }
        );
    }
    this.core.on(':passagestart', ({ title }) => {
      const estate = V.Finance?.real_estate;
      if (!estate || V.replayScene || V.statFreeze || V.frozenValues) return;
      if (estate.life.bath && !title.startsWith('Deadwood Reblooms Property Resident Bath')) estate.life.bath = null;
      if (this.banquet.active && !title.startsWith('Deadwood Reblooms Property Banquet ')) {
        estate.banquet.stage = 'finished';
        estate.banquet.interrupted = true;
      }
      this.outings.advance(title);
    });
  }

  public get current(): Property | undefined {
    const property = this.config(V.Finance.real_estate.visiting);
    return property && this.canVisit(property.id) ? property : undefined;
  }

  public get garden() {
    const property = this.current;
    return property ? Gardens.config[property.id] : undefined;
  }

  public floorOf(room: PropertyRoom): number | undefined {
    return this.facilities.find(facility => facility.id === (room === 'desk' ? 'study' : room))?.floor ?? this.current?.rooms[room as keyof Property['rooms']];
  }

  public get facilities(): Property['extensions'] {
    return V.Finance.real_estate.visiting ? this.facilitiesAt(V.Finance.real_estate.visiting) : [];
  }

  public facilitiesAt(id: PropertyId): Property['extensions'] {
    const property = this.config(id);
    if (!property || !this.canVisit(id)) return [];
    const upgrades = V.Finance.real_estate.management[id]?.upgrades ?? [];
    return property.extensions.filter(extension => extension.cost === 0 || upgrades.includes(extension.id));
  }

  public get poolOpen(): boolean {
    const facilities = this.facilities;
    const pool = facilities.find(facility => facility.id === 'pool');
    return !!pool && (!pool.outdoor || (!['rain', 'snow'].includes(Weather.precipitation) && (Time.season !== 'winter' || facilities.some(facility => facility.id === 'pool_heating'))));
  }

  public upgrade(id: PropertyId, extensionId: string): string {
    const property = this.config(id);
    if (!property || !this.owns(id)) return 'not-owned';
    const management = this.managementFor(id);
    const extension = property.extensions.find(item => item.id === extensionId);
    if (!extension || extension.cost === 0 || management.upgrades.includes(extensionId)) return 'unavailable';
    if (!this.canVisit(id) || management.auction_day !== null) return 'unavailable';
    if (extension.requires && !property.extensions.some(item => item.id === extension.requires && (item.cost === 0 || management.upgrades.includes(item.id)))) return 'unavailable';
    if (!this.finance.payment.canPay(extension.cost, 'furniture')) return 'insufficient-funds';
    this.core.SugarCube.Wikifier.wikifyEval(`<<money ${-extension.cost} 'furniture'>>`);
    management.upgrades.push(extensionId);
    return 'ok';
  }

  public setFloor(floor: number): boolean {
    const property = this.current;
    if (!property || !this.owns(property.id) || !Number.isInteger(floor) || floor < 1 || floor > property.floors.length) return false;
    V.Finance.real_estate.floor = floor;
    return true;
  }

  public owns(id: PropertyId): boolean {
    return V.Finance.real_estate.owned[id] === true;
  }

  public recordNight(id: PropertyId, bedtime: number): void {
    if (V.replayScene || V.statFreeze || V.frozenValues || V.alternateCharacter || V.sleepHoursTotal < 4 || (bedtime >= 6 && bedtime + V.sleepHoursTotal < 24)) return;
    const property = this.current;
    if (!property || property.id !== id || property.tenure || this.managementFor(id).rented) return;
    const stays = V.Finance.real_estate.overnight_stays;
    if (!stays.includes(id)) stays.push(id);
    if (stays.length >= 3) this.core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Home Is Where You Hang Your Hat');
  }

  public get household() {
    const property = this.current;
    if (!property) return { apart: false, pair: '', home: [], bedroom: [], guest: [], common: [], kitchen: [] };
    const occupants = this.residents.town(property.id);
    const residents = this.residents.home(property.id, occupants);
    const bathing = residents.length ? this.life.atBath(residents)?.partner : undefined;
    const home = bathing ? residents.filter(profile => profile.id !== bathing) : residents;
    const pair = home.length === 2 ? [home[0].id, home[1].id].sort().join(':') : '';
    const apart = !!pair && this.apart(property.id, pair);
    // 同床后的对白读取 currentCompanion，清晨的房间分配仍按日程走。
    const kitchen = !apart && Time.hour >= 5 && Time.hour < 7 ? home.filter(profile => ['Robin', 'Whitney', 'Sydney', 'Mason', 'Wren', 'Avery', 'Adrian'].includes(profile.id)) : [];
    const remaining = home.filter(profile => !kitchen.includes(profile));
    const meeting = V.Finance.real_estate.meeting_resident;
    // 选中的同住者离开后保持主卧空置，不把客房里的另一人自动换进来。
    let resident: ResidentProfile | undefined;
    if (meeting) resident = remaining.find(profile => profile.id === meeting);
    else if (Time.hour !== 23 && occupants.length < 2) resident = remaining[0];
    const others = remaining.filter(profile => profile !== resident);
    const useGuestRoom = property.rooms.guest && (apart || Time.hour !== 23);
    const guest = useGuestRoom ? others.slice(-1) : [];
    return { apart, pair: apart ? '' : pair, home, bedroom: resident ? [resident] : [], guest, common: others.filter(profile => !guest.includes(profile)), kitchen };
  }

  private apart(id: PropertyId, pair: string): boolean {
    return V.Finance.real_estate.life.days[`apart:${id}:${pair}`] === Time.days;
  }

  public willing(id: PropertyId, names: string[]): boolean {
    if (this.residents.refusal(names, id)) return false;
    const { settled, distant, leftOut } = this.residents.history(id, [...names].sort().join(':'));
    return settled || (!distant && !leftOut);
  }

  public canGather(id: PropertyId, pair: string, minutes = 0): boolean {
    if (!pair || !this.life.available || this.current?.id !== id) return false;
    const group = this.household;
    return group.pair === pair && (!minutes || group.home.every(profile => this.life.free(profile.id, minutes)));
  }

  public separate(id: PropertyId, pair: string): void {
    if (!this.residents.decide(id, pair, 'apart')) return;
    const estate = V.Finance.real_estate;
    estate.life.days[`apart:${id}:${pair}`] = Time.days;
    estate.meeting_resident = null;
    estate.pair_request = null;
  }

  public meetResident(name: string, id: PropertyId): boolean {
    if (!this.residents.home(id).some(profile => profile.id === name)) return false;
    V.Finance.real_estate.meeting_resident = name;
    return true;
  }

  public get bedCompanion(): ResidentProfile | undefined {
    const property = this.current;
    return property && this.furniture.doubleBed(property.id) ? this.household.bedroom[0] : undefined;
  }

  /** 邀约开始前检查在家时段，只有卧室要求双人床，进行中的场景不随日程中止。 */
  public canIntimate(name: string, id = this.current?.id, place: IntimacyPlace = 'bedroom'): boolean {
    return (
      !!id &&
      this.owns(id) &&
      !V.Finance.real_estate.management[id]?.rented &&
      (place !== 'bedroom' || this.furniture.doubleBed(id)) &&
      (place === 'bath' || id !== this.current?.id || this.life.bathing?.partner !== name) &&
      this.residents.partner(name) &&
      (name !== 'Adrian' || (C.npc.Adrian.rage < 10 && !V.Finance.adrian.last_offence)) &&
      this.residents.home(id).some(profile => profile.id === name) &&
      (name !== 'Robin' || C.npc.Robin.trauma < 50) &&
      (place === 'bedroom' || !this.residents.reserved(name))
    );
  }

  public get currentCompanion(): ResidentProfile | undefined {
    const name = V.Finance.real_estate.meeting_resident;
    const property = this.current;
    // 互动开始时已检查夜间日程。对话或遭遇战跨过日程边界后，仍要认得本次选中的同住者。
    return name && property ? this.residents.town(property.id).find(profile => profile.id === name) : undefined;
  }

  /** 两位同住恋人是否愿意三人局：都在家、不互相拒绝，且属于有相应分支的组合。 */
  public pairEligible(names: readonly string[], place: IntimacyPlace = 'bedroom'): boolean {
    const pair = [...names].sort();
    if (pair.length !== 2 || pair[0] === pair[1]) return false;
    const id = this.current?.id;
    if (!id || pair.join(':') !== 'Robin:Sydney' || !this.willing(id, pair) || C.npc.Robin.trauma >= 20 || this.apart(id, 'Robin:Sydney')) return false;
    return pair.every(name => this.canIntimate(name, id, place));
  }

  /** 泳池、浴室与放映室能否作为本次亲密地点：泳池还要求已扩建且水可用，浴室按房产既有房间判断，放映室要求已扩建。 */
  public placeOpen(place: IntimacyPlace): boolean {
    if (place === 'pool') return this.poolOpen;
    if (place === 'bath') return !!this.current && this.floorOf('bathroom') !== undefined;
    if (place === 'cinema') return this.facilities.some(room => room.id === 'cinema');
    return true;
  }

  public intimacy(place = V.Finance.real_estate.intimacy_place) {
    const id = Object.hasOwn(intimacyPlaces, place) ? place : 'bedroom';
    return { id, ...intimacyPlaces[id] };
  }

  /** 记录单人亲密场景的对象与地点，入口一律经此登记，读档或跨回合后仍能返回原处。 */
  public requestIntimacy(name: string, place: IntimacyPlace = 'bedroom'): boolean {
    if (!this.placeOpen(place)) return false;
    if (!this.canIntimate(name, this.current?.id, place)) return false;
    if (!this.meetResident(name, this.current!.id)) return false;
    V.Finance.real_estate.intimacy_place = place;
    // 单人邀约作废尚未使用的三人局邀请，避免离开牌桌后又进入三人场景。
    V.Finance.real_estate.pair_request = null;
    return true;
  }

  /** 记下已答应三人局的两位恋人及地点，交给亲密场景读取。 */
  public requestPair(names: readonly string[], place: IntimacyPlace): boolean {
    if (!this.pairEligible(names, place) || !this.placeOpen(place)) return false;
    V.Finance.real_estate.pair_request = { names: [...names].sort(), place };
    return true;
  }

  /** 战斗回合跨段落后仍要认得本次地点，因此整段场景只在结束时清空。 */
  public clearPairRequest(): void {
    V.Finance.real_estate.pair_request = null;
  }

  public buy(id: PropertyId): string {
    const property = this.config(id);
    if (!property || property.tenure) return 'invalid';
    if (this.owns(id)) return 'owned';
    const result = this.finance.payFromBankPennies(property.price);
    if (result !== 'ok') return result;
    this.acquire(property);
    return 'ok';
  }

  public buyWithMortgage(id: PropertyId, useCredit = false, days = this.mortgage.terms.term_days): string {
    const property = this.config(id);
    if (!property || property.tenure) return 'invalid';
    if (this.owns(id)) return 'owned';
    const result = this.mortgage.start(id, property.price, useCredit, days);
    if (result !== 'ok') return result;
    this.acquire(property);
    return 'ok';
  }

  private acquire({ id, restoration_days }: Property): void {
    const estate = V.Finance.real_estate;
    const previous = estate.management[id];
    const management = RealEstate.newManagement();
    if (restoration_days) {
      const today = Finance.calendarDay;
      const ready = estate.owned[id] === false ? previous?.ready_day : today + restoration_days;
      if (ready !== undefined && ready > today) {
        management.ready_day = ready;
        management.next_settlement_day = ready + 7;
      }
    }
    if (previous?.rental_issue?.type === 'arrears') management.rental_issue = previous.rental_issue;
    estate.management[id] = management;
    estate.owned[id] = true;
    if (estate.last_managed_day < 0) estate.last_managed_day = Finance.day;
    this.core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Own Keys');
  }

  public occupy(id: PropertyId): boolean {
    const estate = V.Finance.real_estate;
    const property = this.config(id);
    if (property?.tenure !== 'company' || this.owns(id)) return false;
    estate.owned[id] = true;
    const management = this.managementFor(id);
    management.condition = 100;
    // 公司交付的房间已配齐家具，再次入住保留住户自行添置的物品。
    management.furnishings ??= {};
    management.furnishings.table ??= 'marbletable';
    management.furnishings.chair ??= 'armchair';
    management.furnishings.decoration ??= 'painting';
    if (estate.last_managed_day < 0) estate.last_managed_day = Finance.day;
    return true;
  }

  public appraisal(id: PropertyId): number {
    const property = this.config(id);
    if (!property) return 0;
    const management = this.managementFor(id);
    return Math.floor(property.price * (0.8 + management.condition / 500) * (1 + management.renovation * 0.1));
  }

  public collateralLimit(id: PropertyId): number {
    if (!this.owns(id) || this.restoring(id) || this.mortgage.current || this.managementFor(id).auction_day !== null || this.isFrozen(id)) return 0;
    return Math.floor((this.appraisal(id) * this.mortgage.terms.collateral_percent) / 100);
  }

  public borrowAgainst(id: PropertyId, pounds: number, days = this.mortgage.terms.term_days): string {
    const maximum = this.collateralLimit(id);
    if (!maximum) return 'mortgage-ineligible';
    return this.mortgage.borrowAgainst(id, Math.round(pounds * 100), maximum, days);
  }

  private static newManagement(): PropertyManagement {
    return {
      upgrades: [],
      rest_day: -1,
      affection_days: {},
      condition: 100,
      renovation: 0,
      rented: false,
      vacancy_until: 0,
      rental_issue: null,
      lease_end_day: null,
      auction_day: null,
      next_settlement_day: Finance.day + 7,
      bed_id: null,
      wardrobe_id: null,
      furnishings: {}
    };
  }

  public managementFor(id: PropertyId): PropertyManagement {
    return (V.Finance.real_estate.management[id] ??= RealEstate.newManagement());
  }

  public restoring(id: PropertyId): number | undefined {
    const day = V.Finance.real_estate.management[id]?.ready_day;
    return day !== undefined && day > Finance.calendarDay ? day : undefined;
  }

  public canVisit(id: PropertyId): boolean {
    return this.owns(id) && (this.finance.testing || (!this.restoring(id) && !V.Finance.real_estate.management[id]?.rented && !this.isFrozen(id)));
  }

  public visit(id: PropertyId): boolean {
    const estate = V.Finance.real_estate;
    if (!this.config(id) || !this.canVisit(id)) return false;
    if (estate.visiting !== id) estate.meeting_resident = null;
    estate.visiting = id;
    estate.floor = 1;
    return true;
  }

  public enter(room?: PropertyRoom): void {
    const floor = room && this.floorOf(room);
    if (floor) V.Finance.real_estate.floor = floor;
    const openPool = room === 'pool' && this.current?.extensions.find(facility => facility.id === 'pool')?.outdoor;
    V.outside = room === 'outdoor' || room === 'balcony' || openPool ? 1 : 0;
    V.location = 'deadwood_reblooms_home';
    V.bus = 'deadwood_reblooms_home';
  }

  public maintenanceCost(id: PropertyId): number {
    const property = this.config(id);
    if (!property) return 0;
    const upgrades = V.Finance.real_estate.management[id]?.upgrades ?? [];
    return (
      Math.ceil((property.price * rentalTerms.weekly_maintenance_percent) / 100) +
      property.extensions.reduce((sum, extension) => sum + (extension.cost === 0 || upgrades.includes(extension.id) ? extension.upkeep : 0), 0)
    );
  }

  public renovationCost(id: PropertyId): number {
    const property = this.config(id);
    return property ? Math.ceil(((property.price * rentalTerms.renovation_cost_percent) / 100) * (this.managementFor(id).renovation + 1)) : 0;
  }

  public repairCost(id: PropertyId): number {
    const property = this.config(id);
    if (!property) return 0;
    return Math.ceil(((property.price * rentalTerms.repair_cost_per_condition_percent) / 100) * (100 - this.managementFor(id).condition));
  }

  public renovate(id: PropertyId): string {
    if (!this.owns(id)) return 'not-owned';
    if (this.config(id)?.tenure) return 'unavailable';
    const management = this.managementFor(id);
    if (!this.canVisit(id) || management.auction_day !== null) return 'unavailable';
    if (management.renovation >= rentalTerms.max_renovation_level) return 'max-renovation';
    const result = this.finance.payFromBankPennies(this.renovationCost(id));
    if (result !== 'ok') return result;
    management.renovation++;
    management.condition = 100;
    return 'ok';
  }

  public repair(id: PropertyId, day = Finance.day): string {
    if (!this.owns(id)) return 'not-owned';
    if (this.config(id)?.tenure) return 'unavailable';
    const management = this.managementFor(id);
    if (this.restoring(id) || management.auction_day !== null || this.isFrozen(id)) return 'unavailable';
    const cost = this.repairCost(id);
    if (cost <= 0) return 'nothing-due';
    const result = this.finance.payFromBankPennies(cost, false, day);
    if (result !== 'ok') return result;
    management.condition = 100;
    return 'ok';
  }

  /** 住宅改作出租或出售时，撤下雇员并取消这处住宅的活动。 */
  public dismiss(id: PropertyId): void {
    this.staff.clear(id);
    this.life.clear(id);
    this.outings.clear(id);
    this.banquet.cancel(id);
  }

  public listAuction(id: PropertyId): boolean {
    if (!this.canVisit(id) || this.config(id)?.tenure || this.residents.occupants(id).length > 0 || this.mortgage.current?.property_id === id) return false;
    const management = this.managementFor(id);
    if (management.auction_day !== null) return false;
    management.auction_day = Finance.day + this.sales.auction_days;
    this.dismiss(id);
    return true;
  }

  public cancelAuction(id: PropertyId): boolean {
    if (!this.owns(id)) return false;
    const management = this.managementFor(id);
    if (management.auction_day === null) return false;
    management.auction_day = null;
    return true;
  }

  public isFrozen(id: PropertyId): boolean {
    const loan = this.mortgage.current;
    return loan?.property_id === id && loan.stage === 'frozen';
  }

  public settle(day: number): void {
    for (const property of this.properties) {
      if (!this.owns(property.id) || property.tenure) continue;
      this.rental.settle(property.id, day);
      const auction = V.Finance.real_estate.management[property.id].auction_day;
      if (auction !== null && day >= auction) this.sellByAuction(property.id, 'voluntary', 0, day);
    }
  }

  private sellByAuction(id: PropertyId, kind: 'voluntary' | 'foreclosure', debt: number, day: number): void {
    const property = this.config(id);
    if (!property || !this.owns(id)) return;
    const assessedValue = this.appraisal(id);
    const percent = kind === 'foreclosure' ? this.mortgage.terms.foreclosure_auction_percent : this.sales.auction_percent;
    const proceeds = Math.floor((assessedValue * percent) / 100);
    // 拍卖只返还抵债后的余额，不足部分单独追偿，不清空或透支银行账户。
    const surplus = Math.max(0, proceeds - debt);
    const shortfall = Math.max(0, debt - proceeds);
    this.finance.creditBankPennies(surplus);
    this.finance.collection.add(shortfall, 'mortgage', day);
    V.Finance.real_estate.last_auction = { property_id: id, kind, proceeds, debt, surplus, shortfall, day };
    this.vacate(id);
  }

  public vacate(id: PropertyId): void {
    const estate = V.Finance.real_estate;
    if (!this.owns(id)) return;
    this.finance.insurance.close('rental', id);
    this.dismiss(id);
    const management = this.managementFor(id);
    const alternative = this.residents.relocate(id);
    estate.owned[id] = false;
    // 地块沿用原版 $plots。产权拍卖后清掉这处房屋的作物，避免重新购买时接手旧存档的苗圃。
    if (V.plots) delete V.plots[id];
    this.rental.close(id);
    management.managed = false;
    management.management_report = undefined;
    management.auction_day = null;
    const wardrobe = (V.wardrobes as Record<string, Record<string, unknown>> | undefined)?.[`deadwood_reblooms_${id}`];
    if (wardrobe) wardrobe.unlocked = false;
    if (estate.visiting === id) {
      // 公司套房在下一次住宅入口交代搬离，不把 PC 随同恋人瞬移到另一处住所。
      if (!this.config(id)?.tenure) estate.visiting = alternative?.id ?? null;
      estate.floor = 1;
      estate.meeting_resident = null;
    }
  }
}

export default RealEstate;
