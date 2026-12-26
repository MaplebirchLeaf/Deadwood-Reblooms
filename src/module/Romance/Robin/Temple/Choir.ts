import type RobinTemple from '../Temple';

export default class Choir {
  public constructor(private readonly temple: RobinTemple) {}

  public eligible(minutes: number): boolean {
    if (!this.temple.duty.ready || V.Romance.robin.temple.choir || C.npc.Robin.love < 20) return false;
    if (!['monk', 'priest'].includes(V.temple_rank) || maplebirch.npc.Schedule.get('Robin').location !== 'temple') return false;
    const end = new DateTime(Time.date).addMinutes(minutes);
    return Time.hour >= 7 && end.hour < 20 && this.temple.jordanFree(end) && (!minutes || (this.temple.fits(minutes, end) && this.temple.robin.schedule.temple(end)));
  }

  public get practice(): boolean {
    const state = V.Romance.robin.temple;
    return this.temple.duty.ready && state.choir && state.choir_day !== Time.days;
  }

  // 弥撒按入场时的同席者判断，轮值才逐小时查地点。
  public get mass(): boolean {
    const state = V.Romance.robin.temple;
    return this.temple.duty.ready && state.choir && state.mass.day === Time.days && state.mass.robin;
  }
}
