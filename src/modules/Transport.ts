import Travel from './Transport/Travel';
import Module from './Module';
import Achievements from './Achievements';
import Catalog, { type Vehicle, type VehicleModel, type VehicleOutlet } from './Transport/Catalog';
import Shop from './Transport/Shop';
import DrivingSchool, { type DrivingSchoolState } from './Transport/DrivingSchool';
import Fuel from './Transport/Fuel';
import Repairs from './Transport/Repairs';
import Maintenance from './Transport/Maintenance';
import Companions from './Transport/Companions';
import Commute, { type AveryReply, type Ride } from './Transport/Commute';
import RoadsideEvents, { type RoadsideEvent } from './Transport/RoadsideEvents';
import Sea, { type SeaState } from './Transport/Sea';
import Taxi, { type TaxiLeg, type TaxiState } from './Transport/Taxi';
import Cab from './Transport/Cab';

interface Journey {
  vehicle: number;
  from: string;
  to: string;
  minutes: number;
  fuel: number;
  settled: boolean;
  interrupted: boolean;
  progress?: number;
  passengers: string[];
  dated: boolean;
  /** 完成约会后的活动记录，正文重绘与读档不重复结算。 */
  date_choice?: string;
  /** 本次行程已在路边独处过。 */
  fooled: boolean;
  /** 车厢亲密场景是否尚未初始化战斗。 */
  pullstart?: boolean;
  commute?: Ride['kind'];
  scene?: number;
  event?: RoadsideEvent;
  taxi?: TaxiLeg;
  taxi_job?: number;
  /** 保留出发时有交强险的记录，供临检对白使用。 */
  cover_day?: number;
  /** 出发时应投保却没有交强险。旧行程、营运车和无需投保的车不设此标记。 */
  uninsured?: true;
}

export interface TransportState {
  vehicles: Vehicle[];
  selected: number | null;
  next_id: number;
  origin: string | null;
  return_passage: string;
  offer: string | null;
  shop: VehicleOutlet | 'motors' | 'garage' | 'petrol' | 'school' | null;
  driving: number;
  fuel_stores: Record<string, { cans: number; litres: number }>;
  repair_tools: { bicycle: boolean; motor: boolean };
  repair_parts: { bicycle: number; motor: number };
  passengers: string[];
  affection_days: Record<string, number>;
  commute: Ride | null;
  avery_reply: AveryReply | null;
  event_day: number;
  taxi: TaxiState;
  sea: SeaState;
  school: DrivingSchoolState;
  trip: Journey | null;
  notice: 'bought' | 'repaired' | 'fuelled' | 'parked' | 'taken' | 'sold' | 'recovered' | 'retrieved' | 'delivered' | 'refilled' | 'tools' | 'parts' | 'patched' | null;
}

class Transport extends Module {
  public readonly catalog = Catalog;
  public readonly shop = new Shop(this);
  public readonly school = new DrivingSchool(this);
  public readonly fuel = new Fuel(this);
  public readonly repairs = new Repairs(this);
  public readonly maintenance = new Maintenance(this);
  public readonly companions = new Companions(this);
  public readonly commute = new Commute(this);
  public readonly events = new RoadsideEvents(this);
  public readonly travel = new Travel(this);
  public readonly taxi = new Taxi(this);
  public readonly cab = new Cab(this);
  public readonly sea = new Sea(this);
  public external_bicycle = false;
  private trail_menu = false;

  public constructor(core: typeof maplebirch) {
    super(core, 'Transport');
  }

  public override preInit(): void {
    super.preInit();
    Achievements(this.core, 'Transport');
    this.core.dynamic.regTimeEvent('onDay', ':deadwood-reblooms-transport-upkeep', { action: () => this.maintenance.settle() });
    this.core.dynamic.regTimeEvent('onTimeTravel', ':deadwood-reblooms-transport-upkeep-travel', {
      cond: data => data.direction === 'forward' && !!V.Transport,
      action: () => this.maintenance.settle()
    });
    this.core.on(':passagestart', () => {
      const title = this.core.passage.title;
      this.commute.enterPassage();
      // 读取正文清空 eventskip 前的值，用于判断此处能否显示车辆路线。
      this.trail_menu =
        V.eventskip >= 1 &&
        !V.nextPassageCheck &&
        (title === 'Forest' ? ![1, 3].includes(V.town_projects.road) && (V.foresthunt ?? 0) < 10 : title === 'Moor' && (V.moor_hunt ?? 0) < 10 && V.moormove !== 'horse');
      if (V.replayScene || V.statFreeze || V.frozenValues) return;
      this.sea.enter(title);
      this.events.enterPassage();
      this.companions.enter(title);
    });
  }

  public get state(): TransportState {
    return V.Transport;
  }

  public get free(): boolean {
    return !V.replayScene && !V.statFreeze && !V.combat && !V.possessed && !window.pcAreArmsBound('both');
  }

  public get ready(): boolean {
    return this.free && (V.exposed <= 0 || this.core.get('Breakthroughs')?.exhibitionism.comfortable === true);
  }

  public get point(): string | null {
    const title = this.core.passage.title;
    if (title.startsWith('Deadwood Reblooms Transport')) return this.state.origin;
    if (title === 'Shopping Centre') return 'high';
    const home = this.departureHome;
    return home ? Catalog.homePoint(home) : Catalog.point(title);
  }

  public get departureHome() {
    const title = this.core.passage.title;
    const fromMenu = title === 'Deadwood Reblooms Transport Menu' && !this.state.shop;
    const source = fromMenu ? this.state.return_passage : title;
    if (source !== 'Deadwood Reblooms Property Home' && source !== 'Deadwood Reblooms Property Garage') return;
    const property = this.core.get('Finance')?.realEstate.current;
    if (property && (!fromMenu || Catalog.homePoint(property) === this.state.origin)) return property;
  }

  public get accessible(): boolean {
    const title = this.core.passage.title;
    if (!this.ready || V.nextPassage || V.nextPassageCheck) return false;
    if (title === 'Lake Bus') return V.town_projects.road >= 4 && !V.eventforced;
    if (title === 'Deadwood Reblooms Property Home') return !!this.point && !V.eventforced;
    if (!Catalog.point(title) && title !== 'Shopping Centre') return false;
    // 地图移动会隐藏文字交通链接，原版仍在 link_table 中保留当前可用路线。
    const travel =
      !['Shopping Centre', 'Forest', 'Moor'].includes(this.core.passage.title) &&
      Array.isArray(V.link_table) &&
      V.link_table.some(entry => entry.includes('|Bus]]') || Catalog.routes.some(route => route.passage !== this.core.passage.title && entry.includes(`|${route.passage}]]`)));
    if (travel || (this.core.passage.title.endsWith(' Street') && Array.isArray(V.link_table))) return travel;
    const links = new this.core.tool.link('passage-content', '.macro-link', this.core.tool.log);
    if (!links.detect()) return false;
    if (this.core.passage.title === 'Shopping Centre') {
      return Time.dayState !== 'night' && links.links.some(link => ['Supermarket', 'Hairdressers', 'Furniture Shop'].includes(link.getAttribute('data-passage') ?? ''));
    }
    if (['Forest', 'Moor'].includes(this.core.passage.title)) {
      if (!this.trail_menu) return false;
      const targets = links.links.map(link => link.getAttribute('data-passage'));
      const trailLinks = targets.filter(target => target === this.core.passage.title).length;
      // 荒原入口的第三条原版移动链接通往农田。
      return trailLinks >= 3 || (this.point === 'moor:0' && trailLinks === 2 && targets.includes('Farmland'));
    }
    return links.links.some(link => {
      const passage = link.getAttribute('data-passage');
      return passage === 'Bus' || (passage !== this.core.passage.title && passage != null && Catalog.point(passage) != null);
    });
  }

  public get nearby(): Vehicle[] {
    const property = this.core.get('Finance')?.realEstate.current;
    const vehicles = this.state.vehicles.filter(vehicle => {
      const model = Catalog.model(vehicle.model);
      return (
        !!model &&
        !vehicle.stolen &&
        (!this.taxi.active || vehicle.id === this.taxi.state.shift?.vehicle) &&
        !(this.external_bicycle && model.kind === 'bicycle') &&
        vehicle.point === this.point &&
        (vehicle.garage === null || (this.atGarage && vehicle.garage === property?.id))
      );
    });
    const fleet = this.taxi.fleet;
    if (fleet && !fleet.stolen && fleet.point === this.point && /^Deadwood Reblooms Transport (?:Taxi|Travel|Road Fight)/.test(this.core.passage.title)) vehicles.push(fleet);
    return vehicles;
  }

  public get atGarage(): boolean {
    return (
      this.core.passage.title === 'Deadwood Reblooms Property Garage' ||
      (this.core.passage.title.startsWith('Deadwood Reblooms Transport') && this.state.return_passage === 'Deadwood Reblooms Property Garage')
    );
  }

  public get vehicle(): Vehicle | null {
    if (this.state.selected === -1) return this.taxi.fleet;
    return this.state.vehicles.find(vehicle => vehicle.id === this.state.selected) ?? null;
  }

  /** 未交接的任务仍占用原车，即使任务模块当前停用。 */
  public vehicleInUse(id: number): boolean {
    const cargo = V.StreetLife?.jobs?.active;
    const escort = V.StreetLife?.bounties?.active;
    const freight = V.Countryside?.orchard?.farm_contract?.freight;
    return (
      V.Transport?.taxi?.shift?.vehicle === id ||
      (cargo?.vehicle === id && (cargo.stage === 'carrying' || cargo.stage === 'return')) ||
      (escort?.vehicle === id && escort.stage === 'escort') ||
      (freight?.vehicle === id && !freight.receipt)
    );
  }

  public get model(): VehicleModel | null {
    return Catalog.model(this.vehicle?.model) ?? null;
  }

  public label(vehicle: Vehicle, withLocation = false): string {
    const model = Catalog.model(vehicle.model);
    const name = model ? this.core.t(model.name) : vehicle.model;
    return withLocation ? name + ' · ' + this.location(vehicle) : name;
  }

  public location(vehicle: Vehicle): string {
    if (vehicle.stolen) return lanSwitch('reported stolen', '已报失');
    const home = vehicle.garage && this.core.get('Finance')?.realEstate.config(vehicle.garage);
    return home ? lanSwitch(home.name.EN, home.name.CN) : Catalog.name(vehicle.point);
  }

  public get garage(): { id: string; capacity: number; used: number } | null {
    if (!this.atGarage) return null;
    const estate = this.core.get('Finance')?.realEstate;
    const property = estate?.current;
    const parking = estate?.facilities.find(facility => facility.id === 'garage')?.parking;
    if (!property || !parking) return null;
    const model = this.model;
    if (!model) return null;
    return {
      id: property.id,
      capacity: parking[model.kind],
      used: this.state.vehicles.filter(vehicle => vehicle.garage === property.id && Catalog.model(vehicle.model)?.kind === model.kind).length
    };
  }

  public hasRoadCover(vehicle: Vehicle): boolean {
    const motor = this.core.get('Finance')?.insurance.motor;
    return !motor?.required(vehicle) || motor.covered(vehicle);
  }

  public blockedByInsurance(vehicle: Vehicle): boolean {
    return !this.hasRoadCover(vehicle) && (!!this.state.commute || !!this.core.get('Finance')?.realEstate.outings.travelling || this.vehicleInUse(vehicle.id));
  }

  public get qualified(): boolean {
    const model = this.model;
    if (!model) return false;
    return model.kind === 'bicycle' || this.state.school[model.kind].licensed || (model.kind === 'motorcycle' && model.learner && this.school.motorcycleLearner);
  }

  public canPay(amount: number): boolean {
    return this.core.get('Finance')?.canPay(amount, 'transport') ?? V.money >= amount;
  }

  public open(vehicle_id?: number): boolean {
    if (!this.ready || (!this.accessible && !this.shop.open && this.core.passage.title !== 'Deadwood Reblooms Property Garage')) return false;
    if (this.taxi.active && (vehicle_id === undefined || vehicle_id !== this.taxi.state.shift?.vehicle)) return false;
    const vehicle = vehicle_id === undefined ? this.nearby[0] : this.nearby.find(vehicle => vehicle.id === vehicle_id);
    if (vehicle_id !== undefined && (!vehicle || this.core.passage.title === 'Shopping Centre' || this.shop.open)) return false;
    const shop = this.shop.open ? this.state.shop : null;
    const passengers = vehicle?.id === this.state.trip?.vehicle && this.state.trip?.settled ? this.companions.aboard : [];
    this.state.origin = this.point;
    if (!shop) this.state.return_passage = this.core.passage.title;
    this.state.notice = null;
    this.state.offer = null;
    this.state.shop = shop;
    if (!passengers.length) this.state.trip = null;
    this.state.passengers = passengers;
    this.state.commute = null;
    this.state.selected = vehicle?.id ?? null;
    return this.state.origin !== null;
  }

  public park(store: boolean): boolean {
    if (this.core.passage.title !== 'Deadwood Reblooms Transport Menu' || !this.ready) return false;
    const vehicle = this.vehicle;
    if (!vehicle || !this.nearby.includes(vehicle)) return false;
    const garage = this.garage;
    if (!garage || (store ? vehicle.garage !== null || garage.used >= garage.capacity : vehicle.garage !== garage.id)) return false;
    vehicle.garage = store ? garage.id : null;
    this.state.notice = store ? 'parked' : 'taken';
    return true;
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Transport: Transport;
  }
}

export default Transport;
