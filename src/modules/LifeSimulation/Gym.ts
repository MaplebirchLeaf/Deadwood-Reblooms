import Wardrobe from '../Equipment/Wardrobe';
import Random from '../DeadwoodReblooms/Random';
import Coach from './Gym/Coach';
import Partners from './Gym/Partners';
import type { GymPlan, GymState } from '../constants/life-simulation';

export default class Gym {
  public readonly coach = new Coach(this);
  public readonly partners = new Partners(this);
  public readonly minutes = { weights: 60, run: 30, stretch: 20, 'deck-run': 30 } as const;

  public constructor(public readonly core: typeof maplebirch) {}

  public preInit(): void {
    // 只在原版确实跨日时清除到期卡，读档时直接按保存的到期时间判断入场资格。
    this.core.dynamic.regTimeEvent('onDay', ':deadwood-reblooms-gym-membership', {
      exact: true,
      action: () => {
        const gym = this.state;
        gym.ticket_day = -1;
        gym.sessions_today = 0;
        if (gym.membership !== 'none' && gym.membership !== 'lifetime' && gym.expires_at <= Time.date.timeStamp) {
          gym.membership = 'none';
          gym.expires_at = 0;
        }
      }
    });
  }

  public get state(): GymState {
    return V.LifeSimulation.gym;
  }

  public get day(): number {
    return Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay);
  }

  public get hasPass(): boolean {
    return this.hasMembership || this.state.ticket_day === this.day;
  }

  private get hasMembership(): boolean {
    const gym = this.state;
    return gym.membership === 'lifetime' || (gym.membership !== 'none' && gym.expires_at > Time.date.timeStamp);
  }

  public get entry(): string {
    if (Time.hour < 6 || Time.hour >= 22) return lanSwitch('The gym is open from 06:00 to 22:00.', '健身房在 06:00–22:00 开放。');
    if (!(V.exposed <= 0)) return lanSwitch('Get dressed before training.', '先穿好衣服再锻炼。');
    if (!this.hasPass) return lanSwitch('You need a day ticket or a current membership to train.', '凭当天的门票或有效会员卡才能锻炼。');
    return '';
  }

  public get canTrain(): boolean {
    return V.location === 'deadwood_gym' && !this.entry && V.combat !== 1 && V.stress < V.stressmax;
  }

  public get ready(): boolean {
    return !this.blocked();
  }

  public blocked(activity?: keyof Gym['minutes'] | ''): string {
    const entry = this.entry;
    if (entry) return entry;
    if (V.location !== 'deadwood_gym' || V.combat === 1 || V.possessed || V.eventforced || V.nextPassage || V.nextPassageCheck || V.statFreeze || V.frozenValues || V.replayScene)
      return lanSwitch('You cannot start a workout here right now.', '你现在不能在这里开始训练。');
    if (this.state.sessions_today >= 3) return lanSwitch('You have already trained three times today.', '你今天已经练过三次了。');
    if (window.pcAreArmsBound('both')) return lanSwitch('You cannot train with both arms bound.', '双臂绑着，没法锻炼。');
    if (!(V.stress < V.stressmax)) return lanSwitch('You feel too overwhelmed to train right now.', '你压力太大，现在练不下去。');
    if (activity !== undefined && !Object.hasOwn(this.minutes, activity)) return lanSwitch('Choose a workout from the training menu.', '请先从训练菜单选一项。');
    if (activity === 'deck-run') {
      if (Weather.precipitation === 'rain') return lanSwitch('The deck is closed to runners because of the rain.', '雨天路滑，临海平台暂不开放跑步。');
      if (Weather.isFreezing) return lanSwitch('The path is frosty. Outdoor training is closed.', '小径结了霜，室外训练暂停。');
    }
    if (activity && Time.secondsSinceMidnight + this.minutes[activity] * TimeConstants.secondsPerMinute > 22 * TimeConstants.secondsPerHour)
      return lanSwitch('This workout would run past closing time.', '这项训练会超过闭馆时间。');
    return '';
  }

  public get attendance(): number {
    const today = this.day;
    return this.state.training_days.filter(day => day > today - 14 && day <= today).length;
  }

  public get regular(): boolean {
    return this.hasMembership && this.attendance >= 4;
  }

  public record(day: number): void {
    const days = this.state.training_days;
    if (!days.includes(day)) this.state.training_days = [...days.filter(previous => previous > day - 14), day];
  }

  /** 多伦在工作日放学后、休息日白天才可能来训练。 */
  private get dorenCanVisit(): boolean {
    return C.npc.Doren?.init === 1 && C.npc.Doren.state === 'active' && Time.hour >= (Time.schoolDay ? 16 : 10) && Time.hour < 20;
  }

  /** 首次在合适时段进入训练区时决定当天是否遇见多伦。 */
  public rollDorenVisit(): void {
    const gym = this.state;
    if (!this.hasPass || !this.dorenCanVisit || gym.doren_checked_day === Time.days) return;
    gym.doren_checked_day = Time.days;
    gym.doren_present = Random.current.unit() < 0.5;
  }

  public get dorenPresent(): boolean {
    const gym = this.state;
    return this.hasPass && this.dorenCanVisit && gym.doren_checked_day === Time.days && gym.doren_present;
  }

  /** 聊天与陪练共用每日次数，陪练也占用一次正常锻炼额度。 */
  public meetDoren(train: boolean): boolean {
    const gym = this.state;
    if (!this.dorenPresent || gym.doren_interaction_day === Time.days || V.exposed > 0) return false;
    if (train && !this.ready) return false;
    gym.doren_interaction_day = Time.days;
    if (train) gym.sessions_today++;
    return true;
  }

  public activate(plan: GymPlan): void {
    const gym = this.state;
    if (plan === 'visit') {
      gym.ticket_day = this.day;
      return;
    }
    gym.membership = plan;
    if (plan === 'lifetime') {
      gym.expires_at = 0;
      return;
    }
    const expiry = new DateTime(Time.date);
    if (plan === 'week') expiry.addDays(7);
    else if (plan === 'month') expiry.addMonths(1);
    else expiry.addYears(1);
    gym.expires_at = expiry.timeStamp;
  }

  public openLocker(): void {
    // 原版衣柜界面按 $wardrobe_location 读写衣物，健身房使用独立的储物柜。
    Wardrobe.open('deadwood_gym', lanSwitch('Gym locker', '健身房储物柜'), 8, false);
  }
}
