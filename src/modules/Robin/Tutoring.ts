// ./src/modules/Robin/Tutoring.ts

import Shared from './Shared';

export default class RobinTutoring extends Shared {
  private readonly lessonStart = 17 * 60 + 30;
  private readonly lessonEnd = 18 * 60 + 30;

  private get minuteOfDay(): number {
    return Time.hour * 60 + Time.minute;
  }

  /** 固定课时：周二、周四，六次授课后再加周五。 */
  public get lessonDays(): number[] {
    return this.state.tutor_lessons >= 6 ? [3, 5, 6] : [3, 5];
  }

  public get lessonInProgress(): boolean {
    return Time.schoolDay && this.lessonDays.includes(Time.weekDay) && this.minuteOfDay >= this.lessonStart && this.minutesRemaining > 0;
  }

  public get minutesRemaining(): number {
    return Math.max(0, this.lessonEnd - this.minuteOfDay);
  }

  /** 周家教收入，单位英镑。学期外为 0，六节以上提价。 */
  public get income(): number {
    return this.robinAvailable && C.npc.Robin.trauma < 80 && this.state.tutor && this.state.tutor_lessons > 0 && Time.schoolTerm ? (this.state.tutor_lessons >= 6 ? 60 : 40) : 0;
  }

  /** 线索先在主见 40 出现，准备到 45 才能正式接下试课。入口与结算共用。 */
  public get canStart(): boolean {
    return this.robinAvailable && !V.replayScene && !V.statFreeze && this.state.topics.tutor && !this.state.tutor && Math.max(this.state.lemonade, this.state.chocolate) >= 1 && C.npc.Robin.dom >= 45;
  }

  public start(): boolean {
    if (!this.canStart) return false;
    this.state.tutor = true;
    // 当天尚未到授课时间，罗宾也能自行完成试课，已过授课时间则从下个上课日开始。
    this.state.tutor_day = this.minutesRemaining > 0 ? Time.days - 1 : Time.days;
    return true;
  }

  /** 今天是否还能与罗宾共同授课：约定的上学日 17:30–18:30，且当日尚未授课。 */
  public get canTutorToday(): boolean {
    return (
      this.state.tutor &&
      !V.replayScene &&
      !V.statFreeze &&
      V.combat !== 1 &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      !V.worn.face.type.includes('gag') &&
      this.state.tutor_day !== Time.days &&
      this.lessonInProgress &&
      window.getRobinLocation() === 'tutor' &&
      !V.robinmissing &&
      V.robin.timer.hurt === 0 &&
      C.npc.Robin.trauma < 80
    );
  }

  public get canTutorWithSkills(): boolean {
    return this.canTutorToday && window.currentSkillValue(['maths', 'english', 'science'][this.state.tutor_lessons % 3]) >= 300;
  }

  /** 与罗宾共同授课一次，推进科目并结算收益。 */
  public teach(approach: 'lead' | 'together' | 'skills'): boolean {
    const pupil = V.per_npc?.deadwood_robin_tutor_pupil;
    const parent = V.per_npc?.deadwood_robin_tutor_parent;
    if (!this.canTutorToday || pupil?.name_known !== 1 || parent?.name_known !== 1 || !['lead', 'together', 'skills'].includes(approach)) return false;
    if (approach === 'skills' && !this.canTutorWithSkills) return false;
    this.state.tutor_day = Time.days;
    this.state.tutor_lessons++;
    this.state.tutor_subject = (this.state.tutor_lessons - 1) % 3;
    // 只记录 PC 真正完成的帮课，进门后离开不会让学生进步或增加家长的信任。
    pupil.tutor_confidence = Math.min(6, (pupil.tutor_confidence ?? 0) + (approach === 'lead' ? 1 : 2));
    parent.tutor_visits = (parent.tutor_visits ?? 0) + 1;
    V.money += 750;
    this.state.reserve += 8;
    return true;
  }
}
