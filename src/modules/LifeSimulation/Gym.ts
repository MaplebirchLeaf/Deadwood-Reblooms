import Random from '../DeadwoodReblooms/Random';
import Coach from './Gym/Coach';
import type { GymPlan } from '../constants/life-simulation';

export default class Gym {
  public readonly coach = new Coach(this);

  public constructor(private readonly core: typeof maplebirch) {}

  public preInit(): void {
    // 只在原版确实跨日时清除到期卡，读档时直接按保存的到期时间判断入场资格。
    this.core.dynamic.regTimeEvent('onDay', ':deadwood-reblooms-gym-membership', {
      exact: true,
      action: () => {
        const gym = this.state;
        gym.ticket_day = -1;
        gym.sessions_today = 0;
        gym.washed_today = false;
        if (gym.membership !== 'none' && gym.membership !== 'lifetime' && gym.expires_at <= Time.date.timeStamp) {
          gym.membership = 'none';
          gym.expires_at = 0;
        }
      }
    });
  }

  private get state() {
    return V.LifeSimulation.gym;
  }

  public get hasPass(): boolean {
    const gym = this.state;
    return gym.ticket_day === Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay) || gym.membership === 'lifetime' || (gym.membership !== 'none' && gym.expires_at > Time.date.timeStamp);
  }

  public get canTrain(): boolean {
    return V.location === 'deadwood_gym' && this.hasPass && Time.hour >= 6 && Time.hour < 22 && V.combat !== 1 && V.exposed <= 0 && V.stress < V.stressmax;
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
    if (train && (!this.canTrain || gym.sessions_today >= 3 || window.pcAreArmsBound('both'))) return false;
    gym.doren_interaction_day = Time.days;
    if (train) gym.sessions_today++;
    return true;
  }

  public activate(plan: GymPlan): void {
    const gym = this.state;
    if (plan === 'visit') {
      gym.ticket_day = Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay);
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
    const wardrobes = V.wardrobes as Record<string, Record<string, unknown>>;
    wardrobes.deadwood_gym ??= {
      face: [],
      feet: [],
      hands: [],
      handheld: [],
      handheld_left: [],
      head: [],
      legs: [],
      lower: [],
      neck: [],
      over_head: [],
      over_lower: [],
      over_upper: [],
      genitals: [],
      under_lower: [],
      under_upper: [],
      upper: [],
      unlocked: true,
      shopSend: false,
      transfer: true,
      isolated: true,
      locationRequirement: [],
      space: 8,
      name: lanSwitch('Gym locker', '健身房储物柜')
    };
    V.wardrobe_location = 'deadwood_gym';
  }
}
