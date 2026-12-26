import { laboratory as terms } from '@/module/Finance/Rules';
import type Finance from '../../Finance';
import Industry, { type FactoryState } from './Industry';

type Ingredient = 'phial' | 'flower';
type Buyer = 'compound' | 'broker' | 'shop';
type Discussion = 'ask' | 'accept' | 'hire' | 'freight';
type Contact = 'remy' | 'harper' | 'sirris' | 'sydney';

interface Batch {
  units: number;
  expires_day: number;
  taint: number;
}

interface Sale {
  id: number;
  buyer: Buyer;
  units: number;
  price: number;
  deadline: number;
  pay_day: number;
  outcome: 'paid' | 'late' | 'default';
  total: number;
}

export interface LaboratoryState {
  installed: boolean;
  technician: boolean;
  automatic: Ingredient | null;
  raw: Record<Ingredient, number>;
  batches: Batch[];
  job: { ingredient: Ingredient; amount: number; progress: number; work: number } | null;
  offers: Sale[];
  invoices: Sale[];
  offer_week: number;
  spoiled: number;
  result: string;
}

export interface DistributionState {
  exclusive: boolean;
  independent_sales: number;
  compound_sales: number;
  pressure_until: number;
  pressure_level: number;
  corruption_remainder: number;
  harper_site: number | null;
  harper_until: number;
  shop_approved: boolean;
  inspected: boolean;
  talks: Partial<Record<Contact, { day: number; choice: Discussion }>>;
}

export default class Laboratory {
  public readonly terms = terms;
  public readonly freight = 'deadwood-reblooms:nightFreight';

  public get remyAvailable(): boolean {
    return (
      C.npc.Remy?.init === 1 &&
      C.npc.Remy.state === 'active' &&
      !V.statFreeze &&
      !V.replayScene &&
      V.combat !== 1 &&
      V.stress < V.stressmax &&
      V.location === 'riding_school' &&
      Memories.Remy.has('metAtRidingSchool') &&
      Time.dayState !== 'night' &&
      Time.hour !== V.closinghour &&
      V.exposed <= 0 &&
      !V.worn.face.type.includes('gag')
    );
  }

  public constructor(
    private readonly finance: Finance,
    private readonly industry: Industry
  ) {}

  public get unlocked(): boolean {
    return this.industry.current.owned !== 'lease' && (this.finance.testing || V.alexFarm.stage >= 9);
  }

  public get available(): boolean {
    return this.industry.available && this.industry.open && this.industry.ready && this.unlocked;
  }

  public get stock(): number {
    return this.industry.current.laboratory.batches.reduce((sum, batch) => sum + (batch.expires_day > Math.floor(Time.days) ? batch.units : 0), 0);
  }

  public get shopStock(): number {
    return this.industry.current.laboratory.batches.reduce((sum, batch) => sum + (batch.expires_day > Math.floor(Time.days) && batch.taint === 0 ? batch.units : 0), 0);
  }

  public get competition(): boolean {
    return V.Finance.industry.distribution.pressure_until > Math.floor(Time.days);
  }

  public get nightFreight(): boolean {
    const { ascension } = this.finance.company;
    return this.competition && !V.Finance.industry.distribution.exclusive && !!ascension.pulse && !ascension.missing.length && !this.finance.core.npc.memory('Remy').has(this.freight);
  }

  public get harper(): boolean {
    return (
      V.Finance.industry.distribution.harper_site === this.industry.current.site &&
      V.Finance.industry.distribution.harper_until > Math.floor(Time.days) &&
      C.npc.Harper?.state === 'active' &&
      this.industry.current.laboratory.technician
    );
  }

  public get harperFee(): number {
    return V.Finance.industry.distribution.harper_site === this.industry.current.site ? terms.harper_weekly : terms.harper_fee;
  }

  public cost(ingredient: Ingredient, amount: number): number {
    return Math.round(terms[`${ingredient}_cost`] * amount * (1 - Math.clamp((amount - 1) * terms.bulk_discount, 0, terms.maximum_discount)));
  }

  /** 页面与日结共用可负担批量，整批资金不足时先加工小批，仍保留储备和三天费用。 */
  public batch(factory: FactoryState, day = Math.floor(Time.days)): number {
    const ingredient = factory.laboratory.automatic;
    if (!ingredient) return 0;
    const { offers, batches, raw } = factory.laboratory;
    let shop = 0;
    let other = 0;
    for (const offer of offers) {
      if (offer.deadline < day || (offer.buyer !== 'compound' && (V.Finance.industry.distribution.exclusive || day < V.Finance.industry.distribution.pressure_until))) continue;
      if (offer.buyer === 'shop') shop += offer.units;
      else other += offer.units;
    }
    // 商店只收鲜花制品，先给它留货，其余库存再抵扣通用订单。
    let stock = 0;
    let flowers = 0;
    for (const batch of batches) {
      if (batch.expires_day <= day) continue;
      stock += batch.units;
      if (batch.taint === 0) flowers += batch.units;
    }
    const shortage = Math.max(0, shop - flowers);
    const needed = Math.max(0, other + shop - stock - shortage) + (ingredient === 'flower' ? shortage : 0);
    let amount = Math.min(raw[ingredient], terms.maximum_batch, Math.ceil(needed / terms[`${ingredient}_yield`]));
    const reserve = factory.reserve + this.industry.dailyCosts[factory.site] * 3;
    while (amount > 0 && factory.cash - this.cost(ingredient, amount) < reserve) amount--;
    return amount;
  }

  public act(action: 'install' | 'technician' | 'phial' | 'flower' | 'return_phial' | 'return_flower' | 'produce_phial' | 'produce_flower' | 'take' | 'dispatch', amount = 1): boolean {
    const { distribution } = V.Finance.industry;
    const factory = this.industry.current;
    const state = factory.laboratory;
    state.result = 'failed';
    if (!this.available || !Number.isSafeInteger(amount) || amount < 0) return false;
    if (action === 'install') {
      if (
        state.installed ||
        !factory.lines.includes('packaging') ||
        factory.lines.length >= factory.line_limit ||
        factory.order ||
        factory.issue ||
        factory.wage_arrears > 0 ||
        factory.overhead_arrears > 0 ||
        factory.cash < terms.installation
      )
        return false;
      factory.cash -= terms.installation;
      factory.spent += terms.installation;
      state.installed = true;
      factory.ready_day = Math.floor(Time.days) + 3;
    } else {
      if (!state.installed) return false;
      if (action === 'technician') {
        if (state.technician || factory.cash < terms.technician_fee || factory.wage_arrears > 0) return false;
        factory.cash -= terms.technician_fee;
        factory.spent += terms.technician_fee;
        state.technician = true;
      } else if (action === 'phial' || action === 'flower') {
        if (!amount || amount > terms.maximum_batch) return false;
        if (action === 'phial') {
          if ((V.phials_held ?? 0) < amount) return false;
          V.phials_held -= amount;
        } else {
          if (!V.plants_known?.includes('strange_flower') || (V.foodstuff.strange_flower?.amount ?? 0) < amount * terms.flower_input) return false;
          V.foodstuff.strange_flower.amount -= amount * terms.flower_input;
        }
        state.raw[action] += amount;
      } else if (action === 'return_phial' || action === 'return_flower') {
        const ingredient = action === 'return_phial' ? 'phial' : 'flower';
        if (!amount || state.raw[ingredient] < amount || (ingredient === 'flower' && !V.foodstuff.strange_flower)) return false;
        state.raw[ingredient] -= amount;
        if (ingredient === 'phial') V.phials_held = (V.phials_held ?? 0) + amount;
        else V.foodstuff.strange_flower.amount += amount * terms.flower_input;
      } else if (action === 'produce_phial' || action === 'produce_flower') {
        if (!this.start(factory, action === 'produce_phial' ? 'phial' : 'flower', amount)) return false;
      } else if (action === 'take') {
        const toys = this.finance.core.SugarCube.setup.sextoys as { index: number; name: string; uses?: number }[] | undefined;
        const item = toys?.find(toy => toy.name === 'aphrodisiac pills');
        if (amount !== 1 || this.stock < 1 || !item || typeof window.sexShopOnBuyClick !== 'function') return false;
        window.sexShopOnBuyClick(item.index, false, 'pink', false);
        this.consume(factory, 1, false);
      } else if (action === 'dispatch') {
        const sale = state.offers.find(offer => offer.id === amount);
        if (
          !sale ||
          sale.deadline < Math.floor(Time.days) ||
          sale.units > (sale.buyer === 'shop' ? this.shopStock : this.stock) ||
          (sale.buyer !== 'compound' && (distribution.exclusive || this.competition))
        )
          return false;
        this.consume(factory, sale.units, true, sale.buyer === 'shop');
        const total = sale.units * sale.price;
        state.invoices.push({ ...sale, total, pay_day: Math.floor(Time.days) + (sale.outcome === 'late' ? 14 : sale.buyer === 'compound' ? 2 : 5) });
        state.offers = state.offers.filter(offer => offer !== sale);
        if (sale.buyer === 'compound') distribution.compound_sales += sale.units;
        else {
          distribution.independent_sales += sale.units;
          const level = Math.floor(distribution.independent_sales / terms.pressure_threshold);
          if (level > distribution.pressure_level) {
            distribution.pressure_level = level;
            distribution.pressure_until = Math.floor(Time.days) + terms.pressure_days;
          }
        }
        factory.delivered++;
        state.result = 'dispatched';
        return true;
      } else return false;
    }
    state.result = 'ok';
    return true;
  }

  public discuss(person: Contact, choice: Discussion = 'ask'): boolean {
    const { distribution } = V.Finance.industry;
    const passage = this.finance.core.passage.title;
    const talk = distribution.talks[person];
    const present =
      person === 'remy'
        ? this.remyAvailable && passage === 'Deadwood Reblooms Remy Laboratory'
        : person === 'harper'
          ? V.location === 'hospital' && passage === 'Deadwood Reblooms Harper Laboratory' && Memories.Harper.has('metAsDoctor') && C.npc.Harper?.state === 'active'
          : V.location === 'adult_shop' && passage === (person === 'sirris' ? 'Deadwood Reblooms Sirris Laboratory' : 'Deadwood Reblooms Sydney Laboratory');
    if (
      !this.unlocked ||
      !this.industry.available ||
      !present ||
      !this.industry.current.owned ||
      !this.industry.current.laboratory.installed ||
      (talk?.day === Math.floor(Time.days) && (choice === 'ask' || talk.choice === choice))
    )
      return false;
    if (choice === 'freight') {
      if (person !== 'remy' || !this.nightFreight || !this.finance.core.npc.memory('Remy').add(this.freight)) return false;
      // 只恢复本次取货。原有订单、库存、下次施压的销量门槛均不变。
      distribution.pressure_until = 0;
    } else if (choice === 'hire') {
      if (person !== 'harper' || !distribution.inspected || distribution.harper_until > Math.floor(Time.days) || !this.industry.ready) return false;
      // 先结清已过去的生产日，再开始顾问合约，不能倒填旧批次的加成。
      this.industry.advance(Math.floor(Time.days));
      const factory = this.industry.current;
      if (!factory.laboratory.technician || factory.issue || factory.wage_arrears > 0 || factory.overhead_arrears > 0 || factory.cash < this.harperFee) return false;
      const fee = this.harperFee;
      factory.cash -= fee;
      factory.spent += fee;
      distribution.harper_site = factory.site;
      distribution.harper_until = Math.floor(Time.days) + terms.harper_days;
    } else if (choice === 'accept') {
      if (
        !['harper', 'sirris'].includes(person) ||
        (person === 'harper'
          ? distribution.inspected || this.industry.current.cash < terms.inspection_fee || this.stock < 1
          : !distribution.inspected || distribution.shop_approved || this.shopStock < 1)
      )
        return false;
      if (person === 'harper') {
        this.industry.current.cash -= terms.inspection_fee;
        this.industry.current.spent += terms.inspection_fee;
        distribution.inspected = true;
      } else {
        distribution.shop_approved = true;
        this.industry.current.laboratory.offers.push({
          id: this.industry.current.next_id++,
          buyer: 'shop',
          units: 20,
          price: terms.shop_price,
          deadline: Math.floor(Time.days) + 6,
          pay_day: 0,
          outcome: 'paid',
          total: 0
        });
      }
      this.consume(this.industry.current, 1, false, person === 'sirris');
    }
    if (person === 'harper' && this.finance.company.ascension.pulse) this.finance.core.npc.memory('Harper').add('deadwood-reblooms:pulseDiscussed');
    distribution.talks[person] = { day: Math.floor(Time.days), choice };
    return true;
  }

  private start(factory: FactoryState, ingredient: Ingredient, amount: number): boolean {
    const state = factory.laboratory;
    const cost = this.cost(ingredient, amount);
    if (!amount || amount > terms.maximum_batch || !state.technician || state.job || factory.order || Industry.capacity(factory) === 0 || state.raw[ingredient] < amount || factory.cash < cost)
      return false;
    state.raw[ingredient] -= amount;
    factory.cash -= cost;
    factory.spent += cost;
    state.job = { ingredient, amount, progress: 0, work: Math.max(4, amount * (ingredient === 'phial' ? 5 : 1)) };
    return true;
  }

  private consume(factory: FactoryState, amount: number, sold: boolean, flowersOnly = false): void {
    const { distribution } = V.Finance.industry;
    const state = factory.laboratory;
    state.batches.sort((a, b) => a.expires_day - b.expires_day);
    let taint = 0;
    for (const batch of state.batches) {
      if (!amount || batch.expires_day <= Math.floor(Time.days) || (flowersOnly && batch.taint > 0)) continue;
      const taken = Math.min(batch.units, amount);
      const share = (batch.taint * taken) / batch.units;
      batch.units -= taken;
      batch.taint -= share;
      taint += share;
      amount -= taken;
    }
    state.batches = state.batches.filter(batch => batch.units > 0);
    if (sold && taint > 0) {
      distribution.corruption_remainder += taint;
      const corruption = Math.floor(distribution.corruption_remainder + 1e-9);
      distribution.corruption_remainder = Math.max(0, distribution.corruption_remainder - corruption);
      if (corruption) {
        V.stat_aphrodisiacs_sold = (V.stat_aphrodisiacs_sold ?? 0) + corruption;
        this.finance.core.SugarCube.Wikifier.wikifyEval(`<<world_corruption "soft" ${corruption}>><<earnFeat "Dealing">>`);
      }
    }
  }

  /** 返回当天是否实际占用了工人的产能，避免配置了自动加工却未开工时堵住普通订单。 */
  public advance(factory: FactoryState, day: number, capacity: number): boolean {
    const { distribution } = V.Finance.industry;
    const state = factory.laboratory;
    if (!state.installed) return false;
    for (const invoice of state.invoices.filter(sale => sale.pay_day <= day)) {
      if (invoice.outcome === 'default') {
        factory.defaults++;
        this.finance.core.SugarCube.Wikifier.wikifyEval('<<earnFeat "Deadwood Reblooms Unpaid Invoice">>');
      } else {
        factory.cash += invoice.total;
        factory.earned += invoice.total;
      }
      this.industry.report(factory, {
        day,
        event: invoice.outcome,
        amount: invoice.total,
        customer: invoice.buyer === 'shop' ? 'Adult shop' : invoice.buyer === 'compound' ? 'Elk compound' : 'Private buyer'
      });
    }
    state.invoices = state.invoices.filter(sale => sale.pay_day > day);
    for (const batch of state.batches.filter(batch => batch.expires_day <= day)) state.spoiled += batch.units;
    state.batches = state.batches.filter(batch => batch.expires_day > day);
    // 截止日当天仍可交货，周刷新保留未到期报价，不因换周撤回首单。
    state.offers = state.offers.filter(sale => sale.deadline >= day);
    const supervised = distribution.harper_site === factory.site && day < distribution.harper_until && C.npc.Harper?.state === 'active';
    const week = Math.floor(day / 7);
    if (state.offer_week !== week) {
      state.offer_week = week;
      for (const buyer of ['compound', 'broker', ...(distribution.shop_approved ? ['shop'] : [])] as Buyer[]) {
        if ((distribution.exclusive && buyer !== 'compound') || state.offers.some(sale => sale.buyer === buyer)) continue;
        const roll = maplebirch.get('DeadwoodReblooms')!.random.int(1, 100);
        state.offers.push({
          id: factory.next_id++,
          buyer,
          units: maplebirch.get('DeadwoodReblooms')!.random.int(2, 6) * 20 + (buyer === 'compound' && supervised ? terms.harper_order : 0),
          price: buyer === 'compound' ? terms.compound_price : buyer === 'shop' ? terms.shop_price : maplebirch.get('DeadwoodReblooms')!.random.int(terms.broker_min, terms.broker_max),
          deadline: day + 6,
          pay_day: 0,
          total: 0,
          outcome: buyer === 'compound' || buyer === 'shop' ? 'paid' : roll <= 15 ? 'default' : roll <= 40 ? 'late' : 'paid'
        });
      }
    }
    if (capacity <= 0 || !state.technician || (factory.issue && factory.issue.type !== 'haul') || day < factory.ready_day || factory.order) return false;
    if (!state.job && state.automatic && factory.manager) {
      const amount = this.batch(factory, day);
      if (amount) this.start(factory, state.automatic, amount);
    }
    if (!state.job) return false;
    state.job.progress += capacity * (supervised ? terms.harper_capacity : 1);
    if (state.job.progress < state.job.work) return true;
    const { ingredient, amount } = state.job;
    const failed = maplebirch.get('DeadwoodReblooms')!.random.int(1, 100) <= (supervised ? terms.harper_failure : distribution.inspected ? 5 : factory.rush ? 22 : 12);
    const units = Math.floor(
      amount *
        terms[`${ingredient}_yield`] *
        (failed ? maplebirch.get('DeadwoodReblooms')!.random.int(35, 60) / 100 : maplebirch.get('DeadwoodReblooms')!.random.int(supervised ? terms.harper_yield : 85, 100) / 100)
    );
    state.batches.push({ units, expires_day: day + terms.shelf_days, taint: ingredient === 'phial' ? amount : 0 });
    state.job = null;
    state.result = failed ? 'loss' : 'finished';
    return true;
  }
}
