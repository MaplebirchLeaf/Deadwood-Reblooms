import { robinFree } from '../Robin';

export interface HistoryProjectState {
  status: 'none' | 'ongoing' | 'done' | 'won';
  source: 'none' | 'paintingward' | 'paintingsnake';
  available_day: number;
  deadline: number;
  assistant: boolean;
  companion: boolean;
  kylar: 'none' | 'help' | 'sabotage';
  kylar_street: boolean;
  kylar_prepared: boolean;
  archive: number;
  museum: number;
  lake_route: 'solo' | 'robin' | 'detour' | null;
  lake_teased: boolean;
  recovery: 'none' | 'recorded' | 'rushed';
  ruin: number;
  draft: 'records' | 'legend' | null;
  final: number;
}

export default class Exhibition {
  public schedule(source: string): void {
    const project = V.LifeSimulation.history_project;
    if (project.status !== 'none' || project.available_day || (source !== 'paintingward' && source !== 'paintingsnake')) return;
    project.source = source;
    project.available_day = Time.days + ((8 - Time.weekDay) % 7) + 1;
  }

  public get stage() {
    const project = V.LifeSimulation.history_project;
    if (project.status === 'none' && project.available_day && Time.days >= project.available_day) return 'offer';
    if (project.status !== 'ongoing') return;
    if (project.draft) return 'present';
    if (Time.days >= project.deadline) return 'late';
    if (!project.archive) return 'library';
    return project.museum ? 'draft' : 'museum';
  }

  public begin(assistant: boolean): void {
    const project = V.LifeSimulation.history_project;
    project.status = 'ongoing';
    project.deadline = Time.days + 25;
    project.assistant = assistant;
    project.kylar = assistant ? 'sabotage' : 'help';
  }

  public get reversed(): boolean {
    const project = V.LifeSimulation.history_project;
    return project.kylar_street && project.kylar === 'sabotage' && !project.kylar_prepared;
  }

  public finish(answer: 'evidence' | 'speech' | 'stumble' | 'credit' | 'late', action: 'guard' | 'sabotage' | 'caught' | 'crowd' = 'guard'): boolean {
    const project = V.LifeSimulation.history_project;
    if (project.status !== 'ongoing') return false;
    project.status = 'done';
    if (answer === 'late') return true;

    const legend = project.draft === 'legend';
    const display = project.archive + project.museum + (legend ? 18 : 25) + (project.ruin === 2 ? 12 : 0);
    const turnout = { guard: 0, sabotage: 10, caught: -10, crowd: legend ? 10 : 5 };
    const judging = { evidence: project.ruin === 2 || (project.archive === 30 && project.museum === 30) ? 12 : 4, speech: 15, stumble: -20, credit: 8 };
    const penalty = this.reversed ? (action === 'guard' ? 6 : 12) : 0;
    project.final = Math.max(0, Math.min(100, display + turnout[action] + judging[answer]) - penalty);
    if (project.final >= 90) project.status = 'won';
    return true;
  }

  public canJoin(minutes: number, place: 'school' | 'home' | 'away'): boolean {
    return (
      V.LifeSimulation.history_project.assistant &&
      !V.statFreeze &&
      !V.replayScene &&
      !V.frozenValues &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.combat &&
      !V.possessed &&
      !V.eventforced &&
      robinFree(minutes, place)
    );
  }

  public withRobin(): boolean {
    const { Robin } = C.npc;
    return (
      V.LifeSimulation.history_project.companion &&
      (maplebirch.get('LifeSimulation')!.testing || (Robin.init === 1 && Robin.state === 'active' && V.robin.punishment.current === 'none' && !V.robin.hurt.daysLeft))
    );
  }

  public descend() {
    const project = V.LifeSimulation.history_project;
    project.lake_route = !this.withRobin() ? 'solo' : this.reversed ? 'detour' : 'robin';
    return project.lake_route;
  }
}
