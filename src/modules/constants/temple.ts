import type { TempleChoirState } from './temple/choir';
import type { TempleDutiesState } from './temple/duties';

/** 遗物调查归入根模块存档，不依赖罗宾或庄园路线。 */
export interface TempleState {
  choir: TempleChoirState;
  duties: TempleDutiesState;
  wraith_visit_day: number;
  necklace: {
    returned_once: boolean;
    retaken: number;
    advised: boolean;
    followed_up: boolean;
    reclaimed: boolean;
    clothed: boolean;
    known: boolean;
    prepared: boolean;
    attempt_day: number;
    stage: string;
    aftercare: string;
    dream_choice: string;
    confidants: string[];
  };
}
