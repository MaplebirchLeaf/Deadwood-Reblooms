import type Robin from '../Robin';

export default class RobinTutoring {
  public constructor(private readonly robin: Robin) {}
  private readonly lessonStart = 17 * 60 + 30;
  private readonly lessonEnd = 18 * 60 + 30;

  private get minuteOfDay(): number {
    return Time.hour * 60 + Time.minute;
  }

  /** 固定课时：周二、周四，六次授课后再加周五。 */
  public get lessonDays(): number[] {
    return V.Romance.robin.tutor_lessons >= 6 ? [3, 5, 6] : [3, 5];
  }

  public get scheduled(): boolean {
    return maplebirch.npc.Schedule.get('Robin').location === 'tutor';
  }

  public window(date: DateTime): boolean {
    const minutes = date.hour * 60 + date.minute;
    return this.overlaps(minutes, minutes + 1, date);
  }

  public overlaps(start: number, end: number, date = Time.date): boolean {
    return V.Romance.robin.tutor && Time.isSchoolDay(date) && this.lessonDays.includes(date.weekDay) && start < this.lessonEnd && end > this.lessonStart;
  }

  public get remaining(): number {
    return Math.max(0, this.lessonEnd - this.minuteOfDay);
  }

  /** 本周实际完成的家教收入，单位英镑。 */
  public get income(): number {
    return V.Romance.robin.tutor_week.length * 20;
  }

  public get taught(): boolean {
    return V.Romance.robin.tutor_week.includes(this.day(Time.date));
  }

  // Time.days 以开局时刻为界。
  public day(date: DateTime): number {
    const end = date.midnight.timeStamp + this.lessonEnd * TimeConstants.secondsPerMinute;
    return Math.floor((end - Time.startDate.timeStamp) / TimeConstants.secondsPerDay);
  }

  public advance(date: DateTime, missed = false): void {
    const day = this.day(date);
    if (!V.Romance.robin.tutor || V.Romance.robin.tutor_day >= day) return;
    for (let lesson = V.Romance.robin.tutor_day + 1; lesson <= day; lesson++) {
      const calendar = new DateTime(date).addDays(lesson - day);
      if (!missed && this.robin.available && C.npc.Robin.trauma < 80 && Time.isSchoolDay(calendar) && this.lessonDays.includes(calendar.weekDay)) this.record(lesson);
    }
    V.Romance.robin.tutor_day = day;
  }

  private record(day: number): void {
    V.Romance.robin.tutor_day = day;
    V.Romance.robin.tutor_lessons++;
    V.Romance.robin.tutor_subject = (V.Romance.robin.tutor_lessons - 1) % 3;
    V.Romance.robin.tutor_week.push(day);
  }

  /** 线索先在主见 40 出现，准备到 45 才能正式接下试课。入口与结算共用。 */
  public get canStart(): boolean {
    return (
      this.robin.available &&
      !V.replayScene &&
      !V.statFreeze &&
      maplebirch.npc.memory('Robin').has('deadwood-reblooms:tutor') &&
      !V.Romance.robin.tutor &&
      Math.max(V.Romance.robin.lemonade, V.Romance.robin.chocolate) >= 1 &&
      C.npc.Robin.dom >= 45
    );
  }

  public start(): boolean {
    if (!this.canStart) return false;
    V.Romance.robin.tutor = true;
    // 当天尚未到授课时间，罗宾也能自行完成试课，已过授课时间则从下个上课日开始。
    const today = this.day(Time.date);
    V.Romance.robin.tutor_day = this.remaining > 0 ? today - 1 : today;
    return true;
  }

  /** 今天是否还能与罗宾共同授课：约定的上学日 至少还能一起上半小时课。 */
  public get canTeach(): boolean {
    return (
      this.scheduled &&
      this.remaining >= 30 &&
      !V.replayScene &&
      !V.statFreeze &&
      V.combat !== 1 &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      !V.worn.face.type.includes('gag') &&
      V.Romance.robin.tutor_day !== this.day(Time.date) &&
      V.robin.punishment.current === 'none' &&
      V.robin.hurt.daysLeft === 0 &&
      C.npc.Robin.trauma < 80
    );
  }

  public get skilled(): boolean {
    return this.canTeach && currentSkillValue(['maths', 'english', 'science'][V.Romance.robin.tutor_lessons % 3]) >= 300;
  }

  /** 与罗宾共同授课一次，推进科目并结算收益。 */
  public teach(approach: 'lead' | 'together' | 'skills'): boolean {
    const pupil = V.per_npc?.deadwood_reblooms_robin_tutor_pupil;
    const parent = V.per_npc?.deadwood_reblooms_robin_tutor_parent;
    if (!this.canTeach || pupil?.name_known !== 1 || parent?.name_known !== 1 || !['lead', 'together', 'skills'].includes(approach)) return false;
    if (approach === 'skills' && !this.skilled) return false;
    this.record(this.day(Time.date));
    // 只记录 PC 真正完成的帮课，进门后离开不会让学生进步或增加家长的信任。
    pupil.tutor_confidence = Math.min(6, (pupil.tutor_confidence ?? 0) + (approach === 'lead' ? 1 : 2));
    parent.tutor_visits = (parent.tutor_visits ?? 0) + 1;
    V.money += 750;
    V.Romance.robin.reserve += 8;
    return true;
  }
}
