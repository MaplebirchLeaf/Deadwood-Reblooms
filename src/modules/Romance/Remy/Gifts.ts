import Gifts from '../Gifts';
import type Remy from '../Remy';

export default class RemyGifts extends Gifts {
  public constructor(
    core: typeof maplebirch,
    private readonly remy: Remy
  ) {
    super(core, 'Remy', () => remy.available && !remy.inLabour && remy.state.last_gift_day !== Time.days && Time.hour * 60 + Time.minute + 5 < V.closinghour * 60);
  }

  public harvest(type: string): boolean {
    const orchard = this.core.get('Countryside')?.orchard;
    return !!orchard?.state.unlocked.farm && orchard.state.farm.some(tree => tree?.species === type && tree.harvests > 0);
  }

  public override give(type: string, fromFarm = false): boolean {
    if ((fromFarm && !this.harvest(type)) || !super.give(type)) return false;
    const state = this.remy.state;
    state.last_gift_day = state.last_meeting_day = Time.days;
    state.last_gift_type = type;
    state.gift_from_farm = fromFarm;
    return true;
  }

  public finish(): boolean {
    const state = this.remy.state;
    if (this.core.passage.title !== 'Deadwood Reblooms Remy Gift' || !this.remy.available || state.last_gift_day !== Time.days || state.gift_followup_day === Time.days) return false;
    state.gift_followup_day = Time.days;
    return true;
  }
}
