import source from '@/assets/Equipment/Phone/sydney.yaml';
import Debug from '../../DeadwoodReblooms/Debug';
import Invitations from '../../DeadwoodReblooms/Invitations';
import type { Invitation } from './Agenda';
import type { Offer } from './Calls';

const lines = maplebirch.yaml.load(source) as Record<string, Record<string, [string, string]>>;

function together() {
  return ['sirris_estate', 'sirris_estate_outside'].includes(V.location) || V.NPCList.some((npc: { fullDescription?: string }) => npc?.fullDescription === 'Sydney');
}

export function sydneyCall(): Offer | undefined {
  const lover = maplebirch.get('Romance')?.sydney;
  if (Time.hour !== 21 || !lover?.estateVisitActive || lover.visitChange.reminder !== 'visit') return;
  if (V.sydneyromance !== 1 || !isLoveInterest('Sydney') || C.npc.Sydney.love < 40 || together()) return;
  const { sydney, sirris } = lover.estatePresence;
  if (sydney) return { group: 'date', key: 'visit-' + Time.days, line: sirris ? 'visit_papers' : 'visit_gate' };
}

function invitation() {
  const lover = maplebirch.get('Romance')?.sydney;
  if (!lover?.available || V.sydneyromance !== 1 || !isLoveInterest('Sydney')) return;
  const { visit_change } = V.Romance.sydney.estate;
  if (visit_change && lover.visitChange.reminder === 'visit_pending') return `move-${visit_change.from}-${visit_change.to}`;
  if (!V.sydneySeen.includes('parent') || Time.weekDay !== 7 || Time.hour < 17 || Time.hour >= 21 || C.npc.Sydney.love < 40) return;
  sydneySchedule();
  if (lover.visitChange.free) return 'visit-' + Time.days;
}

export const sydney: Invitation = {
  offer() {
    const key = invitation();
    if (key?.startsWith('visit-') && !Debug.testing('Phone') && (V.passage === 'Temple Quarters' || together())) return;
    return key;
  },

  retry(key) {
    if (key.startsWith('visit-')) return lanSwitch(...lines.visit.retry);
  },

  variant(key) {
    return key.split('-')[0] + (Invitations.sydneyStatus.startsWith('corrupt') ? '-corrupt' : '-after');
  },

  after(key) {
    const [type, line] = key.split('-');
    return lanSwitch(...lines[type][line]);
  },

  valid(key) {
    return key === invitation();
  },

  answer(key, yes) {
    const visit = maplebirch.get('Romance')!.sydney.visitChange;
    if (key.startsWith('move-')) return visit.answer(yes);
    return !yes || visit.arrange();
  },

  cancel() {
    const estate = V.Romance.sydney.estate;
    if (estate.visit_change?.to === estate.visit_day) delete estate.visit_change;
    estate.visit_day = -1;
  },

  sync() {
    const saved = (maplebirch.SugarCube.State.current?.variables.Romance as typeof V.Romance | undefined)?.sydney.estate;
    if (!saved) return;
    const { visit_day, visit_change } = V.Romance.sydney.estate;
    saved.visit_day = visit_day;
    if (visit_change) saved.visit_change = { ...visit_change };
    else delete saved.visit_change;
  },

  schedule() {
    const lover = maplebirch.get('Romance')?.sydney;
    const visit = lover?.visitChange.reminder;
    if (!visit) return;
    const at = Time.startDate.addDays(V.Romance.sydney.estate.visit_day).midnight.addHours(21).timeStamp;
    return {
      at,
      until: at + 9 * TimeConstants.secondsPerHour,
      title: visit === 'visit_pending' ? lanSwitch('Sydney · Change of plans', '悉尼 · 改约待定') : lanSwitch('Tea with Sydney', '和悉尼喝茶'),
      detail: lanSwitch('Sirris’s house, Danube Street', '多瑙河街 · 西里斯家')
    };
  },

  text(key, part) {
    const [type, from, to] = key.split('-');
    return lanSwitch(...lines[type][part === 'invite' && +to - +from === 2 ? 'monday' : part]);
  },

  debug(change = true) {
    const term = new DateTime(Time.year, 9, 14, 18);
    Debug.date(term.addDays(7 - term.weekDay));
    maplebirch.SugarCube.Wikifier.wikifyEval("<<initnpc 'Sydney'>><<initnpc 'Sirris'>>");
    Object.assign(C.npc.Sydney, { state: 'active', love: 70 });
    V.loveInterest.primary = 'Sydney';
    V.sydneyromance = 1;
    V.sydney.rank = 'initiate';
    V.sydneySeen.pushUnique('parent');
    V.daily.sydney.punish = 0;
    V.adultshopopeningsydney = false;
    V.englishPlayDays = 1;
    V.stress = V.exposed = 0;
    V.temple_quarters = 20;
    V.temple_rank = 'monk';
    const { sydney, robin } = V.Romance;
    sydney.daily = { day: Time.days };
    delete sydney.estate.visit_change;
    Object.assign(sydney.estate, { access: 'invited', visit_day: change ? Time.days : -1 });
    if (robin.temple.punish) robin.temple.punish.joint = false;
    if (maplebirch.get('Finance')) V.Finance.real_estate.outings.plan = null;
    if (maplebirch.get('Transport')) {
      V.Transport.trip = null;
      if (V.Transport.boats.liner) delete V.Transport.boats.liner.cruise;
    }
    if (change) maplebirch.get('Romance')!.sydney.visitChange.chores();
    return 'Bedroom';
  }
};
