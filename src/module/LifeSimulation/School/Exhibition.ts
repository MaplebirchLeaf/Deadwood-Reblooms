import Invitations from '../../DeadwoodReblooms/Invitations';
export interface HistoryProjectState {
  status: 'none' | 'ongoing' | 'done' | 'won';
  source: 'none' | 'paintingward' | 'paintingsnake';
  available_day: number;
  deadline: number;
  assistant: boolean;
  companion: boolean;
  kylar_visit: 'met' | 'checked' | null;
  archive: number;
  museum: number;
  lake_route: 'solo' | 'robin' | 'detour' | null;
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
    if (Time.days >= project.deadline) return 'late';
    if (project.draft) return 'present';
    if (!project.archive) return 'library';
    return project.museum ? 'draft' : 'museum';
  }

  // 牛津街的博物馆只在周末白天开放，外勤期间闭馆。
  public get lastOpening() {
    const project = V.LifeSimulation.history_project;
    if (project.status !== 'ongoing' || V.town_projects.diving === 3) return;
    const day = Time.date.midnight.addDays(project.deadline - Time.days - 1);
    if (!day.weekEnd) day.addDays(1 - day.weekDay);
    const closing = day.addHours(18).timeStamp;
    if (closing > Time.date.timeStamp) return closing;
  }

  public begin(assistant: boolean): void {
    const project = V.LifeSimulation.history_project;
    if (project.status !== 'none') return;
    project.status = 'ongoing';
    project.deadline = Time.days + 25;
    project.assistant = assistant;
  }

  public get reversed(): boolean {
    const project = V.LifeSimulation.history_project;
    return project.assistant && project.kylar_visit === 'met';
  }

  public get kylar(): boolean {
    if (maplebirch.get('LifeSimulation')!.testing) return true;
    if (C.npc.Kylar.init !== 1 || C.npc.Kylar.state !== 'active' || V.kylar.searchingForPc || V.kylar.stalking.inProgress || Time.schoolTime) return false;
    return ['unknown', 'park', 'arcade'].includes(maplebirch.npc.Schedule.get('Kylar').location);
  }

  public finish(answer: 'evidence' | 'speech' | 'stumble' | 'credit' | 'late', action: 'guard' | 'sabotage' | 'caught' | 'crowd' = 'guard'): boolean {
    const project = V.LifeSimulation.history_project;
    if (project.status !== 'ongoing') return false;
    project.status = 'done';
    if (answer === 'late') {
      project.draft = null;
      return true;
    }

    const legend = project.draft === 'legend';
    const display = project.archive + project.museum + (legend ? 18 : 25);
    const turnout = { guard: 0, sabotage: 10, caught: -10, crowd: legend ? 10 : 5 };
    const judging = { evidence: project.archive === 30 ? 12 : 4, speech: 15, stumble: -20, credit: 8 };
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
      Invitations.robinFree(minutes, place)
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
