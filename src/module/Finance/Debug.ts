import type { Fund } from './Community/Donations';
import type Finance from '../Finance';
import Debug from '../DeadwoodReblooms/Debug';
import courtship from '../Romance/Courtship/Debug';
import defaults from './Defaults';
import { pressure } from './Rules';
import type { Product } from './Industry/Industry';

const scenes = /^Deadwood Reblooms (?:Adrian|Financial Centre|Finance |Casino|Company|Factory|Property|Forest Lake|Insurance|Business Loan|Mortgage)/;

const home = /^Deadwood Reblooms (?:Property |Finance Blackjack(?: Rules)?$)/;

const households: Record<string, [string, string]> = {
  'kylar-first': ['Kylar', 'Sydney'],
  'kylar-waiting': ['Kylar', 'Sydney'],
  'robin-rooms': ['Robin', 'Sydney'],
  'sydney-first': ['Sydney', 'Kylar'],
  'kylar-robin': ['Kylar', 'Robin'],
  'robin-away': ['Robin', 'Kylar'],
  'robin-whitney': ['Robin', 'Whitney'],
  'kylar-whitney': ['Kylar', 'Whitney'],
  'sydney-whitney': ['Sydney', 'Whitney'],
  'robin-sydney': ['Robin', 'Sydney'],
  'robin-adrian': ['Robin', 'Adrian'],
  'whitney-adrian': ['Whitney', 'Adrian']
};

export default class FinanceDebug {
  public constructor(private readonly finance: Finance) {}

  // 只在原版日志内容渲染期间使用示例数据，不触发时间、成就或付款。
  private bluff(): string {
    const table = V.Finance.casino.holdem;
    const deck = window.deck();
    // 河牌圈只剩两人。玩家 J 高，熟客 K 高，跟注会输，加注能逼退熟客。
    const cards = [
      [14, 32],
      [2, 50],
      [3, 21]
    ];
    table.seats = ['player', 'regular', 'guest_2'].map((name, index) => {
      const total = [50, 80, 10][index];
      return { name, stack: 500 - total, cards: cards[index].map(i => deck[i]), folded: index === 2, street_bet: index === 1 ? 30 : 0, total, acted_at: index === 1 ? 30 : null };
    });
    Object.assign(table, { phase: 'river', joined: true, buy_in: 500, table_size: 3, button: 0, board: [0, 16, 31, 46, 9].map(i => deck[i]), current_bet: 30, last_raise: 30, pending: [0] });
    table.log.push({ seat: 1, action: 'raise', amount: 30 });
    V.Finance.casino.chips -= table.buy_in;
    this.finance.core.get('DeadwoodReblooms')!.random.reset(1000);
    return 'Deadwood Reblooms Finance Holdem';
  }

  public journal(): void {
    const day = Math.floor(Time.days);
    const sample = structuredClone(defaults);
    Debug.journal('Finance', { Finance: sample }, () => {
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
    const avery = ['averyromance', 'averyragerevealed', 'averySeen', 'avery_mansion', 'avery_injury', 'avery_fate'];
    Debug.isolate(
      'Finance',
      /^Deadwood Reblooms Property Daily(?: Finish)?$/,
      ['Finance', 'dateCount', 'loveInterest', ...avery, 'npcMemories', 'NPCList', 'daily', 'weatherObj', 'stress', 'location', 'outside', 'phase'],
      ['Avery']
    );
    Time.setTime(22, 10);
    if (V.avery_mansion) V.avery_mansion.schedule = 'home';
    V.avery_fate = '';
    delete V.avery_injury;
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
    estate.life.daily_day = Time.days;
    estate.life.daily = { property: 'high', kind: 'resident', variant: 2, partner: 'Avery', role: null, choice: null };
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
    Debug.partners('Wren', 'Remy');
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
    estate.life.daily_day = Time.days;
    estate.life.daily = null;
    return 'Deadwood Reblooms Property Home';
  }

  private household(test: string): string {
    const { core, realEstate } = this.finance;
    const names = households[test];
    Debug.isolate('Household', /^(?:Deadwood Reblooms (?:Property .*|Finance Blackjack(?: Rules)?)|Maths Lesson|Canteen|School Library)$/, undefined, names);
    const day = Time.date.getNextWeekdayDate(test === 'robin-rooms' ? 6 : 4).midnight;
    while (!Time.isSchoolDay(day)) day.addDays(7);
    Debug.date(test === 'robin-away' ? day.addHours(20).addMinutes(50) : day.addMinutes(35));
    core.SugarCube.Wikifier.wikifyEval(names.map(name => `<<initnpc '${name}'>>`).join('') + '<<endevent>>');
    Debug.partners(...names);
    Object.assign(V, { stress: 0, pain: 0, tiredness: 0, englishPlay: 'none' });
    const romance = core.get('Romance');
    if (romance) V.Romance = clone(romance.defaults.state);
    for (const name of names) {
      Object.assign(C.npc[name], { state: 'active', love: 75, lust: 0, rage: 0 });
      const memory = core.npc.memory(name);
      for (const key of ['aside', 'rooms', 'dispute', 'maths', 'lunch']) memory.delete(`deadwood-reblooms:${key}`);
      if (name === 'Robin' || name === 'Sydney') memory.delete('deadwood-reblooms:kiln');
    }
    if (names.includes('Robin')) {
      V.robin.romance = true;
      V.robin.punishment.current = 'none';
      V.robin.hurt.daysLeft = 0;
      V.robin.reunion.whichToPlay = undefined;
      V.robin.christmas.invitedPcToUnwrap = false;
      delete V.robin.locationOverride;
      if (test === 'robin-away') V.robin.locationOverride = { location: 'orphanage', during: [21] };
      Object.assign(C.npc.Robin, { dom: 85, trauma: test === 'robin-sydney' ? 35 : 0 });
    }
    if (names.includes('Whitney')) {
      V.whitneyromance = 1;
      delete V.whitneyReunionScene;
      if (V.pillory.tenant.special.name === 'Whitney') V.pillory.tenant.special.name = '';
      if (V.daily.fishing?.fishingPier?.whitney) delete V.daily.fishing.fishingPier.whitney;
    }
    if (names.includes('Adrian')) {
      V.Finance.adrian.last_offence = '';
      core.npc.memory('Adrian').add('romance');
    }
    if (names.includes('Kylar')) {
      V.kylar.romance = V.kylar.stockholm = true;
      V.kylar.searchingForPc = V.kylar.stalking.inProgress = false;
      V.badEndStats = V.badEndStats.filter((entry: { source: string }) => entry.source !== 'Kylar Abduction');
      V.daily.kylar.libraryJealousy = false;
      C.npc.Kylar.rage = test === 'kylar-robin' ? 70 : test === 'sydney-first' ? 10 : 36;
      core.npc.memory('Kylar').delete('deadwood-reblooms:playmates');
      if (test === 'kylar-first') Memories.Kylar.add('jealousOfSydney');
      else Memories.Kylar.delete('jealousOfSydney');
    }
    if (names.includes('Sydney')) {
      V.sydneyromance = 1;
      V.daily.sydney.punish = 0;
      if (test === 'sydney-first') V.sydneySeen.pushUnique('Kylar manor');
      Object.assign(C.npc.Sydney, { purity: test === 'kylar-first' ? 0 : 80, corruption: test === 'kylar-first' ? 60 : 0 });
    }
    // 冲突组合只还原已经同住的场面，正常邀请仍按双方意愿处理。
    const estate = (V.Finance.real_estate = structuredClone(defaults.real_estate));
    estate.owned.danube = true;
    estate.residents.danube = [...names];
    if (names.includes('Kylar') && names.includes('Sydney')) realEstate.managementFor('danube').sharing = [...names];
    estate.outings.offer_day = estate.life.daily_day = Math.floor(Time.days);
    realEstate.visit('danube');
    if (test === 'kylar-waiting' || test === 'robin-rooms') {
      const tonight = new DateTime(Time.date);
      const nights = test === 'kylar-waiting' ? 2 : 3;
      const pair = names.join(':');
      for (let i = nights; i > 0; i--) {
        Time.setDate(new DateTime(tonight).addDays(-i));
        if (test === 'kylar-waiting') core.npc.memory('Kylar').record('deadwood-reblooms:aside', 'Sydney', `danube:${Time.days}:${pair}`);
        else realEstate.separate('danube', pair);
      }
      Time.setDate(tonight);
    }
    return 'Deadwood Reblooms Property Household';
  }

  public get schoolPreview(): string | undefined {
    if (!Debug.testing('Household')) return;
    if (V.passage === 'Maths Lesson') return 'Canteen';
    const names = V.Finance.real_estate.residents.danube;
    if (names.length === 2 && this.finance.core.npc.memory(names[0]).recall('deadwood-reblooms:dispute')?.id === 'danube:' + Time.days) {
      return names.includes('Whitney') ? 'Maths Lesson' : 'Canteen';
    }
  }

  public previewSchool(passage: string): void {
    const date = Time.date.midnight;
    if (V.passage !== 'Maths Lesson' && Time.hour >= 7) date.addDays(1);
    Debug.date(date.addHours(passage === 'Maths Lesson' ? 10 : 12).addMinutes(5));
    this.finance.core.SugarCube.Wikifier.wikifyEval('<<endevent>><<unbindtemp>><<upperwear "school shirt">><<lowerwear "school trousers">><<exposure>>');
    Object.assign(V, { stress: 0, arousal: 0, whitneymaths: 'seat', rngOverride: 50 });
    // 跳过初遇与重逢。图书馆预览从原版吃醋事件已结束的午休接起。
    C.npc.Robin.init = 1;
    V.robin.crossdressingStory.step = 0;
    V.robin.reunion.whichToPlay = undefined;
    delete V.robin.locationOverride;
    V.daily.school.lunchEaten = 0;
    if (passage === 'School Library') {
      Time.setTime(12, 29);
      V.daily.school.lunchEaten = 1;
      V.sydneySeen.pushUnique('library');
      V.daily.kylar.stalkingPcInLibrary = V.daily.kylar.libraryJealousy = true;
    }
  }

  public start(test: string): string | undefined {
    Debug.stop();
    if (test.startsWith('sluice-')) return this.sluice(test);
    if (Object.hasOwn(households, test)) return this.household(test);
    if (test === 'kylar-home') {
      Debug.isolate('Finance', home);
      Time.setTime(21, 0);
      const { core, realEstate } = this.finance;
      core.SugarCube.Wikifier.wikifyEval('<<initnpc Kylar>><<endevent>>');
      Debug.partners('Kylar');
      Object.assign(C.npc.Kylar, { state: 'active', love: 70, rage: 15 });
      V.kylar.romance = true;
      V.kylar.searchingForPc = V.kylar.stalking.inProgress = false;
      V.badEndStats = V.badEndStats.filter((entry: { source: string }) => entry.source !== 'Kylar Abduction');
      core.npc.memory('Kylar').record('deadwood-reblooms:followed', 'Scold', 'preview' + Time.date.timeStamp);
      V.stress = 0;
      const estate = (V.Finance.real_estate = structuredClone(defaults.real_estate));
      estate.owned.high = true;
      estate.residents.high = ['Kylar'];
      estate.outings.offer_day = Math.floor(Time.days);
      estate.life.daily_day = Time.days;
      estate.life.daily = { property: 'high', kind: 'resident', variant: 0, partner: 'Kylar', role: null, choice: null };
      realEstate.visit('high');
      return 'Deadwood Reblooms Property Daily';
    }
    if (test === 'avery-dinner') return this.dinner();
    if (test === 'third-home') {
      Debug.isolate('Finance', home);
      Time.setTime(22, 0);
      const estate = (V.Finance.real_estate = structuredClone(defaults.real_estate));
      estate.overnight_stays = ['domus', 'barb'];
      for (const id of [...estate.overnight_stays, 'high']) {
        estate.owned[id] = true;
        this.finance.realEstate.managementFor(id);
      }
      this.finance.realEstate.visit('high');
      Object.assign(V, { tiredness: 1500, stress: 0, pain: 0, sleeptrouble: 0, nightmares: 0 });
      this.finance.core.SugarCube.Wikifier.wikifyEval('<<endevent>><<unbindtemp>>');
      return 'Deadwood Reblooms Property Bed';
    }
    if (test === 'casino' || test === 'lounge' || test === 'bluff') {
      Debug.isolate('Casino', /^Deadwood Reblooms (?:Casino .*|Finance (?:Casino|Holdem|Three Card|Blackjack(?: Rules)?))$/);
      const lounge = test === 'lounge';
      if (lounge) Time.setTime(23, 55);
      else Time.setTime(20, 0);
      const guns = this.finance.core.get('StreetLife')?.weapons.guns;
      for (const slot of ['handheld', 'handheld_left']) {
        const item = V.worn[slot];
        if (item?.index && guns?.[setup.clothes.handheld[item.index].variable]) V.worn[slot] = clone(setup.clothes[slot][0]);
      }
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
      if (test === 'bluff') return this.bluff();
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
    Debug.isolate(
      'Skyscraper',
      /^(?:Skyscraper |Office Lobby$|Elk Street$|Lake Shore$|Temple (?:Cloister|Jordan)$|Street Van |Livestock |Police (?:Cell$|Pillory |Prison |Community )|Prison Intro|Pillory$|Deadwood Reblooms (?:Temple (?:Virgo |Night Porter|Office$)|Company (?:Reign |Office$|Ascension Proposal)|(?:Remy|Harper) Laboratory$))/
    );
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
    const temple = this.finance.core.get('Temple');
    if (test === 'ritual-jordan' && temple) {
      V.Temple = clone(temple.defaults.state);
      Time.setTime(10, 0);
      Wikifier.wikifyEval('<<initnpc "Jordan">><<endevent>><<clotheson>><<dry_full>>');
      Object.assign(V, { temple_rank: 'monk', temple_entrance: 1, temple_cloister_progress: 1, stress: 0, exposed: 0, eventforced: 0 });
      V.daily.jordan.leftAfterRitualReport = false;
      Object.assign(V.Temple.duties, { enrolled: true, bishop: 'refused', rewards: ['echo', 'roots', 'crate'] });
      state.avery.papers_read = true;
      state.ascension.clues.push('freight');
      this.finance.company.ascension.draft();
      return 'Deadwood Reblooms Temple Office';
    }
    if (['ritual-invite', 'ritual-reign', 'ritual-photo', 'ritual-van', 'ritual-closed', 'ritual-seal'].includes(test)) {
      const { year, month, day: date, lastDayOfMonth } = Time.date;
      const opening = new DateTime(year, month, date);
      if (test === 'ritual-invite') Debug.date(opening.addDays((9 - opening.weekDay) % 7).addHours(10));
      else Debug.date(new DateTime(year, month, lastDayOfMonth).addHours(21));
      Object.assign(V, {
        id: 1,
        stress: 0,
        pain: 0,
        exposed: 0,
        avery_fate: 'ascended',
        auriga_scar: 1,
        grace: 80,
        eventskip: 1,
        eventforced: 0,
        money: this.finance.company.terms.ascension.actor_fee,
        skulduggery: 800
      });
      Wikifier.wikifyEval('<<initnpc "Quinn">><<initnpc "Remy">><<initnpc "Avery">><<endevent>><<clotheson>><<dry_full>>');
      C.npc.Quinn.state = 'active';
      V.Finance.politics.quinn_favours = 1;
      state.ascension.stage = 'recognized';
      if (temple) {
        V.Temple = clone(temple.defaults.state);
        Object.assign(V, { temple_rank: 'priest', spear_vessel: 'temple', temple_entrance: 1, temple_cloister_progress: 1 });
        V.Temple.virgo = 'watch';
        V.Temple.duties.rewards = ['echo', 'roots', 'crate', 'ritual'];
        V.Temple.duties.enrolled = true;
        temple.virgo.spear.return();
        if (test === 'ritual-closed' || test === 'ritual-seal') {
          V.Temple.virgo = 'sealed';
          this.finance.core.npc.memory('Avery').delete('deadwood-reblooms:lastReception');
          this.finance.core.npc.memory('Jordan').delete('deadwood-reblooms:lastReception');
          if (test === 'ritual-closed') return 'Deadwood Reblooms Company Reign Last Reception';
          Time.setTime(10, 0);
          V.daily.jordan.leftAfterRitualReport = false;
          Wikifier.wikifyEval('<<initnpc "Jordan">><<endevent>>');
          return 'Temple Jordan';
        }
        Wikifier.wikifyEval('<<generalUndress "wardrobe" "handheld">>');
        temple.virgo.spear.take();
      }
      if (test === 'ritual-invite') return 'Deadwood Reblooms Company Reign Invitation';
      if (test === 'ritual-van') {
        state.ascension.reign.guest = 'volunteer';
        return 'Deadwood Reblooms Company Reign Table';
      }
      state.ascension.reign.guest = 'debtor';
      if (test === 'ritual-photo') {
        V.money = pressure.scandal.maximum_fee;
        Object.assign(state.ascension.reign, { response: 'ignore', alert: 1 });
        return 'Deadwood Reblooms Company Reign Table';
      }
      return 'Deadwood Reblooms Company Reign Doors';
    }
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
    Debug.skyscraper();
    if (test === 'ritual-signature') {
      state.ascension.jordan_account = 'sealed';
      return 'Deadwood Reblooms Company Ascension Proposal';
    }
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
