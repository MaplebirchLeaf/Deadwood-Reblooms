class Whitney {
  public constructor(readonly core: typeof maplebirch) {}

  public preInit(): void {
    this.core.npc.Pregnancy.add('Whitney', { canBePregnant: true });
  }

  public get available(): boolean {
    return V.whitneyromance === 1 && ['active', 'rescued'].includes(C.npc.Whitney.state);
  }

  public reunite(): void {
    const state = V.Romance.whitney;
    if (state.rescued && state.aftercare_day >= 0) state.reunited = true;
  }

  public get recording() {
    const phone = this.core.get('Equipment')?.phone;
    return phone?.owned && phone.has('Whitney') ? phone.sms.thread('Whitney').find(message => message.topic === 'riff') : undefined;
  }

  /** 原版在清晨由惠特尼本人开门。约定按发信日期跨午夜，独立于每日互动的重置。 */
  public get soundcheck(): 'waiting' | 'due' | 'over' | undefined {
    if (!this.available || V.Romance.whitney.riff !== 'heard') return;
    const recording = this.recording;
    if (!recording || recording.sent_at > Time.date.timeStamp) return;
    const days = new DateTime(recording.sent_at).dayDifference(Time.date);
    if (days === 0 || (days === 1 && Time.hour < 6)) return 'waiting';
    return days === 1 && Time.hour < 8 ? 'due' : 'over';
  }
}

export default Whitney;
