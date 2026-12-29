import source from '@/assets/Equipment/Phone/town.yaml';
import type Phone from '@/module/Equipment/Phone';

export default function Town(core: typeof maplebirch, phone: Phone): void {
  const venues = {
    Sam: ['Sam Park'],
    Darryl: ['Strip Club Management', 'Strip Club Bartending', 'Strip Club Bartending Molestation Talk'],
    Briar: ["Briar's Office"]
  };
  for (const [id, passage] of Object.entries(venues)) core.tool.addTo('BeforeLinkZone', { passage, widget: `deadwood-reblooms-phone-exchange '${id}'` });
  const here = (id: keyof typeof venues) => venues[id].includes(V.passage) && C.npc[id].state === 'active' && V.NPCList[0]?.fullDescription === id;
  const cafe = core.get('Countryside')?.cafe;
  const closed = () => V.chef_state === 8 || (V.chef_state === 7 && V.chef_rework <= 30);
  const club = () => Time.dayState === 'dusk' || Time.dayState === 'night';
  const office = () => C.npc.Briar.state === 'active' && V.brotheljob === 1 && Time.betweenHours(10, 1);
  const booked = () => V.brothelshowdata.type !== 'none';

  phone.contacts.add(source, {
    Sam: {
      name: '萨姆',
      questions: ['work', 'honey', 'ducks', 'chat'],
      known: { honey: () => cafe?.order?.type === 'honey' },
      present: () => here('Sam') && isInPark('sam') && Time.minute < 55 && Memories.Sam.has('firstParkMeeting') && V.oceanbreezejob === 1 && V.tablesservedstat > 0,
      incoming: key => {
        const order = cafe?.order;
        if (order?.type !== 'honey' || order.deadline !== Time.days || closed() || V.location === 'cafe' || C.npc.Sam.state !== 'active') return;
        const id = 'honey-' + order.day;
        if (Time.openingHours(5) && (key ? key === id : Time.betweenHours(9, 16))) return { key: id, line: 'delivery' };
      },
      reply: topic => {
        const park = isInPark('sam');
        if (C.npc.Sam.state !== 'active' || (!park && !Time.openingHours())) return;
        if (!topic) return 'greeting';
        if (topic === 'ducks') return V.daily.sam.fedDucksWithPc ? 'fed' : park ? 'bridge' : 'early';
        if (V.chef_state === 8) return 'opening';
        if (closed()) return V.chef_rework > 0 ? 'builders' : 'ready';
        if (topic === 'chat') return Memories.Sam.has('toldCafeOrigin') && Weather.precipitation === 'rain' ? 'origin' : 'chat';
        if (topic === 'honey') return cafe?.order?.type === 'honey' ? 'counter' : 'settled';
        if (park) return 'walk';
        return V.chef_state >= 1 ? 'kitchen' : 'tables';
      }
    },
    Darryl: {
      name: '达里尔',
      questions: ['bar', 'security', 'chat'],
      present: () => {
        if (!here('Darryl') || !club() || !Memories.Darryl.has('firstOfficeVisit') || !V.stripclubbartendingintro || !V.drinksservedstat) return false;
        if (V.passage === 'Strip Club Management') return V.phase === 0 || V.phase === 1;
        return V.passage === 'Strip Club Bartending Molestation Talk' || core.get('DeadwoodReblooms')!.link('Strip Club Bartending Darryl');
      },
      reply: topic => {
        if (C.npc.Darryl.state !== 'active' || !club()) return;
        if (!topic) return 'greeting';
        if (topic === 'bar') return Time.hour === 5 ? 'closing' : V.drinksservedstat > 500 ? 'experienced' : 'staff';
        if (topic === 'security') return V.bartend_info === 1 ? 'escort' : V.bartend_info_other === 1 ? 'colleague' : 'bouncer';
        return C.npc.Darryl.love > 30 ? 'thanks' : 'chat';
      }
    },
    Briar: {
      name: '布莱尔',
      questions: ['show', 'club', 'chat'],
      known: { club: () => Memories.Briar.has('askedPcToSpyOnDarryl') },
      present: () => here('Briar') && V.phase === 0 && V.brotheljob === 1 && V.brothelshowdata.counts.done > 0 && core.get('DeadwoodReblooms')!.link('Brothel'),
      incoming: key => {
        if (!office() || V.location === 'brothel' || !booked() || Time.weekDay !== 6 || V.brothelshowdata.done) return;
        const id = 'show-' + Time.days;
        if (key ? key === id : Time.betweenHours(14, 18)) return { key: id, line: 'backstage' };
      },
      reply: topic => {
        if (!office()) return;
        if (!topic) return 'greeting';
        if (topic === 'club') return V.briar.daysUntilGoonAtStripClub <= 0 ? 'outside' : 'wait';
        if (topic === 'chat') return V.brothelshowdata.missed ? 'absence' : 'chat';
        if (!booked()) return V.brothelshowdata.missed ? 'absence' : 'free';
        return Time.weekDay !== 6 ? 'friday' : V.brothelshowdata.done ? 'next' : 'today';
      }
    }
  });
}
