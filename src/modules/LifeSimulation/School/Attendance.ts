export default class Attendance {
  private get state() {
    return V.LifeSimulation.school;
  }

  public get meetsAcademicRequirement(): boolean {
    return V.feats?.currentSave?.['Perfect Record'] != null || [V.schooltrait, V.sciencetrait, V.mathstrait, V.englishtrait, V.historytrait].every(grade => grade >= 4);
  }

  public get canApply(): boolean {
    const state = this.state;
    return !state.attendance_exempt && state.leighton_approval_day < 0 && this.meetsAcademicRequirement && (C.npc.Leighton.love >= 10 || V.headblackmailed === 1);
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
