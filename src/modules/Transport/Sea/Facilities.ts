import type Sea from '../Sea';

type Party = 'salon' | 'gala';

export default class Facilities {
  public readonly galaPrice = 50000;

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

  public get evening(): boolean {
    return this.open && this.sea.canDoDaily('ballroom_salon') && (Time.hour >= 17 || Time.hour < 2);
  }

  public get canGala(): boolean {
    return this.evening && V.money >= this.galaPrice && (!!this.sea.cruise || this.sea.companions.length >= 2);
  }

  public party(kind: Party): boolean {
    if (kind === 'gala' ? !this.canGala : !this.evening) return false;
    this.sea.markDaily('ballroom_salon');
    return true;
  }

  public get partner(): string | undefined {
    const name = this.sea.companion;
    if (!this.open || (name === 'Robin' && C.npc.Robin.trauma >= 50)) return;
    return name;
  }
}
