import type Phone from '@/module/Equipment/Phone';
import type { Plan } from '@/module/Equipment/Phone/Agenda';
import type { Contact } from '@/module/Equipment/Phone/Contacts';

// 来电挑没通知过的差事，回拨只认当时那一件。
function matches(id: string, key?: string, seen?: (id: string) => boolean): boolean {
  return key ? key === id : !seen?.(id);
}

export default function Street(core: typeof maplebirch, phone: Phone, meet: (id: string, passages: string[], contact: Contact) => void): void {
  const street = core.get('StreetLife');
  const finance = core.get('Finance');
  const romance = core.get('Romance');
  if (street || romance) {
    meet('Wren', [], {
      name: '伦恩',
      questions: ['pub', 'chat', 'flirt'],
      known: { flirt: () => !!romance?.courtship.together('Wren') && C.npc.Wren.trust >= 30 && C.npc.Wren.state === 'active' },
      present: () => {
        if (C.npc.Wren.trust < 0) return false;
        const familiar = romance?.courtship.familiar('Wren');
        if (!street) return !!familiar && !!romance?.courtship.here('Wren');
        if (!street.available || !street.wren || !['Smuggler Pub Wren', 'Smuggler Pub Wren Approach'].includes(V.passage)) return false;
        return !!familiar || street.jobs.piano || street.jobs.moved || core.npc.memory('Wren').has('deadwood-reblooms:cart');
      },
      incoming: key => {
        if (!street?.jobs.moved || C.npc.Wren.state !== 'active' || C.npc.Wren.trust < 0 || V.wren.heist.tonight || V.passage.startsWith('Smuggler Pub')) return;
        if (!key && street.wren && Time.betweenHours(18, 20, 15)) return { key: 'piano', line: 'piano' };
        if (key === 'piano' && Time.hour >= 8) return { key, line: street.wren && Time.betweenHours(18, 20, 15) ? 'piano' : 'weekend' };
      },
      reply: topic => {
        if (C.npc.Wren.state !== 'active' || Time.hour < 8) return;
        const busy = (V.wren.heist.tonight && Time.hour >= 19) || C.npc.Wren.trust < 0;
        if (busy) return topic === 'pub' ? 'busy' : 'busy_chat';
        const estate = finance?.realEstate;
        const home = estate && Time.hour >= 22 && estate.residents.address('Wren');
        const residents = home ? estate.residents.home(home.id) : [];
        if (home && estate.life.atBath(residents, home.id)?.partner === 'Wren') return;
        if (!topic) return 'greeting';
        if (topic === 'flirt') return core.npc.memory('Wren').recall('deadwood-reblooms:hand')?.data === 'signal' ? 'three' : 'bet';
        if (topic === 'chat') return core.npc.memory('Wren').has('deadwood-reblooms:cart') && C.npc.Wren.trust >= 20 ? 'keys' : 'chat';
        if (street?.wren ?? (romance?.courtship.familiar('Wren') && romance.courtship.wren.free)) return 'there';
        if (finance?.casino.wrenExpected) return finance.casino.admission && !finance.casino.barred ? 'casino' : 'busy';
        if (home && residents.some(person => person.id === 'Wren')) {
          if (V.location === 'deadwood_reblooms_home' && estate.current?.id === home.id) return 'nearby';
          if (home.id !== 'sluice') return 'home';
          const memory = core.npc.memory('Wren');
          if (memory.recall('deadwood-reblooms:sluice')?.data !== 'key') return 'sluice';
          return memory.has('deadwood-reblooms:confided') ? 'bolted' : 'lock';
        }
        return 'weekend';
      }
    });
  }
  if (street) {
    // 两处原版人物菜单都可能被当晚的剧情替换。
    for (const [macro, id] of [
      ['landryoptions', 'Landry'],
      ['smuggler_pub_wren', 'Wren']
    ]) {
      core.tool.macro.before(macro, function () {
        if (phone.exchange(id)) new core.SugarCube.Wikifier(this.output, `<<deadwood-reblooms-phone-exchange '${id}'>>`);
      });
    }
    const landry = () => street.landry && Time.betweenHours(9, 21);
    meet('Landry', [], {
      name: '兰德里',
      questions: ['bottles', 'crate', 'chat'],
      known: { bottles: () => !!V.StreetLife.shift, crate: () => V.StreetLife.slip === 'Landry' || V.StreetLife.slip === 'returned' },
      present: () => V.passage === 'Pub Landry' && street.available && street.landry,
      incoming: (key, seen) => {
        if (!landry() || V.location === 'pub') return;
        const { shift, slip } = V.StreetLife;
        if (shift && shift.stage !== 'delivered' && matches('bottles-' + shift.due, key, seen)) {
          if (street.jobs.haul && shift.due - Time.date.timeStamp <= 90 * 60) return { key: 'bottles-' + shift.due, line: shift.stage, group: 'work' };
          if (key && street.jobs.late) return { key, line: 'late', group: 'work' };
        }
        if (slip === 'Landry' && street.missing.next && matches('brass', key, seen) && (key || Time.betweenHours(8, 15, 5))) return { key: 'brass', line: 'bay' };
      },
      reply: topic => {
        if (!landry()) return;
        if (topic === 'bottles') return street.jobs.late ? 'late' : (V.StreetLife.shift?.stage ?? 'closed');
        if (topic === 'crate') return V.StreetLife.slip !== 'Landry' ? 'name' : street.missing.next ? 'bay' : 'tomorrow';
        return topic ? 'chat' : 'greeting';
      }
    });
    const mickey = () => V.mickeyPub >= 2 && !['hiding', 'hidingKnown'].includes(V.pubfame?.status);
    meet('Mickey', ['Pub Fame', 'Deadwood Reblooms Street Landry'], {
      name: '米奇',
      avatar: 'social/mickey/phone.png',
      questions: ['cafe', 'favour', 'chat'],
      known: { cafe: () => ['cafe', 'alley', 'rumour', 'witness'].includes(V.StreetLife.stage), favour: () => ['accepted', 'done'].includes(V.pubfame?.status) },
      present: () => street.available && (V.passage === 'Pub Fame' ? mickey() : street.mickey && !V.StreetLife.shift && ['mickey', 'rumour', 'witness'].includes(V.StreetLife.stage)),
      incoming: key => {
        if (V.StreetLife.stage !== 'cafe' || !street.mickey || ['pub', 'cafe'].includes(V.location)) return;
        if (key === 'cafe' || (!key && street.jobs.cafe)) return { key: 'cafe', line: 'cafe' };
      },
      reply: topic => {
        if (!mickey()) return;
        if (topic === 'cafe') return ['cafe', 'alley'].includes(V.StreetLife.stage) ? 'quiet' : street.mickey ? 'door' : 'later';
        if (topic === 'favour') return ['accepted', 'done'].includes(V.pubfame?.status) ? 'private' : 'over';
        return topic ? 'chat' : 'greeting';
      }
    });
    meet('Grant', ['Deadwood Reblooms Street Grant'], {
      name: '格兰特',
      questions: ['case', 'crate', 'statement', 'chat'],
      known: {
        crate: () => ['Grant', 'clerk', 'wages', 'witness'].includes(V.StreetLife.slip ?? ''),
        statement: () => !!street.inquiry.pending
      },
      present: () => street.grant && street.cooperating && street.bounties.desk,
      incoming: (key, seen) => {
        if (!street.grant || !street.cooperating || street.wanted || V.location === 'police_station') return;
        const { bounty, slip } = V.StreetLife;
        if (bounty && !street.bounties.expired) {
          const left = bounty.due - Time.date.timeStamp;
          const photo = 'photo-' + bounty.due;
          if (['search', 'identified'].includes(bounty.stage) && left >= 600 && left <= 12 * 3600 && matches(photo, key, seen))
            return { key: photo, line: C.npc.Grant.love >= 20 ? 'trusted' : 'photo', group: 'work' };
          const reward = 'reward-' + bounty.due;
          if (bounty.stage === 'settlement' && matches(reward, key, seen)) return { key: reward, line: 'reward', group: 'work' };
        }
        if (slip === 'Grant' && street.missing.next && matches('brass', key, seen)) {
          const gate = core.npc.memory('Grant').recall('deadwood-reblooms:receipt')?.data;
          return { key: 'brass', line: gate ? 'gate' : 'signature' };
        }
        const report = street.inquiry.pending;
        if (report?.ready && matches(report.key, key, seen)) return { key: report.key, line: report.signed ? 'signed' : 'anonymous', group: 'statement' };
      },
      reply: topic => {
        if (!street.grant || !street.cooperating) return;
        if (!topic) return 'greeting';
        if (topic === 'chat') return street.wanted ? 'warrant' : 'chat';
        if (street.wanted) return 'reception';
        const { slip, bounty } = V.StreetLife;
        if (topic === 'crate') {
          if (slip === 'Grant') return street.missing.next ? 'signature' : 'tomorrow';
          if (slip === 'clerk') return 'letter';
          return slip === 'wages' || slip === 'witness' ? 'witness' : 'filed';
        }
        if (topic === 'statement') {
          const report = street.inquiry.pending;
          return !report ? 'filed' : report.ready ? 'ready' : 'tomorrow';
        }
        if (!bounty) return 'notice';
        if (street.bounties.expired || ['fight', 'failed'].includes(bounty.stage)) return 'failed';
        if (bounty.stage === 'willing') return 'escort';
        return bounty.stage === 'pursuit' ? 'search' : bounty.stage;
      }
    });
  }
}

export function jobs(core: typeof maplebirch, plans: Plan[]): void {
  const street = core.get('StreetLife');
  if (street) {
    const { shift, bounty, freight } = V.StreetLife;
    if (shift && shift.stage !== 'delivered' && !street.jobs.late) {
      plans.push({
        at: shift.due,
        contact: 'Landry',
        title: lanSwitch('Empty bottles', '空酒瓶'),
        detail: shift.stage === 'pickup' ? lanSwitch('Docks → Industrial alleyways', '码头 → 工业区小巷') : lanSwitch('Unload in the industrial alleyways (0:15)', '工业区小巷卸货 (0:15)')
      });
    }
    if (street.jobs.moved && C.npc.Wren.state === 'active') {
      const pub = Time.date.midnight;
      if (Time.hour >= (V.wren.heist.tonight ? 19 : 21)) pub.addDays(1);
      if (!pub.weekEnd) pub.addDays(7 - pub.weekDay);
      const short = V.wren.heist.tonight && pub.timeStamp === Time.date.midnight.timeStamp;
      plans.push({
        at: pub.addHours(18).timeStamp,
        until: pub.addHours(short ? 1 : 3).timeStamp,
        contact: 'Wren',
        title: lanSwitch('Tell Wren about the piano', '跟伦恩说说那架钢琴'),
        detail: lanSwitch('Smugglers’ pub', '走私者酒吧')
      });
    }
    const notice = street.bounties.contract;
    if (bounty && notice && !street.bounties.expired && ['search', 'identified'].includes(bounty.stage)) {
      const place = lanSwitch(notice.place);
      plans.push({ at: bounty.due, contact: 'Grant', title: lanSwitch(notice.title), detail: notice.hours ? place + ' · ' + lanSwitch(notice.hours) : place });
    }
    const report = street.cooperating && street.inquiry.pending;
    const collect = bounty?.stage === 'settlement';
    if (collect || report) {
      const desk = Time.date.midnight.addHours(8);
      if (Time.hour >= 18) desk.addDays(1);
      const station = { contact: 'Grant', detail: lanSwitch('Police station', '警察局') };
      if (collect) plans.push({ ...station, at: desk.timeStamp, until: desk.timeStamp + 36000, title: lanSwitch('Collect the reward', '领取赏金') });
      if (report) {
        if (!report.ready && Time.hour < 18) desk.addDays(1);
        plans.push({
          ...station,
          at: desk.timeStamp,
          until: desk.timeStamp + 36000,
          title: report.signed ? lanSwitch('Ask about your statement', '打听证词的下文') : lanSwitch('Follow up your tip', '打听线索的下文')
        });
      }
    }
    const route = street.freight.route;
    if (freight && route && !street.freight.returnOnly) {
      const late = street.freight.rate < 1;
      const place =
        freight.role === 'parts'
          ? lanSwitch('Road out of town · From 20:00', '出镇公路 · 20:00 起')
          : freight.role === 'scout'
            ? lanSwitch('Hospital foyer', '医院大厅')
            : lanSwitch('Docks · Before nightfall', '码头 · 入夜前');
      plans.push({ at: freight.due + (late ? TimeConstants.secondsPerDay : 0), title: lanSwitch(route.goods), detail: place + (late ? lanSwitch(' · Late', ' · 迟交') : '') });
    }
  }
}
