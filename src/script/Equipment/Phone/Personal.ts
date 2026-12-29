import Invitations from '@/module/DeadwoodReblooms/Invitations';
import { partner } from '@/module/Equipment/Phone/Outings';
import type { Contact } from '@/module/Equipment/Phone/Contacts';
import type Phone from '@/module/Equipment/Phone';
import { sydneyCall } from '@/module/Equipment/Phone/Sydney';
import source from '@/assets/Equipment/Phone/personal.yaml';

export default function Personal(core: typeof maplebirch, phone: Phone): void {
  const romance = core.get('Romance');
  const location = (name: string) => core.npc.Schedule.get(name).location;
  const available = (name: string) => C.npc[name].init === 1 && (C.npc[name].state === 'active' || (name === 'Whitney' && C.npc[name].state === 'rescued'));
  const robin = () => available('Robin') && (romance?.robin.available ?? (V.robin.punishment.current === 'none' && !V.robin.hurt.daysLeft));
  const sydney = () => romance?.sydney.available ?? (available('Sydney') && !V.daily.sydney?.punish);
  const free = () => !Time.schoolTime && Time.hour >= 7 && Time.hour < 22;
  // 只挂到原版实际展开的人物菜单，剧情中断或对方已离场时不会多出选项。
  core.tool.addTo('BeforeLinkZone', { passage: 'Robin Options', widget: "deadwood-reblooms-phone-exchange 'Robin'" });
  if (romance) {
    for (const passage of ['Whitney Home Dawn Enter', 'Whitney Home Dawn Breakfast']) {
      core.tool.addTo('BeforeLinkZone', { passage, widget: 'deadwood-reblooms-whitney-breakfast' });
    }
  }
  for (const [macro, name] of [
    ['sydneyOptionsTalk', 'Sydney'],
    ['whitneyOptionsLeave', 'Whitney'],
    ['kylarOptionsLeave', 'Kylar']
  ]) {
    core.tool.macro.before(macro, function () {
      // kylarOptions 在仍能聊天时传 leave，告辞时传 manor 或不传参数。
      if (name === 'Kylar' && (this.args[0] !== 'leave' || ['stop', 'shake'].includes(V.kylar.visit.lastAction))) return;
      if (phone.owned) new core.SugarCube.Wikifier(this.output, `<<deadwood-reblooms-phone-exchange '${name}'>>`);
    });
  }
  const contacts: Record<string, Contact> = {};
  if (romance) {
    const { courtship } = romance;
    const daily = {
      Mason: {
        name: '梅森',
        topic: 'pond',
        flirt: () => (V.daily.mason.metPcAtLake ? 'lake' : 'watch'),
        open: () => !courtship.mason.reserved,
        free,
        reply: () => {
          if (Weather.isFrozen('lake')) {
            if (Memories.Mason.has('letPcDiveUnderIce')) return 'dive';
            return Memories.Mason.has('rescuedPcUnderIce') ? 'rescue' : 'ice';
          }
          if (V.daily.mason.metPcAtLake) return 'met';
          if (!Time.schoolDay && Weather.precipitation === 'rain') return 'rain';
          return 'spring';
        }
      },
      Charlie: {
        name: '查里',
        topic: 'duet',
        flirt: () => (C.npc.Charlie.rapport >= 40 ? 'closer' : 'slow'),
        open: () => courtship.charlie.free,
        free: () => Time.openingHours() && V.passage !== 'Dancing Lesson',
        reply: () => {
          const last = core.npc.memory('Charlie').recall('deadwood-reblooms:duet')?.data;
          if (last === 'rush') return 'pace';
          if (last === 'rest' || last === 'tap') return 'chairs';
          return C.npc.Charlie.rapport >= 40 ? 'switch' : 'count';
        }
      },
      Remy: {
        name: '雷米',
        topic: 'yard',
        flirt: () => (C.npc.Remy.lust >= 30 ? 'coat' : 'collar'),
        open: () => courtship.remy.privateVisit,
        free: () => Time.openingHours(),
        reply: () => {
          if (courtship.remy.terms === 'open') return 'door';
          if (C.npc.Remy.suspicion > 0) return 'rail';
          return courtship.together('Remy') ? 'tea' : 'lesson';
        }
      }
    };
    for (const id of ['Remy', 'Mason', 'Charlie'] as const) {
      const contact = daily[id];
      contacts[id] = {
        name: contact.name,
        questions: [contact.topic, 'chat', 'flirt'],
        known: { flirt: () => courtship.together(id) && courtship.known(id) && contact.open() && (id !== 'Remy' || (!courtship.remy.terms && !C.npc.Remy.suspicion)) },
        present: () => contact.open() && courtship.here(id) && courtship.familiar(id),
        reply: topic => {
          if (!contact.free() || !contact.open() || !courtship.known(id)) return;
          if (!topic) return 'greeting';
          if (topic === 'flirt') return contact.flirt();
          return topic === contact.topic ? contact.reply() : 'chat';
        }
      };
    }
  }
  phone.contacts.add(source, {
    ...contacts,
    Robin: {
      name: '罗宾',
      exchange: 'gift',
      questions: ['where', 'chat', 'flirt'],
      known: { flirt: () => partner('Robin') && C.npc.Robin.love >= 25 },
      present: () => V.passage === 'Robin Options' && core.get('DeadwoodReblooms')!.link('Robin Walk') && robin() && C.npc.Robin.love >= 10 && location('Robin') === 'orphanage',
      reply: topic => {
        if (!robin() || !free()) return;
        const place = romance ? romance.robin.schedule.reply : location('Robin');
        if (!place || !phone.contacts.line('Robin', 'where', place)) return;
        if (place === 'temple' && (romance?.robin.schedule.vigil() || (Time.weekDay === 1 && Time.hour >= 11 && Time.hour < 13))) return;
        if (!topic) return 'greeting';
        if (topic === 'where') return place;
        if (place === 'deadwood_reblooms_outing') return 'beside';
        if (topic === 'flirt') {
          if (C.npc.Robin.trauma >= 50) return 'hold';
          if (place === 'beach' || place === 'park') return 'queue';
          if (place === 'orphanage' || place === 'deadwood_reblooms_home') return 'both';
          return 'later';
        }
        if (place === 'beach' || place === 'park') return 'stall_' + place;
        if (place === 'garden') return 'gardening';
        if (place === 'temple') return 'temple_work';
        if (place !== 'orphanage' && place !== 'deadwood_reblooms_home') return 'working';
        if (C.npc.Robin.trauma >= 50) return 'quiet';
        if (place === 'orphanage' && Memories.Robin.has('firstConsoleReveal') && V.robin.room.hasConsole) return 'chat';
        return C.npc.Robin.love >= 40 ? 'company' : 'reading';
      },
      incoming: () => {
        if (!robin() || Time.hour !== 12 || V.withRobin) return;
        const stall = location('Robin');
        if ((stall === 'beach' && Memories.Robin.has('firstLemonadeStandVisit')) || (stall === 'park' && Memories.Robin.has('firstHotChocolateStandVisit'))) {
          if (V.location !== stall) return { key: 'stall-' + Time.days, line: stall };
        }
      }
    },
    Sydney: {
      name: '悉尼',
      incoming: romance ? sydneyCall : undefined,
      exchange: 'gift',
      questions: ['library', 'chat', 'flirt'],
      known: { flirt: () => partner('Sydney') && C.npc.Sydney.love >= 40 },
      present: () => ['Library Rental Counter', 'Book Rental', 'Sydney Chat'].includes(V.passage) && sydney() && V.sydneyromance === 1 && location('Sydney') === 'library',
      reply: topic => {
        if (!sydney() || !free()) return;
        const { location: place, activity } = core.npc.Schedule.get('Sydney').current;
        if (['late', 'rehearsal', 'englishPlay'].includes(place) || (place === 'temple' && ['sleep', 'mass', 'anguish'].includes(activity ?? ''))) return;
        if (!topic) return 'greeting';
        if (topic === 'flirt') {
          if (place === 'temple' || place === 'shop') return 'company';
          window.statusCheck('Sydney');
          return T.sydneyStatus?.startsWith('corrupt') ? 'bookmark' : 'line';
        }
        if (topic === 'library') {
          if (place === 'library') return 'shelf';
          if (V.sydneyromance === 1 && C.npc.Sydney.love >= 40) {
            window.statusCheck('Sydney');
            return T.sydneyStatus?.startsWith('corrupt') ? 'margin' : 'favourite';
          }
          return 'home';
        }
        if (place === 'temple') return activity === 'garden' ? 'garden' : activity === 'quarters' ? 'chores' : 'hymn';
        if (place === 'shop') return 'counter';
        return 'chat';
      }
    },
    Whitney: {
      name: '惠特尼',
      questions: ['music', 'chat', 'flirt'],
      known: { flirt: () => partner('Whitney') && C.npc.Whitney.love >= 25, music: () => !!romance && V.Romance.whitney.music_day >= 0 },
      present: () => ['park', 'flats'].includes(V.location) && available('Whitney') && window.isLoveInterest('Whitney'),
      reply: topic => {
        if (!available('Whitney') || !free() || Time.hour < 9) return;
        if (!topic) return 'greeting';
        if (topic === 'music') {
          if (!romance || V.Romance.whitney.music_day < 0 || C.npc.Whitney.love < 25) return 'refuse';
          return V.Romance.whitney.music_day === Time.days ? 'again' : 'chorus';
        }
        if (whitneyHasFriendsOver()) return 'friends';
        if (topic === 'flirt') return C.npc.Whitney.love >= 45 ? 'admit' : 'first';
        return 'chat';
      }
    },
    Kylar: {
      name: '凯拉尔',
      questions: ['manor', 'save', 'chat', 'flirt'],
      known: { flirt: () => partner('Kylar') && C.npc.Kylar.love >= 40, manor: () => Memories.Kylar.has('pcSleptAtManor'), save: () => !!romance && V.Romance.kylar.game_day >= 0 },
      present: () => V.bus === 'kylarmanor' && !Invitations.kylarBusy && available('Kylar') && window.isLoveInterest('Kylar'),
      reply: topic => {
        if (!available('Kylar') || !free()) return;
        const { location: place, activity } = core.npc.Schedule.get('Kylar').current;
        if (activity === 'rehearsal' || activity === 'dual_rehearsal') return;
        if (Invitations.kylarBusy) return V.kylar.stalking.inProgress && !V.kylar.searchingForPc ? 'hush' : undefined;
        if (!topic) return 'greeting';
        if (topic === 'flirt') return C.npc.Kylar.rage >= 50 ? 'alone' : 'dream';
        if (topic === 'manor') return (romance?.kylar.atManor ?? place === 'manor_bedroom') ? 'home' : 'away';
        if (topic === 'save') return C.npc.Kylar.rage >= 50 ? 'exclusive' : 'saved';
        if (C.npc.Kylar.rage >= 60) return Memories.Kylar.has('jealousOfSydney') ? 'sydney' : 'jealous';
        return place === 'arcade' ? 'arcade' : 'chat';
      }
    }
  });
}
