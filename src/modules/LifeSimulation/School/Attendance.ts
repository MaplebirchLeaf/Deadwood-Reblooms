export default class Attendance {
  private get state() {
    return V.LifeSimulation.school;
  }

  public get canApply(): boolean {
    const state = this.state;
    const topMarks = V.schooltrait >= 4 && V.sciencetrait >= 4 && V.mathstrait >= 4 && V.englishtrait >= 4 && V.historytrait >= 4;
    return !state.attendance_exempt && state.leighton_approval_day < 0 && topMarks && (C.npc.Leighton.love >= 10 || V.headblackmailed === 1);
  }

  public get canSign(): boolean {
    const state = this.state;
    return !state.attendance_exempt && !state.bailey_signed && state.leighton_approval_day >= 0 && (V.Romance?.robin?.bailey_defeated || V.baileypaychain >= 3);
  }

  public get canFile(): boolean {
    const state = this.state;
    return !state.attendance_exempt && state.leighton_approval_day >= 0 && state.bailey_signed;
  }

  /** 在原版每次每日学校结算后豁免新增旷课，保留实际出勤消除旧记录的收益。 */
  public settle(vanilla: () => void): void {
    if (!this.state.attendance_exempt) {
      vanilla();
      return;
    }
    const total = V.lessonmissed;
    const subjects = { ...V.schoolLessonsMissed };
    vanilla();
    V.lessonmissed = Math.min(V.lessonmissed, total);
    V.lessonmissedtext = 0;
    Object.assign(V.schoolLessonsMissed, subjects);
  }
}
