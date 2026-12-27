import terms from '@/assets/Countryside/orchard/winery.json';
import type Orchard from '../Orchard';
import type Finance from '../../Finance';

export type WineRecipe = 'cider' | 'perry' | 'plum_wine' | 'cherry_wine' | 'mead';

export interface WineBatch {
  id: number;
  recipe: WineRecipe;
  bottles: number;
  ready_at: number;
}

export interface WineryState {
  installed: boolean;
  batches: WineBatch[];
  next_id: number;
  stock: Record<WineRecipe, number>;
  reserve: Record<WineRecipe, number>;
  shop_enabled: boolean;
  shop_stock: Record<WineRecipe, number>;
  sold_day: number;
  sold_today: number;
  supply_day: number;
  expenses: number;
  income: number;
  produced: number;
  supplied: number;
  sold: number;
  ledger: { day: number; recipe: WineRecipe; amount: number; income: number; source: 'wholesale' | 'robin'; fee?: number }[];
  automation: {
    installed: boolean;
    ready_at: number;
    bottle: boolean;
    recipe: WineRecipe | null;
    supply: boolean;
    expenses: number;
    fees: number;
    report: {
      day: number;
      bottled: number;
      started: number;
      supplied: number;
      expenses: number;
      bottling: keyof typeof terms.automation_status;
      brewing: keyof typeof terms.automation_status;
      delivery: keyof typeof terms.automation_status;
    };
  };
}

export default class Winery {
  public readonly terms = terms;

  public constructor(private readonly orchard: Orchard) {}

  public get state(): WineryState {
    return this.orchard.state.winery;
  }

  public get available(): boolean {
    return !!V.Countryside?.orchard?.winery && this.orchard.available('farm');
  }

  public get canOperate(): boolean {
    return (
      this.available &&
      this.state.installed &&
      this.orchard.core.passage.title === 'Deadwood Reblooms Orchard Winery' &&
      V.location === 'alex_farm' &&
      !V.statFreeze &&
      !V.replayScene &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      V.combat !== 1 &&
      V.stress < V.stressmax &&
      !window.pcAreArmsBound('both') &&
      !this.orchard.farmInterrupted
    );
  }

  /** 发酵只读取绝对时间，反复查看、跨日和读档均不会凭空装瓶。 */
  public get ready(): WineBatch[] {
    return this.state.batches.filter(batch => batch.ready_at <= Time.date.timeStamp);
  }

  public get skilled(): boolean {
    return this.state.produced >= terms.skilled_produced && (this.state.supplied >= terms.skilled_supplied || this.state.sold >= terms.skilled_sold);
  }

  public get bottleMinutes(): number {
    return this.skilled ? terms.skilled_bottle_minutes : terms.bottle_minutes;
  }

  /** 限额按日历午夜重置，不跟随进园或领货次数。 */
  public get saleRemaining(): number {
    const day = Math.floor(Time.date.timeStamp / 86400);
    return Math.max(0, terms.sale_daily_limit - (this.state.sold_day === day ? this.state.sold_today : 0));
  }

  public get shopStock(): number {
    return Object.values(this.state.shop_stock).reduce((total, amount) => total + amount, 0);
  }

  public get canSupply(): boolean {
    return (
      this.available &&
      this.state.installed &&
      this.state.shop_enabled &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      this.orchard.core.passage.title === 'Deadwood Reblooms Orchard Robin Wine' &&
      this.orchard.shop.open &&
      this.shopStock + terms.shop_supply_quantity <= terms.shop_stock_limit
    );
  }

  /** 批发沿用农场日间收货日程，酿造和装瓶仍可在夜间室内完成。 */
  public get canSell(): boolean {
    return this.canOperate && this.orchard.canWork && this.orchard.atDesk;
  }

  /** 按原料预留和现有订单计算可用量。 */
  public begin(recipe: WineRecipe): boolean {
    return this.canOperate && this.prepare(recipe, Time.date.timeStamp, Time.days) === 'started';
  }

  /** 酿造、自动作业与界面共用可用原料，不占用保留量和有效订单。 */
  public spare(recipe: WineRecipe, day: number): number {
    const data = terms.recipes.find(item => item.id === recipe);
    return data ? this.orchard.inventory.balance(data.ingredient, day).spare : 0;
  }

  private prepare(recipe: WineRecipe, timestamp: number, day: number): 'full' | 'fruit' | 'funds' | 'started' {
    const data = terms.recipes.find(item => item.id === recipe);
    if (this.state.batches.length >= terms.barrel_capacity) return 'full';
    if (!data || this.orchard.inventory.balance(data.ingredient, day).spare < terms.ingredients_per_batch) return 'fruit';
    if (!this.pay(terms.batch_cost)) return 'funds';
    V.foodstuff[data.ingredient].amount -= terms.ingredients_per_batch;
    this.state.batches.push({ id: this.state.next_id++, recipe, bottles: terms.bottles_per_batch, ready_at: timestamp + data.days * 86400 });
    return 'started';
  }

  /** 只有实际装瓶才计产量，玻璃瓶费用是便士，准备时间留给 Twee 的点击结算。 */
  public bottle(id: number): boolean {
    if (!this.canOperate || !Number.isSafeInteger(id)) return false;
    return this.fill(id, Time.date.timeStamp);
  }

  private fill(id: number, timestamp: number): boolean {
    const index = this.state.batches.findIndex(batch => batch.id === id && batch.ready_at <= timestamp);
    if (index < 0) return false;
    const batch = this.state.batches[index];
    const cost = batch.bottles * terms.bottle_cost;
    if (!this.pay(cost)) return false;
    this.state.batches.splice(index, 1);
    this.state.stock[batch.recipe] += batch.bottles;
    this.state.produced += batch.bottles;
    return true;
  }

  public sell(recipe: WineRecipe, amount: number): boolean {
    const data = terms.recipes.find(item => item.id === recipe);
    if (!data || !this.canSell || !Number.isSafeInteger(amount) || amount < 1 || amount > this.saleRemaining || amount > this.state.stock[recipe] - this.state.reserve[recipe]) return false;
    const day = Math.floor(Time.date.timeStamp / 86400);
    if (this.state.sold_day !== day) {
      this.state.sold_day = day;
      this.state.sold_today = 0;
    }
    this.state.stock[recipe] -= amount;
    this.state.sold_today += amount;
    this.state.sold += amount;
    this.recordSale(recipe, amount, 'wholesale');
    return true;
  }

  public supply(recipe: WineRecipe): boolean {
    if (!this.canSupply || !this.deliver(recipe)) return false;
    const day = Math.floor(Time.date.timeStamp / 86400);
    if (this.state.supply_day !== day) {
      this.state.supply_day = day;
      this.orchard.core.SugarCube.Wikifier.wikifyEval('<<npcincr Robin love 1>>');
    }
    return true;
  }

  private deliver(recipe: WineRecipe, fee = 0): boolean {
    const data = terms.recipes.find(item => item.id === recipe);
    const shop = this.orchard.core.get('Romance')?.robin.shop;
    if (!data || !shop || this.shopStock + terms.shop_supply_quantity > terms.shop_stock_limit || this.state.stock[recipe] - this.state.reserve[recipe] < terms.shop_supply_quantity) return false;
    const income = data.wholesale * terms.shop_supply_quantity;
    // 罗宾资金为英镑，先实际付款，才转移瓶装库存并结算 PC 的便士收入。
    if (!shop.spend(income / 100)) return false;
    this.state.stock[recipe] -= terms.shop_supply_quantity;
    this.state.shop_stock[recipe] += terms.shop_supply_quantity;
    this.state.supplied += terms.shop_supply_quantity;
    this.recordSale(recipe, terms.shop_supply_quantity, 'robin', fee);
    return true;
  }

  /** 早班装车前，按 9:00 能装瓶、能付钱的桶数留料。实际投料仍以开工时为准。 */
  public plan(day: number, finance: Finance) {
    const { automation, batches, installed } = this.state;
    const shift = day * 86400 + terms.automation_hour * 3600;
    if (!installed || !automation.installed || !automation.recipe || day <= automation.report.day || shift < automation.ready_at) return;
    const { ingredient } = terms.recipes.find(item => item.id === automation.recipe)!;
    const afford = finance.payment.budget('orchard');
    let slots = terms.barrel_capacity - batches.length;
    if (automation.bottle) {
      for (const batch of batches) {
        if (batch.ready_at > shift) continue;
        if (!afford(batch.bottles * terms.bottle_cost)) break;
        slots++;
      }
    }
    const gameDay = Math.floor((shift - Time.startDate.timeStamp) / 86400);
    const capacity = Math.min(slots, Math.floor(this.spare(automation.recipe, gameDay) / terms.ingredients_per_batch));
    let count = 0;
    while (count < capacity && afford(terms.batch_cost)) count++;
    return { ingredient, amount: count * terms.ingredients_per_batch };
  }

  /** 与果园 8:00 的采收逐日交错，历史装瓶只取当时已熟的桶，不能把未来收成投进过去。 */
  public advance(day: number, interrupted: boolean): void {
    const line = this.state.automation;
    const shift = day * 86400 + terms.automation_hour * 3600;
    if (!this.state.installed || !line.installed || shift > Time.date.timeStamp || shift < line.ready_at || day < line.report.day) return;
    const today = day === Math.floor(Time.date.timeStamp / 86400);
    const stopped = !this.available ? 'unavailable' : interrupted ? 'suspended' : null;
    const expenses = this.state.expenses;
    if (day > line.report.day) {
      line.report = {
        day,
        bottled: 0,
        started: 0,
        supplied: 0,
        expenses: 0,
        bottling: line.bottle ? (stopped ?? 'waiting') : 'off',
        brewing: line.recipe ? (stopped ?? 'full') : 'off',
        delivery: line.supply ? 'deferred' : 'off'
      };
      if (!stopped) this.brew(shift);
    }
    const report = line.report;
    // 配送沿用早班的安排。当天可以补齐余量，不补送往日的酒。
    if (today && report.delivery !== 'off' && report.supplied < terms.automation_supply_limit) report.delivery = stopped ?? this.dispatch();
    const spent = this.state.expenses - expenses;
    line.expenses += spent;
    report.expenses += spent;
  }

  private brew(shift: number): void {
    const { bottle, recipe, report } = this.state.automation;
    if (bottle) {
      for (const batch of this.state.batches.filter(batch => batch.ready_at <= shift)) {
        if (!this.fill(batch.id, shift)) {
          report.bottling = 'funds';
          break;
        }
        report.bottled += batch.bottles;
        report.bottling = 'bottled';
      }
    }
    if (!recipe) return;
    const gameDay = Math.floor((shift - Time.startDate.timeStamp) / 86400);
    while (this.state.batches.length < terms.barrel_capacity) {
      report.brewing = this.prepare(recipe, shift, gameDay);
      if (report.brewing !== 'started') break;
      report.started++;
    }
  }

  private dispatch(): keyof typeof terms.automation_status {
    const robin = this.orchard.core.get('Romance')?.robin;
    if (!this.state.shop_enabled || !V.Romance?.robin?.shop || !robin) return 'shop';
    if (Time.hour >= 21 || !robin.available || C.npc.Robin.trauma >= 80 || maplebirch.npc.Schedule.get('Robin').location !== 'shop') return 'absent';
    const { stock, reserve, automation } = this.state;
    const { report } = automation;
    while (report.supplied + terms.shop_supply_quantity <= terms.automation_supply_limit) {
      if (this.shopStock + terms.shop_supply_quantity > terms.shop_stock_limit) return 'cabinet';
      const available = terms.recipes.filter(({ id }) => stock[id as WineRecipe] - reserve[id as WineRecipe] >= terms.shop_supply_quantity);
      if (!available.length) return 'stock';
      if (!available.some(({ id }) => this.deliver(id as WineRecipe, terms.automation_haul_fee))) return 'payment';
      automation.fees += terms.automation_haul_fee;
      report.supplied += terms.shop_supply_quantity;
    }
    return 'delivered';
  }

  private pay(cost: number): boolean {
    if (!(this.orchard.core.get('Finance')?.payment.canPay(cost, 'orchard') ?? V.money >= cost)) return false;
    this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<money -${cost} 'orchard'>>`);
    this.state.expenses += cost;
    return true;
  }

  /** 自用可取保留的酒，邀请、人物在场与同意由实际互动的 Twee 决定。 */
  public take(recipe: WineRecipe): boolean {
    if (!terms.recipes.some(item => item.id === recipe) || !V.Countryside?.orchard?.winery || !this.state.installed || V.statFreeze || V.replayScene || V.combat === 1 || this.state.stock[recipe] < 1)
      return false;
    this.state.stock[recipe]--;
    return true;
  }

  public pack(recipe: WineRecipe): boolean {
    if (!this.canOperate) return false;
    const data = terms.recipes.find(item => item.id === recipe);
    const product = data && V.foodstuff?.[data.product];
    if (!product || !Number.isSafeInteger(product.amount + 1) || product.amount < 0 || !this.take(recipe)) return false;
    product.amount++;
    product.marketStall ??= false;
    return true;
  }

  /** 货款已在送货时付清。店铺周结才从柜台取走实际售出的酒。 */
  public sales(settle: boolean): number {
    if (!this.state.shop_enabled || V.Romance.robin.asylum.status === 'admitted') return 0;
    let income = 0;
    let remaining = terms.shop_weekly_limit;
    for (const { id, retail } of terms.recipes) {
      const recipe = id as WineRecipe;
      const amount = Math.min(this.state.shop_stock[recipe], remaining);
      if (settle) this.state.shop_stock[recipe] -= amount;
      income += retail * amount;
      remaining -= amount;
      if (!remaining) break;
    }
    return income / 100;
  }

  /** 销售额与运费分列，明细和到手货款记净额。 */
  private recordSale(recipe: WineRecipe, amount: number, source: 'wholesale' | 'robin', fee = 0): void {
    const income = terms.recipes.find(item => item.id === recipe)!.wholesale * amount;
    this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<money ${income - fee} 'orchard'>>`);
    this.state.income += income;
    this.state.expenses += fee;
    this.state.ledger.push({ day: Math.floor(Time.days), recipe, amount, income: income - fee, source, ...(fee ? { fee } : {}) });
    if (this.state.ledger.length > terms.ledger_entries) this.state.ledger.shift();
  }
}
