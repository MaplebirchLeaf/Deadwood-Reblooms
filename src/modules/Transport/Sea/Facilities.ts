import type Sea from '../Sea';

export default class Facilities {
  public constructor(private readonly sea: Sea) {}

  public get open(): boolean {
    return !!this.sea.state.liner && this.sea.free;
  }

  public get poolOpen(): boolean {
    return !!this.sea.state.liner && this.sea.calm && Time.hour >= 8 && Time.hour < 22;
  }

  public get swimwear(): boolean {
    const { over_upper, over_lower, upper, lower, under_upper, under_lower } = V.worn;
    if (!over_upper.type.includes('naked') || !over_lower.type.includes('naked')) return false;
    const top = upper.type.includes('naked') ? under_upper.type : upper.type;
    const bottom = lower.type.includes('naked') ? under_lower.type : lower.type;
    return bottom.includes('swim') && (top.includes('swim') || (top.includes('naked') && (bottom.includes('overalls') || V.player.gender_appearance === 'm')));
  }

  public get canSwim(): boolean {
    return this.open && this.poolOpen && this.swimwear && this.sea.canDoDaily('pool') && V.tiredness < C.tiredness.max;
  }

  public swim(): boolean {
    if (!this.canSwim) return false;
    this.sea.markDaily('pool');
    return true;
  }

  public get partner(): string | undefined {
    const name = this.sea.companion;
    if (!this.open || (name === 'Robin' && C.npc.Robin.trauma >= 50)) return;
    return name;
  }
}
