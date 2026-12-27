import Debug from '../DeadwoodReblooms/Debug';
import RobinAsylum, { type RobinAsylumState } from './Robin/Asylum';
import RobinBalloon from './Robin/Balloon';
import RobinFlowers from './Robin/Flowers';
import RobinFishing from './Robin/Fishing';
import RobinMarket from './Robin/Market';
import RobinNight from './Robin/Night';
import RobinRent from './Robin/Rent';
import Schedule from './Robin/Schedule';
import RobinShop from './Robin/Shop';
import RobinTemple from './Robin/Temple';
import RobinTutoring from './Robin/Tutoring';
import type { PartnershipState } from '../Finance/Partnership';
import type { RobinTempleState } from './Robin/Temple';

/** 气球摊位的走向，resolved 表示该支线已经收束。 */
export type BalloonRoute = 'none' | 'cooperate' | 'compete' | 'resolved';
/** 医生游戏的进度。0 未入门，1 已玩过，2 会由罗宾主动提出。 */
export type DoctorStage = 0 | 1 | 2;
/** 罗宾店铺的开办阶段。 */
export type ShopStage = 'none' | 'planning' | 'applied' | 'site' | 'inspected' | 'permitted';

export interface RobinState {
  temple: RobinTempleState;
  schedule: {
    work: 'cafe' | 'tutor' | 'off' | '';
    work_day: number;
  };
  helped: Stand[];
  lemonade: number;
  chocolate: number;
  tutor: boolean;
  shop: boolean;
  investment: PartnershipState;
  shop_stage: ShopStage;
  shop_application_day: number;
  shop_inspection_day: number;
  shop_bank_supported: boolean;
  loan: number;
  shop_stock: number;
  shop_receipt: { assistant: string; price: number } | null;
  shop_staff: number;
  shop_applicant: 'adult' | 'orphan';
  shop_roster: string[];
  shop_flowers: boolean;
  flower_stock: Record<string, number>;
  shop_popcorn: boolean;
  shop_balloons: boolean;
  balloon: BalloonRoute;
  balloon_wins: number;
  balloon_day: number;
  reserve: number;
  anonymous_gift?: number;
  anonymous_gift_day?: number;
  care_fund: number;
  weekly_income: number;
  fish_cooked: boolean;
  fish_grill: boolean;
  fish_sold_day: number;
  fish_sold_today: number;
  fish_earnings_today: number;
  fish_selection: string;
  flower_selection: string;
  fish_amount: number;
  fish_return: 'stall' | 'shop';
  fish_date_day: number;
  fish_date_active: boolean;
  fish_date_catch_start: number;
  week: number;
  self_rent: boolean;
  both_rent: boolean;
  rebellion: boolean;
  victories: number;
  allies: boolean;
  solidarity: boolean;
  bailey_defeated: boolean;
  meteor_day: number;
  intimacy_site: 'shop' | 'lemonade' | 'chocolate' | 'meteor' | 'swim' | 'fishing' | null;
  meteor_return: string;
  swim_day: number;
  tutor_day: number;
  tutor_lessons: number;
  tutor_week: number[];
  tutor_subject: number;
  shop_day: number;
  stall_taste_day: number;
  shop_taste_day: number;
  shop_purchase_turn: number;
  sale_event_day: number;
  school_drinks_day: number;
  school_wake_day: number;
  doctor: {
    stage: DoctorStage;
    day: number;
    count: number;
    active: boolean;
  };
  night_day: number;
  night_outcome_day: number;
  asylum: RobinAsylumState;
}

type Stand = 'lemonade' | 'chocolate';

class Robin {
  public readonly rent: RobinRent;
  public readonly flowers: RobinFlowers;
  public readonly fishing: RobinFishing;
  public readonly shop: RobinShop;
  public readonly tutoring: RobinTutoring;
  public readonly balloon: RobinBalloon;
  public readonly market: RobinMarket;
  public readonly night: RobinNight;
  public readonly asylum: RobinAsylum;
  public readonly temple: RobinTemple;
  public readonly schedule = new Schedule(this);

  public constructor(
    readonly core: typeof maplebirch,
    private readonly equipment: { love: number; cost: number }[],
    private readonly profit: number
  ) {
    this.rent = new RobinRent(this);
    this.flowers = new RobinFlowers(this);
    this.fishing = new RobinFishing(this);
    this.shop = new RobinShop(this);
    this.tutoring = new RobinTutoring(this);
    this.balloon = new RobinBalloon(this);
    this.market = new RobinMarket(this);
    this.night = new RobinNight(this);
    this.asylum = new RobinAsylum();
    this.temple = new RobinTemple(core, this);
  }

  /** 罗宾自己持有的现金加上本模组的储备金，单位英镑。 */
  public get funds(): number {
    return V.robin.money.savings + V.Romance.robin.reserve;
  }

  /** 罗宾个人的周收入，不把店内留存资金当作可付房租的钱。 */
  public get personalIncome(): number {
    const state = V.Romance.robin;
    if (state.asylum.status === 'admitted') return 0;
    const stall = state.shop || !this.sheltered || C.npc.Robin.trauma >= 80 ? 0 : Time.season === 'winter' ? state.chocolate : state.lemonade;
    const grace = Number(state.temple.grace);
    const allowance = this.temple.member && Number.isFinite(grace) ? Math.clamp(grace, 0, 100) * 10 : 0;
    return (V.robin.stayedUp ? 250 : 300) + (V.robin.money.balloonStandBonus || 0) + stall * this.profit + this.tutoring.income + allowance + this.balloon.income;
  }

  public get estimate() {
    const { shop, investment, asylum } = V.Romance.robin;
    const income = this.personalIncome;
    if (!shop || asylum.status === 'admitted') return { income, profit: 0 };
    const profit = this.shop.profit();
    const fund = this.shop.partnership;
    const share = investment.agreed && Time.date.dayDifference(fund.next) <= 7 ? fund.dividend(profit * 100) / 100 : 0;
    return { income: income + share, profit };
  }

  /** 罗宾是否可正常互动。门面与子系统共用。 */
  public get available(): boolean {
    return C.npc.Robin?.init === 1 && V.robin.punishment.current === 'none' && V.robin.hurt.daysLeft === 0 && V.Romance.robin.asylum.status !== 'admitted';
  }

  public get canSwim(): boolean {
    return (
      this.available &&
      V.Romance.robin.swim_day !== Time.days &&
      V.balloonStand?.robin?.status !== 'closed' &&
      !this.market.interrupted &&
      Time.hour >= 9 &&
      Time.hour <= 16 &&
      C.npc.Robin.love >= 20 &&
      C.npc.Robin.trauma < 80 &&
      Weather.precipitation !== 'rain' &&
      maplebirch.npc.Schedule.get('Robin').location === 'beach'
    );
  }

  /** 营业中的冒险互动按性欲和主动程度判断，普通约会不使用这个门槛。 */
  public get canTease(): boolean {
    return this.available && isLoveInterest('Robin') && C.npc.Robin.trauma < 50 && C.npc.Robin.lust >= 60 && C.npc.Robin.dom >= 70;
  }

  private get season(): Stand {
    return Time.season === 'winter' ? 'chocolate' : 'lemonade';
  }

  public get sheltered(): boolean {
    return V.Romance.robin[this.season] > 0 && (this.season === 'chocolate' || V.balloonStand.robin.status !== 'closed');
  }

  public help(stand: Stand): void {
    if (this.available && !V.replayScene && !V.statFreeze && !this.market.interrupted && V.Romance.robin[stand] < 2 && !V.Romance.robin.helped.includes(stand)) V.Romance.robin.helped.push(stand);
  }

  public get together(): boolean {
    if (!this.available || V.robin.hurt.daysLeft || C.npc.Robin.trauma >= 80) return false;
    const location = this.core.npc.Schedule.get('Robin').location;
    if (location === 'orphanage') return V.location === 'home';
    return location === 'deadwood_reblooms_home' && maplebirch.get('Finance')?.realEstate.currentCompanion?.id === 'Robin';
  }

  public plan(stand: Stand): number {
    const level = V.Romance.robin[stand];
    if (!this.together || level >= 2 || C.npc.Robin.love < this.equipment[level].love || (stand === 'lemonade' && V.balloonStand.robin.status === 'closed')) return 0;
    if (V.Romance.robin.helped.includes(stand)) return this.equipment[level].cost;
    if (level || stand !== this.season || !Time.isWeekEnd() || Weather.precipitation !== 'rain' || Time.hour < 9 || Time.hour * 60 + Time.minute >= 990) return 0;
    return Memories.Robin.has(stand === 'chocolate' ? 'firstHotChocolateStandVisit' : 'firstLemonadeStandVisit') ? this.equipment[0].cost : 0;
  }

  public get spare(): number {
    // 原版恰好扣到零也算拖欠。自己交租时额外留一镑。
    const protectedRent = V.robin.rent.pcPaysForRobin || this.core.get('Finance')!.orphanage.robinFree ? 0 : 401;
    return Math.max(0, this.funds - protectedRent);
  }

  public upgrade(stand: Stand, loan: boolean): boolean {
    const cost = this.plan(stand);
    if (!cost || loan !== this.spare < cost || (loan && V.money < cost * 100)) return false;
    if (loan) V.Romance.robin.loan += cost;
    else this.spend(cost);
    V.Romance.robin[stand]++;
    V.Romance.robin.helped = V.Romance.robin.helped.filter(item => item !== stand);
    return true;
  }

  public repay(): number {
    const amount = V.Romance.robin.loan;
    if (!amount || !this.together || this.spare < amount) return 0;
    this.spend(amount);
    V.Romance.robin.loan = 0;
    return amount;
  }

  public get canLeaveMoney(): boolean {
    return (
      this.available &&
      V.money >= 2000 &&
      !pcAreArmsBound('both') &&
      (Debug.testing('Robin') || !maplebirch.get('Finance')?.realEstate.residents.address('Robin')) &&
      ['school', 'sleep', 'beach', 'park', 'englishPlay', 'halloween'].includes(maplebirch.npc.Schedule.get('Robin').location) &&
      V.robin.money.savings <= 3980
    );
  }

  public get serving(): boolean {
    return this.available && !this.market.interrupted;
  }

  public affords(amount: number, protectNextRent = true): boolean {
    return amount >= 0 && (protectNextRent ? this.spare : this.funds) >= amount;
  }

  /** 先用储备金，再用罗宾身上的钱。 */
  public spend(amount: number, protectNextRent = true): boolean {
    if (!this.affords(amount, protectNextRent)) return false;
    const reserveSpent = Math.min(V.Romance.robin.reserve, amount);
    V.Romance.robin.reserve -= reserveSpent;
    V.robin.money.savings -= amount - reserveSpent;
    return true;
  }

  /** 把 PC 垫付的钱还给玩家，清空 loan。 */
  public repayPcLoan(): boolean {
    const amount = V.Romance.robin.loan;
    if (!this.shop.present || V.replayScene || V.statFreeze || amount <= 0 || !this.spend(amount)) return false;
    V.money += amount * 100;
    V.Romance.robin.loan = 0;
    return true;
  }

  private get week(): number {
    return Math.floor((Time.startDate.dayDifference(Time.date) + Time.startDate.weekDay - 1) / 7);
  }

  private sync(): void {
    if (C.npc.Robin?.init !== 1 || V.replayScene || V.statFreeze || V.frozenValues) return;
    const state = V.Romance.robin;
    if (state.week < 0) state.week = this.week;

    this.asylum.sync();
    this.tutoring.advance(Time.hour >= 19 ? Time.date : Time.yesterday);
  }

  public settle(): void {
    if (C.npc.Robin.init !== 1 || V.replayScene || V.statFreeze || V.frozenValues) return;
    const state = V.Romance.robin;
    const week = this.week;
    this.sync();
    if (state.week >= week) return;
    const income = this.personalIncome;
    state.tutor_week.length = 0;
    if (state.asylum.status === 'admitted') {
      state.week = week;
      return;
    }
    const extra = Math.max(0, income - (V.robin.stayedUp ? 250 : 300) - V.robin.money.balloonStandBonus);
    state.weekly_income = income + (state.shop ? this.shop.settle(week) : 0);
    state.week = week;
    const saved = Math.min(extra, Math.max(0, 4000 - V.robin.money.savings));
    V.robin.money.savings += saved;
    state.reserve += extra - saved;
    if (state.solidarity && this.spend(10)) state.care_fund += 10;
  }

  public preInit(): void {
    this.core.npc.Schedule.get('Robin')
      .bind()
      .when(
        ({ original }) => !!original,
        ({ original }) => this.schedule.location(original!.location)
      );
    this.core.on(
      ':passagestart',
      passage => {
        this.sync();
        const temple = V.Romance.robin?.temple;
        if (!temple) return;
        if (temple.vigil_attending && !passage.title.startsWith('Temple Vigil')) {
          temple.vigil_attending = false;
          temple.vigil_with_robin = false;
        }
        if (temple.visit_override && !this.temple.member && passage.title !== 'Temple Jordan' && !passage.title.startsWith('Deadwood Reblooms Robin Temple ')) this.temple.visit(0);
        if (passage.title === "Robin's Lemonade Help") this.help('lemonade');
        if (passage.title === 'Robin Chocolate Help') this.help('chocolate');
      },
      'Robin Expansion'
    );
    this.core.dynamic.Time.add('onDay', ':deadwood-reblooms-robin-asylum-daily', {
      action: () => {
        this.sync();
        // 恋人能够正常互动时，按当前关系阶段给予每日陪伴收益。
        if (this.available && isLoveInterest('Robin') && V.Romance.robin.self_rent) window.statChange.stress(V.Romance.robin.both_rent || V.Romance.robin.bailey_defeated ? -250 : -100, 1);
      },
      exact: true
    });
    // 天气在同一段耗时中改变时，刷新原版已查过的摊位地点，不另存一套出摊状态。
    this.core.on(
      ':onWeather',
      () => {
        if (Time.isWeekEnd() && Time.hour >= 9 && Time.hour <= 16 && ['beach', 'park', 'orphanage', 'deadwood_reblooms_home'].includes(T.robin_location))
          T.robin_location = this.core.npc.Schedule.get('Robin').location;
      },
      'Robin Expansion'
    );
    this.temple.preInit();
  }
}

export default Robin;
