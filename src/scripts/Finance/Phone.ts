import Relationships from '../../modules/DeadwoodReblooms/Relationships';

export default function Phone(core: typeof maplebirch): void {
  const phone = core.get('Equipment')?.phone;
  const finance = core.get('Finance');
  if (!phone || !finance) return;
  const { avery, shareholders } = finance.company;
  const businessContact = () => shareholders.director || shareholders.controller || avery.state.talk_day >= 0;
  const hasDated = () => !avery.state.business_only && (V.dateCount?.Avery ?? 0) > 0;
  const inTown = () => C.npc.Avery?.state === 'active' && !V.avery_injury && V.avery_mansion?.schedule !== 'away' && !['fallen', 'kicked'].includes(V.avery_fate);
  function datePlan(): string | undefined {
    if (avery.state.business_only || !inTown()) return;
    const valentine = V.avery_valentines;
    if (valentine?.invite && !valentine.done && !valentine.missed_approach && !V.avery_valentines_missed) return V.avery_mansion ? 'valentine_garage' : 'valentine_street';
    const booked = avery.state.date_state === 'scheduled' && avery.state.date_day >= Math.floor(Time.days);
    if (!booked && (V.averydate !== 1 || V.averydateattended || V.averydatedone || V.averydatemissed)) return;
    if (Time.weekDay === 7 && Time.hour >= 21 && !booked) return;
    return V.avery_mansion ? 'garage' : 'street';
  }
  core.tool.addTo('BeforeLinkZone', { widget: "deadwood-reblooms-phone-exchange 'Avery'", passage: 'Avery Date 2' });
  core.tool.addTo('BeforeLinkZone', { widget: "deadwood-reblooms-phone-exchange 'Harper'", passage: 'Deadwood Reblooms Harper Laboratory' });
  phone.apps.add('accounts', {
    label: ['Accounts', '账户'],
    icon: 'finance/phone-accounts.png',
    pages: ['transfer', 'briefing'],
    visible: () =>
      !!(
        V.Finance?.bank.opened ||
        V.Finance?.brokerage.opened ||
        Object.keys(V.Finance?.insurance?.policies ?? {}).length ||
        Object.keys(V.Finance?.insurance?.motor ?? {}).length ||
        finance.briefing.current?.count
      )
  });
  $(document).on('submit', 'form.deadwood-reblooms-phone-transfer', function (event) {
    event.preventDefault();
    const form = this as HTMLFormElement;
    if (!form.isConnected || !form.reportValidity()) return;
    const data = new FormData(form);
    const to = String(data.get('to'));
    const amount = Number(data.get('amount'));
    const result = finance.online.transfer(to, amount);
    const { Wikifier } = core.SugarCube;
    if (result === 'ok') {
      form.replaceWith(Wikifier.wikifyEval(`<<deadwood-reblooms-phone-transfer-receipt '${to}' ${Math.round(amount * 100)}>>`));
    } else {
      form.querySelector('[role="status"]')!.replaceChildren(Wikifier.wikifyEval(`<<deadwood-reblooms-finance-result '${result}'>>`));
    }
  });
  phone.contacts.add({
    Adrian: {
      name: '阿德里安',
      questions: ['desk', 'chat'],
      present: () => V.passage === 'Deadwood Reblooms Adrian Conversation' && !!T.adrian_context?.present && C.npc.Adrian.init === 1 && !core.get('StreetLife')?.heist.state.identified,
      reply: () => {
        if (C.npc.Adrian.state !== 'active' || core.get('StreetLife')?.heist.state.identified) return;
        const office = core.npc.Schedule.get('Adrian').location;
        if (['financial_centre', 'financial_centre_property', 'financial_centre_insurance', 'financial_centre_securities', 'financial_centre_break'].includes(office)) return office;
      }
    },
    Avery: {
      name: '艾弗里',
      reaction: Relationships.conversation,
      questions: ['date', 'evening', 'papers', 'flirt', 'chat'],
      known: { date: () => !!datePlan(), evening: hasDated, papers: businessContact, flirt: () => hasDated() && C.npc.Avery.lust >= 20 },
      present: () =>
        V.NPCList[0]?.fullDescription === 'Avery' &&
        ((V.passage === 'Deadwood Reblooms Company Avery' && avery.available) || (V.passage === 'Avery Date 2' && V.averydateattended === 1 && hasDated())),
      reply: topic => {
        if (!inTown() || V.avery_mansion?.schedule === 'sleep' || Time.hour < 8 || Time.hour >= 22) return;
        if (topic === 'flirt') {
          if (!hasDated()) return;
          if (datePlan()) return 'dress';
          return C.npc.Avery.lust >= 45 ? 'control' : 'silk';
        }
        if (topic === 'date') return datePlan() ?? 'no_plan';
        if (topic === 'evening') return hasDated() ? (V.avery_cards_intro ? 'cards' : 'soup') : 'office';
        if (!topic || topic === 'chat') {
          const plan = datePlan();
          if (plan) return plan;
          if (hasDated()) return 'chat';
        }
        if (!businessContact() || !shareholders.inOffice) return;
        if ((!shareholders.director && !shareholders.controller) || finance.state.collection.amount > 0) return 'reception';
        return shareholders.state.project ? 'project' : 'office';
      }
    },
    Harper: {
      name: '哈珀',
      reaction: Relationships.conversation,
      questions: ['clinic', 'tease', 'chat'],
      known: { tease: () => !!V.harperSeen?.includes('hospital') },
      present: () => V.passage === 'Deadwood Reblooms Harper Laboratory' && C.npc.Harper.state === 'active' && V.NPCList[0]?.fullDescription === 'Harper',
      reply: topic => {
        if (C.npc.Harper.state !== 'active' || Time.hour < 8 || Time.hour >= 22) return;
        if (topic === 'tease') return V.harperSeen?.includes('party') ? 'party' : 'coffee';
        return Time.hour >= 9 && Time.hour < 18 ? 'office' : 'off_duty';
      }
    }
  });
}
