import Relationships from '../../../modules/DeadwoodReblooms/Relationships';
import Wren from '../../../modules/Romance/Wren';

export default function CourtshipContacts(core: typeof maplebirch): void {
  const phone = core.get('Equipment')!.phone;
  const romance = core.get('Romance');
  const countryside = core.get('Countryside');
  const street = core.get('StreetLife');
  if (romance || countryside) {
    const masonSpring = 'Deadwood Reblooms Mason Date Story End';
    if (romance) core.tool.addTo('BeforeLinkZone', { widget: "deadwood-reblooms-phone-exchange 'Mason'", passage: masonSpring });
    function learnSketch(stage: 'mentioned' | 'explained'): void {
      if (core.get('LifeSimulation')?.school.exhibition.discuss(stage)) {
        document.getElementById('deadwood-reblooms-museum-sketch')?.replaceChildren(core.SugarCube.Wikifier.wikifyEval("<<deadwood-reblooms-history-lake-sketch 'Winter'>>"));
      }
    }
    phone.contacts.add({
      Mason: {
        name: '梅森',
        reaction: Relationships.conversation,
        questions: ['lake', 'waterlines', 'spring', 'flirt', 'chat'],
        scheduled: ['shore_sketch'],
        known: {
          waterlines: () => core.get('LifeSimulation')?.school.exhibition.sketch === 'seen',
          spring: () => !!romance?.mason.state?.story,
          flirt: () => C.npc.Mason.love >= 20 || C.npc.Mason.lust >= 20
        },
        present: () =>
          ((!!countryside && V.passage === 'Deadwood Reblooms Lake Mason Sunbathe') || (!!romance?.mason.state?.story && V.passage === masonSpring)) &&
          V.NPCList[0]?.fullDescription === 'Mason' &&
          C.npc.Mason.state === 'active',
        reply: topic => {
          if (C.npc.Mason.state !== 'active' || Time.schoolTime || Time.hour < 7 || Time.hour >= 21) return;
          if (topic === 'flirt') return C.npc.Mason.lust >= 35 ? 'waterfall' : 'cove';
          if (topic === 'spring') {
            const visit = romance?.mason.state;
            return visit?.story === 'private' ? 'paper' : visit?.followup ? 'heard' : 'gate';
          }
          if (topic === 'waterlines') return core.get('LifeSimulation')?.school.exhibition.sketch === 'seen' ? 'steps' : 'filed';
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
      }
    });
  }
  if (romance || street) {
    phone.contacts.add({
      Wren: {
        name: '伦恩',
        reaction: Relationships.conversation,
        questions: ['pub', 'off_the_clock', 'flirt', 'chat'],
        known: {
          off_the_clock: () => !!romance?.wren.state?.story,
          flirt: () => !!romance?.wren.state?.together || (C.npc.Wren.love >= 20 && C.npc.Wren.lust >= 20)
        },
        present: () =>
          V.location === 'underground' &&
          (street?.available ?? (!window.isPregnancyEnding() && V.exposed <= 0)) &&
          C.npc.Wren.state === 'active' &&
          (['Smuggler Pub Wren', 'Smuggler Pub Wren Approach'].includes(V.passage) || (!!romance?.wren.state?.story && V.passage === 'Deadwood Reblooms Wren Date Story End')) &&
          V.NPCList[0]?.fullDescription === 'Wren' &&
          Wren.shift(core) === 'pub',
        reply: topic => {
          if (C.npc.Wren.state !== 'active') return;
          let shift = Wren.shift(core);
          if (shift === 'away' || (shift === 'free' && (Time.hour < 9 || Time.hour >= 23))) return;
          if (shift === 'casino') {
            const casino = core.get('LifeSimulation')!.casino;
            if (!casino.admission || casino.barred) shift = 'busy';
          }
          if (shift === 'pub' && V.temple_spear_mission >= 1 && !V.smuggler_pub_zephyr) shift = 'busy';
          if (shift === 'busy') return !topic || topic === 'pub' ? 'busy' : undefined;
          if (topic === 'flirt') {
            if (shift !== 'pub') return 'miss_you';
            return C.npc.Wren.lust >= 40 ? 'backroom' : 'booth';
          }
          if (topic === 'off_the_clock') {
            const visit = romance?.wren.state;
            return visit?.followup ? 'paid' : visit?.story === 'private' ? 'quiet' : 'honest';
          }
          return shift === 'pub' ? 'there' : shift;
        }
      }
    });
    core.tool.inject({
      widgetPassage: {
        'Wren Widgets': [{ srcmatch: /<<link \[\[[^|\]\r\n]+\|Smuggler Pub Wren Chat\]\]>>/, applybefore: "<<deadwood-reblooms-phone-exchange 'Wren'>>\n\t", expected: 1 }]
      }
    });
  }
}
