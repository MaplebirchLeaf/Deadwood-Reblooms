import { partner } from '@/module/Equipment/Phone/Outings';
import Street, { jobs } from './Street';
import source from '@/assets/Equipment/Phone/business.yaml';
import type Phone from '@/module/Equipment/Phone';
import type { Plan } from '@/module/Equipment/Phone/Agenda';
import type { Contact } from '@/module/Equipment/Phone/Contacts';

// 公司代约在周六交回原版。情人节沿用宅邸街和公馆车库各自的见面时间。
function dinner(core: typeof maplebirch): (Plan & { reply: string }) | undefined {
  const mansion = V.avery_mansion;
  if (C.npc.Avery.state !== 'active' || mansion?.schedule === 'away' || ['fallen', 'kicked'].includes(V.avery_fate)) return;
  const detail = mansion ? lanSwitch('Mansion garage', '公馆车库') : lanSwitch('Domus Street', '宅邸街');
  const valentine = V.avery_valentines;
  if (Time.month === 2 && Time.monthDay <= 14 && valentine?.invite && !valentine.done && !valentine.missed_approach && !V.avery_valentines_missed) {
    return {
      at: new DateTime(Time.year, 2, 14, mansion ? 21 : 20).timeStamp,
      until: new DateTime(Time.year, 2, 15).timeStamp,
      title: lanSwitch('Valentine’s date with Avery', '和艾弗里过情人节'),
      detail,
      contact: 'Avery',
      reply: mansion ? 'valentine_garage' : 'valentine_street'
    };
  }
  if (V.avery_injury || V.averydateattended || V.averydatedone || V.averydatemissed) return;
  const office = core.get('Finance') && V.Finance.company.avery;
  let day;
  if (V.averydate === 1) day = Time.date.midnight.addDays(7 - Time.weekDay);
  else if (office?.date_state === 'scheduled' && !office.business_only && office.date_day >= Time.days) day = Time.startDate.addDays(office.date_day).midnight;
  else return;
  const at = day.addHours(20).timeStamp;
  const until = day.addHours(mansion?.date_ready ? 2 : 1).timeStamp;
  if (Time.date.timeStamp >= until) return;
  return { at, until, title: lanSwitch('Dinner with Avery', '和艾弗里共进晚餐'), detail, contact: 'Avery', reply: mansion ? 'garage' : 'street' };
}

function appointment() {
  if (C.npc.Harper.state !== 'active') return 'desk';
  if (V.daily.harper.pcVisitedOffice) return 'visited';
  if (V.harper.appointments.status === 'referredBySchoolNurse') return 'referral';
  if (V.harper.appointments.status !== 'weekly') return 'desk';
  if (V.trauma >= (V.traumamax / 10) * 9) return 'urgent';
  return Time.weekDay === 6 ? 'today' : 'friday';
}

export default function Business(core: typeof maplebirch, phone: Phone): void {
  const finance = core.get('Finance');
  const farm = core.get('Countryside');
  const entries: Record<string, Contact> = {};

  function meet(id: string, passages: string[], contact: Contact) {
    if (!passages.length) {
      entries[id] = contact;
      return;
    }
    entries[id] = { ...contact, present: () => passages.includes(V.passage) && contact.present() };
    core.tool.addTo('BeforeLinkZone', { passage: passages, widget: `deadwood-reblooms-phone-exchange '${id}'` });
  }

  Street(core, phone, meet);
  const life = core.get('LifeSimulation');
  if (life) {
    meet('Doren', ['Deadwood Reblooms Life Simulation Gym Doren'], {
      name: '多伦',
      questions: ['training', 'rest', 'chat'],
      known: { rest: () => V.LifeSimulation.gym.sessions_today >= 3 },
      present: () => life.gym.available(10) && C.npc.Doren.love >= 10 && V.exposed <= 0,
      reply: topic => {
        if (C.npc.Doren.state !== 'active' || Time.schoolTime || !Time.betweenHours(8, 21)) return;
        if (!topic) return 'greeting';
        if (topic === 'rest') return 'enough';
        if (topic === 'training') return V.LifeSimulation.gym.doren_interaction_day === life.gym.day ? 'together' : 'pace';
        if (isInPark('doren')) return 'park';
        return Memories.Doren.has('tookPcToFlat') ? 'dog' : 'marking';
      }
    });
    const exhibition = life.school.exhibition;
    const winter = () => C.npc.Winter.state === 'active' && !Time.schoolTime && Time.betweenHours(9, 19);
    meet('Winter', ['Deadwood Reblooms History Project Begin', 'Deadwood Reblooms History Project Result'], {
      name: '温特',
      questions: ['notes', 'sources', 'chat'],
      known: {
        notes: () => !!exhibition.lastOpening && !V.LifeSimulation.history_project.draft,
        sources: () => V.LifeSimulation.history_project.archive > 0
      },
      present: () => V.LifeSimulation.history_project.status !== 'none' && V.NPCList[0]?.fullDescription === 'Winter' && C.npc.Winter.state === 'active',
      incoming: key => {
        if (!winter() || Time.dayState !== 'day' || ['school', 'museum'].includes(V.location)) return;
        if (exhibition.lastOpening !== Time.date.midnight.addHours(18).timeStamp) return;
        const id = 'exhibition-' + V.LifeSimulation.history_project.deadline;
        if (key ? key === id : Time.hour < 15) return { key: id, line: 'deadline' };
      },
      reply: topic => {
        if (!winter()) return;
        if (!topic) return 'greeting';
        const project = V.LifeSimulation.history_project;
        if (topic === 'sources') return project.source === 'paintingward' ? 'letter' : 'gaoler';
        if (topic === 'notes') return exhibition.lastOpening && !project.draft ? 'length' : 'closed';
        if (V.town_projects.diving === 3) return 'lake';
        if (!Time.isWeekEnd() || Time.dayState !== 'day') return 'shut';
        return Memories.Winter.has('askedPcToFindPaintings') ? 'paintings' : 'labels';
      }
    });
  }
  const shareholders = finance?.company.shareholders;
  const business = () => !!finance && V.Finance.company.avery.business_only;
  const date = () => (business() ? undefined : dinner(core));
  const reachable = () =>
    C.npc.Avery.state === 'active' && !V.avery_injury && !['away', 'sleep'].includes(V.avery_mansion?.schedule) && !['fallen', 'kicked'].includes(V.avery_fate) && Time.betweenHours(8, 21);
  meet('Avery', ['Avery Date 2', 'Deadwood Reblooms Company Avery'], {
    name: '艾弗里',
    questions: ['date', 'papers', 'chat', 'flirt'],
    known: { flirt: () => partner('Avery') && !business(), date: () => !!date(), papers: () => !!shareholders && (shareholders.director || shareholders.controller) },
    present: () => V.NPCList[0]?.fullDescription === 'Avery' && (V.passage === 'Avery Date 2' ? V.averydateattended === 1 : !!finance?.company.avery.available),
    incoming: key => {
      if (!reachable() || V.NPCList[0]?.fullDescription === 'Avery') return;
      const plan = date();
      if (!plan) return;
      const id = 'dinner-' + plan.at;
      const left = plan.at - Time.date.timeStamp;
      if (key ? key !== id : left <= 0 || left > 7200) return;
      return { key: id, line: plan.reply };
    },
    reply: topic => {
      if (!reachable()) return;
      if (topic === 'date') return date()?.reply ?? 'cancelled';
      if (topic === 'papers') return shareholders?.available && (shareholders.director || shareholders.controller) ? 'office' : 'reception';
      if (!topic) return 'greeting';
      if (V.averyragerevealed && C.npc.Avery.rage >= 20) return 'short';
      if (topic === 'flirt') return date() ? 'dinner' : 'whisper';
      return 'chat';
    }
  });
  if (finance) {
    meet('Adrian', ['Deadwood Reblooms Adrian Conversation'], {
      name: '阿德里安',
      questions: ['desk', 'chat'],
      present: () => !!T.adrian_context?.present && C.npc.Adrian.init === 1,
      reply: topic => {
        const desk = core.npc.Schedule.get('Adrian').location;
        if (C.npc.Adrian.state !== 'active' || !desk?.startsWith('financial_centre')) return;
        if (topic === 'desk') return desk;
        if (topic === 'chat' && desk === 'financial_centre_break') return 'break';
        return topic ? 'chat' : 'greeting';
      }
    });
  }
  meet('Harper', ["Doctor Harper's Office Trance Resist", "Doctor Harper's Office Trance", "Doctor Harper's Office Exam", 'Deadwood Reblooms Harper Laboratory'], {
    name: '哈珀',
    questions: ['clinic', 'chat'],
    present: () =>
      Memories.Harper.has('metAsDoctor') &&
      C.npc.Harper.state === 'active' &&
      (V.passage === 'Deadwood Reblooms Harper Laboratory'
        ? !!finance?.industry.laboratory.unlocked
        : V.harper.appointments.status === 'weekly' && V.NPCList[0]?.fullDescription === 'Harper' && core.get('DeadwoodReblooms')!.link('Hospital Foyer')),
    incoming: key => {
      if (V.location === 'hospital' || !Time.betweenHours(8, key ? 21 : 17) || appointment() !== 'today') return;
      const today = 'clinic-' + Time.date.midnight.timeStamp;
      if (!key || key === today) return { key: today, line: 'today' };
    },
    reply: topic => {
      if (C.npc.Harper.state !== 'active' || !Time.betweenHours(8, 21)) return;
      if (topic === 'clinic') return appointment();
      return topic ? 'chat' : 'greeting';
    }
  });

  const orchard = farm?.orchard;
  const available = () => C.npc.Alex.state === 'active' && Time.betweenHours(6, 20) && !V.alexFarm.assault.fight && !V.alexFarm.assault.happenedWhilePcAway;
  // 原版只在农场更新农活，打电话不替艾利克斯推进生产。
  const job = () => {
    core.SugarCube.Wikifier.wikifyEval('<<farm_work_time>>');
    const work = V.alexFarm.workday;
    if (work && work.lastUpdateSlot === T.farm_work_time) return work.alexTask;
  };
  meet('Alex', ['Farm Love Kiss', 'Farm Phone Cuddle', 'Deadwood Reblooms Orchard Alex'], {
    name: '艾利克斯',
    questions: ['cart', 'company', 'chat', 'flirt'],
    known: { flirt: () => partner('Alex'), cart: () => !!orchard?.state.farm_contract, company: () => window.isLoveInterest('Alex') },
    present: () => C.npc.Alex.state === 'active' && (V.passage === 'Deadwood Reblooms Orchard Alex' ? !!orchard?.canTalkAlex : window.isLoveInterest('Alex')),
    incoming: key => {
      if (!orchard) return;
      const { farm_contract: order, contract_day } = orchard.state;
      if (!order || !available() || V.location === 'alex_farm' || !orchard.available('farm')) return;
      const id = (order.receipt ? 'dock-' : 'cart-') + contract_day;
      if (key ? key !== id : Time.days > order.deadline) return;
      if (!order.receipt) {
        if (order.status !== 'pending' || Time.days !== order.deadline || (!key && !Time.betweenHours(9, 15))) return;
        if (order.freight && (!core.get('Transport') || V.location === 'docks' || !Time.betweenHours(8, 16, 10))) return;
      }
      const task = job();
      if (task === 'pubSulk' || task === 'shower' || (!key && task && task !== 'relax' && !orchard.atDesk)) return;
      if (!order.receipt) return { key: id, line: order.freight ? 'docks' : 'cart' };
      const { accepted, refund } = order.receipt;
      const result = !accepted ? 'lost' : accepted === order.amount ? 'full' : 'bruised';
      return { key: id, line: result, values: { accepted, damaged: order.amount - accepted, refund } };
    },
    reply: topic => {
      if (!available()) return;
      const task = job();
      if (task === 'pubSulk' || task === 'shower') return;
      if (topic === 'cart') {
        const order = orchard?.state.farm_contract;
        if (!order) return 'old';
        if (order?.receipt && order.receipt.accepted !== order.amount) return order.receipt.accepted > 0 ? 'partial' : 'lost';
        if (order?.freight && order.status === 'pending') return core.get('Transport') ? 'loaded' : 'unload';
        return order?.status ?? 'fulfilled';
      }
      const desk = task && (orchard ? orchard.atDesk : task === 'admin' || (task === 'clearing' && V.alexFarm.stage === 12));
      if (topic === 'flirt') return task === 'relax' ? 'couch' : 'boots';
      if (topic === 'company') {
        if (!window.isLoveInterest('Alex')) return 'busy';
        if (task === 'relax') return 'relax';
        if (desk) return 'admin';
        return 'busy';
      }
      if (topic === 'chat' && task === 'relax') return 'break';
      if (topic === 'chat' && desk) return 'desk';
      return topic ? 'chat' : 'greeting';
    }
  });
  if (core.get('Transport')) {
    entries['Town Taxis'] = {
      name: '出租车行',
      avatar: 'transport/taxi-contact.png',
      exchange: 'service',
      present: () => V.passage === 'Deadwood Reblooms Transport Taxi' || V.passage === 'Deadwood Reblooms Phone Shop',
      questions: [],
      reply: () => undefined
    };
  }
  phone.contacts.add(source, entries);
  phone.agenda.tasks = () => tasks(core);
}

// 日程只读接下的差事。没有交换号码也记得交货，接听电话不替玩家交货或领赏。
function tasks(core: typeof maplebirch): Plan[] {
  const plans: Plan[] = [];
  const date = dinner(core);
  if (date) plans.push(date);
  const clinic = appointment();
  if (V.harper.appointments.status === 'weekly' && clinic !== 'desk' && clinic !== 'urgent') {
    const days = (6 - Time.weekDay + 7) % 7;
    const friday = Time.date.midnight.addDays(!days && clinic === 'visited' ? 7 : days);
    plans.push({ at: friday.timeStamp, allDay: true, contact: 'Harper', title: lanSwitch('Appointment with Doctor Harper', '哈珀医生的预约'), detail: lanSwitch('Hospital foyer', '医院大厅') });
  }
  jobs(core, plans);
  const exhibition = core.get('LifeSimulation')?.school.exhibition;
  const closing = exhibition?.lastOpening;
  const stage = exhibition?.stage;
  if (closing && (stage === 'library' || stage === 'museum' || stage === 'draft' || stage === 'present')) {
    const next = {
      library: lanSwitch('Look up the painting in the school library.', '去学校图书馆查资料。'),
      museum: lanSwitch('See the original at the museum.', '去博物馆看原画。'),
      draft: lanSwitch('Finish the labels at your desk.', '在书桌前写完展稿。'),
      present: lanSwitch('Present the exhibition at the museum (2:00).', '去博物馆举办展览 (2:00)。')
    };
    plans.push({
      at: closing,
      contact: 'Winter',
      title: lanSwitch('History exhibition', '历史展览'),
      detail: next[stage]
    });
  }
  const farm = core.get('Countryside');
  if (farm) {
    const { farm_contract, order } = farm.orchard.state;
    for (const job of [farm_contract, order, farm.cafe.order]) {
      if (job?.status !== 'pending' || Time.days > job.deadline) continue;
      const contact = job === farm_contract ? 'Alex' : job === order ? 'Robin' : 'Sam';
      let detail;
      if (job === farm_contract) {
        detail = farm_contract.freight && core.get('Transport') ? lanSwitch('Docks · 8:00–17:00 (0:10)', '码头 · 8:00–17:00 (0:10)') : lanSwitch('Alex’s farm', '艾利克斯的农场');
      } else if (job === order) {
        detail = core.get('Romance') && V.Romance.robin.shop ? lanSwitch('Robin’s drinks shop', '罗宾的饮品店') : lanSwitch('Robin’s shop · Closed', '罗宾的饮品店 · 暂不收货');
      } else detail = lanSwitch('Ocean Breeze Cafe', '海风咖啡馆');
      plans.push({ at: Time.startDate.addDays(job.deadline).timeStamp, allDay: true, title: setup.foodstuff[job.type].singular + ' × ' + job.amount, contact, detail });
    }
  }
  return plans;
}
