import type Phone from '@/module/Equipment/Phone';
import source from '@/assets/Equipment/Phone/school.yaml';

export default function School(core: typeof maplebirch, phone: Phone): void {
  core.tool.addTo(
    'BeforeLinkZone',
    { passage: 'Temple Jordan', widget: "deadwood-reblooms-phone-exchange 'Jordan'" },
    { passage: 'Soup Kitchen', widget: "deadwood-reblooms-phone-exchange 'River'" },
    { passage: 'Adult Shop Approach Sirris', widget: "deadwood-reblooms-phone-exchange 'Sirris'" }
  );

  const jordan = () => C.npc.Jordan.state === 'active' && !V.daily.jordan.leftAfterRitualReport && Time.betweenHours(8, 17) && !(Time.weekDay === 1 && Time.betweenHours(11, 12));
  const vigil = () => V.temple_rank === 'initiate' && V.temple_vigil_asked === 1;
  const kitchen = () => C.npc.River.state === 'active' && Time.betweenHours(18, 20);
  const shop = () => C.npc.Sirris.state === 'active' && V.adultshophelped !== 1 && Time.weekDay !== 1 && Time.betweenHours(Time.weekDay === 7 ? 9 : 16, 20);

  phone.contacts.add(source, {
    Jordan: {
      name: '约旦',
      questions: ['vigil', 'mass', 'chat'],
      known: { vigil },
      present: () =>
        V.passage === 'Temple Jordan' &&
        jordan() &&
        V.exposed <= 0 &&
        V.spear_vessel !== 'held' &&
        (vigil() || (['monk', 'priest'].includes(V.temple_rank) && (V.temple_spear_mission !== undefined || V.grace < 100))),
      reply: topic => {
        if (!jordan()) return;
        if (!topic) return 'greeting';
        if (topic === 'vigil') {
          if (!vigil()) return 'duties';
          if (V.weekly.templeVigil) return 'rest';
          if (V.grace < 100) return 'grace';
          return Time.weekDay === 1 ? 'tonight' : 'sunday';
        }
        if (topic === 'mass') return Time.weekDay === 1 && Time.hour < 11 ? 'today' : 'service';
        return 'chat';
      }
    },
    River: {
      name: '瑞沃',
      questions: ['ingredients', 'maths', 'chat'],
      known: { maths: () => V.mathsproject === 'ongoing' },
      present: () => V.passage === 'Soup Kitchen' && kitchen() && Memories.River.has('firstSoupKitchenMeeting') && Memories.River.has('letPcCookInSoupKitchen'),
      reply: topic => {
        if (!kitchen()) return;
        if (!topic) return 'greeting';
        if (topic === 'ingredients') return 'day' + Time.weekDay;
        if (topic === 'maths') {
          if (V.mathsproject !== 'ongoing' || V.river_help === 1) return 'practice';
          if (Time.hour === 20) return 'later';
          return C.npc.River.love >= 30 ? 'lesson' : 'fair';
        }
        return Time.hour === 20 ? 'closing' : 'chat';
      }
    },
    Sirris: {
      name: '西里斯',
      questions: ['shift', 'project', 'chat'],
      known: { shift: () => !!V.adultshopclerk, project: () => V.scienceproject === 'ongoing' },
      present: () => V.passage === 'Adult Shop Approach Sirris' && !!V.adultshopclerk && V.adultshopstate === 'sirris' && shop(),
      reply: topic => {
        if (!shop()) return;
        if (!topic) return 'greeting';
        if (topic === 'shift') {
          if (!V.adultshopclerk) return 'ask';
          if (Time.hour === 20 && Time.minute > 0) return 'closing';
          return core.npc.Schedule.get('Sydney').location === 'shop' ? 'sydney' : 'counter';
        }
        if (topic === 'project') return V.scienceproject === 'ongoing' ? 'fieldwork' : 'class';
        return 'chat';
      }
    }
  });
}
