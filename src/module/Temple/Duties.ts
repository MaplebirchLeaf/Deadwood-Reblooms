import Exorcism from './Duties/Exorcism';

export const investigations = ['echo', 'roots', 'crate', 'ritual'] as const;
export type TempleCase = (typeof investigations)[number];
export type TempleGuest = 'Robin' | 'Sydney';
export type RotaPolicy = 'record' | 'cover' | 'shelve';

export interface TempleDutiesState {
  note: string;
  feedback?: string;
  quarters_ready: boolean;
  enrolled: boolean;
  duties: number;
  duty_day: number;
  archive: string[];
  case: {
    id: TempleCase;
    stage: 'field' | 'combat' | 'report';
    clues: string[];
    prepared: boolean;
    result: 'resolved' | 'withdrawn' | 'mistaken' | '';
  } | null;
  reports: Partial<Record<TempleCase, { result: string; honest: boolean; day: number; followup_day?: number }>>;
  rewards: TempleCase[];
  ordination_recommended: boolean;
  sydney_trained: boolean;
  rota: { day: number; policy: RotaPolicy } | null;
  patrol: { from: string; day: number; danger: boolean; partner: TempleGuest | ''; stage: 'ready' | 'combat' | 'won' | 'walked' } | null;
  guard_day: number;
  bishop: 'none' | 'accepted' | 'copied' | 'refused' | 'reported';
  spear_disclosure: '' | 'jordan' | 'sealed';
  spear_questioned: boolean;
  manor: 'none' | 'accepted' | 'declined' | 'copied' | 'complete';
}

export default class Duties {
  public readonly exorcism = new Exorcism();
  public readonly wages = { lamps: 1800, kitchen: 2500, blankets: 3000 };

  public get ready(): boolean {
    return ['initiate', 'monk', 'priest'].includes(V.temple_rank) && this.available;
  }

  public get available(): boolean {
    return (
      V.exposed <= 0 &&
      !V.combat &&
      !V.possessed &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.eventforced &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues &&
      V.stress < V.stressmax &&
      !window.isPregnancyEnding()
    );
  }

  /** 知道施粥所的位置并不代表已经见过在那里当值的瑞沃。 */
  public get kitchen(): boolean {
    return V.soup_kitchen_known === 1 && Memories.River.has('firstSoupKitchenMeeting');
  }

  public get next(): TempleCase | undefined {
    const { duties, rewards, reports } = V.Temple.duties;
    if (!duties && !rewards.length && !Object.keys(reports).length) return;
    return investigations.find(id => !rewards.includes(id));
  }

  public get canOrdain(): boolean {
    return V.temple_rank === 'monk' && V.spear_vessel === 'temple' && V.grace >= 100 && V.Temple.duties.rewards.includes('ritual');
  }

  public get watchDay(): number | undefined {
    if (Time.dayState === 'dusk' || Time.dayState === 'night') return Math.floor(Time.date.timeStamp / 86400) - Number(Time.hour < 12);
  }

  public get sydneyAvailable(): boolean {
    const sydney = C.npc.Sydney;
    return sydney.init === 1 && sydney.state === 'active' && V.daily.sydney.punish !== 1 && !(maplebirch.get('Romance') && V.Romance.robin.temple.punish?.joint);
  }

  public get sydneyOnDuty(): boolean {
    return V.sydney?.rank === 'priest' && T.sydney_location === 'temple' && this.sydneyAvailable;
  }

  public present(name: TempleGuest): boolean {
    if (name === 'Robin') {
      const robin = maplebirch.get('Romance')?.robin.temple;
      return !!robin?.duty.present && robin.rank === 'monk' && !robin.penance.due && !robin.duty.shift;
    }
    if (!this.sydneyAvailable || !['monk', 'priest'].includes(V.sydney?.rank)) return false;
    window.sydneySchedule?.();
    return T.sydney_location === 'temple' && !['mass', 'confess', 'anguish', 'sleep'].includes(V.sydney_templeWork);
  }

  public ordain(): boolean {
    const duties = V.Temple.duties;
    if (!duties.ordination_recommended || !this.canOrdain || Time.dayState === 'night') return false;
    V.temple_rank = 'priest';
    duties.ordination_recommended = false;
    duties.feedback = 'ordination';
    return true;
  }

  public get sydneyReady(): boolean {
    return V.temple_rank === 'priest' && V.sydney?.rank === 'monk' && V.Temple.duties.sydney_trained && this.present('Sydney');
  }
}
