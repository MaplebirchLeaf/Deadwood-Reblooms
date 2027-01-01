import yaml from '@/assets/StreetLife/bounties.yaml';
import type StreetLife from '../StreetLife';

type Text = [string, string];
type Result = 'lead' | 'willing' | 'escort' | 'wounded';

interface Notice {
  title: Text;
  place: Text;
  site: string;
  exit?: string;
  hours?: Text;
  point: string;
  walk: number;
  icon: string;
  love: number;
  fee: number;
  english: number;
  athletics: number;
  search: Text;
  sighting: Text;
  appeal?: Text;
  flight: Text;
  surrender: Text;
  follow: Record<Exclude<Result, 'wounded'>, Text> & { wounded?: Text };
}

export interface Bounty {
  id: string;
  stage: 'search' | 'identified' | 'pursuit' | 'fight' | 'willing' | 'escort' | 'wounded' | 'settlement' | 'failed';
  due: number;
  crew: boolean;
  gunshot?: boolean;
  anonymous?: boolean;
}

const terms = maplebirch.yaml.load(yaml) as { hours: number; lead_percent: number; broker_percent: number; cases: Record<string, Notice> };
const notices = Object.entries(terms.cases).map(([id, item]) => ({ id, ...item }));
const duration = terms.hours * 3600;
const board = 'Deadwood Reblooms Street Bounties';
const scene = 'Deadwood Reblooms Street Bounty';
const detective = 'Deadwood Reblooms Street Grant';
const station = 'Police Station';
const handover = 'deadwood-reblooms:handover';

export default class Bounties {
  public readonly sites = notices.filter(item => item.exit).map(item => item.site);
  public readonly key = 'deadwood-reblooms:street:suspect';

  public constructor(private readonly street: StreetLife) {}

  public get contract() {
    const job = V.StreetLife.bounty;
    return job && terms.cases[job.id];
  }

  private listed(id: string): boolean {
    const street = this.street;
    if (id === 'fraud') return !!street.core.get('Finance');
    if (id === 'chips') return !!street.core.get('Finance') && V.id > 0;
    if (id === 'escape') return street.landry;
    if (id === 'fence') return V.smuggler_pub_known === 1;
    if (id === 'intimidation') return street.jobs.cafe;
    if (id !== 'equipment' && id !== 'replicas') return true;
    // 图书馆上课日开放，博物馆周末白天开放。三天内至少要有五分钟能找人。
    const museum = id === 'replicas';
    if (museum && V.town_projects.diving === 3) return false;
    const date = new DateTime(Time.year, Time.month, Time.monthDay, 9, 0);
    if (Time.secondsSinceMidnight + 300 >= (museum ? 18 : 15) * 3600) date.addDays(1);
    const deadline = Time.date.timeStamp + duration;
    while (date.timeStamp + 300 <= deadline) {
      if (museum ? date.weekEnd : Time.isSchoolDay(date)) return true;
      date.addDays(1);
    }
    return false;
  }

  public get anonymous(): boolean {
    const { street } = this;
    return !!V.StreetLife.bounty?.anonymous || street.wanted || Time.date.timeStamp < street.raids.until || (!!C.crime.thievery && Object.keys(street.inquiry.reports).length > 0);
  }

  public net(fee: number): number {
    return this.anonymous ? Math.floor((fee * (100 - terms.broker_percent)) / 100) : fee;
  }

  public get offers() {
    const street = this.street;
    const anonymous = this.anonymous;
    if (street.weapons.armed || street.busy || !street.available || (anonymous ? !street.mickey : !street.grant || !street.cooperating)) return [];
    const grant = street.core.npc.memory('Grant');
    // 每天轮换四张照片，接走的空位由下一张补上。换页和读档不重抽。
    const day = Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay);
    const start = (day * 4) % notices.length;
    const referral = !anonymous && street.inquiry.referral;
    const first = referral && notices.find(item => item.id === referral);
    const eligible = (item: (typeof notices)[number]) => item.love <= (anonymous ? 0 : C.npc.Grant.love) && !grant.recent(`deadwood-reblooms:bounty-${item.id}`, duration) && this.listed(item.id);
    const offers = first && eligible(first) ? [first] : [];
    for (let i = 0; i < notices.length && offers.length < 4; i++) {
      const item = notices[(start + i) % notices.length];
      if (item !== first && eligible(item)) offers.push(item);
    }
    return offers;
  }

  public get expired(): boolean {
    const job = V.StreetLife.bounty;
    if (!job || ['settlement', 'willing', 'escort', 'wounded'].includes(job.stage)) return false;
    return Time.date.timeStamp > job.due || (['fraud', 'chips'].includes(job.id) && !this.street.core.get('Finance'));
  }

  public get here(): boolean {
    const job = V.StreetLife.bounty;
    if (!job || !['search', 'identified'].includes(job.stage) || this.expired || !this.street.available || V.passage !== this.contract?.site) return false;
    if (job.stage === 'search' && Time.date.timeStamp + 300 > job.due) return false;
    if (job.id === 'fraud') return !!this.street.core.get('Finance')?.open;
    if (job.id === 'chips') return !!this.street.core.get('Finance')?.casino.available;
    if (job.id === 'escape') return this.street.landry;
    const minutes = job.stage === 'search' ? 5 : 0;
    if (job.id === 'equipment') return Time.schoolTime && Time.betweenHours(9, 14, minutes);
    if (job.id === 'replicas') return V.town_projects.diving !== 3 && Time.isWeekEnd() && Time.dayState === 'day' && Time.betweenHours(9, 17, minutes);
    if (job.id === 'tickets') return Time.hour >= 9 && Time.betweenHours(9, 20, minutes);
    if (job.id === 'collection') return Time.openingHours() && Time.openingHours(minutes);
    if (['uniforms', 'false_clerk', 'assault'].includes(job.id)) return Time.dayState !== 'night';
    return job.id !== 'intimidation' || this.street.jobs.cafe;
  }

  private issue(id: string, crew: boolean): void {
    // 警局撤下照片，匿名接单不向格兰特透露经手人。
    const anonymous = this.anonymous;
    this.street.core.npc.memory('Grant').record(`deadwood-reblooms:bounty-${id}`, anonymous ? 'anonymous' : crew);
    V.StreetLife.bounty = { id, stage: 'search', due: Time.date.timeStamp + duration, crew };
    if (anonymous) V.StreetLife.bounty!.anonymous = true;
  }

  public accept(id: string, crew: boolean): void {
    if (V.passage !== board || !this.offers.some(item => item.id === id) || (crew && !this.street.crew.ready)) return;
    this.issue(id, crew);
  }

  public search(): void {
    const job = V.StreetLife.bounty;
    if (!job || job.stage !== 'search' || !this.here) return;
    const { Wikifier } = this.street.core.SugarCube;
    const end = Time.date.timeStamp + 300;
    Wikifier.wikifyEval('<<endevent>><<pass 5>>');
    if (job !== V.StreetLife.bounty || !this.street.available || Time.date.timeStamp !== end) return;
    this.identify(job);
  }

  private identify(job: Bounty): void {
    this.street.core.SugarCube.Wikifier.wikifyEval(`<<generateNPC 1 'a'>><<set $NPCList[0].name_known to 1>><<saveNPC 0 '${this.key}'>><<endevent>>`);
    job.stage = 'identified';
  }

  public confront(persuaded: boolean): void {
    const job = V.StreetLife.bounty;
    if (job?.stage !== 'identified' || V.passage !== scene || this.expired) return;
    job.stage = persuaded ? 'willing' : 'pursuit';
  }

  public fight(): void {
    const job = V.StreetLife.bounty;
    if (!job || V.passage !== scene || this.expired || !this.street.available) return;
    const resist = job.stage === 'identified' && job.id === 'assault';
    if (!resist && job.stage !== 'pursuit') return;
    job.stage = 'fight';
    this.street.core.SugarCube.Wikifier.wikifyEval(`<<deadwood-reblooms-street-fight ${resist}>>`);
  }

  public finish(caught: boolean): void {
    const job = V.StreetLife.bounty;
    if (job?.stage !== 'fight') return;
    job.stage = !caught ? 'failed' : job.gunshot ? 'wounded' : 'escort';
    delete job.gunshot;
  }

  // 到警局才交人，不给车辆另存乘客。同行时只用有空位的车，已载货的车照常跑自己的订单。
  public get cars() {
    const transport = this.street.core.get('Transport');
    const item = this.contract;
    if (!item?.point || !transport?.ready || transport.state.trip || V.drunk || window.pcAreArmsBound('any')) return [];
    const { garage, travel } = transport;
    return garage.at(item.point).flatMap(car => {
      const model = garage.model(car.model);
      if (model.kind !== 'motor_vehicle' || !transport.school.qualified(model) || garage.loaded(car.id) || travel.blocked(car) || (V.StreetLife.bounty?.crew && model.seats === 1)) return [];
      const leg = travel.options(item.point, model).find(option => option.id === 'barb');
      if (!leg || car.fuel < leg.fuel || car.condition < leg.wear) return [];
      return [{ car, leg, minutes: leg.minutes + 2, icon: model.icon, label: garage.label(car) }];
    });
  }

  public escort(id?: number): void {
    const job = V.StreetLife.bounty;
    if (!job || V.passage !== scene || !['willing', 'escort', 'wounded'].includes(job.stage) || this.expired) return;
    const result = job.stage;
    const medical = result === 'wounded';
    const ride = id === undefined ? undefined : this.cars.find(option => option.car.id === id);
    const anonymous = this.anonymous;
    if (id !== undefined && (anonymous || medical || !ride)) return;
    // 押送中断后可以重新指认。救护车已叫过，伤者不能再被抓一次。
    job.stage = medical ? 'failed' : 'identified';
    if (ride) {
      if (!this.street.core.get('Transport')!.travel.move(ride.car, ride.leg, ride.minutes)) return;
    } else {
      const minutes = medical ? 30 : anonymous ? 10 : this.contract!.walk;
      const end = Time.date.timeStamp + minutes * 60;
      this.street.core.SugarCube.Wikifier.wikifyEval(`<<pass ${minutes}>>`);
      if (Time.date.timeStamp !== end || V.passage !== scene || V.nextPassage || V.nextPassageCheck || V.eventforced) return;
    }
    if (job !== V.StreetLife.bounty) return;
    job.stage = 'settlement';
    if (anonymous) job.anonymous = true;
    else {
      this.street.core.npc.memory('Grant').record(handover, { id: job.id, result });
      if (!medical) V.bus = 'barb';
    }
    this.street.core.SugarCube.Wikifier.wikifyEval(`<<clearNPC '${this.key}'>>`);
  }

  public get lead(): boolean {
    const street = this.street;
    const job = V.StreetLife.bounty;
    return (
      job?.stage === 'identified' &&
      !street.weapons.armed &&
      street.available &&
      !this.anonymous &&
      street.grant &&
      street.cooperating &&
      Time.betweenHours(8, 17, 10) &&
      Time.date.timeStamp + 600 <= job.due
    );
  }

  public get fee(): number {
    const job = V.StreetLife.bounty!;
    const share = job.crew ? 100 - this.street.crew.cut : 100;
    const percent = job.stage === 'settlement' ? 100 : terms.lead_percent;
    return Math.floor((this.net(this.contract!.fee) * share * percent) / 10000);
  }

  public get desk(): boolean {
    return this.street.available && (this.anonymous ? this.street.mickey : Time.betweenHours(8, 17) && !this.street.weapons.armed);
  }

  public get wounded(): boolean {
    const last = this.street.core.npc.memory('Grant').recall(handover);
    return (last?.data as { result: Result } | undefined)?.result === 'wounded';
  }

  public pay(lead: boolean): void {
    const job = V.StreetLife.bounty;
    const { core } = this.street;
    if (!job) return;
    const anonymous = this.anonymous;
    if (lead) {
      if (V.passage !== detective || !this.lead) return;
      const end = Time.date.timeStamp + 600;
      core.SugarCube.Wikifier.wikifyEval('<<pass 10>>');
      if (V.StreetLife.bounty !== job || this.expired || !this.street.available || Time.date.timeStamp !== end || !this.street.grant) return;
    } else if (V.passage !== (anonymous ? 'Smuggler Pub' : station) || !this.desk || job.stage !== 'settlement') return;
    const amount = this.fee;
    V.StreetLife.bounty = null;
    if (job.crew) this.street.crew.grow();
    if (lead) core.npc.memory('Grant').record(handover, { id: job.id, result: 'lead' });
    if (!anonymous && (lead || !this.wounded)) C.npc.Grant.love = Math.min(100, C.npc.Grant.love + (lead ? 1 : 3));
    core.SugarCube.Wikifier.wikifyEval(`<<clearNPC '${this.key}'>><<money ${amount}>>`);
    if (!lead) {
      core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Daily Bounty');
      if (anonymous) return;
      core.npc.memory('Grant').add('deadwood-reblooms:bounty-paid');
      this.street.checkBothSides();
    }
  }

  public follow(): Text | undefined {
    const grant = this.street.core.npc.memory('Grant');
    const entry = grant.recall(handover);
    if (!entry || Time.date.timeStamp - entry.at >= TimeConstants.secondsPerDay || !grant.record('deadwood-reblooms:follow-up', undefined, entry.count)) return;
    const { id, result } = entry.data as { id: string; result: Result };
    return terms.cases[id].follow[result];
  }

  public abandon(): void {
    if (!V.StreetLife.bounty || V.StreetLife.bounty.stage === 'settlement' || V.combat || ![station, scene, detective, 'Smuggler Pub'].includes(V.passage)) return;
    V.StreetLife.bounty = null;
    this.street.core.SugarCube.Wikifier.wikifyEval(`<<clearNPC '${this.key}'>>`);
  }

  public prepare(id: string): string {
    if (id === 'board') {
      for (const item of notices) this.street.core.npc.memory('Grant').delete(`deadwood-reblooms:bounty-${item.id}`);
      return detective;
    }
    if (id === 'chase' || id === 'armed') {
      this.issue('assault', this.street.crew.ready);
      const job = V.StreetLife.bounty!;
      this.identify(job);
      job.stage = id === 'armed' ? 'identified' : 'pursuit';
      V.outside = 1;
      V.location = 'docks';
      return scene;
    }
    if (id === 'replicas' && V.town_projects.diving === 3) V.town_projects.diving = 0;
    this.issue(id, id === 'assault' && this.street.crew.ready);
    return this.contract!.site;
  }
}
