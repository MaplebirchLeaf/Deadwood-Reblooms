import numbers from './Debug/Numbers';
import { dates } from './Agenda';
import Debug from '../../DeadwoodReblooms/Debug';
import defaults from '../../Finance/Defaults';
import type Phone from '../Phone';

export default class PhoneDebug {
  public constructor(private readonly phone: Phone) {}

  public get tests(): [string, string, string][] {
    return [
      ['Phone shop', '手机店', 'shop'],
      ['Empty contacts', '空通讯录', 'empty'],
      ...Object.entries(numbers).map(([id, preset]) => [...preset.title, id]),
      ['Harper · Friday check-up', '哈珀 · 周五复诊', 'checkup'],
      ['Avery · Saturday dinner', '艾弗里 · 周六晚餐', 'dinner'],
      ['Robin · Give a phone', '罗宾 · 送手机', 'gift'],
      ['Sydney · Library counter', '悉尼 · 图书馆租借柜台', 'Sydney'],
      ['Whitney · In the park', '惠特尼 · 公园', 'Whitney'],
      ['Kylar · At the manor', '凯拉尔 · 庄园', 'Kylar'],
      ...(maplebirch.get('Finance')
        ? [
            ['Phone · Accounts and transfers', '手机 · 账户与转账', 'account'],
            ['Phone · Account alerts', '手机 · 账户通知', 'alerts']
          ]
        : []),
      ...(maplebirch.get('Countryside') && maplebirch.get('Transport') ? [['Alex · Dock receipt', '艾利克斯 · 码头签收', 'shipment']] : []),
      ...(maplebirch.get('LifeSimulation')
        ? [
            ['Doren · At the gym', '多伦 · 健身房', 'gym'],
            ['Winter · History exhibition', '温特 · 历史展览', 'exhibition'],
            ['Winter · Labels due', '温特 · 展稿催交', 'labels']
          ]
        : []),
      ['Two unread texts', '两条未读短信', 'inbox'],
      ['Robin · Call from the beach', '罗宾 · 海滩来电', 'ring'],
      ['Robin · Missed call', '罗宾 · 未接来电', 'missed'],
      ...(maplebirch.get('Romance')
        ? [
            ['Kylar · Try again next Friday', '凯拉尔 · 上周爽约后再邀', 'retryKylar'],
            ['Whitney · Breakfast call', '惠特尼 · 清早来电', 'callWhitney'],
            ['Charlie · Waiting at the studio', '查里 · 舞室来电', 'callCharlie'],
            ['Kylar · Jealousy', '凯拉尔 · 吃醋', 'jealous'],
            ['Kylar · Games at the manor', '凯拉尔 · 庄园游戏之夜', 'games'],
            ['Robin · Swim at the beach', '罗宾 · 海滩游泳', 'swim'],
            ['Whitney · Breakfast tomorrow', '惠特尼 · 次日早餐', 'breakfast'],
            ['Sydney · Invitation to tea', '悉尼 · 家访邀约', 'tea'],
            ['Sydney · Change of plans', '悉尼 · 家访改约', 'move'],
            ['Charlie · Practise a turn', '查里 · 练习转身', 'Charlie'],
            ['Remy · Paddock', '雷米 · 围场', 'Remy'],
            ['Wren · Cards', '伦恩 · 牌局', 'Wren'],
            ['Mason · Pond', '梅森 · 池塘', 'Mason']
          ]
        : []),
      ...(maplebirch.get('StreetLife')
        ? [
            ['Grant · Missing freight', '格兰特 · 失货案来电', 'grant'],
            ['Grant · Signed statement', '格兰特 · 署名证词', 'signed'],
            ['Grant · Anonymous tip', '格兰特 · 匿名证词', 'anonymous'],
            ['Grant · Reward ready', '格兰特 · 待领赏金', 'reward'],
            ['Grant · Bounty deadline', '格兰特 · 悬赏期限', 'bounty'],
            ['Landry · Empty bottles', '兰德里 · 空酒瓶', 'bottles'],
            ['Mickey · Cafe', '米奇 · 咖啡馆', 'cafe'],
            ['Wren · Piano', '伦恩 · 钢琴', 'piano']
          ]
        : [])
    ].map(([en, cn, scene]) => [en, cn, `<<deadwood-reblooms-debug-phone '${scene}'>>`]);
  }

  public prepare(scene: string): string {
    Debug.stop();
    const preset = numbers[scene];
    Debug.isolate(
      'Phone',
      preset
        ? new RegExp('^(?:Bedroom|' + preset.passage + ')$')
        : /^(?:Bedroom|Deadwood Reblooms History Project Begin|Deadwood Reblooms Life Simulation Gym (?:Doren(?: Advice| Spot| Run| Stretch)?|Floor)|Dance Studio|Dancing Lesson|Riding School(?: Lesson)?|Smuggler Pub(?: Wren(?: Approach)?)?|Police Station|Deadwood Reblooms Street (?:Wren|Cafe|Grant|Findings|Statement|Signature)|Ocean Breeze|Lake Waterfall|Mason (?:Pond(?: Chat)?|Beside Pond)|Deadwood Reblooms Company (?:Wren|Charlie|Remy|Mason).*|Beach|Robin's Lemonade|Deadwood Reblooms Robin Swim Date|Barb Street|Whitney Home.*|Deadwood Reblooms Sirris Estate (?:Gate|Hall|Evening Invitation)|Temple Quarters|Robin Options|Library Rental Counter|Whitney Park(?: Cigarette Smoke)?|Manor Kylar(?: Room)?|Deadwood Reblooms Kylar Game|Shopping Centre Top|Deadwood Reblooms Phone Shop)$/
    );
    Object.assign(V, { combat: 0, leftarm: 0, rightarm: 0, eventforced: 0, possessed: 0, eventskip: 1, location: 'home', outside: 0, water: 0, underwater: 0 });
    delete V.nextPassage;
    delete V.nextPassageCheck;
    V.Equipment.phone = { owned: scene !== 'shop', spare: scene === 'gift', threads: {}, calls: {} };
    if (preset) {
      const summer = new DateTime(Time.year, 7, 10, preset.hour, preset.minute ?? 0);
      Debug.date(summer.addDays((9 - summer.weekDay) % 7));
      maplebirch.SugarCube.Wikifier.wikifyEval(`<<endevent>><<initnpc '${scene}'>>`);
      Object.assign(C.npc[scene], { init: 1, state: 'active', love: 70 });
      V.exposed = 0;
      preset.prepare();
      return preset.passage;
    }
    if (['gym', 'exhibition', 'labels'].includes(scene)) return this.school(scene);
    const summer = new DateTime(Time.year, 7, 10, scene === 'gift' ? 19 : 12);
    const date = scene === 'alerts' ? Time.date.getNextWeekdayDate(2).midnight.addHours(10) : scene === 'account' ? Time.date.midnight.addHours(12) : summer.addDays((8 - summer.weekDay) % 7);
    Debug.date(date);
    if (scene === 'shop') {
      V.money = 300000;
      return 'Shopping Centre Top';
    }
    if (scene === 'empty') return 'Bedroom';
    if (['alerts', 'account'].includes(scene)) return this.accounts(scene);
    if (['shipment', 'jealous', 'checkup', 'dinner'].includes(scene)) return this.contact(scene);
    if (['Sydney', 'Whitney', 'Kylar'].includes(scene)) {
      maplebirch.SugarCube.Wikifier.wikifyEval(`<<initnpc '${scene}'>>`);
      Object.assign(C.npc[scene], { state: 'active', love: scene === 'Whitney' ? 25 : 98, lust: 10 });
      V.loveInterest.primary = scene;
      V.loveInterestList = [scene];
      if (scene === 'Sydney') {
        const term = new DateTime(Time.year, 9, 14, 8);
        Debug.date(term.addDays((10 - term.weekDay) % 7));
        V.sydneySeen.pushUnique('library');
        Object.assign(V, { sydneyromance: 1, sydneyLate: 0, bus: 'schoollibrary', schoolstate: 'first', sydneyScience: 1 });
        V.Equipment.phone.spare = true;
        return 'Library Rental Counter';
      }
      if (scene === 'Kylar') {
        Debug.date(Time.date.addHours(7));
        V.location = 'kylar_manor';
        Object.assign(V.kylar, { romance: true, owlCamera: 'offered' });
        Memories.Kylar.add('pcSleptAtManor');
        return 'Manor Kylar';
      }
      Object.assign(V, { whitneyromance: 1, whitney_smoke: 0, location: 'park', bus: 'park' });
      delete V.whitneyReunionScene;
      V.daily.whitney.text = 0;
      return 'Whitney Park';
    }
    const outings: Record<string, string> = { tea: 'Sydney', move: 'Sydney', games: 'Kylar', swim: 'Robin', breakfast: 'Whitney' };
    const id = outings[scene] ?? scene.replace(/^(?:call|retry)/, '');
    if (Object.hasOwn(dates, id)) {
      const passage = dates[id].debug(scene === 'move');
      if (outings[scene] || scene !== id) V.loveInterestList = [id];
      V.Equipment.phone.threads[id] = [{ topic: 'number', at: Time.date.timeStamp - 3600 }];
      if (scene === 'retryKylar') {
        const at = new DateTime(Time.date).addDays(-7).timeStamp;
        const reply = 'game-' + (Time.days - 7);
        V.Equipment.phone.threads[id][0].at = at - 3600;
        this.phone.sms.append(
          id,
          { at, topic: 'invite', reply },
          { at, topic: 'yes', reply, outgoing: true },
          { at, topic: 'accepted', reply, until: Time.date.midnight.addDays(-7).addHours(22).timeStamp }
        );
      }
      this.phone.agenda.receive(id);
      if (scene.startsWith('call')) {
        if (id === 'Charlie') maplebirch.npc.memory(id).add('deadwood-reblooms:dating');
        const at = Time.date.timeStamp;
        const reply = this.phone.agenda.pending(id)!;
        const plan = dates[id].schedule(reply)!;
        this.phone.sms.append(id, { at, topic: 'yes', reply, outgoing: true }, { at, topic: 'accepted', reply, until: plan.until });
        Debug.date(new DateTime(Math.max(at, plan.at)).addMinutes(15));
        maplebirch.SugarCube.Wikifier.wikifyEval('<<endevent>>');
        V.location = 'home';
        this.phone.calls.ring(id);
        return 'Bedroom';
      }
      return passage;
    }
    if (['gift', 'inbox', 'ring', 'missed'].includes(scene)) return this.robin(scene);
    return this.street(scene);
  }

  private school(scene: string): string {
    Debug.date(Time.date.getNextWeekdayDate(2).midnight.addHours(scene === 'exhibition' ? 13 : 17));
    if (scene === 'gym') {
      maplebirch.SugarCube.Wikifier.wikifyEval("<<initnpc 'Doren'>>");
      Object.assign(C.npc.Doren, { state: 'active', love: 15 });
      const { day } = maplebirch.get('LifeSimulation')!.gym;
      Object.assign(V.LifeSimulation.gym, { ticket_day: day, doren_checked_day: day, doren_present: true, doren_interaction_day: -1, sessions_today: 0 });
      V.stress = 0;
      V.exposed = 0;
      return 'Deadwood Reblooms Life Simulation Gym Doren';
    }
    const life = maplebirch.get('LifeSimulation')!;
    const project = (V.LifeSimulation.history_project = structuredClone(life.defaults.state.history_project));
    project.source = 'paintingward';
    maplebirch.SugarCube.Wikifier.wikifyEval("<<initnpc 'Winter'>>");
    C.npc.Winter.state = 'active';
    life.school.exhibition.begin(false);
    if (scene === 'exhibition') return 'Deadwood Reblooms History Project Begin';
    Object.assign(project, { archive: 30, museum: 30, deadline: Time.days + 1 });
    this.incoming('Winter');
    return 'Bedroom';
  }

  private accounts(scene: string): string {
    if (scene === 'alerts') {
      const finance = maplebirch.get('Finance')!;
      V.Finance = structuredClone(defaults);
      const { bank, brokerage, insurance } = V.Finance;
      finance.advance();
      const day = Time.days;
      Object.assign(bank, { opened: true, balance: 506000, debit_card: true, credit_card: true, credit_debt: 50000, credit_due_day: day + 1 });
      Object.assign(brokerage, { opened: true, cash: 124000, dividend_day: day });
      insurance.policies = { 'medical:player': [{ start_day: day - 26, end_day: day + 2, paid: 0 }] };
      finance.market.orders.place('buy', 'AVY', 2, 200);
      Debug.date(Time.date.addDays(1));
      finance.advance();
      return 'Bedroom';
    }
    const { bank, brokerage, insurance, company } = V.Finance;
    const day = Math.floor(Time.days);
    Object.assign(bank, { opened: true, balance: 506000, reserve_bills: true, credit_card: true, credit_debt: 50000, credit_due_day: day + 3 });
    Object.assign(brokerage, { opened: true, cash: 124000, holdings: { AVY: 50 }, unsettled: { available_day: day + 1, shares: { AVY: 20 } } });
    insurance.policies = { 'medical:player': [{ start_day: day - 1, end_day: day + 13, paid: 3000 }] };
    company.board.distribution.last_payment = { day, founder: 5000, bought: 2500, per_share: 50, total: 10000, fund: 0, trust: 0, public: 2500 };
    return 'Bedroom';
  }

  private contact(scene: string): string {
    if (scene === 'shipment') {
      maplebirch.SugarCube.Wikifier.wikifyEval("<<initnpc 'Alex'>>");
      C.npc.Alex.state = 'active';
      V.alexFarm.stage = 12;
      maplebirch.SugarCube.Wikifier.wikifyEval('<<farm_work_time>>');
      if (V.alexFarm.workday) Object.assign(V.alexFarm.workday, { lastUpdateSlot: T.farm_work_time, alexTask: 'admin' });
      Object.assign(V.alexFarm.assault, { fight: false, happenedWhilePcAway: false });
      const { state, contracts } = maplebirch.get('Countryside')!.orchard;
      const order = { amount: 50, ...contracts.quote('apple', 50)! };
      state.unlocked.farm = true;
      state.contract_day = Time.days;
      state.farm_contract = {
        type: 'apple',
        ...order,
        deadline: Time.days + 7,
        status: 'fulfilled',
        receipt: contracts.receipt(order, 8)
      };
      this.incoming('Alex');
      return 'Bedroom';
    }
    const id = scene === 'jealous' ? 'Kylar' : scene === 'dinner' ? 'Avery' : 'Harper';
    maplebirch.SugarCube.Wikifier.wikifyEval(`<<initnpc '${id}'>>`);
    Object.assign(C.npc[id], { state: 'active', love: 65 });
    if (id === 'Kylar') {
      V.kylar.romance = true;
      C.npc.Kylar.rage = 65;
      Memories.Kylar.add('jealousOfSydney');
      V.Equipment.phone.threads[id] = [
        { topic: 'number', at: Time.date.timeStamp - 3600 },
        { at: Time.date.timeStamp - 300, topic: 'chat', outgoing: true, pending: true }
      ];
      this.phone.sms.receive(id);
    } else {
      if (id === 'Harper') {
        Debug.date(Time.date.getNextWeekdayDate(6).midnight.addHours(10));
        Memories.Harper.add('metAsDoctor');
        V.harper.appointments.status = 'weekly';
        V.daily.harper.pcVisitedOffice = false;
        V.trauma = 0;
      } else {
        Debug.date(Time.date.getNextWeekdayDate(7).midnight.addHours(18));
        Object.assign(V, { averydate: 1, averydateattended: 0, averydatedone: 0, averydatemissed: 0, avery_injury: 0 });
        delete V.avery_fate;
        if (V.avery_mansion) V.avery_mansion.schedule = 'home';
        if (maplebirch.get('Finance')) V.Finance.company.avery.business_only = false;
      }
      this.incoming(id);
    }
    return 'Bedroom';
  }

  private street(scene: string): string {
    const street = maplebirch.get('StreetLife');
    if (!street) return 'Bedroom';
    if (scene === 'piano' || scene === 'bottles') {
      V.StreetLife = clone(street.defaults);
      street.crew.introduce();
      street.crew.assign('rookie', 'scout');
      street.crew.assign('professional', 'carrier');
    }
    if (scene === 'cafe' || scene === 'piano') {
      const id = scene === 'cafe' ? 'Mickey' : 'Wren';
      if (id === 'Wren') {
        const saturday = new DateTime(Time.year, 7, 10, 18);
        Debug.date(saturday.addDays(7 - saturday.weekDay));
        Memories.Wren.add('metPcAtSmugglerPub');
        Memories.Wren.add('pcDeliveredMickeysLetter');
        delete V.wren.heist.tonight;
        Object.assign(C.npc.Wren, { init: 1, state: 'active', love: 40, trust: 20 });
        V.StreetLife.stage = 'people';
      } else {
        V.mickeyPub = 2;
        V.pubfame = { seen: [], tasksDone: [], status: 'ready' };
        V.chef_state = 1;
        V.StreetLife.stage = 'cafe';
      }
      this.incoming(id);
      return 'Bedroom';
    }
    if (scene === 'bottles') {
      Debug.date(Time.date.addHours(4).addMinutes(30));
      Memories.Landry.add('metPcAtPub');
      Object.assign(C.npc.Landry, { state: 'active', init: 1 });
      V.StreetLife.shift = { stage: 'pickup', due: street.jobs.closing };
      this.incoming('Landry');
      return 'Bedroom';
    }
    if (['grant', 'bounty', 'reward', 'signed', 'anonymous'].includes(scene)) {
      maplebirch.SugarCube.Wikifier.wikifyEval('<<crimeClear "all">>');
      Object.assign(C.npc.Grant, { init: 1, state: 'active' });
      const grant = maplebirch.npc.memory('Grant');
      grant.add('cooperating');
      V.StreetLife.slip = null;
      V.StreetLife.bounty = null;
      grant.delete('deadwood-reblooms:finding');
      grant.delete('deadwood-reblooms:statement');
      if (scene === 'bounty' || scene === 'reward') {
        V.StreetLife.bounty = { id: 'collection', stage: scene === 'reward' ? 'settlement' : 'search', due: Time.date.timeStamp + 5400, crew: false };
        if (scene === 'reward') grant.record('deadwood-reblooms:handover', { id: 'collection', result: 'escort' });
      } else {
        if (scene === 'grant') {
          grant.delete('deadwood-reblooms:receipt');
          grant.record('deadwood-reblooms:receipt', true);
          V.StreetLife.slip = 'Grant';
        } else grant.record('deadwood-reblooms:statement', scene === 'signed', 'deadwood-reblooms:van');
        Debug.date(Time.date.addDays(1));
      }
      this.incoming('Grant');
    }
    return 'Bedroom';
  }

  private incoming(id: string): void {
    V.Equipment.phone.threads[id] = [{ topic: 'number', at: Time.date.timeStamp - 3600 }];
    this.phone.calls.ring(id);
  }

  private robin(scene: string): string {
    maplebirch.SugarCube.Wikifier.wikifyEval("<<initnpc 'Robin'>>");
    Object.assign(C.npc.Robin, { state: 'active', trauma: 0, love: 55 });
    if (maplebirch.get('Romance')) V.Romance.robin.asylum.status = 'home';
    V.robin.punishment.current = 'none';
    V.robin.hurt.daysLeft = 0;
    V.robin.locationOverride = { location: scene === 'gift' ? 'orphanage' : 'beach', during: [12, 19] };
    if (scene === 'gift') return 'Robin Options';
    if (scene === 'inbox') Memories.Robin.delete('firstLemonadeStandVisit');
    else Memories.Robin.add('firstLemonadeStandVisit');
    V.withRobin = 0;
    const at = Time.date.timeStamp - 3600;
    V.Equipment.phone.threads.Robin = [{ topic: 'number', at }];
    if (scene === 'inbox') {
      maplebirch.SugarCube.Wikifier.wikifyEval("<<initnpc 'Sydney'>>");
      V.sydneySeen.pushUnique('library');
      C.npc.Sydney.state = 'active';
      V.Equipment.phone.threads.Robin[0].unread = true;
      V.Equipment.phone.threads.Sydney = [{ topic: 'number', at: at + 300, unread: true }];
    } else {
      this.phone.calls.ring('Robin');
      if (scene === 'missed') {
        V.Equipment.phone.calls.Robin.at -= 900;
        this.phone.calls.receive(['Robin']);
      }
    }
    return 'Bedroom';
  }
}
