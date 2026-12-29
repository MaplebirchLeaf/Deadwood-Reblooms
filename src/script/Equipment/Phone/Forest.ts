import { partner } from '@/module/Equipment/Phone/Outings';
import type Phone from '@/module/Equipment/Phone';
import source from '@/assets/Equipment/Phone/forest.yaml';

export default function Forest(core: typeof maplebirch, phone: Phone): void {
  core.tool.addTo('BeforeLinkZone', { passage: 'Cabin Eden Actions', widget: "deadwood-reblooms-phone-exchange 'Eden'" });
  core.tool.addTo('BeforeLinkZone', { passage: 'Gwylan Talk Shop', widget: "deadwood-reblooms-phone-exchange 'Gwylan'" });

  const eden = () => C.npc.Eden.state === 'active' && !V.edenCaged && !V.edenCagedEscape && Time.hour >= 7;
  const gwylan = () => C.npc.Gwylan.state === 'active' && !V.gwylan.taken && !V.gwylan.hunting && !V.robin.outings.inForestShop && !Time.isBloodMoon();
  phone.contacts.add(source, {
    Eden: {
      name: '伊甸',
      exchange: 'gift',
      questions: ['cabin', 'flirt', 'chat'],
      known: { flirt: () => partner('Eden') && window.edenFreedomStatus() === 0 },
      present: () =>
        V.passage === 'Cabin Eden Actions' &&
        eden() &&
        (Time.hour < 9 || Time.hour >= 18 || (Time.hour === 17 && V.daily.eden.bath === 1)) &&
        window.edenFreedomStatus() === 0 &&
        (V.syndromeeden === 1 || C.npc.Eden.love >= 20),
      reply: topic => {
        if (!eden() || (Time.hour === 17 && !V.daily.eden.bath)) return;
        // 午间离开木屋时，只有回湖边庄园歇脚才能接听。
        const away = Time.hour >= 11 && Time.hour < 15 && V.daily.eden.hunting === 1;
        if (away && !core.get('Finance')?.realEstate.rural.present('Eden')) return;
        const freedom = window.edenFreedomStatus();
        if (freedom < 0) return;
        if (freedom > 0) return 'late';
        if (V.passage === 'Cabin Eden Actions') return 'beside';
        if (!topic) return 'greeting';
        if (away) return 'lake';
        const outside = Time.hour >= 9 && Time.hour < 17;
        if (topic === 'cabin') return outside ? 'yard' : 'in';
        if (topic === 'flirt') {
          if (!partner('Eden')) return outside ? 'yard' : 'in';
          if (Time.hour >= 18 && V.edenradiointro === 2) return 'dance';
          return outside ? 'steps' : 'warm';
        }
        if (outside) return 'wood';
        if (Time.hour >= 18 && Time.days % 2 === 1) return 'book';
        return 'chat';
      }
    },
    Gwylan: {
      name: '格威岚',
      exchange: 'gift',
      questions: ['shop', 'flirt', 'chat'],
      known: { flirt: () => partner('Gwylan') && !V.gwylan.annoyed },
      present: () =>
        V.passage === 'Gwylan Talk Shop' &&
        gwylan() &&
        core.npc.Schedule.get('Gwylan').location === 'shop' &&
        !V.gwylan.annoyed &&
        !V.daily.gwylan.noTalk &&
        Memories.Gwylan.has('clothesTalkIntro') &&
        core.get('DeadwoodReblooms')!.link('Forest Shop Entrance'),
      reply: topic => {
        if (!gwylan() || V.daily.gwylan.noTalk) return;
        const place = core.npc.Schedule.get('Gwylan').location;
        if (!['shop', 'cafe', 'cliff'].includes(place)) return;
        if (V.gwylan.annoyed) return 'short';
        if (V.passage === 'Gwylan Talk Shop' && place === 'shop') return 'beside';
        if (!topic) return 'greeting';
        if (topic === 'shop') return place;
        if (topic === 'flirt') {
          if (!partner('Gwylan')) return 'short';
          return Memories.Gwylan.has('roseKiss') ? 'rose' : 'dear';
        }
        if (place === 'cliff') return 'cliff';
        if (place === 'cafe') return Memories.Gwylan.has('cafeWalk') ? 'walk' : 'cafe';
        return V.daily.gwylan.enoughTalk ? 'quiet' : 'chat';
      }
    }
  });
}
