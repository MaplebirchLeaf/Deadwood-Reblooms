import type Robin from '../Robin';

type Work = 'cafe' | 'tutor' | 'off';

const note = ['temple', 'tutor', 'shop', 'townhall', 'deadwood_reblooms_home', 'deadwood_reblooms_outing'];
const reply = [...note, 'orphanage', 'school', 'englishPlay', 'cafe', 'beach', 'park', 'garden'];

export default class Schedule {
  public constructor(private readonly robin: Robin) {}

  public get ready(): boolean {
    return !!V.Romance?.robin && this.robin.available && C.npc.Robin.trauma < 80 && !V.replayScene && !V.statFreeze && !V.frozenValues;
  }

  /** 原版先检查浇水。有园艺任务时，洗澡顺延半小时。 */
  public afternoonBusy(start: number, end: number): boolean {
    if (start >= 1050 || end <= 990) return false;
    const waters =
      V.robin.orphanage.watersGarden && C.npc.Robin.trauma < 50 && Weather.precipitation !== 'rain' && (Weather.precipitation !== 'snow' || V.alex_greenhouse >= 3) && orphanagePlotsPlanted();
    if (waters && start < 1020 && !orphanagePlotsWatered()) return true;
    const bath = waters ? 1020 : 990;
    return !V.daily.robin.metPcInBath && start < bath + 30 && end > bath;
  }

  /** 一同布展或锻炼前，检查整段时间能否空出来。 */
  public free(minutes: number, place: 'school' | 'home' | 'away'): boolean {
    if (!this.ready || C.npc.Robin.state !== 'active') return false;
    const location = this.robin.core.npc.Schedule.get('Robin').location;
    const start = Time.hour * 60 + Time.minute;
    const end = start + minutes;
    if (place === 'school')
      return (
        location === 'school' &&
        [
          [480, 540],
          [720, 780],
          [900, 960]
        ].some(([from, to]) => start >= from && end <= to)
      );
    if (location !== 'orphanage' && !(place === 'away' && location === 'deadwood_reblooms_home')) return false;
    if (start < 420 || end > 1260 || (Time.schoolDay && start < 960 && end > 480)) return false;
    if (Time.isWeekEnd() && start < 1020 && end > 540 && (Weather.precipitation !== 'rain' || this.robin.sheltered)) return false;
    if (V.englishPlay === 'ongoing' && V.englishPlayDays === 0 && end > 1020) return false;
    if (V.halloween === 1 && Time.monthDay === 31 && start < 1140 && end > 960) return false;
    if (this.afternoonBusy(start, end) || this.robin.tutoring.overlaps(start, end)) return false;
    const finish = new DateTime(Time.date).addMinutes(minutes - 1);
    if (minutes > 0 && (this.temple(finish) || this.shop(finish))) return false;
    const { outings, life } = this.robin.core.get('Finance')!.realEstate;
    return (V.Finance.real_estate.outings.plan?.name !== 'Robin' || !outings.travelling) && life.free('Robin', minutes);
  }

  private override(date: DateTime): string | undefined {
    return date.dayDifference(Time.date) === 0 && V.robin.locationOverride?.during?.includes(date.hour) ? V.robin.locationOverride.location : undefined;
  }

  private work(date = Time.date): Work | '' {
    const day = this.robin.tutoring.day(date);
    if (V.Romance.robin.tutor_week.includes(day)) return 'tutor';
    return V.Romance.robin.schedule.work_day === day ? V.Romance.robin.schedule.work : '';
  }

  private attend(work: Work): Work {
    if (!this.work()) {
      V.Romance.robin.schedule.work = work;
      V.Romance.robin.schedule.work_day = this.robin.tutoring.day(Time.date);
    }
    return work;
  }

  public hour(): void {
    if (!V.Romance?.robin || C.npc.Robin?.init !== 1 || V.replayScene || V.statFreeze || V.frozenValues) return;
    this.robin.temple.duty.hour();
    if (Time.hour === 17 || Time.hour === 18) T.robin_location = this.robin.core.npc.Schedule.get('Robin').location;
    else if (Time.hour === 19) {
      if (!this.work()) this.attend('off');
      this.robin.tutoring.advance(Time.date, this.work() !== 'tutor');
    }
  }

  private scheduledEvent(date: DateTime): boolean {
    return (V.englishPlay === 'ongoing' && V.englishPlayDays === 0) || (V.halloween === 1 && date.day === 31);
  }

  private mass(date: DateTime): boolean {
    return date.weekDay === 1 && date.hour >= 10 && date.hour < 14 && this.robin.temple.member && this.robin.temple.available;
  }

  /** 以守夜开始的周日为准，跨午夜仍是同一场。结束后不再把罗宾送回去。 */
  public vigil(date = Time.date): boolean {
    if (!((date.weekDay === 1 && date.hour >= 20) || (date.weekDay === 2 && date.hour < 7))) return false;
    const { temple } = this.robin;
    if (!temple.member || !temple.available || V.Romance.robin.temple.punish) return false;
    const sunday = Time.startDate.dayDifference(date) - (date.weekDay - 1);
    return V.Romance.robin.temple.vigil_attending || (V.Romance.robin.temple.vigil_result !== 'passed' && V.Romance.robin.temple.vigil_attempt_day !== sunday);
  }

  /** 用日期的独立随机序列确定空档，不推进游戏或模组的随机数。 */
  private templeToday(date: DateTime): boolean {
    return (
      this.robin.core
        .get('DeadwoodReblooms')!
        .rand('robin:' + date.midnight.timeStamp)
        .int(2) === 0
    );
  }

  public temple(date = Time.date): boolean {
    if (!this.ready || !this.robin.temple.member) return false;
    const override = this.override(date);
    if (override) return override === 'temple';
    if (this.mass(date) || this.vigil(date)) return true;
    const { hour, minute, weekDay, weekEnd } = date;
    if (this.robin.temple.bunk && !this.robin.temple.residence && ((weekDay === 7 && hour >= 21) || (weekDay === 1 && hour < 7))) return true;
    if (Time.isSchoolDay(date) || (hour >= 16 && this.scheduledEvent(date))) return false;
    if (!weekEnd && hour >= 9 && hour < 16) return !V.Romance.robin.shop || this.templeToday(date);
    const minutes = hour * 60 + minute;
    return minutes >= 17 * 60 + 30 && minutes < 18 * 60 + 30 && this.templeToday(date);
  }

  public shop(date = Time.date): boolean {
    if (!this.ready || !V.Romance.robin.shop || this.vigil(date) || this.mass(date) || date.hour >= 21) return false;
    const override = this.override(date);
    if (override) return override === 'shop';
    const dayShift = !Time.isSchoolDay(date) && !date.weekEnd && date.hour >= 9 && (!this.robin.temple.member || !this.templeToday(date));
    return dayShift || date.hour * 60 + date.minute >= 18 * 60 + 30;
  }

  public location(original: string | undefined): string | undefined {
    if (!V.Romance?.robin) return original;
    if (V.Romance.robin.asylum.status === 'admitted') return 'asylum';
    if (!original || this.override(Time.date) || ['school', 'halloween', 'englishPlay'].includes(original)) return original;
    const residents = this.robin.core.get('Finance')?.realEstate.residents;
    const home = residents?.location('Robin', original) ?? original;
    if (!this.ready || (home !== original && home !== 'deadwood_reblooms_home')) return home;
    if (this.mass(Time.date) || this.vigil()) return 'temple';
    // 下雨时原版取消出摊。雨棚只恢复这个时段，保留原版的洗澡和临时安排。
    if (original === 'orphanage' && this.robin.sheltered && Time.isWeekEnd() && Time.hour >= 9 && Time.hour * 60 + Time.minute < 990 && Weather.precipitation === 'rain')
      return Time.season === 'winter' ? 'park' : 'beach';
    if (original === 'orphanage' && Time.hour === 8 && this.robin.temple.trial.due) return 'temple';
    if (original === 'cafe') return this.attend('cafe');
    if (original === 'orphanage' && this.robin.tutoring.window(Time.date)) {
      const work = this.work();
      if (!work || work === 'tutor') return this.attend('tutor');
    }

    if ((original === 'orphanage' || (original === 'sleep' && home === original)) && this.temple()) return 'temple';
    if (original === 'orphanage' && this.shop()) return 'shop';
    return home;
  }

  public note(place: string): boolean {
    return note.includes(place);
  }

  public get reply(): string | undefined {
    const place = this.robin.core.npc.Schedule.get('Robin').location;
    return place && reply.includes(place) ? place : undefined;
  }
}
