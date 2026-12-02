import Relationships from '../../modules/DeadwoodReblooms/Relationships';

export default function Phone(core: typeof maplebirch): void {
  const phone = core.get('Equipment')?.phone;
  const romance = core.get('Romance');
  if (!phone || !romance) return;
  const { robin, sydney, whitney, kylar, remy } = romance;
  const outings = () => core.get('Finance')?.realEstate.outings;
  const cancelOuting = (name: string) => ({ available: () => outings()?.canCancel(name) === true, send: () => (outings()?.cancel(name) ? 'ok' : 'gone') });
  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-phone-flirt-remy', passage: 'Deadwood Reblooms Remy Talk' });
  phone.contacts.add({
    Remy: {
      name: '雷米',
      reaction: Relationships.conversation,
      questions: ['school', 'flirt', 'chat'],
      known: { flirt: () => !!remy.state.romance || (C.npc.Remy.love >= 20 && C.npc.Remy.lust >= 20) },
      present: () => V.passage === 'Deadwood Reblooms Remy Talk' && remy.available && remy.canTalk,
      reply: topic => {
        if (C.npc.Remy.state !== 'active' || !V.remySeen?.includes('riding_school') || remy.inLabour || Time.hour < 8 || Time.hour >= 20) return;
        if (topic === 'flirt') return Time.hour >= 18 ? 'barn' : 'riding';
        return Time.dayState === 'night' || Time.hour === V.closinghour ? 'closed' : 'yard';
      }
    },
    Robin: {
      name: '罗宾',
      reaction: Relationships.conversation,
      call: 'Deadwood Reblooms Robin Phone Call',
      exchange: 'gift',
      questions: ['swim', 'cancel_date', 'cancel_outing', 'where', 'check_in', 'flirt', 'chat'],
      known: { flirt: () => window.isLoveInterest('Robin') && C.npc.Robin.lust >= 20 },
      plan: () => (Time.hour < 16 && robin.available && robin.state.swim_day !== Time.days && phone.sms.dateToday('Robin', 'swim') ? 'swim' : undefined),
      present: () => robin.available && ['Robin Options', "Robin's Room Entrance"].includes(V.passage) && window.getRobinLocation() === 'orphanage',
      reply: topic => {
        if (!robin.available) return;
        if (topic === 'flirt') {
          if (Time.hour >= 21 || Time.hour < 6) return 'late';
          return C.npc.Robin.lust >= 50 ? 'hot' : 'blush';
        }
        const place = window.getRobinLocation();
        if (place && ['orphanage', 'beach', 'park', 'shop'].includes(place)) return place;
      },
      actions: {
        cancel_outing: cancelOuting('Robin'),
        swim: {
          available: () =>
            robin.canSwim && Time.hour < 16 && window.isLoveInterest('Robin') && V.robinlemonadeintro === 1 && !V.withRobin && V.passage !== "Robin's Lemonade" && !phone.sms.arrangement('Robin'),
          send: () => 'yes'
        },
        cancel_date: { available: () => Time.hour < 16 && robin.state.swim_day !== Time.days && phone.sms.dateToday('Robin', 'swim'), send: () => 'ok' }
      },
      invitation: {
        next: last => {
          const state = phone.state!;
          if (last.unread || Time.hour < 9 || Time.hour >= 15 || V.withRobin || state.invited_after_shift === robin.state.market_day || phone.sms.dateToday('Robin', 'swim')) return;
          const stall = robin.market.stall;
          if (!stall || V.location === stall || (stall === 'beach' ? V.robinlemonadeintro : V.robinchocolateintro) !== 1) return;
          state.invited_after_shift = robin.state.market_day;
          return stall;
        },
        open: message => (message.topic === 'beach' || message.topic === 'park') && new DateTime(message.sent_at).dayDifference(Time.date) === 0 && robin.market.stall === message.topic
      }
    },
    Sydney: {
      name: '悉尼',
      reaction: Relationships.conversation,
      exchange: 'gift',
      questions: ['visit', 'invite', 'cancel_outing', 'flirt', 'chat'],
      plan: () => {
        const estate = V.Romance.sydney.estate;
        if (estate.invited && sydney.available && estate.visit_day >= Time.days && estate.visit_met_day !== estate.visit_day && (estate.visit_day > Time.days || Time.hour !== 6)) return 'visit';
      },
      known: {
        visit: () => V.Romance.sydney.estate.visit_day > Time.days || (sydney.estateVisitTonight && Time.hour !== 6 && V.Romance.sydney.estate.visit_met_day !== Time.days),
        flirt: () => V.sydneyromance === 1 && window.isLoveInterest('Sydney')
      },
      present: () => V.passage === 'Deadwood Reblooms Sirris Estate Hall' && sydney.available && V.sydneyromance === 1 && V.Romance.sydney.estate.invited && T.sydney_at_estate === true,
      incoming: () => {
        const estate = V.Romance.sydney.estate;
        if (Time.hour !== 21 || !estate.invited || !sydney.estateVisitActive || estate.visit_met_day === Time.days || V.location === 'sirris_estate' || !sydney.available || V.sydneyromance !== 1)
          return;
        const presence = sydney.estatePresence;
        if (presence.sydney) return { key: 'visit-' + estate.visit_day, line: presence.sirris ? 'papers' : 'gate' };
      },
      reply: topic => {
        if (!sydney.available || V.sydneyromance !== 1 || Time.schoolTime || Time.hour < 7 || Time.hour >= 22) return;
        if (topic === 'flirt') {
          const corrupt = C.npc.Sydney.corruption >= 40;
          const night = Time.hour >= 20;
          if (corrupt) return night ? 'corrupt_night' : 'corrupt';
          return night ? 'pure_night' : 'pure';
        }
        if (V.Romance.sydney.estate.visit_day > Time.days) return 'moved';
        if (sydney.visitChange.held) return 'chores';
        if (!sydney.estateVisitTonight) return 'later';
        if (V.Romance.sydney.estate.visit_met_day === Time.days) return 'visited';
        if (!sydney.estateVisitActive) return 'tonight';
        return sydney.estatePresence.sydney ? 'home' : 'away';
      },
      actions: {
        cancel_outing: cancelOuting('Sydney'),
        invite: {
          available: () =>
            Time.hour >= 17 && Time.hour < 21 && V.sydneyromance === 1 && window.isLoveInterest('Sydney') && V.Romance.sydney.estate.invited && sydney.available && sydney.visitChange.free,
          send: () => (sydney.arrangeVisit('phone') ? 'tonight' : 'busy')
        }
      },
      invitation: { open: message => sydney.visitChange.open(message), answer: (message, coming) => sydney.visitChange.answer(message, coming) }
    },
    Whitney: {
      name: '惠特尼',
      reaction: Relationships.conversation,
      exchange: 'either',
      questions: ['track', 'cancel_outing', 'flirt', 'chat'],
      actions: { cancel_outing: cancelOuting('Whitney') },
      known: {
        track: () => V.Romance.whitney.music_day >= 0,
        flirt: () => V.whitneyromance === 1 && window.isLoveInterest('Whitney')
      },
      present: () =>
        whitney.available &&
        V.NPCList[0]?.fullDescription === 'Whitney' &&
        ((V.passage === 'Deadwood Reblooms Whitney Music' && V.Romance.whitney.music_day === Time.days) ||
          V.passage === 'Deadwood Reblooms Whitney Room' ||
          (V.passage === 'Whitney Park' && V.location === 'park')),
      reply: topic => {
        if (!whitney.available || Time.schoolTime || Time.hour < 9 || Time.hour >= 23) return;
        if (topic === 'flirt') {
          if (V.worn?.genitals?.origin === 'Whitney') return 'chastity';
          if (C.npc.Whitney.lust >= 50) return 'marks';
          return Time.hour >= 21 ? 'night' : 'bored';
        }
        return 'guitar';
      },
      recording: { topic: 'riff', file: 'recordings/whitney/riff.mp3' },
      invitation: {
        next: () => {
          if (V.Romance.whitney.riff !== 'heard' || Time.hour < 16 || Time.hour >= 22 || !whitney.available || (V.whitney_home_stage ?? 0) < 3 || V.frozenValues) return;
          if (V.location !== 'flats' && !V.NPCList?.some((npc: { fullDescription?: string }) => npc?.fullDescription === 'Whitney') && !whitney.recording) return 'riff';
        },
        open: message => {
          if (message.topic !== 'riff') return false;
          const when = whitney.soundcheck;
          return when === 'waiting' || when === 'due';
        }
      }
    },
    Kylar: {
      name: '凯拉尔',
      reaction: Relationships.conversation,
      exchange: 'either',
      questions: ['game_night', 'cancel_date', 'cancel_outing', 'save', 'flirt', 'chat'],
      plan: () => (Time.hour < 22 && kylar.gameTonight && phone.sms.dateToday('Kylar', 'game_night') ? 'game_night' : undefined),
      known: {
        save: () => V.Romance.kylar.game_day >= 0 || phone.sms.dateToday('Kylar', 'game_night'),
        flirt: () => window.isLoveInterest('Kylar') && C.npc.Kylar.lust >= 20
      },
      present: () => V.passage === 'Manor Kylar Room' && Time.hour >= 18 && kylar.atManor && !!V.Romance.kylar.stay_invited && window.isLoveInterest('Kylar'),
      actions: {
        cancel_outing: cancelOuting('Kylar'),
        game_night: { available: () => kylar.gameTonight && !Time.schoolTime && Time.hour >= 15 && Time.hour < 20 && V.passage !== 'Manor Kylar Room', send: () => 'yes' },
        cancel_date: { available: () => Time.hour < 22 && V.Romance.kylar.game_day !== Time.days && phone.sms.dateToday('Kylar', 'game_night'), send: () => 'ok' }
      },
      reply: topic => {
        if (C.npc.Kylar.state !== 'active' || !window.isLoveInterest('Kylar') || Time.schoolTime || Time.hour < 8 || Time.hour >= 23) return;
        if (topic === 'flirt') {
          if (C.npc.Kylar.rage >= 50) return 'jealous';
          if (C.npc.Kylar.lust >= 50) return 'fever';
          return Time.hour >= 21 ? 'night' : 'sketch';
        }
        if (V.Romance.kylar.game_day < 0) return 'spare_pad';
        return C.npc.Kylar.rage >= 50 ? 'exclusive' : 'saved';
      }
    },
    Sirris: {
      name: '西里斯',
      questions: ['home', 'chat'],
      present: () => V.passage === 'Deadwood Reblooms Sirris Estate Hall' && V.Romance.sydney.estate.invited && T.sirris_at_estate === true && C.npc.Sirris.state === 'active',
      reply: () => {
        if (C.npc.Sirris.state !== 'active' || Time.schoolTime || Time.hour < 7 || Time.hour >= 23) return;
        return sydney.estatePresence.sirris ? 'in' : 'out';
      }
    }
  });
  core.tool.inject({ widgetPassage: { 'Widgets Robin': [{ src: '<<robinbully>>', applybefore: '<<deadwood-reblooms-phone-gift>>\n\t\t', expected: 1 }] } });
  core.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-phone-flirt-kylar', passage: 'Manor Kylar Room' },
    { widget: 'deadwood-reblooms-phone-flirt-robin', passage: ['Robin Options', "Robin's Room Entrance"] },
    { widget: 'deadwood-reblooms-phone-flirt-sydney', passage: 'Deadwood Reblooms Sirris Estate Hall' },
    { widget: 'deadwood-reblooms-phone-flirt-whitney', passage: ['Deadwood Reblooms Whitney Music', 'Deadwood Reblooms Whitney Room', 'Whitney Park'] },
    { widget: 'deadwood-reblooms-phone-flirt-mason', passage: 'Deadwood Reblooms Mason Date Story End' },
    { widget: 'deadwood-reblooms-phone-flirt-wren', passage: ['Smuggler Pub Wren', 'Smuggler Pub Wren Approach', 'Deadwood Reblooms Wren Date Story End'] }
  );
}
