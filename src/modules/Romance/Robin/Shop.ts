import Shared from './Shared';
import Partnership from './Partnership';

/** 两个正式职位由外来店员与孤儿院同伴共用。 */
const MAX_SHOP_STAFF = 2;

export default class RobinShop extends Shared {
  public readonly partnership = new Partnership(this.core, this.facade);

  /** 开店后的经营支出只动用店内资金，罗宾个人的钱另行垫入。 */
  public override canSpend(amount: number, protectNextRent = true): boolean {
    return this.state.shop && this.partnership.state.agreed
      ? Number.isFinite(amount) && amount >= 0 && this.partnership.state.treasury >= Math.round(amount * 100)
      : super.canSpend(amount, protectNextRent);
  }

  public override spend(amount: number, protectNextRent = true): boolean {
    return this.state.shop && this.partnership.state.agreed ? this.partnership.spend(Math.round(amount * 100)) : super.spend(amount, protectNextRent);
  }

  public canPaySetup(pounds: number): boolean {
    const remaining = Math.max(0, pounds - this.partnership.state.restricted / 100);
    return remaining === 0 || super.canSpend(remaining);
  }

  private paySetup(pounds: number): boolean {
    const restricted = Math.min(Math.round(pounds * 100), this.partnership.state.restricted);
    if (!this.canPaySetup(pounds) || (restricted > 0 && !this.partnership.spend(restricted, true))) return false;
    return restricted === Math.round(pounds * 100) || super.spend(pounds - restricted / 100);
  }

  public fundFromRobin(pounds: number): boolean {
    const amount = Math.round(pounds * 100);
    if (
      !this.robinAvailable ||
      !this.atLedger ||
      !this.state.shop ||
      V.statFreeze ||
      V.replayScene ||
      V.frozenValues ||
      V.combat ||
      V.nextPassage ||
      V.nextPassageCheck ||
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      ![this.partnership.state.treasury + amount, this.partnership.state.loans.partner + amount].every(Number.isSafeInteger) ||
      !super.canSpend(amount / 100)
    )
      return false;
    // 这是个人垫款，不能再次经过店铺 spend 的营业账分支。
    const reserve = Math.min(this.state.reserve, amount / 100);
    this.state.reserve -= reserve;
    V.robinmoney -= amount / 100 - reserve;
    this.partnership.state.treasury += amount;
    this.partnership.state.loans.partner += amount;
    return true;
  }

  /** 与周结算共用一笔净营业收入，不含家教、津贴和罗宾的个人收入。 */
  public get weeklyProfit(): number {
    return this.state.shop
      ? 1500 +
          (this.state.lemonade + this.state.chocolate) * 1200 +
          this.staffSales -
          this.staffWages +
          this.facade.flowers.salesEstimate +
          (this.core.get('Countryside')?.orchard.freshSupplySales ?? 0) +
          (this.core.get('Countryside')?.orchard.winery.shopSalesEstimate ?? 0) +
          (this.state.shop_popcorn ? 150 : 0) +
          (this.state.shop_balloons ? 75 : 0)
      : 0;
  }

  /** 借还款需要当面商量，账本仍可在罗宾不在店时查看。 */
  public get atLedger(): boolean {
    const location = window.getRobinLocation();
    return this.robinAvailable && ((V.location === 'home' && location === 'orphanage') || (V.location === 'deadwood_robin_shop' && location === 'shop'));
  }

  /** 当面约好当天办手续，原版小时覆盖保留到该处营业结束。不挤掉学校和已有约定。 */
  public get canArrangeMeeting(): boolean {
    const outing = this.finance?.realEstate.outings;
    const ride = this.core.get('Transport')?.state.commute;
    const stage = this.state.shop_stage;
    return (
      this.robinAvailable &&
      this.meetingDayReady &&
      (stage !== 'site' || Time.hour < 15) &&
      (this.meetingVenue !== 'townhall' || Time.hour * 60 + Time.minute + (stage === 'planning' ? 40 : 20) < 17 * 60) &&
      window.getRobinLocation() === 'orphanage' &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.combat &&
      !V.possessed &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.eventforced &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      Time.hour >= 7 &&
      Time.hour < 17 &&
      !Time.schoolDay &&
      !V.robinlocationoverride?.during?.some((hour: number) => hour >= Time.hour) &&
      !(outing?.live && outing.plan?.name === 'Robin') &&
      !(ride?.boarded && !ride.arrived && ride.npc === 'Robin') &&
      !(V.englishPlay === 'ongoing' && V.englishPlayDays === 0) &&
      !(V.halloween === 1 && Time.monthDay === 31) &&
      !(this.core.get('RobinTemple') && ['member', 'approved', 'promised'].includes(V.RobinTemple?.stage) && (Time.weekDay === 1 || (!Time.isWeekEnd() && Time.hour < 16)))
    );
  }

  public get meetingDayReady(): boolean {
    const stage = this.state.shop_stage;
    return !this.state.shop && stage !== 'none' && (stage !== 'site' || Time.days > this.state.shop_application_day) && (stage !== 'inspected' || Time.days > this.state.shop_inspection_day);
  }

  public get meetingVenue(): 'townhall' | 'shop' {
    return ['planning', 'inspected'].includes(this.state.shop_stage) ? 'townhall' : 'shop';
  }

  /** 只接受双方明确约好的原版地点覆盖，来到街道本身不会把罗宾带来。 */
  public get meeting(): boolean {
    const venue = this.meetingVenue;
    return (
      this.robinAvailable &&
      this.meetingDayReady &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.combat &&
      !V.possessed &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.eventforced &&
      V.robinlocationoverride?.location === venue &&
      V.robinlocationoverride.during.includes(Time.hour) &&
      window.getRobinLocation() === venue
    );
  }

  public get canGoAlone(): boolean {
    return this.canArrangeMeeting && Time.hour >= 9 && Time.hour * 60 + Time.minute + 60 < (this.state.shop_stage === 'applied' ? 18 : 17) * 60;
  }

  /** 正式店铺可刷卡，金融模块未启用时保留原本的现金购买。 */
  public canCustomerPay(pennies: number): boolean {
    if (!Number.isSafeInteger(pennies) || pennies < 0) return false;
    return this.finance?.canPay(pennies, 'shopping') ?? V.money >= pennies;
  }

  /** 店员带来的额外周销售，单位英镑。 */
  public get staffSales(): number {
    return this.employeeKeys.reduce((sales, key) => {
      const npc = V.per_npc?.[key];
      return sales + (npc?.shop_orphan ? 400 + Math.min(2, Math.floor((npc.shop_experience ?? 0) / 2)) * 150 : 700);
    }, 0);
  }

  /** 店员工资，单位英镑。 */
  public get staffWages(): number {
    return Math.min(MAX_SHOP_STAFF, this.state.shop_staff || 0) * 350;
  }

  public get canHireStaff(): boolean {
    return (
      this.robinAvailable &&
      window.getRobinLocation() === 'shop' &&
      this.state.shop &&
      this.state.shop_staff < MAX_SHOP_STAFF &&
      this.canSpend(350) &&
      Time.hour >= 9 &&
      Time.hour < 21 &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      (this.state.shop_applicant !== 'orphan' || !Time.schoolDay || Time.hour >= 16)
    );
  }

  /** 下一份应聘表对应的人选，离开再查看时仍是同一个人。 */
  public get applicantKey(): string {
    return `deadwood_robin_shop_${this.state.shop_applicant === 'orphan' ? 'orphan' : 'staff'}_${this.state.shop_staff}`;
  }

  /** 名单只含已聘人员，尚未接受的应聘者继续保留自己的记录。 */
  public get employeeKeys(): string[] {
    return Array.from({ length: Math.min(MAX_SHOP_STAFF, this.state.shop_staff) }, (_, index) => this.state.shop_roster[index] ?? `deadwood_robin_shop_staff_${index}`);
  }

  /** 正式雇员名单不包含尚未聘用的应聘者。 */
  public get employees(): string[] {
    return this.employeeKeys.map(key => V.per_npc?.[key]?.name).filter((name): name is string => typeof name === 'string');
  }

  /** 两位雇员按日轮班，同一天重复进店不会换人。 */
  public get attendantKey(): string | null {
    const keys = this.employeeKeys.filter(key => V.per_npc?.[key] && (!V.per_npc[key].shop_orphan || !Time.schoolDay || Time.hour >= 16));
    return keys.length ? keys[Time.days % keys.length] : null;
  }

  public get attendant(): string | null {
    const key = this.attendantKey;
    return key ? V.per_npc[key].name : null;
  }

  /** 熟客的口味与订单次数跟随同一个持久 NPC，不按进店次数更换。 */
  public get regular() {
    return V.per_npc?.deadwood_robin_shop_regular;
  }

  public hireStaff(): boolean {
    const key = this.applicantKey;
    const npc = V.per_npc?.[key];
    if (!this.canHireStaff || !npc || !this.spend(350)) return false;
    this.state.shop_roster = [...this.employeeKeys, key];
    this.state.shop_staff++;
    npc.shop_experience ??= npc.shop_orphan ? 0 : 4;
    npc.shop_paid_weeks = 0;
    npc.shop_paid_week = this.state.week;
    if (npc.shop_orphan) this.core.SugarCube.Wikifier.wikifyEval('<<hope 1>>');
    return true;
  }

  /** 店员工资已由周收入扣除，这里只记实际领薪与熟练度，不重复扣钱。 */
  public settle(): void {
    if (!this.state.shop || V.statFreeze) return;
    for (const key of this.employeeKeys) {
      const npc = V.per_npc?.[key];
      if (!npc || npc.shop_paid_week === this.state.week) continue;
      npc.shop_paid_week = this.state.week;
      npc.shop_paid_weeks = (npc.shop_paid_weeks ?? 0) + 1;
      if (npc.shop_orphan) {
        npc.shop_experience = Math.min(4, (npc.shop_experience ?? 0) + 1);
        if (npc.shop_paid_weeks === 1) this.core.SugarCube.Wikifier.wikifyEval('<<hope 1>>');
      }
    }
  }

  /** 原版与 DoLX 共用营业结算，必须在售出库存扣除前取得同一份收入快照。 */
  public settleWeek(): number {
    const profit = this.weeklyProfit;
    this.facade.flowers.settle();
    this.settle();
    this.core.get('Countryside')?.orchard.winery.settleShop();
    if (profit > 0) this.partnership.receive(Math.round(profit * 100));
    const before = this.partnership.state.dividends;
    this.partnership.settle();
    return (this.partnership.state.dividends - before) / 100;
  }

  public get canTrainStaff(): boolean {
    const key = this.attendantKey;
    const npc = key ? V.per_npc[key] : null;
    return (
      this.robinAvailable &&
      this.state.shop &&
      window.getRobinLocation() === 'shop' &&
      !!npc?.shop_orphan &&
      (npc.shop_experience ?? 0) < 4 &&
      npc.shop_training_day !== Time.days &&
      Time.hour >= 9 &&
      Time.hour < 20 &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      !window.pcAreArmsBound('both')
    );
  }

  public trainStaff(): boolean {
    if (!this.canTrainStaff) return false;
    const npc = V.per_npc[this.attendantKey!];
    npc.shop_training_day = Time.days;
    npc.shop_experience = (npc.shop_experience ?? 0) + 1;
    return true;
  }

  /** PC 是否能从银行账户垫付开店资金。 */
  public get canBorrowLoan(): boolean {
    const stage = this.state.shop_stage;
    return (
      this.atLedger &&
      !V.replayScene &&
      !V.statFreeze &&
      !this.state.shop_bank_supported &&
      stage !== 'none' &&
      !this.state.shop &&
      !!V.Finance?.bank?.opened &&
      V.Finance.bank.debit_card &&
      V.Finance.bank.balance >= 200000 &&
      !!this.finance
    );
  }

  /** 从 PC 存款划出 2000 英镑，同时记入罗宾向 PC 的借款。 */
  public borrowLoan(): boolean {
    if (!this.canBorrowLoan || this.finance?.payFromBankPennies(200000) !== 'ok') return false;
    this.state.reserve += 2000;
    this.state.pc_loan += 2000;
    this.state.shop_bank_supported = true;
    return true;
  }

  /** 进入规划阶段：两个摊位都要升到 2 级，并已拿到店铺线索。 */
  public plan(): boolean {
    if (
      !this.robinAvailable ||
      V.replayScene ||
      V.statFreeze ||
      C.npc.Robin.love < 60 ||
      C.npc.Robin.trauma >= 80 ||
      !this.state.topics.shop ||
      this.state.shop_stage !== 'none' ||
      this.state.lemonade < 2 ||
      this.state.chocolate < 2
    )
      return false;
    this.state.shop_stage = 'planning';
    return true;
  }

  /** 提交开店申请，花 500 英镑，记录申请日。 */
  public applyForPermit(): boolean {
    if (!this.robinAvailable || this.state.shop_stage !== 'planning' || !this.paySetup(500)) return false;
    this.state.shop_stage = 'applied';
    this.state.shop_application_day = Time.days;
    return true;
  }

  /** 落实店面，花 1500 英镑。 */
  public secureSite(): boolean {
    if (!this.robinAvailable || this.state.shop_stage !== 'applied' || !this.paySetup(1500)) return false;
    this.state.shop_stage = 'site';
    return true;
  }

  /** 付费接受验店（1400 英镑），须在申请次日之后。 */
  public payInspection(): boolean {
    if (!this.robinAvailable || this.state.shop_stage !== 'site' || Time.days <= this.state.shop_application_day || !this.paySetup(1400)) return false;
    this.state.shop_stage = 'inspected';
    this.state.shop_inspection_day = Time.days;
    return true;
  }

  /** 领取执照，须在验店次日之后领取。 */
  public collectPermit(): boolean {
    if (!this.robinAvailable || this.state.shop_stage !== 'inspected' || Time.days <= this.state.shop_inspection_day) return false;
    this.state.shop_stage = 'permitted';
    return true;
  }

  /** 正式开张：花 4000 英镑，初始饮品库存 3 箱。 */
  public open(): boolean {
    const state = this.state;
    if (!this.robinAvailable || state.shop || state.shop_stage !== 'permitted' || state.lemonade < 2 || state.chocolate < 2 || !this.paySetup(4000)) return false;
    state.shop = true;
    state.shop_stock = 3;
    this.partnership.agree();
    return true;
  }

  public get restockPrice(): number {
    return Math.max(0, (window.currentSkillValue('maths') >= 300 ? 25 : 30) - (this.core.get('Countryside')?.orchard.state.restock_credit ?? 0));
  }

  public get canRestock(): boolean {
    if (
      !this.state.shop ||
      !this.partnership.state.agreed ||
      this.state.shop_stock !== 0 ||
      V.location !== 'deadwood_robin_shop' ||
      V.statFreeze ||
      V.replayScene ||
      V.frozenValues ||
      V.combat ||
      V.possessed ||
      V.eventforced ||
      V.nextPassage ||
      V.nextPassageCheck ||
      V.exposed > 0 ||
      V.stress >= V.stressmax ||
      V.tiredness >= C.tiredness.max ||
      window.pcAreArmsBound('both') ||
      Time.hour < 9 ||
      Time.hour >= 21
    )
      return false;
    const key = this.attendantKey;
    const attendant = key ? V.per_npc[key] : null;
    const assisted = attendant && (attendant.shop_experience ?? 0) >= 4;
    return ((this.robinAvailable && window.getRobinLocation() === 'shop') || !!assisted) && this.canSpend(this.restockPrice);
  }

  /** 补货会扣经营资金、消耗水果抵扣并改变库存，保留显式调用。 */
  public restockDrinks(): boolean {
    if (!this.canRestock || !this.spend(this.restockPrice)) return false;
    const orchard = this.core.get('Countryside')?.orchard;
    if (orchard) orchard.state.restock_credit = 0;
    this.state.shop_stock = 3;
    return true;
  }

  /** 与罗宾共同看店一次，消耗一箱库存。 */
  public get canWork(): boolean {
    return (
      this.state.shop &&
      this.state.shop_stock > 0 &&
      this.state.shop_day !== Time.days &&
      this.robinAvailable &&
      C.npc.Robin.trauma < 80 &&
      window.getRobinLocation() === 'shop' &&
      Time.hour >= 9 &&
      Time.hour * 60 + Time.minute + 60 <= 21 * 60 &&
      (Time.hour >= 17 ||
        Time.hour * 60 + Time.minute + 60 <= 16 * 60 + 30 ||
        (V.daily.robin.bath &&
          !(
            V.robin.autoWater &&
            C.npc.Robin.trauma < 50 &&
            Weather.precipitation !== 'rain' &&
            (Weather.precipitation !== 'snow' || V.alex_greenhouse >= 3) &&
            orphanagePlotsPlanted() &&
            !orphanagePlotsWatered()
          ))) &&
      V.exposed <= 0 &&
      V.stress < V.stressmax
    );
  }

  public work(special = false): boolean {
    const regular = this.regular;
    if (!this.canWork || regular?.name_known !== 1) return false;
    this.state.shop_day = Time.days;
    this.state.shop_stock--;
    V.money += 1000;
    this.partnership.receive(2000);
    regular.shop_orders = (regular.shop_orders ?? 0) + 1;
    if (special) regular.shop_specials = (regular.shop_specials ?? 0) + 1;
    return true;
  }

  /** 增设爆米花，花 150 英镑。 */
  public addPopcorn(): boolean {
    if (!this.state.shop || this.state.shop_popcorn || !this.robinAvailable || window.getRobinLocation() !== 'shop' || !this.spend(150)) return false;
    this.state.shop_popcorn = true;
    return true;
  }

  /** 增设气球，花 100 英镑，需气球摊已合作或已收束。 */
  public addBalloons(): boolean {
    if (!this.state.shop || this.state.shop_balloons || !['cooperate', 'resolved'].includes(this.state.balloon) || !this.robinAvailable || window.getRobinLocation() !== 'shop' || !this.spend(100))
      return false;
    this.state.shop_balloons = true;
    return true;
  }
}
