import Random from '../DeadwoodReblooms/Random';
import terms from '../../assets/street-life/jobs.json';
import type StreetLife from '../StreetLife';
import type { TransportState } from '../Transport';

type Site = keyof typeof terms.sites;
type Contract = (typeof terms.jobs)[number] | (typeof terms.contacts)[number];
type IssueAction = 'check' | 'wait' | 'avoid' | 'negotiate';
type JobAction = 'accept' | 'collect' | 'load' | 'unload' | 'deliver' | 'return' | 'cancel' | 'pay' | IssueAction;
interface CrewQuote {
  key: string;
  name: string;
  role: string;
  gross: number;
  share: number;
  fee: number;
}
interface Job {
  id: string;
  stage: 'pickup' | 'carrying' | 'return' | 'settlement';
  due: number;
  vehicle: number | null;
  searches: number;
  issue: 'none' | 'shortage' | 'price' | 'recognised' | 'queue' | 'label' | 'seized' | 'hassle';
  handled: '' | 'checked' | 'waited' | 'negotiated' | 'helped' | 'avoided';
  fee: number;
  late: boolean;
  crew?: CrewQuote;
}
interface JobsState {
  active: Job | null;
  offer: string;
  site: Site;
  cooldowns: Record<string, number>;
  day: number;
  board: string[];
  completed: number;
  deliveries?: Record<string, number>;
  earned: number;
  losses: number;
  report: { id: string; outcome: 'paid' | 'returned' | 'cancelled' | 'lost'; fee: number; late: boolean; crew?: CrewQuote } | null;
}

const handoverMinutes = 10;

/** 委托只保存本批货物，原版 blackmoney、黑箱与警方记录继续各自结算。 */
export default class Jobs {
  public static readonly defaults: JobsState = { active: null, offer: '', site: 'pub', cooldowns: {}, day: -1, board: [], completed: 0, earned: 0, losses: 0, report: null };
  public readonly terms = terms;

  public constructor(private readonly street: StreetLife) {}

  public get state(): JobsState {
    return V.StreetLife.jobs;
  }

  public get contract(): Contract | undefined {
    const id = this.state.active?.id;
    return terms.jobs.find(item => item.id === id) ?? terms.contacts.find(item => item.id === id);
  }

  public get place(): Site | null {
    const title = this.street.core.passage.title;
    if (['Deadwood Reblooms Street Jobs', 'Deadwood Reblooms Street Job Offer', 'Deadwood Reblooms Street Bailey Job'].includes(title)) return 'pub';
    if (title === 'Deadwood Reblooms Street Heist Contacts') return 'smuggler';
    if (title === 'Deadwood Reblooms Street Cargo') return this.state.site;
    return (Object.keys(terms.sites) as Site[]).find(site => terms.sites[site].passage === title) ?? null;
  }

  public get point(): string | null {
    return this.place ? terms.sites[this.place].point : (this.street.core.get('Transport')?.point ?? null);
  }

  public get available(): boolean {
    return (
      this.street.core.get('StreetLife') === this.street &&
      this.street.available &&
      !this.street.stories.busy &&
      !this.street.heist.busy &&
      !this.street.bounties.busy &&
      !window.pcAreArmsBound('both')
    );
  }

  public get offers(): Contract[] {
    if (this.state.active) return [];
    const race = terms.jobs.find(item => item.requires === 'race');
    const board = race ? [race.id, ...this.state.board] : this.state.board;
    const candidates = [...new Set(board)]
      .map(id => terms.jobs.find(item => item.id === id))
      .filter(item => item !== undefined)
      .filter(
        item =>
          (this.state.cooldowns[item.id] ?? -1) <= Math.floor(Time.days) &&
          this.street.reputation >= item.required_reputation &&
          (item.requires !== 'casino' || (!!this.street.core.get('LifeSimulation') && V.id > 0)) &&
          (item.requires !== 'finance' || !!this.street.core.get('Finance')) &&
          (item.requires !== 'underground' || V.smuggler_pub_known === 1) &&
          (item.requires !== 'race' || this.raceWork) &&
          (item.target !== 'cafe' || this.cafeOpen) &&
          item.requires !== 'bailey'
      );
    // 车队的订货占一个合法委托名额，其余沿用当天的看板顺序。
    return [...candidates.filter(item => !item.illegal).slice(0, 3), ...candidates.filter(item => item.illegal).slice(0, 1)];
  }

  private get raceWork(): boolean {
    const transport = this.street.core.get('Transport');
    return !!transport?.state.school.motor_vehicle.licensed && this.street.races.state.completed > 0 && !Weather.isSnow;
  }

  public get suspended(): boolean {
    return this.contract?.requires === 'race' && !this.street.core.get('Transport');
  }

  /** 原班雇员介绍的普通订单独立展示，不改变日常看板的三合法一非法。 */
  public get businessOffers() {
    if (this.state.active) return [];
    return terms.contacts.flatMap(contract => {
      const npc = this.street.heist.businessCrew.find(npc => npc.heist.role === contract.role && npc.heist.business_day !== Math.floor(Time.days));
      if (!npc) return [];
      const gross = Math.floor(contract.fee * (1 + (Math.clamp(npc.skills[contract.role === 'scout' ? 'security' : 'athletics'], 0, 1000) / 1000) * terms.business.maximum_skill_bonus));
      const fee = Math.floor((gross * terms.business.crew_share) / 100);
      return [{ ...contract, crew: { key: npc.per, name: npc.name, role: contract.role, gross, share: terms.business.crew_share, fee } }];
    });
  }

  /** 翻修结束后仍需完成原版开业剧情，普通夜间打烊不影响接单。 */
  public get cafeOpen(): boolean {
    return V.chef_state !== 8 && !(V.chef_state === 7 && V.chef_rework <= 30);
  }

  public get receiving(): boolean {
    return this.receivesAfter(0);
  }

  private receivesAfter(minutes: number): boolean {
    const date = minutes ? new DateTime(Time.date.timeStamp + minutes * 60) : Time.date;
    switch (this.place) {
      case 'farmroad':
        return !Weather.isSnow && this.street.races.openAt(date.hour);
      case 'casino':
        return !!this.street.core.get('LifeSimulation')?.casino.openAt(date.hour) && V.id > 0;
      case 'cafe':
        return Time.openingHours(minutes) && this.cafeOpen;
      case 'docks':
      case 'townhall':
        return date.dayState !== 'night';
      case 'tailor':
        return date.dayState !== 'night' && date.hour !== 21;
      case 'library':
        return Time.isSchoolDay(date) && date.hour >= 7 && date.hour < 17;
      case 'finance':
        return date.weekDay >= 2 && date.weekDay <= 6 && date.hour >= 9 && date.hour < 17;
      default:
        return true;
    }
  }

  public get expired(): boolean {
    return this.expiredAt(Time.date.timeStamp);
  }

  private get needsCar(): boolean {
    return this.contract?.requires === 'race' && this.state.active?.vehicle == null;
  }

  public get handoverBlock(): 'closed' | 'expired' | 'vehicle' | null {
    if (this.expiredAt(this.handoverEnd)) return 'expired';
    if (!this.receivesAfter(handoverMinutes)) return 'closed';
    return this.needsCar ? 'vehicle' : null;
  }

  public get handoverFee(): number {
    const job = this.state.active;
    const contract = this.contract;
    if (!job || !contract) return 0;
    return this.quote(job, contract, this.handoverEnd > job.due).fee;
  }

  private get handoverEnd(): number {
    return Time.date.timeStamp + handoverMinutes * 60;
  }

  private expiredAt(time: number): boolean {
    const job = this.state.active;
    const contract = this.contract;
    return !!job && !!contract && time > job.due + contract.grace_hours * 3600;
  }

  private quote(job: Job, contract: Contract, late: boolean): { fee: number; commission: number } {
    const gross = Math.round((job.crew?.gross ?? contract.fee) * (late ? terms.late_ratio : 1) * (['shortage', 'price'].includes(job.issue) ? terms.dispute_ratio : 1));
    const commission = job.crew ? Math.floor((gross * job.crew.share) / 100) : 0;
    return { fee: gross - commission, commission };
  }

  public get vehicle() {
    const transport: TransportState | undefined = V.Transport;
    return transport?.vehicles.find(item => item.id === this.state.active?.vehicle);
  }

  public get lost(): boolean {
    return this.state.active?.vehicle != null && (!this.vehicle || !!this.vehicle.stolen);
  }

  public get cargoHere(): boolean {
    const job = this.state.active;
    return !!job && (job.vehicle === null || (!!this.vehicle && !this.vehicle.stolen && this.vehicle.garage === null && this.vehicle.point === this.point));
  }

  public get canUnload(): boolean {
    const job = this.state.active;
    return !!job && job.vehicle !== null && this.cargoHere && (job.stage === 'return' || (job.stage === 'carrying' && (this.contract?.requires !== 'race' || this.place === this.contract.source)));
  }

  public get vehicles() {
    const transport = this.street.core.get('Transport');
    const contract = this.contract;
    if (!transport || !contract) return [];
    if (contract.requires === 'race' && (this.place !== contract.source || !transport.state.school.motor_vehicle.licensed)) return [];
    const freight = this.street.core.get('Countryside')?.orchard.freight.cargo;
    return transport.state.vehicles.filter(item => {
      const model = transport.catalog.models.find(model => model.id === item.model);
      return (
        freight?.vehicle !== item.id &&
        item.point === this.point &&
        item.garage === null &&
        !item.stolen &&
        item.condition > 0 &&
        (model?.cargo ?? 0) >= contract.cargo &&
        (contract.requires !== 'race' || model?.kind === 'motor_vehicle') &&
        transport.taxi.state.shift?.vehicle !== item.id
      );
    });
  }

  /** 页面仅展示，接货、交货、归还和付款都在点击时验证当前批次及地点。 */
  public act(action: JobAction, value?: string | number): boolean {
    if (!this.available) return false;
    const state = this.state;
    const title = this.street.core.passage.title;
    if (action === 'accept') return this.accept(state, title, value);

    const job = state.active;
    const contract = this.contract;
    if (!job || !contract) return false;

    switch (action) {
      case 'check':
      case 'wait':
      case 'avoid':
      case 'negotiate':
        return this.handleIssue(action, title, job, contract);
      case 'collect':
        return this.collect(title, job, contract);
      case 'load':
      case 'unload':
        return this.moveCargo(job, action, value);
      case 'deliver':
        return this.deliver(state, title, job, contract);
      case 'return':
        if (title !== 'Deadwood Reblooms Street Cargo' || job.stage !== 'carrying' || !this.cargoHere) return false;
        job.stage = 'return';
        return true;
      default:
        return this.close(action, state, title, job, contract);
    }
  }

  private accept(state: JobsState, title: string, value?: string | number): boolean {
    const business = title === 'Deadwood Reblooms Street Heist Contacts';
    const businessOffer = business ? this.businessOffers.find(item => item.id === value) : undefined;
    const offer = business
      ? businessOffer
      : (this.offers.find(item => item.id === value) ?? (value === 'bailey_cargo' ? this.street.bailey.offer : value === 'bailey_delivery' ? this.street.bailey.delivery : undefined));
    if (
      !['Deadwood Reblooms Street Job Offer', 'Deadwood Reblooms Street Bailey Job', 'Deadwood Reblooms Street Heist Contacts', 'Deadwood Reblooms Street Bailey Delivery'].includes(title) ||
      !offer ||
      state.offer !== value
    )
      return false;
    if (offer.id === 'bailey_delivery') {
      if (title !== 'Deadwood Reblooms Street Bailey Delivery') return false;
      const end = Time.date.timeStamp + 5 * 60;
      this.street.core.SugarCube.Wikifier.wikifyEval('<<pass 5>>');
      if (this.state !== state || this.street.core.passage.title !== title || !this.available || this.street.bailey.delivery !== offer || Time.date.timeStamp < end) return false;
      this.street.bailey.state.invitation = 'accepted';
    }
    if (business && (!this.street.heist.atMeeting || !this.street.heist.meetingAvailable)) return false;
    // 货物问题只在接单时抽取一次，种类与概率留在目录中维护。
    const issue = offer.issues[Random.current.roll(offer.issues.length - 1)] as Job['issue'];
    state.active = { id: offer.id, stage: 'pickup', due: Time.date.timeStamp + offer.deadline_hours * 3600, vehicle: null, searches: 0, issue, handled: '', fee: offer.fee, late: false };
    if (businessOffer) {
      state.active.crew = { ...businessOffer.crew };
      state.active.fee = businessOffer.crew.gross - businessOffer.crew.fee;
      V.per_npc[businessOffer.crew.key].heist.business_day = Math.floor(Time.days);
    } else state.cooldowns[offer.id] = Math.floor(Time.days) + terms.cooldown_days;
    state.report = null;
    return true;
  }

  private handleIssue(action: IssueAction, title: string, job: Job, contract: Contract): boolean {
    // 现场问题只在当前地点处理一次，展示页面与日志不会推进事件。
    if (title !== 'Deadwood Reblooms Street Cargo' || this.expired || !this.cargoHere || job.handled || !this.receiving) return false;
    const pickup = job.stage === 'pickup' && this.place === contract.source;
    const delivery = job.stage === 'carrying' && this.place === contract.target;
    if (action === 'check') {
      if (!pickup || !['shortage', 'label'].includes(job.issue)) return false;
      job.handled = 'checked';
    } else if (action === 'wait') {
      if (job.issue === 'hassle') {
        if (!delivery) return false;
        job.handled = 'helped';
      } else {
        if (job.issue !== 'queue' || !(job.id === 'recovery' ? pickup : delivery)) return false;
        job.handled = 'waited';
      }
    } else if (action === 'avoid') {
      if (!delivery || job.issue !== 'hassle' || window.currentSkillValue('skulduggery') < 400) return false;
      job.handled = 'avoided';
    } else {
      if (!delivery || job.issue !== 'price' || window.currentSkillValue('english') < 400) return false;
      job.handled = 'negotiated';
    }
    job.issue = 'none';
    return true;
  }

  private collect(title: string, job: Job, contract: Contract): boolean {
    if (
      title !== 'Deadwood Reblooms Street Cargo' ||
      this.place !== contract.source ||
      job.stage !== 'pickup' ||
      this.suspended ||
      this.expired ||
      !this.receiving ||
      (contract.target === 'cafe' && !this.cafeOpen) ||
      ['label', 'seized'].includes(job.issue) ||
      (job.id === 'recovery' && job.issue === 'queue')
    )
      return false;
    if (
      contract.id === 'recovery' &&
      ++job.searches === 1 &&
      this.street.core.get('DeadwoodReblooms')!.rng >
        Math.clamp(terms.search_chance_base + window.currentSkillValue('skulduggery') / terms.search_skill_divisor, terms.search_chance_base, terms.search_chance_max)
    )
      return true;
    job.stage = 'carrying';
    return true;
  }

  private moveCargo(job: Job, action: 'load' | 'unload', value?: string | number): boolean {
    if (!['carrying', 'return'].includes(job.stage) || this.lost) return false;
    if (action === 'load') {
      if (job.vehicle !== null || !this.vehicles.some(item => item.id === value)) return false;
      job.vehicle = Number(value);
    } else {
      if (!this.canUnload) return false;
      job.vehicle = null;
    }
    return true;
  }

  private canDeliver(title: string, job: Job, contract: Contract): boolean {
    return (
      title === 'Deadwood Reblooms Street Cargo' &&
      this.place === contract.target &&
      job.stage === 'carrying' &&
      this.cargoHere &&
      !this.suspended &&
      !this.needsCar &&
      !this.expired &&
      !['queue', 'label', 'seized', 'hassle'].includes(job.issue) &&
      this.receiving
    );
  }

  private deliver(state: JobsState, title: string, job: Job, contract: Contract): boolean {
    if (!this.canDeliver(title, job, contract) || this.handoverBlock) return false;
    const end = this.handoverEnd;
    this.street.core.SugarCube.Wikifier.wikifyEval(`<<pass ${handoverMinutes}>>`);
    // 完成交接后才结算，同一批货物在中断、超时或柜台关闭后仍由玩家保管。
    if (this.state.active !== job || this.contract !== contract || this.street.core.passage.title !== title || !this.available || !this.canDeliver(title, job, contract) || Time.date.timeStamp < end)
      return false;
    job.late = Time.date.timeStamp > job.due;
    const quote = this.quote(job, contract, job.late);
    job.fee = quote.fee;
    if (job.crew) job.crew.fee = quote.commission;
    job.stage = 'settlement';
    job.vehicle = null;
    if (!contract.illegal && !job.late && job.issue === 'none') {
      const deliveries = (state.deliveries ??= {});
      deliveries[contract.target] = (deliveries[contract.target] ?? 0) + 1;
    }
    if (job.issue === 'recognised') this.street.core.SugarCube.Wikifier.wikifyEval(`<<crimeUp ${terms.witness_crime} 'thievery'>>`);
    return true;
  }

  private close(action: 'cancel' | 'pay', state: JobsState, title: string, job: Job, contract: Contract): boolean {
    const bailey = job.id === 'bailey_delivery';
    if (bailey && title === 'Deadwood Reblooms Street Bailey Delivery') {
      if (!this.street.bailey.atDesk || this.street.bailey.state.invitation !== 'accepted' || (action === 'pay' ? job.stage !== 'settlement' : job.stage !== 'pickup' && !this.lost)) return false;
      const end = Time.date.timeStamp + 5 * 60;
      this.street.core.SugarCube.Wikifier.wikifyEval('<<pass 5>>');
      if (this.state.active !== job || this.street.core.passage.title !== title || !this.available || !this.street.bailey.atDesk || Time.date.timeStamp < end) return false;
    } else if (!['Deadwood Reblooms Street Jobs', 'Deadwood Reblooms Street Cargo'].includes(title)) return false;
    const closed = action === 'pay' ? this.pay(state, title, job, contract, bailey) : this.cancel(state, title, job, contract, bailey);
    if (!closed) return false;
    if (bailey) this.street.bailey.state.invitation = action === 'pay' ? 'paid' : 'failed';
    if (job.id === 'bailey_cargo') {
      const bailey = this.street.bailey.state;
      bailey.finished = true;
      if (action !== 'pay' && bailey.resolution !== 'failed') bailey.resolution = 'withdrawn';
    }
    return true;
  }

  private pay(state: JobsState, title: string, job: Job, contract: Contract, bailey: boolean): boolean {
    if (job.stage !== 'settlement' || (bailey ? title !== 'Deadwood Reblooms Street Bailey Delivery' : this.place !== 'pub')) return false;
    state.report = { id: job.id, outcome: 'paid', fee: job.fee, late: job.late, ...(job.crew ? { crew: { ...job.crew } } : {}) };
    state.active = null;
    state.completed++;
    state.earned += job.fee;
    this.street.reputation += job.late ? 1 : contract.reputation;
    this.street.core.SugarCube.Wikifier.wikifyEval(`<<money ${job.fee} '${bailey ? 'town' : 'pub'}'>>`);
    // 合法委托也建立业务关系，原版宏保留 Landry 的 −100～100 上限。
    if (!bailey) this.street.core.SugarCube.Wikifier.wikifyEval(`<<npcincr Landry love ${job.late ? 0 : contract.illegal ? 2 : 1}>>`);
    const quote = job.crew;
    const colleague = quote && V.per_npc[quote.key];
    if (quote && colleague?.heist) {
      colleague.heist.businessEarned = (colleague.heist.businessEarned ?? 0) + quote.fee;
      colleague.heist.businessCompleted = (colleague.heist.businessCompleted ?? 0) + 1;
    }
    if (quote && this.street.heist.businessCrew.some(npc => npc.per === quote.key && npc.heist.role === quote.role)) {
      const skill = quote.role === 'scout' ? 'security' : 'athletics';
      colleague.skills[skill] = Math.min(1000, colleague.skills[skill] + Math.round((terms.business.skill_gain * (colleague.heist.growth?.[quote.role] ?? 100)) / 100));
    }
    return true;
  }

  private cancel(state: JobsState, title: string, job: Job, contract: Contract, bailey: boolean): boolean {
    const lost = this.lost;
    const beforePickup = job.stage === 'pickup';
    const settleAtOffice = beforePickup || lost || this.suspended;
    const returnSite = settleAtOffice ? 'pub' : contract.return_to;
    const canCloseHere = bailey && settleAtOffice ? title === 'Deadwood Reblooms Street Bailey Delivery' : this.place === returnSite;
    if (!canCloseHere || (job.stage === 'return' && !lost && !this.receiving)) return false;
    if (job.stage === 'settlement' || (!settleAtOffice && (job.stage !== 'return' || !this.cargoHere))) return false;
    const outcome = lost ? 'lost' : settleAtOffice ? 'cancelled' : 'returned';
    state.report = { id: job.id, outcome, fee: 0, late: false };
    state.active = null;
    if (outcome === 'lost') {
      state.losses++;
      this.street.reputation -= contract.reputation;
      if (!bailey) this.street.core.SugarCube.Wikifier.wikifyEval('<<npcincr Landry love -3>>');
    }
    return true;
  }
}
