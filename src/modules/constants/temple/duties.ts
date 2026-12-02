export type TempleCase = 'echo' | 'roots' | 'crate' | 'ritual';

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
    roof: number;
    shelves: number;
    sorted: number;
    sort_day: number;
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
  bishop: 'none' | 'accepted' | 'refused' | 'reported';
  bishop_checked: boolean;
  manor: 'none' | 'accepted' | 'declined' | 'copied' | 'complete';
  speaker: 'Robin' | 'Sydney' | '';
}
