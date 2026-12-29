import terms from '@/assets/Countryside/orchard/staff.json';
import type Orchard from '../Orchard';

export interface OrchardStaffState {
  status: 'vacant' | 'hired' | 'injured' | 'missing' | 'quit';
  route: 'rest' | 'farm' | 'moor';
  paid_until: number;
  last_day: number;
  recover_day: number;
  search_day: number;
  experience: number;
  injuries: number;
  auto_renew: boolean;
  escort: boolean;
  destination: number | null;
  caught: number;
  delivered: number;
  spent: number;
  report: string;
}

export default class Staff {
  public readonly terms = terms;

  public constructor(private readonly orchard: Orchard) {}

  public get state(): OrchardStaffState {
    return this.orchard.state.staff;
  }

  public get npc() {
    return V.per_npc?.deadwood_orchard_trapper ?? null;
  }

  public get unlocked(): boolean {
    return V.alexFarm.stage >= 10;
  }

  public get available(): boolean {
    return this.unlocked && this.orchard.canWork && !V.replayScene && !V.worn.face.type.includes('gag') && !this.orchard.farmInterrupted;
  }

  public get employed(): boolean {
    return ['hired', 'injured', 'missing'].includes(this.state.status);
  }

  public get retiring(): boolean {
    return this.state.status === 'injured' && this.state.injuries >= 2;
  }

  public get renewable(): boolean {
    return this.employed && this.state.status !== 'missing' && !this.retiring && this.state.paid_until < Time.days + 7;
  }

  public act(action: 'hire' | 'pay' | 'dismiss' | 'search'): boolean {
    if (!this.available || !this.npc) return false;
    const state = this.state;
    const day = Time.days;
    const firstShift = day + Number(Time.hour >= 16 || state.last_day >= day);
    if (action === 'hire') {
      if (this.orchard.core.passage.title !== 'Deadwood Reblooms Orchard Trapper' || state.status !== 'vacant' || !this.charge(terms.weekly_wage)) return false;
      // 捕捉工和送货工共用 16:00 的班次。换人时保留送货安排和当天已经结算的记录。
      const { destination, delivered, spent, last_day } = state;
      Object.assign(state, clone(this.orchard.countryside.defaults.orchard.staff), { status: 'hired', destination, delivered, spent, paid_until: firstShift + 7, last_day });
    } else if (this.orchard.core.passage.title !== 'Deadwood Reblooms Orchard Staff') {
      return false;
    } else if (action === 'pay') {
      if (!this.renewable || !this.charge(terms.weekly_wage)) return false;
      state.paid_until = Math.max(firstShift, state.paid_until) + 7;
    } else if (action === 'search') {
      if (state.status !== 'missing' || state.search_day >= 0 || !this.charge(terms.search_fee)) return false;
      state.search_day = day + 2;
    } else if (action === 'dismiss') {
      // 失踪记录留在原版持久 NPC 中，不能当作辞退释放姓名。
      if (!this.employed || state.status === 'missing') return false;
      state.status = 'quit';
      state.route = 'rest';
      state.auto_renew = false;
    }
    state.report = action;
    return true;
  }

  private charge(amount: number): boolean {
    const finance = this.orchard.core.get('Finance');
    if (!(finance?.payment.canPay(amount, 'orchard') ?? V.money >= amount)) return false;
    this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<money -${amount} 'orchard'>>`);
    this.state.spent += amount;
    return true;
  }

  /** 每天下午一次。原版先结算取液，不能倒填错过的外出并凭空补出原液。 */
  public advance(day: number, today: boolean): void {
    if (!this.unlocked || (today && Time.hour < 16)) return;
    const state = this.state;
    if (state.last_day >= day) return;
    state.last_day = day;
    if (today) this.deliver(day);
    if (!this.employed || !this.npc) return;
    if (state.status === 'missing') {
      if (state.search_day >= 0 && day >= state.search_day) {
        state.search_day = -1;
        if (maplebirch.get('DeadwoodReblooms')!.random.int(1, 100) <= 75) {
          state.status = 'injured';
          state.recover_day = day + 5;
          state.injuries++;
          state.report = 'found';
        } else state.report = 'search_failed';
      }
      return;
    }
    const recovering = state.status === 'injured';
    const retiring = this.retiring;
    if (retiring && day < state.recover_day) return;
    if (retiring || day >= state.paid_until + terms.unpaid_days) {
      state.status = 'quit';
      state.route = 'rest';
      state.auto_renew = false;
      state.report = retiring ? 'unsafe_quit' : 'unpaid_quit';
      return;
    }
    if (recovering && day >= state.recover_day) {
      state.status = 'hired';
      state.report = 'recovered';
    }
    if (day >= state.paid_until) {
      const finance = this.orchard.core.get('Finance');
      if (!state.auto_renew || finance?.payFromBankPennies(terms.weekly_wage, false, day) !== 'ok') {
        state.report = 'unpaid';
        return;
      }
      state.paid_until = day + 7;
      state.spent += terms.weekly_wage;
      if (state.report === 'unpaid') state.report = 'pay';
    }
    if (!today || recovering || state.route === 'rest') return;
    if (
      V.alexFarm.assault.happenedWhilePcAway ||
      V.alexFarm.assault.fight ||
      V.alexFarm.assault.daysUntilNext === 0 ||
      Weather.bloodMoon ||
      !window.isBestialityOnForAnyCreature() ||
      !V.settings.lurkersEnabled
    ) {
      state.report = 'suspended';
      return;
    }
    if ((V.alexFarm.lab.lurkersCaged ?? 0) >= terms.cage_limit) {
      state.report = 'cages_full';
      return;
    }
    const finance = this.orchard.core.get('Finance');
    if (state.escort) {
      if (finance?.payFromBankPennies(terms.escort_fee) !== 'ok') {
        state.report = 'escort_unpaid';
        return;
      }
      state.spent += terms.escort_fee;
    }
    state.experience = Math.clamp(state.experience + 1, 0, 80);
    const moor = state.route === 'moor';
    const danger = maplebirch.get('DeadwoodReblooms')!.random.int(1, 100);
    const missing = moor ? terms.moor_missing * (state.escort ? 0.25 : 1) : 0;
    const injury = (moor ? terms.moor_injury : terms.farm_injury) * (state.escort ? 0.5 : 1);
    if (danger <= missing) {
      state.status = 'missing';
      state.route = 'rest';
      state.report = 'missing';
    } else if (danger <= missing + injury) {
      state.status = 'injured';
      state.injuries++;
      state.recover_day = day + maplebirch.get('DeadwoodReblooms')!.random.int(3, 6);
      state.report = 'injured';
    } else if (maplebirch.get('DeadwoodReblooms')!.random.int(1, 100) <= (moor ? terms.moor_encounter : terms.farm_encounter)) {
      if (maplebirch.get('DeadwoodReblooms')!.random.int(1, 100) <= 60 + state.experience * 0.4) {
        V.alexFarm.lab.lurkersCaged = (V.alexFarm.lab.lurkersCaged ?? 0) + 1;
        if (!(V.alexFarm.lab.daysUntilNextPhial > 0)) V.alexFarm.lab.daysUntilNextPhial = 7;
        state.caught++;
        state.report = 'caught';
      } else state.report = 'escaped';
    } else state.report = 'empty';
  }

  // 日志只读当前收货工厂的货量和余额，不推进生产。
  public get unpaid(): boolean {
    return !!this.shipment(Time.days)?.unpaid;
  }

  private shipment(day: number, settle = false) {
    const state = this.state;
    if (state.destination === null || !this.orchard.carrier || V.alexFarm.assault.happenedWhilePcAway || V.alexFarm.assault.fight || V.alexFarm.assault.daysUntilNext === 0 || Weather.bloodMoon)
      return;
    const finance = this.orchard.core.get('Finance');
    if (!finance || !V.Finance.bank.debit_card) return;
    const factory = V.Finance.industry.factories[state.destination];
    if (!factory?.owned || !factory.laboratory.installed || factory.ready_day > day) return;
    // 收货前结清此前厂房日期，不能把今天到的原液倒填进过去的自动生产。
    if (settle) {
      finance.company.advance(day);
      finance.industry.advance(day);
    }
    const amount = Math.clamp(Math.min(V.alexFarm.lab.phialsStored ?? 0, finance.industry.laboratory.terms.maximum_batch - factory.laboratory.raw.phial), 0, 3);
    if (amount > 0) return { factory, amount, unpaid: factory.cash < factory.reserve + terms.haul_fee };
  }

  private deliver(day: number): void {
    const shipment = this.shipment(day, true);
    if (!shipment || shipment.unpaid) return;
    const { factory, amount } = shipment;
    V.alexFarm.lab.phialsStored -= amount;
    factory.laboratory.raw.phial += amount;
    factory.cash -= terms.haul_fee;
    factory.spent += terms.haul_fee;
    this.state.delivered += amount;
  }
}
