import Relationships from '../../modules/DeadwoodReblooms/Relationships';
import scripts from '../../assets/street-life/phone.yaml';

export default function Phone(core: typeof maplebirch): void {
  const phone = core.get('Equipment')?.phone;
  const street = core.get('StreetLife');
  if (!phone || !street) return;
  const wrenAtPub = () => (Time.weekDay === 1 || Time.weekDay === 7) && Time.dayState === 'dusk';
  const nextShift = () => street.bounties.state.freight_slip_day === Time.days - 1;
  const freightContact = () => (!street.bounties.busy && !street.heist.busy ? street.bounties.freightContact : undefined);
  const grantHasSlip = () => freightContact() === 'Grant' && street.stories.policeAvailable;
  const mickeyAround = () => !!V.per_npc?.hacker && V.mickeyPub >= 2 && ['ready', 'accepted', 'done'].includes(V.pubfame?.status);
  phone.contacts.add(scripts, {
    Grant: {
      name: '格兰特',
      questions: ['case', 'chat'],
      present: () => V.passage === 'Deadwood Reblooms Street Detective' && street.stories.policeAvailable && street.bounties.state.cooperating,
      incoming: () => {
        if (nextShift() && grantHasSlip() && V.location !== 'police_station') return { key: 'freight-slip', line: 'signature' };
      },
      callback: key => key === 'freight-slip' && grantHasSlip(),
      reply: topic => {
        if (!street.bounties.state.cooperating || C.npc.Grant?.state !== 'active' || core.npc.Schedule.get('Grant').location !== 'police_station') return;
        if (street.bounties.wanted) return 'reception';
        const file = street.bounties.state.active;
        if (!file || street.bounties.expired) return topic === 'case' && grantHasSlip() ? 'slip' : 'notices';
        switch (file.stage) {
          case 'identified':
            return 'witness';
          case 'escort':
            return 'handover';
          case 'settlement':
            return 'receipt';
          default:
            return 'desk';
        }
      }
    },
    Mickey: {
      name: '米奇',
      avatar: 'social/mickey/phone.png',
      questions: ['note', 'chat'],
      known: { note: () => street.stories.state.mickey.source === 'assisted' && street.stories.state.mickey.stage >= 2 },
      present: () => V.passage === 'Deadwood Reblooms Street Mickey' && street.heist.mickeyAvailable,
      incoming: () => {
        const note = street.stories.state.mickey;
        if (
          note.stage === 2 &&
          note.source === 'assisted' &&
          !note.paused &&
          mickeyAround() &&
          !street.heist.state.betrayed &&
          !street.heist.busy &&
          street.heist.meetingAvailable &&
          V.location !== 'pub'
        )
          return { key: 'cafe-note', line: 'margin' };
      },
      reply: () => {
        if (!mickeyAround()) return;
        if (street.heist.state.betrayed) return 'no_job';
        const note = street.stories.state.mickey;
        if (note.stage === 4) return 'done';
        return note.paused ? 'wait' : 'notes';
      }
    },
    Landry: {
      name: '兰德里',
      questions: ['paper', 'chat'],
      known: { paper: () => street.stories.state.landry.stage > 0 },
      present: () => V.passage === 'Pub Landry' && V.location === 'pub' && street.available && C.npc.Landry.state === 'active' && V.NPCList[0]?.fullDescription === 'Landry',
      incoming: () => {
        if (nextShift() && freightContact() === 'Landry' && street.bounties.landryWillHelp && street.heist.meetingAvailable && V.location !== 'pub')
          return { key: 'freight-slip', line: street.bounties.state.missing_freight === 'returned' ? 'counted' : 'bay_two' };
      },
      reply: () => {
        if (C.npc.Landry.state !== 'active' || !street.heist.meetingAvailable) return;
        if (street.heist.state.betrayed) return 'no_job';
        const job = street.stories.state.landry;
        return job.paused ? 'hold' : job.stage === 4 ? 'closed' : 'table';
      }
    },
    Wren: {
      name: '伦恩',
      reaction: Relationships.conversation,
      questions: ['pub', 'chat'],
      present: () =>
        V.location === 'underground' &&
        street.available &&
        C.npc.Wren.state === 'active' &&
        ['Smuggler Pub Wren', 'Smuggler Pub Wren Approach'].includes(V.passage) &&
        V.NPCList[0]?.fullDescription === 'Wren' &&
        wrenAtPub(),
      reply: () => {
        if (C.npc.Wren.state === 'active' && Time.hour >= 9 && Time.hour < 23) return wrenAtPub() ? 'there' : 'weekend';
      }
    }
  });
  core.tool.inject({
    widgetPassage: {
      'Widgets Pub': [{ src: '<<widget "landryoptions">>', applyafter: "\n\t<<deadwood-reblooms-phone-exchange 'Landry'>>", expected: 1 }],
      'Wren Widgets': [{ srcmatch: /<<link \[\[[^|\]\r\n]+\|Smuggler Pub Wren Chat\]\]>>/, applybefore: "<<deadwood-reblooms-phone-exchange 'Wren'>>\n\t", expected: 1 }]
    }
  });
}
