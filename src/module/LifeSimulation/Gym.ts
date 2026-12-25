import Coach from './Gym/Coach';
import Partners from './Gym/Partners';

export type GymPlan = 'visit' | 'week' | 'month' | 'lifetime';
export type GymPartner = 'Whitney' | 'Mason' | 'Robin';
export interface GymState {
  ticket_day: number;
  membership: Exclude<GymPlan, 'visit'> | 'none';
  expires_at: number;
  sessions_today: number;
  activity: '' | 'weights' | 'run' | 'stretch' | 'deck-run';
  doren_checked_day: number;
  doren_present: boolean;
  doren_interaction_day: number;
  training_days: number[];
  partners: {
    day: number;
    visitor: GymPartner | '';
    trained_day: number;
  };
}

export default class Gym {
  public readonly coach = new Coach(this);
  public readonly partners = new Partners(this);
  public readonly minutes = { weights: 60, run: 30, stretch: 20, 'deck-run': 30 } as const;

  public constructor(
    public readonly core: typeof maplebirch,
    public readonly fees: Record<Exclude<GymPlan, 'visit'>, { price: number; name: [string, string] }>
  ) {}

  public preInit(): void {
    // 只在原版确实跨日时清除到期卡，读档时直接按保存的到期时间判断入场资格。
    this.core.dynamic.Time.add('onDay', ':deadwood-reblooms-gym-membership', {
      exact: true,
      action: () => {
        const gym = V.LifeSimulation.gym;
        gym.ticket_day = -1;
        gym.sessions_today = 0;
        if (gym.membership !== 'none' && gym.membership !== 'lifetime' && gym.expires_at <= Time.date.timeStamp) {
          gym.membership = 'none';
          gym.expires_at = 0;
        }
      }
    });
  }

  public get day(): number {
    return Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay);
  }

  public get hasPass(): boolean {
    return this.hasMembership || V.LifeSimulation.gym.ticket_day === this.day;
  }

  public get hasMembership(): boolean {
    const gym = V.LifeSimulation.gym;
    return gym.membership === 'lifetime' || (gym.membership !== 'none' && gym.expires_at > Time.date.timeStamp);
  }

  public get entry(): string {
    if (this.core.get('LifeSimulation')!.testing) return '';
    if (Time.hour < 6 || Time.hour >= 22) return lanSwitch('The gym is open from 06:00 to 22:00.', '健身房在 06:00–22:00 开放。');
    if (V.exposed > 0) return lanSwitch('Get dressed before training.', '先穿好衣服再锻炼。');
    if (!this.hasPass) return lanSwitch('You need a ticket or a valid membership to train.', '凭单次票或有效会员卡入场。');
    return '';
  }

  public get canConsult(): boolean {
    return V.location === 'deadwood_reblooms_gym' && !this.entry && V.combat !== 1 && V.stress < V.stressmax;
  }

  public blocked(activity?: keyof Gym['minutes'] | ''): string {
    if (activity !== undefined && !Object.hasOwn(this.minutes, activity)) return lanSwitch('Choose a workout from the training menu.', '请先从训练菜单选一项。');
    if (this.core.get('LifeSimulation')!.testing) return '';
    const entry = this.entry;
    if (entry) return entry;
    if (V.location !== 'deadwood_reblooms_gym' || V.combat === 1 || V.possessed || V.eventforced || V.nextPassage || V.nextPassageCheck || V.statFreeze || V.frozenValues || V.replayScene)
      return lanSwitch('You cannot start a workout here right now.', '你现在不能在这里开始训练。');
    if (V.LifeSimulation.gym.sessions_today >= 3) return lanSwitch('You have already trained three times today.', '你今天已经练过三次了。');
    if (window.pcAreArmsBound('both')) return lanSwitch('You cannot train with both arms bound.', '双臂绑着，没法锻炼。');
    if (V.stress >= V.stressmax) return lanSwitch('You feel too overwhelmed to train right now.', '你压力太大，现在练不下去。');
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
    return V.LifeSimulation.gym.training_days.filter(day => day > today - 14 && day <= today).length;
  }

  public get regular(): boolean {
    return this.hasMembership && this.attendance >= 4;
  }

  public complete(activity: Exclude<GymState['activity'], ''>, end: number): boolean {
    if (Time.date.timeStamp < end || V.nextPassage || V.nextPassageCheck || V.combat || V.possessed || V.statFreeze || V.frozenValues || V.replayScene) return false;
    const gym = V.LifeSimulation.gym;
    gym.sessions_today++;
    if (gym.training_days.at(-1) !== this.day) {
      gym.training_days = [...gym.training_days.filter(day => day > this.day - 14 && day < this.day), this.day];
      if (gym.training_days.at(-7) === this.day - 6) this.core.SugarCube.Wikifier.wikifyEval('<<earnFeat "Deadwood Reblooms No Days Off">>');
    }
    if (activity !== 'stretch') this.core.get('LifeSimulation')!.bodyGrowth.train();
    return true;
  }

  /** 多伦在工作日放学后、休息日白天才可能来训练。 */
  private get dorenCanVisit(): boolean {
    return C.npc.Doren?.init === 1 && C.npc.Doren.state === 'active' && !isInPark('doren') && ((Time.hour >= 17 && Time.hour < 20) || (!Time.schoolDay && Time.hour >= 10 && Time.hour < 16));
  }

  /** 首次在合适时段进入训练区时决定当天是否遇见多伦。 */
  public rollDorenVisit(): void {
    const gym = V.LifeSimulation.gym;
    if (!this.hasPass || !this.dorenCanVisit || gym.doren_checked_day === this.day) return;
    gym.doren_checked_day = this.day;
    gym.doren_present = maplebirch.get('DeadwoodReblooms')!.random.int(0, 1) === 1;
  }

  /** 16:00 多伦在公寓，晚间只练到 20:00。 */
  public available(minutes: number): boolean {
    const gym = V.LifeSimulation.gym;
    return (
      this.canConsult &&
      this.dorenCanVisit &&
      gym.doren_checked_day === this.day &&
      gym.doren_present &&
      gym.doren_interaction_day !== this.day &&
      Time.secondsSinceMidnight + minutes * TimeConstants.secondsPerMinute <= (Time.hour < 16 ? 16 : 20) * TimeConstants.secondsPerHour
    );
  }

  /** 聊天与陪练共用每日次数，陪练也占用一次正常锻炼额度。 */
  public meetDoren(minutes: 10 | 25 | 30): boolean {
    const gym = V.LifeSimulation.gym;
    if (!this.available(minutes) || (minutes > 10 && this.blocked())) return false;
    gym.doren_interaction_day = this.day;
    return true;
  }

  public activate(plan: GymPlan): void {
    const gym = V.LifeSimulation.gym;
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
    else expiry.addMonths(1);
    gym.expires_at = expiry.timeStamp;
  }

  public openLocker(): void {
    // 原版衣柜界面按 $wardrobe_location 读写衣物，健身房使用独立的储物柜。
    V.wardrobe_location = 'deadwood_reblooms_gym';
    V.wardrobes[V.wardrobe_location] ??= {
      ...Object.fromEntries(setup.clothes_all_slots.map((slot: string) => [slot, []])),
      name: lanSwitch('Gym locker', '健身房储物柜'),
      space: 8,
      shopSend: false,
      unlocked: true,
      isolated: true,
      transfer: true,
      locationRequirement: []
    };
  }
}
