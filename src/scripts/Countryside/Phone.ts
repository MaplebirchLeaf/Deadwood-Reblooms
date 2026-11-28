import Relationships from '../../modules/DeadwoodReblooms/Relationships';
import { wrap } from '../../compat/Framework';
import type { OrchardContract } from '../../modules/constants/countryside';
import scripts from '../../assets/countryside/phone.yaml';

export default function Phone(core: typeof maplebirch): void {
  const phone = core.get('Equipment')?.phone;
  const farm = core.get('Countryside');
  if (!phone || !farm) return;
  const partner = () => window.isPossibleLoveInterest('Alex') && window.isLoveInterest('Alex');
  const farmMeetings = ['Farm Love Kiss', 'Farm Phone Cuddle'];
  core.tool.addTo('BeforeLinkZone', { widget: "deadwood-reblooms-phone-exchange 'Alex'", passage: farmMeetings });
  core.tool.addTo('BeforeLinkZone', { widget: "deadwood-reblooms-phone-exchange 'Gwylan'", passage: 'Gwylan Talk Shop' });
  core.tool.addTo('BeforeLinkZone', { widget: "deadwood-reblooms-phone-exchange 'Eden'", passage: 'Eden Cabin' });
  core.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-phone-flirt-alex', passage: [...farmMeetings, 'Deadwood Reblooms Orchard Alex'] },
    { widget: 'deadwood-reblooms-phone-flirt-remy', passage: 'Deadwood Reblooms Remy Talk' },
    { widget: 'deadwood-reblooms-phone-flirt-mason', passage: 'Deadwood Reblooms Lake Mason Sunbathe' },
    { widget: 'deadwood-reblooms-phone-flirt-gwylan', passage: 'Gwylan Talk Shop' },
    { widget: 'deadwood-reblooms-phone-flirt-eden', passage: 'Eden Cabin' }
  );

  // 连续休息时，行动段数与休息段数同步增长。中间做过农活，差值就会改变。
  const breakShift = () => V.farm_work.time - V.farm_work.alex_relax;
  const sameBreak = () => phone.state?.alex_break?.day === Time.days && phone.state.alex_break.shift === breakShift();
  wrap(
    core,
    'farm_cottage_options',
    function (next) {
      const seat = phone.state?.alex_break;
      if (
        V.passage === 'Farm Cottage' &&
        seat &&
        !seat.greeted &&
        Time.hour < 21 &&
        V.farm_work?.alex === 'relax' &&
        sameBreak() &&
        phone.ready &&
        phone.has('Alex') &&
        partner() &&
        C.npc.Alex.state === 'active' &&
        !farm.orchard.farmInterrupted
      ) {
        seat.greeted = true;
        phone.remember();
        new core.SugarCube.Wikifier(this.output, phone.contacts.line('Alex', 'seat') + '<br><br>');
      }
      return next();
    },
    'storyinit'
  );

  function dockReport(order: OrchardContract) {
    const load = order.freight;
    if (!load?.receipt) return;
    if (!load.receipt.shown && Time.date.timeStamp < load.receipt.signed_at + 15 * 60) return 'waiting';
    const accepted = order.amount - load.damaged;
    const result = load.damaged === 0 ? 'full' : accepted === 0 ? 'lost' : 'bruised';
    return { line: 'dock_' + result + (load.receipt.payout > 0 ? '_paid' : ''), values: { accepted, damaged: load.damaged, payout: load.receipt.payout } };
  }
  function currentWork(): string | undefined {
    const work = V.farm_work;
    if (!work) return;
    // 离开农场后原版按需结算农活。只读取当前时段，接电话不会替农场推进生产。
    core.SugarCube.Wikifier.wikifyEval('<<farm_work_time>>');
    if (work.time === T.farm_work_time) return work.alex;
  }
  function alexCanRing(): boolean {
    const work = currentWork();
    return !work || work === 'admin' || work === 'relax';
  }
  function learnSketch(stage: 'mentioned' | 'explained'): void {
    if (core.get('LifeSimulation')?.school.learnLakeSketch(stage)) {
      document.getElementById('deadwood-reblooms-museum-sketch')?.replaceChildren(core.SugarCube.Wikifier.wikifyEval("<<deadwood-reblooms-history-lake-sketch 'Winter'>>"));
    }
  }
  phone.contacts.add(scripts, {
    Alex: {
      name: '艾利克斯',
      reaction: Relationships.conversation,
      questions: ['cart', 'company', 'flirt', 'chat'],
      known: { cart: () => !!farm.orchard.state.farm_contract || farm.orchard.state.contracts_completed > 0, company: partner, flirt: () => partner() && C.npc.Alex.lust >= 20 },
      spoken: (topic, reply) => {
        if (topic !== 'company' || reply !== 'break' || !phone.state || ['Farm Cottage', 'Farm Rest', 'Deadwood Reblooms Alex Break'].includes(V.passage)) return;
        if (sameBreak()) return phone.state.alex_break?.greeted ? undefined : 'come_over';
        const shift = breakShift();
        if (!Number.isFinite(shift)) return;
        phone.state.alex_break = { day: Time.days, shift };
        phone.remember();
        return 'come_over';
      },
      present: () =>
        C.npc.Alex.state === 'active' &&
        ((V.passage === 'Deadwood Reblooms Orchard Alex' && farm.orchard.canTalkAlex) ||
          (farmMeetings.includes(V.passage) && partner() && !farm.orchard.farmInterrupted && V.NPCList[0]?.fullDescription === 'Alex')),
      incoming: () => {
        const { orchard } = farm;
        const order = orchard.state.farm_contract;
        if (!order || Time.hour < 9 || Time.hour >= 16 || C.npc.Alex.state !== 'active' || orchard.farmInterrupted || !orchard.available('farm')) return;
        if (V.location === 'alex_farm') return;
        const receipt = order.freight?.receipt;
        if (receipt) {
          if (receipt.shown || Time.date.timeStamp >= receipt.signed_at + 86400) return;
          const line = dockReport(order);
          if (line && line !== 'waiting' && alexCanRing()) return { key: 'receipt-' + orchard.state.contract_day, line };
          return;
        }
        if (order.status !== 'pending' || order.deadline !== Time.days || (order.freight && V.location === 'docks') || !alexCanRing()) return;
        return { key: 'cart-' + orchard.state.contract_day, line: order.freight ? 'docks' : 'cart' };
      },
      callback: key => key.startsWith('receipt-'),
      reply: topic => {
        if (C.npc.Alex.state !== 'active' || farm.orchard.farmInterrupted || Time.hour < 7 || Time.hour >= 20) return;
        if (topic === 'flirt') {
          if (!partner()) return;
          if (Time.hour >= 18) return 'evening';
          return C.npc.Alex.lust >= 45 ? 'sweat' : 'hayloft';
        }
        if (topic === 'company') {
          if (!partner()) return 'not_today';
          const work = currentWork();
          if (work === 'admin' && C.npc.Alex.love >= 80) return 'desk';
          return work === 'relax' ? 'break' : 'later';
        }
        const order = farm.orchard.state.farm_contract;
        if (order?.freight?.receipt) return dockReport(order);
        if (order?.status !== 'pending') return 'none';
        if (order.freight) return 'loaded';
        return 'booked';
      }
    },
    Remy: {
      name: '雷米',
      reaction: Relationships.conversation,
      questions: ['school', 'flirt', 'chat'],
      known: { flirt: () => !!V.Countryside?.remy?.romance || (C.npc.Remy.love >= 20 && C.npc.Remy.lust >= 20) },
      present: () => V.passage === 'Deadwood Reblooms Remy Talk' && farm.remy.available && farm.remy.canTalk,
      reply: topic => {
        if (C.npc.Remy.state !== 'active' || !V.remySeen?.includes('riding_school') || farm.remy.inLabour || Time.hour < 8 || Time.hour >= 20) return;
        if (topic === 'flirt') return Time.hour >= 18 ? 'barn' : 'riding';
        return Time.dayState === 'night' || Time.hour === V.closinghour ? 'closed' : 'yard';
      }
    },
    Mason: {
      name: '梅森',
      reaction: Relationships.conversation,
      questions: ['lake', 'waterlines', 'flirt', 'chat'],
      scheduled: ['shore_sketch'],
      known: {
        waterlines: () => core.get('LifeSimulation')?.school.lakeSketch === 'seen',
        flirt: () => C.npc.Mason.love >= 20 || C.npc.Mason.lust >= 20
      },
      present: () => V.passage === 'Deadwood Reblooms Lake Mason Sunbathe' && V.NPCList[0]?.fullDescription === 'Mason' && C.npc.Mason.state === 'active',
      reply: topic => {
        if (C.npc.Mason.state !== 'active' || Time.schoolTime || Time.hour < 7 || Time.hour >= 21) return;
        if (topic === 'flirt') return C.npc.Mason.lust >= 35 ? 'waterfall' : 'cove';
        if (topic === 'waterlines') return core.get('LifeSimulation')?.school.lakeSketch === 'seen' ? 'steps' : 'filed';
        return Weather.isFrozen('lake') ? 'ice' : 'shore';
      },
      read: message => {
        if (message.topic === 'shore_sketch' && message.sent_at === V.LifeSimulation?.history_project.lake_notes_at) learnSketch('mentioned');
        if (message.topic === 'waterlines' && message.reply === 'steps') learnSketch('explained');
      },
      spoken: (topic, reply) => {
        if (topic === 'waterlines' && reply === 'steps') learnSketch('explained');
        return reply;
      }
    },
    Gwylan: {
      name: '格威岚',
      reaction: Relationships.conversation,
      exchange: 'gift',
      questions: ['shop', 'flirt', 'chat'],
      known: { flirt: () => C.npc.Gwylan.love >= 20 || C.npc.Gwylan.lust >= 20 },
      present: () => V.passage === 'Gwylan Talk Shop' && C.npc.Gwylan.state === 'active' && V.NPCList[0]?.fullDescription === 'Gwylan',
      reply: topic => {
        if (C.npc.Gwylan.state !== 'active') return;
        if (topic === 'flirt') return Time.dayState === 'night' || Time.hour >= 20 ? 'after_hours' : 'shelf';
        return Time.hour >= 7 && Time.hour < 21 ? 'open' : 'closed';
      }
    },
    Eden: {
      name: '伊甸',
      reaction: Relationships.conversation,
      exchange: 'gift',
      questions: ['cabin', 'flirt', 'chat'],
      known: { flirt: () => V.syndromeeden === 1 && C.npc.Eden.lust >= 20 },
      present: () =>
        V.passage === 'Eden Cabin' && C.npc.Eden.state === 'active' && (V.syndromeeden === 1 || C.npc.Eden.love >= 20) && !(Time.hour >= 11 && Time.hour <= 14 && V.daily?.eden?.hunting === 1),
      reply: topic => {
        if (C.npc.Eden.state !== 'active') return;
        if (topic === 'flirt') return Time.hour >= 20 || Time.hour < 6 ? 'fire' : 'hunt';
        return Time.hour >= 11 && Time.hour <= 14 && V.daily?.eden?.hunting === 1 ? 'hunting' : 'here';
      }
    }
  });
}
