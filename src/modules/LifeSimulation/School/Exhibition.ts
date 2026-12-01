import type { HistoryProjectState } from '../../constants/life-simulation';

export default class Exhibition {
  /** 同次调查沿用出发时的同行记录，仍排除失踪、受伤与收容。 */
  public withRobin(saved = V): boolean {
    const robin = saved === V ? C.npc.Robin : saved.NPCName?.[saved.NPCNameList?.indexOf('Robin') ?? -1];
    return (
      Boolean(saved.LifeSimulation?.history_project?.companion) &&
      robin?.init === 1 &&
      robin.state === 'active' &&
      !saved.robinmissing &&
      saved.robin?.timer?.hurt === 0 &&
      saved.Romance?.robin?.asylum?.status !== 'admitted'
    );
  }

  private routeAt(saved: typeof V): NonNullable<HistoryProjectState['lake_route']> {
    if (!this.withRobin(saved)) return 'solo';
    const project = saved.LifeSimulation.history_project;
    return project.kylar === 'sabotage' && project.kylar_street && !project.kylar_prepared ? 'detour' : 'robin';
  }

  public descend(): NonNullable<HistoryProjectState['lake_route']> {
    const project = V.LifeSimulation.history_project;
    delete project.lake_returned_with_robin;
    return (project.lake_route = this.routeAt(V));
  }

  public get route(): HistoryProjectState['lake_route'] {
    const route = V.LifeSimulation.history_project.lake_route;
    if (route) return route;
    // 旧版潜水中的存档只在能找到当时的下潜段落时恢复路线，不能从上岸时的状态倒推。
    const { State } = maplebirch.SugarCube;
    for (let index = State.activeIndex - 1; index >= 0; index--) {
      const { title, variables } = State.history[index];
      if (!title.startsWith('Deadwood Reblooms History Project Lake ')) break;
      if (title === 'Deadwood Reblooms History Project Lake Descent') return this.routeAt(variables as typeof V);
    }
    return undefined;
  }

  public get sketch() {
    const project = V.LifeSimulation.history_project;
    if (project.status === 'ongoing' && project.lake_notes_at && Time.days < project.deadline && !V.replayScene && !V.statFreeze && !V.frozenValues) {
      return project.lake_sketch ?? 'delivered';
    }
  }

  public discuss(stage: 'mentioned' | 'explained'): boolean {
    if (this.sketch !== (stage === 'mentioned' ? 'delivered' : 'seen')) return false;
    const project = V.LifeSimulation.history_project;
    project.lake_sketch = stage;
    // 午休之前的段落重演时，草图和短信都要等到午休才出现。
    const saved = (maplebirch.SugarCube.State.current?.variables.LifeSimulation as typeof V.LifeSimulation | undefined)?.history_project;
    if (saved && saved.lake_notes_at === project.lake_notes_at) saved.lake_sketch = stage;
    return true;
  }

  /** 两位老师在上课日的午休交接。睡过中午或一次跨过周末也按同一时刻结算。 */
  public deliverNotes(from: DateTime): void {
    const project = V.LifeSimulation?.history_project;
    if (project?.status !== 'ongoing' || project.lake_notes_at || V.replayScene || V.statFreeze || V.frozenValues) return;
    if ([C.npc.Mason, C.npc.Winter].some(npc => npc.state && npc.state !== 'active')) return;
    const lunch = new DateTime(from.year, from.month, from.day, 12);
    if (lunch.timeStamp <= from.timeStamp) lunch.addDays(1);
    const until = Math.min(Time.date.timeStamp, Time.startDate.addDays(project.deadline).timeStamp);
    for (; lunch.timeStamp <= until; lunch.addDays(1)) {
      if (Time.isSchoolDay(lunch)) {
        project.lake_notes_at = lunch.timeStamp;
        const phone = maplebirch.get('Equipment')?.phone;
        if (Time.days < project.deadline && phone?.owned && phone.has('Mason')) {
          phone.sms.add('Mason', { topic: 'shore_sketch', sent_at: lunch.timeStamp, unread: true });
        }
        return;
      }
    }
  }
}
