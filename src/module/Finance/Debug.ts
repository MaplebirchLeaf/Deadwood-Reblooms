import type { Fund } from './Community/Donations';
import type Finance from '../Finance';
import Debug from '../DeadwoodReblooms/Debug';
import courtship from '../Romance/Courtship/Debug';
import defaults from './Defaults';
import type { Product } from './Industry/Industry';

const scenes = /^Deadwood Reblooms (?:Adrian|Financial Centre|Finance |Casino|Company|Factory|Property|Forest Lake|Insurance|Business Loan|Mortgage)/;

const home = /^Deadwood Reblooms (?:Property |Finance Blackjack(?: Rules)?$)/;

export default class FinanceDebug {
  public constructor(private readonly finance: Finance) {}

  public register(): void {
    Debug.register('Finance', {
      title: ['Finance', '金融'],
      journal: "<<run maplebirch.get('Finance').debug.journal()>>",
      traits: "<<deadwood-reblooms-debug-finance 'traits'>>",
      tests: [
        ['Rebuke tentacles', '呵斥触手', 'rebuke'],
        ['Elite account', '至臻账户', 'private'],
        ['Financial centre', '金融中心', 'centre'],
        ['Adrian’s missing £50', '阿德里安的五十镑差额', 'adrian-till'],
        ['Adrian’s unease', '阿德里安的顾虑', 'adrian-risk'],
        ['Adrian’s flat', '阿德里安的公寓', 'adrian-flat'],
        ['A date with Adrian', '阿德里安约会', 'adrian-date'],
        ['Living with Adrian', '与阿德里安同住', 'adrian-home'],
        ['Avery at home after dinner out', '艾弗里 · 餐厅约会后', 'avery-dinner'],
        ['Gambling room', '赌馆', 'casino'],
        ['Lounge at 23:55', '赌馆休息区 · 23:55', 'lounge'],
        ['Science class and library', '科学课与图书馆', 'donation-school'],
        ['Try the monitor', '医院试用监护仪', 'donation-hospital'],
        ['Soup kitchen shifts', '施粥所帮工与换班', 'donation-temple'],
        ['Orphanage towels', '孤儿院分毛巾', 'donation-orphanage'],
        ['Glide from the balcony', '二层阳台 · 尝试滑翔', 'glide'],
        ['Fly from the roof', '商业街屋顶 · 飞往街道', 'flight'],
        ['Sluice Manor', '水闸庄园', 'sluice'],
        ...(this.finance.core.get('Romance')
          ? [
              ['Sluice Manor · Invite Remy to join Wren', '水闸庄园 · 伦恩入住后邀请雷米', 'sluice-invite'],
              ['Sluice Manor · Invite Wren to join Remy', '水闸庄园 · 雷米入住后邀请伦恩', 'sluice-wren'],
              ['Sluice Manor · Wren picks the second driver', '水闸庄园 · 伦恩挑车夫', 'sluice-carriage'],
              ['Sluice Manor · Wren hasn’t heard about the escape', '水闸庄园 · 逃脱后还没告诉伦恩', 'sluice-escape'],
              ['Sluice Manor · Wren handed you over', '水闸庄园 · 牌局后被伦恩交给守卫', 'sluice-cards'],
              ['Sluice Manor · You’ve told Wren about the farm', '水闸庄园 · 已告诉伦恩地下农场的事', 'sluice-confided'],
              ['Sluice Manor · The old key at riding school', '水闸庄园 · 换锁后在骑术学校重逢', 'sluice-lock'],
              ['Sluice Manor · Offer Remy a new key', '水闸庄园 · 把新钥匙交给雷米', 'sluice-rekey'],
              ['Sluice Manor · Wren hears a knock', '水闸庄园 · 伦恩听见敲门声', 'sluice-knock'],
              ['Sluice Manor · Remy returns', '水闸庄园 · 雷米回来后的暗号', 'sluice-return']
            ]
          : []),
        ['Lakeside Manor', '湖畔庄园', 'lakeside'],
        ['Credit card repayment', '信用卡还款', 'bank-payment'],
        ['Limit orders', '证券挂单', 'securities-order'],
        ['Buy a property', '购买房产', 'purchase'],
        ['Property management', '物业管理', 'management'],
        ['Rental claim', '出租房理赔', 'rental-leak'],
        ['Lease or buy a workshop', '承包与购厂', 'factory-purchase'],
        ['Workshop orders', '工厂接单', 'factory-orders'],
        ['Processing and sales', '加工与销售', 'factory-lab'],
        ['Factory floor', '工厂车间', 'factory-work'],
        ['Insured repairs', '工厂维修理赔', 'factory-repair'],
        ['Unpaid wages', '工厂欠薪', 'factory-payroll'],
        ['Supply and collection', '供货与催款', 'company-contract'],
        ['Apply for listing', '公司上市', 'company-listing'],
        ['Corporate expansion', '企业扩张', 'company-expansion'],
        ['Appoint the CEO', '首席执行官任命', 'company-appointment'],
        ['Reserve a joint order', '预约联合供货', 'company-reserve'],
        ['Supply order', '联合供货', 'company-supply'],
        ['Skyscraper funding', '摩天大楼出资与赶工', 'company-tower'],
        ['The Elk’s Gift · all leads', '麋鹿恩赐 · 带齐线索赴宴', 'ritual'],
        ['The Elk’s Gift · no leads', '麋鹿恩赐 · 无线索赴宴', 'ritual-blind'],
        ['The Elk’s Gift · Harper’s question', '麋鹿恩赐 · 哈珀把脉', 'ritual-pulse'],
        ['The Elk’s Gift · night lorries', '麋鹿恩赐 · 雷米的夜班车', 'ritual-freight'],
        ['The Elk’s Gift · Bailey’s call', '麋鹿恩赐 · 只听过贝利的电话', 'ritual-bailey'],
        ['The Elk’s Gift · visit Harper after refusing', '麋鹿恩赐 · 拒绝把脉后再见哈珀', 'ritual-harper'],
        ['The Elk’s Gift · Harper remembers the missing pulse', '麋鹿恩赐 · 哈珀提起那晚没有脉搏的事', 'ritual-still'],
        ['Vote on a dividend', '董事会分红', 'company-dividend']
      ].map(([en, cn, scene]) => [en, cn, `<<deadwood-reblooms-debug-finance '${scene}'>>`])
    });
  }

  // 只在原版日志内容渲染期间使用示例数据，不触发时间、成就或付款。
  public journal(): void {
    const day = Math.floor(Time.days);
    const sample = structuredClone(defaults);
    Debug.journal('<<deadwood-reblooms-finance-notes>>', { Finance: sample }, () => {
      Object.assign(sample.bank, {
        opened: true,
        credit_debt: 6500,
        credit_due_day: day + 2,
        loan_debt: 50000,
        loan_payment: 10000,
        loan_next_payment_day: day + 4,
        loan_due_day: day + 30,
        loan_interest_last_day: day
      });
      sample.collection.advance = { source: 'casino', amount: 60000, due_day: day + 3 };
      sample.orphanage.offer = this.finance.orphanage.prices;
      sample.adrian.career = 3;
      sample.adrian.till = 'covered';
      Object.assign(sample.company, { name: lanSwitch('Riverside Supply', '河畔商行'), office: true, rent_day: day + 4, agreement: true });
      Object.assign(sample.company.avery, { invited: true, date_state: 'scheduled', date_day: day + 1 });
      sample.company.ascension.stage = 'recognized';
      sample.company.suite.signed = true;
      for (const site of this.finance.industry.terms.sites) {
        const factory = sample.industry.factories[site.id];
        factory.owned = 'old';
        factory.ready_day = day + site.id;
        if (!site.id) factory.wage_arrears = this.finance.industry.terms.wage * 3;
      }
      for (const { id } of this.finance.realEstate.properties) {
        sample.real_estate.owned[id] = true;
        this.finance.realEstate.managementFor(id);
      }
      sample.real_estate.management.cliff.rented = true;
      sample.real_estate.management.sluice.ready_day = day + 2;
      sample.real_estate.management.barb.auction_day = day + 3;
      sample.real_estate.mortgage = {
        purpose: 'purchase',
        property_id: 'domus',
        outstanding: 6400000,
        arrears: 0,
        weekly_payment: 400000,
        weekly_rate: 0.0025,
        next_payment_day: day + 5,
        last_interest_day: day,
        last_day: day,
        maturity_day: day + 90,
        stage: 'current',
        notice_day: null,
        frozen_day: null,
        bailey_pending: false,
        fight_used: false
      };
      Object.assign(sample.donations.total, { school: 10000, hospital: 10000, orphanage: 10000, temple: 10000 });
    });
  }

  private counter(test: string): string {
    const { Finance, money, id } = V;
    const history = clone({ npcMemories: V.npcMemories, moneyStats: V.moneyStats, npc: V.maplebirch.npc });
    const people = ['Adrian', 'Marlow'].map(name => [name, clone(C.npc[name])] as const);
    const elite = test === 'private';
    Debug.start(elite ? 'Banking' : 'Finance', elite ? /^Deadwood Reblooms (?:Financial Centre (?:Bank\b|Share Loan)|Business Loan)/ : scenes, () => {
      Object.assign(V, { Finance, money, id, npcMemories: history.npcMemories, moneyStats: history.moneyStats });
      V.maplebirch.npc = history.npc;
      for (const [name, npc] of people) Object.assign(C.npc[name], npc);
      // 离开测试时，目标段落的存档快照已经建立。
      this.finance.core.SugarCube.Wikifier.wikifyEval('<<run updateMoment("Finance", "money", "id", "moneyStats", "npcMemories", "maplebirch", "NPCName")>>');
    });
    V.Finance = structuredClone(defaults);
    V.money = 100000;
    V.id = 1;
    const day = Math.floor(Time.days);
    this.finance.market.advance(day);
    const { bank, brokerage } = V.Finance;
    if (test === 'centre') return 'Deadwood Reblooms Financial Centre';
    this.finance.bank.open();
    this.finance.bank.debit();
    if (elite) {
      bank.account_tier = 'private';
      bank.balance = this.finance.terms.account_tiers.private.balance * 100;
      return 'Deadwood Reblooms Financial Centre Bank';
    }
    if (test === 'bank-payment') {
      Object.assign(bank, { credit_card: true, credit_debt: 6500, credit_due_day: day + 1, balance: 6500 });
      return 'Deadwood Reblooms Financial Centre Bank Credit';
    }
    this.finance.market.open();
    brokerage.cash = 1000000;
    brokerage.holdings.AVY = 100;
    brokerage.costs.AVY = 100 * V.Finance.market.prices.AVY;
    return 'Deadwood Reblooms Financial Centre Securities Orders';
  }

  private dinner(): string {
    Debug.isolate(
      'Finance',
      /^Deadwood Reblooms Property Daily(?: Finish)?$/,
      ['Finance', 'dateCount', 'loveInterest', 'averyromance', 'averyragerevealed', 'averySeen', 'npcMemories', 'NPCList', 'daily', 'weatherObj', 'stress', 'location', 'outside', 'phase'],
      ['Avery']
    );
    Time.setTime(22, 10);
    this.finance.core.SugarCube.Wikifier.wikifyEval("<<initnpc 'Avery'>><<endevent>>");
    Object.assign(C.npc.Avery, { state: 'active', love: 60, rage: 0 });
    V.dateCount.Avery = 1;
    V.loveInterest.primary = 'Avery';
    V.averyromance = 1;
    V.stress = 0;
    const estate = (V.Finance.real_estate = structuredClone(defaults.real_estate));
    estate.owned.high = true;
    estate.residents.high = ['Avery'];
    this.finance.realEstate.managementFor('high');
    this.finance.realEstate.visit('high');
    estate.life.daily_day = Math.floor(Time.days);
    estate.life.daily = { day: estate.life.daily_day, property: 'high', kind: 'resident', variant: 2, partner: 'Avery', role: null, choice: null };
    return 'Deadwood Reblooms Property Daily';
  }

  private sluice(test: string): string | undefined {
    const { core, realEstate } = this.finance;
    const romance = core.get('Romance');
    if (!romance) return;
    Debug.isolate('Finance', /^(?:Riding School$|Smuggler Pub Wren(?: Approach)?$|Deadwood Reblooms (?:Property |Rural |Sluice |Company (?:Remy|Wren)|Finance Blackjack))/);
    const invite = test === 'sluice-invite';
    const pub = test === 'sluice-wren';
    const changed = ['sluice-lock', 'sluice-rekey', 'sluice-knock'].includes(test);
    const escaped = changed || ['sluice-escape', 'sluice-cards', 'sluice-confided', 'sluice-return'].includes(test);
    V.badEndStats = V.badEndStats.filter((entry: { source: string }) => entry.source !== 'Underground Farm');
    const bar = courtship('wrenPartner');
    const school = courtship(escaped ? 'remyEscape' : 'remyPaddock');
    const day = Time.date.getNextWeekdayDate(pub ? 7 : 3).midnight;
    const schoolVisit = invite || test === 'sluice-lock' || test === 'sluice-rekey';
    const at = (days: number, hour: number) => new DateTime(day).addDays(days).addHours(hour);
    const start = pub ? at(0, 18) : schoolVisit ? at(0, 10) : at(0, 23).addMinutes(10);
    Debug.date(start);
    if (V.worn.face.type.includes('gag')) V.worn.face = clone(setup.clothes.face[0]);
    core.SugarCube.Wikifier.wikifyEval('<<upperwear "school shirt">><<lowerwear "school trousers">><<exposure>>');
    Object.assign(V.loveInterest, { primary: 'Wren', secondary: 'Remy', tertiary: 'None' });
    if (V.loveInterestList) V.loveInterestList = ['Wren', 'Remy'];
    V.awareness = Math.max(V.awareness, 300);
    V.awarelevel = Math.max(V.awarelevel, 2);
    const wren = core.npc.memory('Wren');
    wren.delete('deadwood-reblooms:sluice');
    core.npc.memory('Remy').delete('deadwood-reblooms:sluice');
    V.alexFarm.assault.daysUntilNext = 3;
    wren.add('deadwood-reblooms:live-cargo');
    if (test === 'sluice-carriage') {
      core.npc.memory('Remy').record('deadwood-reblooms:carriage', 'horse');
      romance.courtship.wren.report();
    }
    if (test === 'sluice-cards') {
      romance.courtship.remy.stay!.reasonStart = 'cardCheating';
      core.npc.memory('Remy').delete('deadwood-reblooms:returned');
    }
    if (test === 'sluice-confided' || test === 'sluice-return') romance.courtship.wren.hand('confide');
    if (changed) {
      Time.setDate(at(-2, 23));
      wren.record('deadwood-reblooms:sluice', 'key', romance.courtship.remy.evening);
      if (test !== 'sluice-lock') {
        Time.setDate(at(-1, 10));
        V.remy.lastMetAt = 'ridingSchool';
        C.npc.Remy.suspicion = 20;
        core.npc.memory('Remy').record('deadwood-reblooms:sluice', 'old');
        romance.courtship.remy.answer('open');
      }
      if (test === 'sluice-knock') {
        Time.setDate(at(0, 10));
        realEstate.rural.sluice.invite();
      }
      Time.setDate(start);
      if (core.get('Equipment')) {
        V.Equipment.phone.owned = true;
        V.Equipment.phone.threads.Wren = [{ topic: 'number', at: at(-3, 12).timeStamp }];
        delete V.Equipment.phone.calls.Wren;
      }
    }
    if (test === 'sluice-return') {
      V.remy.lastMetAt = 'ridingSchool';
      C.npc.Remy.suspicion = 20;
      romance.courtship.remy.answer('open');
      realEstate.rural.sluice.invite();
      V.stress = 300;
    }
    const estate = (V.Finance.real_estate = structuredClone(defaults.real_estate));
    Object.assign(V.Finance.casino, { guest_night: this.finance.casino.night, wren_visit: false });
    if (V.avery_mansion) V.avery_mansion.schedule = 'home';
    estate.owned.sluice = true;
    estate.residents.sluice = schoolVisit ? ['Wren'] : pub ? ['Remy'] : ['Wren', 'Remy'];
    realEstate.managementFor('sluice');
    if (pub) return bar;
    if (schoolVisit) return school;
    realEstate.visit('sluice');
    estate.life.daily_day = Math.floor(Time.days);
    return 'Deadwood Reblooms Property Home';
  }

  public start(test: string): string | undefined {
    Debug.stop();
    if (test.startsWith('sluice-')) return this.sluice(test);
    if (test === 'avery-dinner') return this.dinner();
    if (test === 'casino' || test === 'lounge') {
      Debug.isolate('Casino', /^Deadwood Reblooms (?:Casino .*|Finance (?:Casino|Holdem|Three Card|Blackjack(?: Rules)?))$/);
      const lounge = test === 'lounge';
      if (lounge) Time.setTime(23, 55);
      else Time.setTime(20, 0);
      for (const slot of ['handheld', 'handheld_left']) if (V.worn[slot]?.streetWeapon) V.worn[slot] = clone(setup.clothes[slot][0]);
      if (V.worn.face.type.includes('gag')) V.worn.face = clone(setup.clothes.face[0]);
      this.finance.core.SugarCube.Wikifier.wikifyEval('<<unbindtemp>><<upperwear "school shirt">><<lowerwear "school trousers">><<exposure>>');
      Object.assign(V, { id: 1, money: lounge ? 1000 : 100000, stress: 0, tiredness: 0, promiscuity: 60, phase: 0 });
      V.Finance = structuredClone(defaults);
      this.finance.market.advance(Math.floor(Time.days));
      V.Finance.casino.chips = lounge ? 1000 : this.finance.casino.options.holdem.salon_buy_ins[0] + 100000;
      C.npc.Marlow.rage = 0;
      this.finance.bank.open();
      this.finance.bank.debit();
      V.Finance.bank.balance = 100000;
      return lounge ? 'Deadwood Reblooms Casino Lounge' : 'Deadwood Reblooms Finance Casino';
    }
    if (test === 'glide' || test === 'flight') {
      Debug.isolate('Finance', home);
      const attempt = test === 'glide';
      const id = attempt ? 'danube' : 'high';
      V.Finance.real_estate = structuredClone(defaults.real_estate);
      V.Finance.real_estate.owned[id] = true;
      this.finance.realEstate.managementFor(id);
      this.finance.realEstate.visit(id);
      Object.assign(V, {
        harpy: attempt ? 0 : 6,
        birdbuild: attempt ? 0 : 100,
        angel: attempt ? 6 : 0,
        angelbuild: attempt ? 100 : 0,
        birdFly: attempt ? 0 : 1,
        birdGlide: 0,
        plucked: 0,
        pain: 0,
        willpower: V.willpowermax,
        phase: 0
      });
      delete V.daily.glideScared;
      return attempt ? 'Deadwood Reblooms Property Balcony' : 'Deadwood Reblooms Property Outdoor';
    }
    if (['centre', 'private', 'bank-payment', 'securities-order'].includes(test)) return this.counter(test);
    if (test.startsWith('ritual')) return this.ritual(test);
    if (test === 'rebuke') {
      const { stage } = V.Finance.company.ascension;
      Debug.start('Finance', /^Hypnotist Test Tentacles$/, () => {
        V.Finance.company.ascension.stage = stage;
      });
      V.Finance.company.ascension.stage = 'ascended';
      V.molestationstart = 1;
      return 'Hypnotist Test Tentacles';
    }
    if (test.startsWith('donation-')) {
      const fund = test.slice('donation-'.length) as Fund;
      const { donations } = this.finance;
      const original = V.Finance.donations;
      Debug.start('Donations', /^Deadwood Reblooms Donation /, () => {
        V.Finance.donations = original;
      });
      V.Finance.donations = structuredClone(defaults.donations);
      const project = donations.rules.projects[fund];
      V.Finance.donations.total[fund] = V.Finance.donations.named[fund] = project.goal;
      donations.delivery(fund).ordered_at = Time.date.timeStamp - project.days * TimeConstants.secondsPerDay;
      return 'Deadwood Reblooms Donation Visit';
    }
    const day = Math.floor(Time.days);
    const { realEstate, industry, company, insurance } = this.finance;
    const homes = test === 'purchase' || test === 'management' ? realEstate.properties.filter(house => !house.tenure) : [];
    if (test.startsWith('company-') || test.startsWith('factory-')) {
      const tower = test === 'company-tower';
      const scope = /^Deadwood Reblooms (?:Company |Factory(?: |$)|Harper Laboratory$|Shareholder |Financial Centre Securities)/;
      Debug.isolate('Finance', scope, tower ? undefined : ['Finance', 'id', 'avery_fate', ...(test === 'factory-lab' ? ['npcMemories'] : [])]);
      V.Finance = structuredClone(defaults);
      if (test.startsWith('company-')) V.avery_fate = '';
      if (tower) {
        if (!V.avery_mansion) this.finance.core.SugarCube.Wikifier.wikifyEval('<<avery_mansion_init>>');
        V.avery_tower = { stage: 0, progress: 24, intro: 1, effects: [] };
      }
      this.finance.market.advance(day);
    } else if (test === 'purchase' && homes.every(house => realEstate.owns(house.id))) {
      const original = V.Finance;
      V.Finance = structuredClone(defaults);
      this.finance.market.advance(day);
      Debug.start('Finance', /^Deadwood Reblooms Property Sales$/, () => {
        V.Finance = original;
      });
    } else if (test !== 'traits') {
      Debug.start('Finance', scenes);
    }
    const { bank, brokerage, casino, orphanage, real_estate: estate } = V.Finance;
    V.id = Math.max(1, V.id);
    if (test === 'traits') {
      const { board, shareholders } = company;
      V.Finance.company.name ||= lanSwitch('Riverside Supply', '河畔商行');
      if (!V.Finance.company.office) {
        V.Finance.company.office = true;
        V.Finance.company.rent_day = day + 7;
      }
      V.Finance.company.board.listed_day ??= day;
      V.Finance.company.board.appointment_day ??= day;
      board.dividends.start();
      V.Finance.company.ascension.stage = 'recognized';
      V.Finance.company.shareholders.board = true;
      brokerage.opened = bank.opened = true;
      brokerage.holdings.AVY = (brokerage.holdings.AVY ?? 0) + Math.max(0, Math.floor(V.Finance.market.shares.AVY.total / 2) + 1 - shareholders.held);
      orphanage.pc_bought_out = true;
      casino.statistics.successful_peeks = Math.max(casino.statistics.successful_peeks, this.finance.casino.options.cardsharp_peeks);
      casino.trained = true;
      casino.good_shifts = Math.max(casino.good_shifts, 10);
      casino.shifts = Math.max(casino.shifts, casino.good_shifts);
      V.fame.business = Math.max(V.fame.business, 400);
      const { donations } = this.finance;
      if (!donations.customers.length) {
        const { goal, days } = donations.rules.projects.school;
        V.Finance.donations.total.school = Math.max(goal, V.Finance.donations.total.school);
        V.Finance.donations.named.school = Math.max(donations.rules.named_minimum, V.Finance.donations.named.school);
        Object.assign(donations.delivery('school'), { ordered_at: Time.date.timeStamp - days * TimeConstants.secondsPerDay, followed: true });
      }
      return;
    }
    if (test.startsWith('adrian-')) {
      this.finance.core.SugarCube.Wikifier.wikifyEval("<<initnpc 'Adrian'>>");
      Object.assign(C.npc.Adrian, { state: 'active', rage: 0, love: 60, lust: 35 });
      Object.assign(V.Finance.adrian, { last_offence: '', last_date: -1, till: 'reported' });
      if (test === 'adrian-till') {
        V.Finance.adrian.till = '';
        V.money = Math.max(V.money, 5000);
        return 'Deadwood Reblooms Adrian';
      }
      if (test === 'adrian-risk') {
        C.npc.Adrian.rage = 15;
        V.Finance.adrian.last_offence = 'pressure';
        return 'Deadwood Reblooms Adrian';
      }
      if (test === 'adrian-flat') return 'Deadwood Reblooms Adrian Visit';
      if (test === 'adrian-date') {
        this.finance.core.SugarCube.Wikifier.wikifyEval("<<tending_give 'bread' 1>>");
        return 'Deadwood Reblooms Adrian';
      }
      const original = estate;
      Debug.start('Adrian', home, () => {
        V.Finance.real_estate = original;
      });
      V.Finance.real_estate = structuredClone(defaults.real_estate);
      V.Finance.real_estate.owned.high = true;
      V.Finance.real_estate.residents.high = ['Adrian'];
      V.Finance.real_estate.life.days['bath-finished:high:Adrian'] = day;
      realEstate.visit('high');
      realEstate.meetResident('Adrian', 'high');
      return 'Deadwood Reblooms Property Evening Together';
    }
    if (test === 'sluice' || test === 'lakeside') {
      estate.owned[test] = true;
      const house = realEstate.managementFor(test);
      if (test === 'lakeside' && !house.upgrades.includes('greenhouse')) house.upgrades.push('greenhouse');
      realEstate.visit(test);
      return 'Deadwood Reblooms Property Home';
    }
    bank.opened = bank.debit_card = true;
    const funds = (amount: number) => {
      bank.balance += Math.max(0, amount - this.finance.availableBank);
    };
    switch (test) {
      case 'purchase':
      case 'management': {
        funds(homes.reduce((sum, house) => sum + house.price, 0));
        if (test === 'purchase') return 'Deadwood Reblooms Property Sales';
        for (const home of homes) {
          estate.owned[home.id] = true;
          delete realEstate.managementFor(home.id).ready_day;
        }
        return 'Deadwood Reblooms Property Management';
      }
      case 'rental-leak': {
        const house = realEstate.managementFor('cliff');
        estate.owned.cliff = house.rented = true;
        estate.tenant_property = 'cliff';
        house.rental_issue = { type: 'leak', day, rent: realEstate.rental.weekly('cliff') };
        V.Finance.insurance.policies['rental:cliff'] = [{ start_day: day, end_day: day + insurance.terms.term_days, paid: 0 }];
        funds(100000);
        return 'Deadwood Reblooms Property Tenant';
      }
      case 'factory-purchase':
        funds(industry.purchasePrice.new + industry.terms.reserve * 5);
        V.Finance.industry.worked = true;
        return 'Deadwood Reblooms Factory Purchase';
      case 'factory-orders':
      case 'factory-lab': {
        const plant = industry.current;
        Object.assign(plant, {
          owned: 'new',
          purchase_price: industry.purchasePrice.new,
          workers: 8,
          manager: true,
          line_limit: 3,
          lines: ['packaging', 'metalwork'],
          cash: 5000000,
          ready_day: day,
          last_day: day
        });
        if (test === 'factory-lab') {
          V.avery_fate = '';
          Memories.Harper.add('metAsDoctor');
          Memories.Harper.add('metAtRemysFarm');
          Object.assign(plant.laboratory, {
            installed: true,
            technician: true,
            raw: { flower: 10, phial: 8 },
            batches: [{ expires_day: day + 28, units: 140, taint: 0 }],
            offers: [{ id: plant.next_id++, buyer: 'compound', units: 80, price: industry.laboratory.terms.compound_price, deadline: day + 6, pay_day: 0, outcome: 'paid', total: 0 }]
          });
          return 'Deadwood Reblooms Factory Laboratory';
        }
        plant.offers = industry.terms.products
          .filter(p => p.id !== 'crates')
          .map(p => ({
            id: plant.next_id++,
            product: p.id as Product,
            customer: p.customers[0],
            batches: 14,
            materials: p.materials * 14,
            total: p.price * 14,
            deadline: day + 7,
            outcome: 'paid',
            progress: 0
          }));
        plant.offer_week = Math.floor(day / 7);
        return 'Deadwood Reblooms Factory Orders';
      }
      case 'factory-work':
      case 'factory-repair':
      case 'factory-payroll': {
        const factory = industry.current;
        factory.owned = 'old';
        factory.lines = ['packaging'];
        factory.purchase_price = industry.purchasePrice.old;
        factory.ready_day = factory.last_day = day;
        factory.workers = Math.max(3, factory.workers);
        factory.cash = Math.max(1000000, factory.cash, factory.overhead_arrears + factory.wage_arrears);
        factory.issue = null;
        if (test === 'factory-payroll') {
          factory.wage_arrears ||= industry.terms.wage * 3;
        } else {
          factory.wage_arrears = factory.overhead_arrears = 0;
          if (test === 'factory-work') {
            factory.morale = 60;
            factory.lunch_day = -1;
            if (!factory.order || factory.order.progress >= factory.order.batches) {
              const product = industry.terms.products.find(item => item.id === factory.lines[0]) ?? industry.terms.products[0];
              if (!factory.lines.length) factory.lines.push(product.id as Product);
              const batches = 6;
              factory.order = {
                id: factory.next_id++,
                product: product.id as Product,
                customer: product.customers[0],
                batches,
                progress: 0,
                materials: batches * product.materials,
                total: batches * product.price,
                deadline: day + 5,
                outcome: 'paid'
              };
            }
            return 'Deadwood Reblooms Factory Floor';
          }
          V.Finance.insurance.policies['factory:' + factory.site] = [{ start_day: day, end_day: day + insurance.terms.term_days, paid: 0 }];
          factory.issue = { type: 'machine', origin: 'routine', day, cost: industry.terms.risks.machine, seen: false };
        }
        return 'Deadwood Reblooms Factory Trouble';
      }
      default:
        funds(company.board.terms.fee);
        return this.company(test, day);
    }
  }

  private ritual(test: string): string {
    const { Wikifier } = this.finance.core.SugarCube;
    Debug.isolate('Skyscraper', /^(?:Skyscraper |Deadwood Reblooms (?:Company Ascension Proposal|(?:Remy|Harper) Laboratory$))/);
    const harper = this.finance.core.npc.memory('Harper');
    harper.delete('deadwood-reblooms:pulseDiscussed');
    harper.delete('deadwood-reblooms:stillAtTower');
    if (!V.avery_mansion) Wikifier.wikifyEval('<<avery_mansion_init>>');
    V.Finance = structuredClone(defaults);
    const day = Math.floor(Time.days);
    this.finance.market.advance(day);
    this.company('company-tower', day);
    const { shareholders } = this.finance.company;
    const state = V.Finance.company;
    state.board.appointment_day = day;
    state.avery.invited = true;
    state.shareholders.funded_stages = shareholders.terms.tower_stages.map(part => part.stage);
    state.ascension.prepared_day = day - 1;
    if (test !== 'ritual-blind') state.ascension.clues = ['road', 'bank', 'equipment'];
    if (['ritual-freight', 'ritual-bailey', 'ritual-harper', 'ritual-still'].includes(test)) {
      const { industry } = this.finance;
      Time.setTime(11, 0);
      Object.assign(V, { id: 1, stress: 0, exposed: 0, avery_fate: 'ascended' });
      V.alexFarm.stage = 9;
      industry.current.laboratory.installed = true;
      Object.assign(state.ascension, { stage: 'recognized', pulse: 'refused' });
      if (test === 'ritual-harper' || test === 'ritual-still') {
        Wikifier.wikifyEval('<<initnpc "Harper">><<endevent>>');
        Object.assign(C.npc.Harper, { init: 1, state: 'active' });
        Memories.Harper.add('metAsDoctor');
        if (test === 'ritual-still') {
          state.ascension.pulse = 'alone';
          harper.add('deadwood-reblooms:stillAtTower');
        }
        return 'Deadwood Reblooms Harper Laboratory';
      }
      if (test === 'ritual-bailey') state.ascension.clues = ['bailey', 'bank', 'equipment'];
      Wikifier.wikifyEval('<<initnpc "Remy">><<endevent>>');
      Object.assign(C.npc.Remy, { init: 1, state: 'active' });
      Memories.Remy.add('metAtRidingSchool');
      this.finance.core.npc.memory('Remy').delete(industry.laboratory.freight);
      Object.assign(V, { location: 'riding_school', outside: 1 });
      Object.assign(V.Finance.industry.distribution, {
        pressure_until: day + industry.laboratory.terms.pressure_days,
        pressure_level: 1,
        independent_sales: industry.laboratory.terms.pressure_threshold
      });
      return 'Deadwood Reblooms Remy Laboratory';
    }
    Object.assign(V, { avery_tower: { intro: 1, stage: 3, progress: 100, effects: [] }, avery_fate: '', fake_artefact: false, silenceNotifications: true, willpower: V.willpowermax });
    if (test === 'ritual-pulse') {
      V.avery_fate = 'ascended';
      state.ascension.stage = 'ascended';
      return 'Skyscraper Ascend 2';
    }
    return 'Skyscraper Party 11';
  }

  public get inRitual(): boolean {
    return Debug.testing('Skyscraper');
  }

  private company(test: string, day: number): string {
    const { company, industry } = this.finance;
    const { board } = company;
    const state = V.Finance.company;
    state.name ||= lanSwitch('Riverside Supply', '河畔商行');
    state.office = V.Finance.brokerage.opened = true;
    state.rent_day = Math.max(state.rent_day, day + 7);
    for (const role of [state.staff.sales, state.staff.accountant]) {
      Object.assign(role, { employed: true, arrears: 0, unpaid_since: -1, quit: false, pay_day: day + 7 });
    }
    const single = test === 'company-listing' || test === 'company-expansion';
    for (const site of industry.terms.sites) {
      const factory = V.Finance.industry.factories[site.id];
      if (single && site.id) continue;
      Object.assign(factory, {
        owned: 'old',
        purchase_price: industry.terms.purchase.old * site.multiplier,
        ready_day: day,
        last_day: day,
        manager: true,
        workers: site.workers,
        cash: 5000000,
        lines: [site.programme_line],
        paid: { HSC: 1 }
      });
    }
    state.completed = company.terms.partner_contracts;
    if (test === 'company-contract') {
      state.agreement = true;
      state.policy = 'price';
      state.contract = { site: 2, id: 0, stage: 'disputed', credit: true, due: company.quote.total, pay_day: day, advance: 0 };
      return 'Deadwood Reblooms Company Office';
    }
    if (test === 'company-listing') return 'Deadwood Reblooms Company Listing';
    const last = day - board.terms.meeting_interval;
    V.Finance.company.board.issue_price = board.issuePrice;
    V.Finance.company.board.listed_day = last;
    this.finance.market.advance(day);
    if (test === 'company-expansion') {
      V.Finance.company.board.capital = industry.terms.purchase.new * 2;
      return 'Deadwood Reblooms Company Operations';
    }
    if (test === 'company-appointment') {
      V.Finance.company.board.next_meeting_day = day;
      return 'Deadwood Reblooms Company Boardroom';
    }
    if (test === 'company-tower') {
      V.Finance.brokerage.holdings.AVY = Math.floor(V.Finance.market.shares.AVY.total / 2) + 1;
      V.Finance.company.shareholders.treasury = company.shareholders.terms.tower_stages[0].budget * 2;
      return 'Deadwood Reblooms Shareholder Skyscraper';
    }
    V.Finance.company.board.appointment_day = last;
    state.operations.cash = Math.max(10000000, state.operations.cash);
    board.dividends.start();
    if (test === 'company-supply' || test === 'company-reserve') {
      if (test === 'company-reserve') {
        for (const factory of industry.owned) factory.automatic = true;
        company.take(2, false);
      }
      return 'Deadwood Reblooms Company Operations';
    }
    const gain = board.shares.total * 800;
    const [plant] = industry.owned;
    plant.earned += gain;
    plant.cash += gain;
    return 'Deadwood Reblooms Company Boardroom';
  }
}
