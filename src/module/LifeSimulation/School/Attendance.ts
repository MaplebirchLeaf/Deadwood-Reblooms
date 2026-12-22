export default class Attendance {
  public get meetsAcademicRequirement(): boolean {
    return V.feats.currentSave['Perfect Record'] != null || [V.schooltrait, V.sciencetrait, V.mathstrait, V.englishtrait, V.historytrait].every(grade => grade >= 4);
  }

  public get canApply(): boolean {
    const school = V.LifeSimulation.school;
    return !school.attendance_exempt && school.leighton_approval_day < 0 && this.meetsAcademicRequirement && (C.npc.Leighton.love >= 10 || V.headblackmailed === 1);
  }

  public get canSign(): boolean {
    const school = V.LifeSimulation.school;
    return !school.attendance_exempt && !school.bailey_signed && school.leighton_approval_day >= 0 && (V.Finance?.orphanage.pc_bought_out || V.bailey.rent.paymentsInARow >= 3);
  }

  public get canFile(): boolean {
    const school = V.LifeSimulation.school;
    return !school.attendance_exempt && school.leighton_approval_day >= 0 && school.bailey_signed;
  }

  /** 在原版每次每日学校结算后豁免新增旷课，保留实际出勤消除旧记录的收益。 */
  public settle(vanilla: () => void): void {
    if (!V.LifeSimulation.school.attendance_exempt) {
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
