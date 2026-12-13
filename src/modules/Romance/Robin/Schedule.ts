import Random from '../../DeadwoodReblooms/Random';
import type Robin from '../Robin';

type Work = 'cafe' | 'tutor' | 'off';

const note = ['temple', 'tutor', 'shop', 'townhall', 'deadwood_home', 'deadwood_outing'];
const reply = [...note, 'orphanage', 'school', 'englishPlay', 'cafe', 'beach', 'park', 'garden'];

export default class Schedule {
  public cafe?: (start: number, end: number) => boolean;

  public constructor(private readonly robin: Robin) {}

  private get state() {
    return this.robin.state.schedule;
  }

  public get ready(): boolean {
    return !!V.Romance?.robin && this.robin.available && C.npc.Robin.trauma < 80 && !V.robinbreakupCooldown && !V.replayScene && !V.statFreeze && !V.frozenValues;
  }

  private override(date: DateTime): string | undefined {
    return date.dayDifference(Time.date) === 0 && V.robinlocationoverride?.during?.includes(date.hour) ? V.robinlocationoverride.location : undefined;
  }

  private work(date = Time.date): Work | '' {
    const day = this.robin.tutoring.day(date);
    if (this.robin.state.tutor_week.includes(day)) return 'tutor';
    return this.state.work_day === day ? this.state.work : '';
  }

  private attend(work: Work): Work {
    if (!this.work()) {
      this.state.work = work;
      this.state.work_day = this.robin.tutoring.day(Time.date);
    }
    return work;
  }

  public get cafeBlocked(): boolean {
    const override = this.override(Time.date);
    const work = this.work();
    return (
      !this.ready ||
      work === 'tutor' ||
      work === 'off' ||
      (!!override && override !== 'cafe') ||
      this.scheduledEvent(Time.date) ||
      this.robin.core.get('Finance')?.realEstate.residents.location('Robin', 'cafe') === 'deadwood_outing'
    );
  }

  public get cafePayoutBlocked(): boolean {
    if (!V.Romance?.robin) return false;
    const date = Time.yesterday;
    const work = this.work(date);
    return work === 'tutor' || work === 'off' || this.robin.state.asylum.status === 'admitted' || !!V.robinbreakupCooldown || this.scheduledEvent(date);
  }

  public hour(): void {
    if (!V.Romance?.robin || C.npc.Robin?.init !== 1 || V.replayScene || V.statFreeze || V.frozenValues) return;
    this.robin.temple.duty.hour();
    if (Time.hour === 17 || Time.hour === 18) window.getRobinLocation();
    else if (Time.hour === 19) {
      if (!this.work()) this.attend('off');
      if (!this.cafe) this.robin.tutoring.advance(Time.date, this.work() !== 'tutor');
    }
  }

  public rollover(tick: () => void): void {
    if (!V.Romance?.robin || C.npc.Robin?.init !== 1 || V.replayScene || V.statFreeze) return tick();
    const date = Time.yesterday;
    const day = this.robin.tutoring.day(date);
    if (this.state.cafe_settled_day >= day) return;
    this.state.cafe_settled_day = day;
    const work = this.work(date);
    const shifts = V.robinCafe?.weekShifts ?? 0;
    tick();
    // 旧档当天尚未登记过出勤时，沿用 DoLX 的日结判定。
    this.robin.tutoring.advance(date, work === 'cafe' || work === 'off' || (V.robinCafe?.weekShifts ?? 0) > shifts || this.scheduledEvent(date));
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
    if (!temple.member || !temple.available || temple.state.punish) return false;
    const sunday = Time.startDate.dayDifference(date) - (date.weekDay - 1);
    return temple.state.vigil_attending || (temple.state.vigil_result !== 'passed' && temple.state.vigil_attempt_day !== sunday);
  }

  /** 用日期的独立随机序列确定空档，不推进游戏或模组的随机数。 */
  private templeToday(date: DateTime): boolean {
    const { core } = this.robin;
    const seed = Random.hash(`robin:${core.SugarCube.State.prng.seed}:${date.midnight.timeStamp}`);
    return this.robin.core.tool.rand.create({ seed }).int(2) === 0;
  }

  public temple(date = Time.date): boolean {
    if (!this.ready || !this.robin.temple.member) return false;
    const override = this.override(date);
    if (override) return override === 'temple';
    if (this.mass(date) || this.vigil(date)) return true;
    const { hour, minute, weekDay, weekEnd } = date;
    if (this.robin.temple.bunk && !this.robin.temple.residence && ((weekDay === 7 && hour >= 21) || (weekDay === 1 && hour < 7))) return true;
    if (Time.isSchoolDay(date) || (hour >= 16 && this.scheduledEvent(date))) return false;
    if (!weekEnd && hour >= 9 && hour < 16) return !this.robin.state.shop || this.templeToday(date);
    const minutes = hour * 60 + minute;
    return minutes >= 17 * 60 + 30 && minutes < 18 * 60 + 30 && this.templeToday(date);
  }

  public shop(date = Time.date): boolean {
    if (!this.ready || !this.robin.state.shop || this.vigil(date) || this.mass(date) || date.hour >= 21) return false;
    const override = this.override(date);
    if (override) return override === 'shop';
    const dayShift = !Time.isSchoolDay(date) && !date.weekEnd && date.hour >= 9 && (!this.robin.temple.member || !this.templeToday(date));
    return dayShift || date.hour * 60 + date.minute >= 18 * 60 + 30;
  }

  public location(original: string | undefined): string | undefined {
    if (!V.Romance?.robin) return original;
    if (this.robin.state.asylum.status === 'admitted') return 'asylum';
    if (!original || this.override(Time.date) || ['school', 'halloween', 'englishPlay'].includes(original)) return original;
    const residents = this.robin.core.get('Finance')?.realEstate.residents;
    const home = residents?.location('Robin', original) ?? original;
    if (!this.ready || (home !== original && home !== 'deadwood_home')) return home;
    if (this.mass(Time.date) || this.vigil()) return 'temple';
    if (original === 'orphanage' && Time.hour === 8 && this.robin.temple.trial.due) return 'temple';
    if (original === 'cafe') return this.attend('cafe');
    if (original === 'orphanage' && this.robin.tutoring.window(Time.date)) {
      const work = this.work();
      if (!work || work === 'tutor') return this.attend('tutor');
    }

    if (original === 'orphanage' && this.robin.market.rain) {
      if (Time.season === 'winter') {
        if (this.robin.state.chocolate) return 'park';
      } else if (this.robin.state.lemonade && V.balloonStand?.robin?.status !== 'closed') return 'beach';
    }
    if ((original === 'orphanage' || (original === 'sleep' && home === original)) && this.temple()) return 'temple';
    if (original === 'orphanage' && this.shop()) return 'shop';
    return home;
  }

  public note(place: string): boolean {
    return note.includes(place);
  }

  public get reply(): string | undefined {
    const place = window.getRobinLocation();
    return place && reply.includes(place) ? place : undefined;
  }
}
