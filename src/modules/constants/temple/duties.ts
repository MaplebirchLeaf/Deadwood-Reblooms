export type TempleCase = 'echo' | 'roots' | 'crate' | 'ritual';
export type TempleGuest = 'Robin' | 'Sydney';
export type RotaPolicy = 'record' | 'cover' | 'shelve';

export interface TempleDutiesState {
  note: string;
  feedback?: string;
  topic: string;
  quarters_ready: boolean;
  enrolled: boolean;
  duties: number;
  duty_day: number;
  rest_day: number;
  archive: {
    topics: string[];
  };
  case: {
    id: TempleCase;
    stage: 'field' | 'combat' | 'report';
    clues: string[];
    prepared: boolean;
    advised: boolean;
    result: 'resolved' | 'withdrawn' | 'mistaken' | '';
  } | null;
  reports: Partial<Record<TempleCase, { result: string; honest: boolean; day: number; followup_day?: number }>>;
  rewards: TempleCase[];
  field_training_day: number;
  ordination_recommended: boolean;
  sydney_trained: boolean;
  rota: { day: number; policy: RotaPolicy } | null;
  patrol: { from: string; day: number; danger: boolean; partner: TempleGuest | ''; stage: 'ready' | 'combat' | 'won' | 'walked' } | null;
  guard_day: number;
  bishop: 'none' | 'accepted' | 'refused' | 'reported';
  bishop_checked: boolean;
  spear_disclosure: '' | 'jordan' | 'sealed';
  spear_questioned: boolean;
  manor: 'none' | 'accepted' | 'declined' | 'copied' | 'complete';
  speaker: TempleGuest | '';
}
