import Meeting from './Shop/Meeting';
import type Robin from '../Robin';
import Partnership from './Partnership';

/** 两个正式职位由外来店员与孤儿院同伴共用。 */
const MAX_SHOP_STAFF = 2;

export default class RobinShop {
  public readonly meeting: Meeting;
  public readonly partnership: Partnership;
  public constructor(private readonly robin: Robin) {
    this.meeting = new Meeting(robin);
    this.partnership = new Partnership(robin.core);
  }

  /** 开店后的经营支出只动用店内资金，罗宾个人的钱另行垫入。 */
  public affords(amount: number, protectNextRent = true): boolean {
    return V.Romance.robin.shop && V.Romance.robin.investment.agreed
      ? Number.isFinite(amount) && amount >= 0 && V.Romance.robin.investment.treasury >= Math.round(amount * 100)
      : this.robin.affords(amount, protectNextRent);
  }

  public spend(amount: number, protectNextRent = true): boolean {
    return V.Romance.robin.shop && V.Romance.robin.investment.agreed ? this.partnership.spend(Math.round(amount * 100)) : this.robin.spend(amount, protectNextRent);
  }

  public canPaySetup(pounds: number): boolean {
    const remaining = Math.max(0, pounds - V.Romance.robin.investment.restricted / 100);
    return remaining === 0 || this.robin.affords(remaining);
  }

  private paySetup(pounds: number): boolean {
    const restricted = Math.min(Math.round(pounds * 100), V.Romance.robin.investment.restricted);
    if (!this.canPaySetup(pounds) || (restricted > 0 && !this.partnership.spend(restricted, true))) return false;
    return restricted === Math.round(pounds * 100) || this.robin.spend(pounds - restricted / 100);
  }

  public fundFromRobin(pounds: number): boolean {
    const amount = Math.round(pounds * 100);
    if (
      !this.present ||
      !V.Romance.robin.shop ||
      V.statFreeze ||
      V.replayScene ||
      V.frozenValues ||
      V.combat ||
      V.nextPassage ||
      V.nextPassageCheck ||
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      ![V.Romance.robin.investment.treasury + amount, V.Romance.robin.investment.loans.partner + amount].every(Number.isSafeInteger) ||
      !this.robin.spend(amount / 100)
    )
      return false;
    V.Romance.robin.investment.treasury += amount;
    V.Romance.robin.investment.loans.partner += amount;
    return true;
  }

  /** 展示和周结按同一批货计算，只有周结会扣除柜台库存。 */
  public profit(day?: number): number {
    const robin = V.Romance.robin;
    if (!robin.shop) return 0;
    const orchard = this.robin.core.get('Countryside')?.orchard;
    const fruit = orchard?.shop.extraSales(day) ?? 0;
    if (day !== undefined && orchard && orchard.state.last_supply_day <= day) orchard.state.last_supply_day = -1;
    return (
      1500 +
      (robin.lemonade + robin.chocolate) * 1200 +
      this.staffSales -
      this.staffWages +
      this.robin.flowers.salesEstimate +
      fruit +
      (orchard?.winery.sales(day !== undefined) ?? 0) +
      (robin.shop_popcorn ? 150 : 0) +
      (robin.shop_balloons ? 75 : 0)
    );
  }

  /** 借还款要当面谈，查看收入不必等罗宾到店。 */
  public get present(): boolean {
    const location = maplebirch.npc.Schedule.get('Robin').location;
    return this.robin.available && ((V.location === 'home' && location === 'orphanage') || (V.location === 'deadwood_reblooms_robin_shop' && location === 'shop'));
  }

  /** 正式店铺可刷卡，金融模块未启用时保留原本的现金购买。 */
  public canCustomerPay(pennies: number): boolean {
    if (!Number.isSafeInteger(pennies) || pennies < 0) return false;
    return this.robin.core.get('Finance')?.payment.canPay(pennies, 'shopping') ?? V.money >= pennies;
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
    return Math.min(MAX_SHOP_STAFF, V.Romance.robin.shop_staff || 0) * 350;
  }

  public get canHireStaff(): boolean {
    return (
      this.robin.available &&
      maplebirch.npc.Schedule.get('Robin').location === 'shop' &&
      V.Romance.robin.shop &&
      V.Romance.robin.shop_staff < MAX_SHOP_STAFF &&
      this.affords(350) &&
      Time.hour >= 9 &&
      Time.hour < 21 &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      (V.Romance.robin.shop_applicant !== 'orphan' || !Time.schoolDay || Time.hour >= 16)
    );
  }

  /** 下一份应聘表对应的人选，离开再查看时仍是同一个人。 */
  public get applicantKey(): string {
    return `deadwood_reblooms_robin_shop_${V.Romance.robin.shop_applicant === 'orphan' ? 'orphan' : 'staff'}_${V.Romance.robin.shop_staff}`;
  }

  /** 名单只含已聘人员，尚未接受的应聘者继续保留自己的记录。 */
  public get employeeKeys(): string[] {
    return Array.from({ length: Math.min(MAX_SHOP_STAFF, V.Romance.robin.shop_staff) }, (_, index) => V.Romance.robin.shop_roster[index] ?? `deadwood_reblooms_robin_shop_staff_${index}`);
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

  public hireStaff(): boolean {
    const key = this.applicantKey;
    const npc = V.per_npc?.[key];
    if (!this.canHireStaff || !npc || !this.spend(350)) return false;
    V.Romance.robin.shop_roster = [...this.employeeKeys, key];
    V.Romance.robin.shop_staff++;
    npc.shop_experience ??= npc.shop_orphan ? 0 : 4;
    npc.shop_paid_weeks = 0;
    npc.shop_paid_week = V.Romance.robin.week;
    if (npc.shop_orphan) this.robin.core.SugarCube.Wikifier.wikifyEval('<<hope 1>>');
    return true;
  }

  /** 店员工资已由周收入扣除，这里只记实际领薪与熟练度，不重复扣钱。 */
  private payroll(): void {
    for (const key of this.employeeKeys) {
      const npc = V.per_npc?.[key];
      if (!npc || npc.shop_paid_week === V.Romance.robin.week) continue;
      npc.shop_paid_week = V.Romance.robin.week;
      npc.shop_paid_weeks = (npc.shop_paid_weeks ?? 0) + 1;
      if (npc.shop_orphan) {
        npc.shop_experience = Math.min(4, (npc.shop_experience ?? 0) + 1);
        if (npc.shop_paid_weeks === 1) this.robin.core.SugarCube.Wikifier.wikifyEval('<<hope 1>>');
      }
    }
  }

  /** 周日零点关账。店员按周领薪，鲜果、花和酒只卖实际剩下的份额。 */
  public settle(week: number): number {
    const state = V.Romance.robin;
    const orchard = this.robin.core.get('Countryside')?.orchard;
    const finance = this.robin.core.get('Finance');
    const start = Time.startDate;
    const firstSunday = Math.floor(start.timeStamp / 86400) + 1 - start.weekDay;
    let dividend = 0;
    while (state.week < week) {
      const sunday = firstSunday + 7 * (state.week + 1);
      const day = Math.floor((sunday * 86400 - start.timeStamp) / 86400);
      if (finance && V.Finance.real_estate.last_managed_day < day) finance.advance(day);
      orchard?.advance(sunday);
      state.week++;
      const profit = this.profit(day);
      this.robin.flowers.settle();
      this.payroll();
      if (profit > 0) this.partnership.receive(Math.round(profit * 100));
      const before = state.investment.dividends;
      this.partnership.settle(day);
      dividend = state.investment.dividends - before;
    }
    return dividend / 100;
  }

  public get canTrainStaff(): boolean {
    const key = this.attendantKey;
    const npc = key ? V.per_npc[key] : null;
    return (
      this.robin.available &&
      V.Romance.robin.shop &&
      maplebirch.npc.Schedule.get('Robin').location === 'shop' &&
      !!npc?.shop_orphan &&
      (npc.shop_experience ?? 0) < 4 &&
      npc.shop_training_day !== Time.days &&
      Time.hour >= 9 &&
      Time.hour < 20 &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      !pcAreArmsBound('both')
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
    const stage = V.Romance.robin.shop_stage;
    return (
      this.present &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.Romance.robin.shop_bank_supported &&
      stage !== 'none' &&
      !V.Romance.robin.shop &&
      !!V.Finance?.bank?.opened &&
      V.Finance.bank.debit_card &&
      !!this.robin.core.get('Finance') &&
      this.robin.core.get('Finance')!.availableBank >= 200000
    );
  }

  /** 从 PC 存款划出 2000 英镑，同时记入罗宾向 PC 的借款。 */
  public borrowLoan(): boolean {
    if (!this.canBorrowLoan || this.robin.core.get('Finance')?.payFromBankPennies(200000) !== 'ok') return false;
    V.Romance.robin.reserve += 2000;
    V.Romance.robin.loan += 2000;
    V.Romance.robin.shop_bank_supported = true;
    return true;
  }

  public get canPlan(): boolean {
    const { shop, shop_stage, lemonade, chocolate } = V.Romance.robin;
    return this.robin.schedule.ready && !shop && shop_stage === 'none' && lemonade >= 2 && chocolate >= 2 && C.npc.Robin.love >= 60;
  }

  /** 提交开店申请，花 500 英镑，记录申请日。 */
  public applyForPermit(): boolean {
    if (!this.robin.available || V.Romance.robin.shop_stage !== 'planning' || !this.paySetup(500)) return false;
    this.meeting.finish();
    V.Romance.robin.shop_stage = 'applied';
    V.Romance.robin.shop_application_day = Time.days;
    return true;
  }

  /** 落实店面，花 1500 英镑。 */
  public secureSite(): boolean {
    if (!this.robin.available || V.Romance.robin.shop_stage !== 'applied' || !this.paySetup(1500)) return false;
    this.meeting.finish();
    V.Romance.robin.shop_stage = 'site';
    return true;
  }

  /** 付费接受验店（1400 英镑），须在申请次日之后。 */
  public payInspection(): boolean {
    if (!this.robin.available || V.Romance.robin.shop_stage !== 'site' || Time.days <= V.Romance.robin.shop_application_day || !this.paySetup(1400)) return false;
    this.meeting.finish();
    V.Romance.robin.shop_stage = 'inspected';
    V.Romance.robin.shop_inspection_day = Time.days;
    return true;
  }

  /** 领取执照，须在验店次日之后领取。 */
  public collectPermit(): boolean {
    if (!this.robin.available || V.Romance.robin.shop_stage !== 'inspected' || Time.days <= V.Romance.robin.shop_inspection_day) return false;
    this.meeting.finish();
    V.Romance.robin.shop_stage = 'permitted';
    return true;
  }

  /** 正式开张：花 4000 英镑，初始饮品库存 3 箱。 */
  public open(): boolean {
    const state = V.Romance.robin;
    if (!this.robin.available || state.shop || state.shop_stage !== 'permitted' || state.lemonade < 2 || state.chocolate < 2 || !this.paySetup(4000)) return false;
    this.meeting.finish();
    state.shop = true;
    state.shop_stock = 3;
    this.partnership.agree();
    return true;
  }

  public get tasting(): boolean {
    return (
      V.Romance.robin.shop && V.Romance.robin.shop_stock > 0 && V.Romance.robin.shop_taste_day !== Time.days && maplebirch.npc.Schedule.get('Robin').location === 'shop' && this.canCustomerPay(300)
    );
  }

  public get restockPrice(): number {
    return Math.max(0, (currentSkillValue('maths') >= 300 ? 25 : 30) - (this.robin.core.get('Countryside')?.orchard.state.restock_credit ?? 0));
  }

  /** 开始搬货时就确认谁能留到清点完。到货后只核对当班的人。 */
  public restocker(assistant?: string): string | null {
    if (
      !V.Romance.robin.shop ||
      !V.Romance.robin.investment.agreed ||
      V.Romance.robin.shop_stock !== 0 ||
      V.location !== 'deadwood_reblooms_robin_shop' ||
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
      pcAreArmsBound('both') ||
      Time.hour < 9 ||
      Time.hour * 60 + Time.minute + (assistant ? 0 : 30) >= 21 * 60 ||
      !this.affords(this.restockPrice)
    )
      return null;
    if ((!assistant || assistant === 'Robin') && maplebirch.npc.Schedule.get('Robin').location === 'shop' && (assistant || this.robin.schedule.shop(new DateTime(Time.date).addMinutes(30))))
      return 'Robin';
    const key = this.attendantKey;
    return key && V.per_npc[key].shop_experience >= 4 ? key : null;
  }

  public restock(assistant: string): boolean {
    if (this.restocker(assistant) !== assistant || !this.spend(this.restockPrice)) return false;
    const orchard = this.robin.core.get('Countryside')?.orchard;
    if (orchard) orchard.state.restock_credit = 0;
    V.Romance.robin.shop_stock = 3;
    return true;
  }

  /** 与罗宾共同看店一次，消耗一箱库存。 */
  public get canWork(): boolean {
    const start = Time.hour * 60 + Time.minute;
    return (
      V.Romance.robin.shop &&
      V.Romance.robin.shop_stock > 0 &&
      V.Romance.robin.shop_day !== Time.days &&
      this.robin.available &&
      C.npc.Robin.trauma < 80 &&
      maplebirch.npc.Schedule.get('Robin').location === 'shop' &&
      Time.hour >= 9 &&
      this.robin.schedule.shop(new DateTime(Time.date).addMinutes(59)) &&
      !this.robin.schedule.afternoonBusy(start, start + 60) &&
      V.exposed <= 0 &&
      V.stress < V.stressmax
    );
  }

  public work(special = false): boolean {
    const regular = V.per_npc?.deadwood_reblooms_robin_shop_regular;
    if (!this.canWork || regular?.name_known !== 1) return false;
    V.Romance.robin.shop_day = Time.days;
    V.Romance.robin.shop_stock--;
    V.money += 1000;
    this.partnership.receive(2000);
    regular.shop_orders = (regular.shop_orders ?? 0) + 1;
    if (special) regular.shop_specials = (regular.shop_specials ?? 0) + 1;
    return true;
  }

  /** 增设爆米花，花 150 英镑。 */
  public addPopcorn(): boolean {
    if (!V.Romance.robin.shop || V.Romance.robin.shop_popcorn || !this.robin.available || maplebirch.npc.Schedule.get('Robin').location !== 'shop' || !this.spend(150)) return false;
    V.Romance.robin.shop_popcorn = true;
    return true;
  }

  /** 增设气球，花 100 英镑，需气球摊已合作或已收束。 */
  public addBalloons(): boolean {
    if (
      !V.Romance.robin.shop ||
      V.Romance.robin.shop_balloons ||
      !['cooperate', 'resolved'].includes(V.Romance.robin.balloon) ||
      !this.robin.available ||
      maplebirch.npc.Schedule.get('Robin').location !== 'shop' ||
      !this.spend(100)
    )
      return false;
    V.Romance.robin.shop_balloons = true;
    return true;
  }
}
