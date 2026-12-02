import Courtship from './Courtship';

type Place = 'garden' | 'pool' | 'lake';

export default class Mason extends Courtship {
  public constructor(core: typeof maplebirch) {
    super(core, 'Mason', [15, 25, 35]);
  }

  protected get here(): boolean {
    return V.location === 'lake' && !!V.mason_pond && !!V.daily.masonLake && Time.dayState === 'dusk';
  }

  public get canFollow(): boolean {
    return this.ready && V.passage === 'Mason Walk' && V.NPCList[0]?.fullDescription === 'Mason' && this.state?.story === 'open' && !this.state.followup;
  }

  public available(place: Place): boolean {
    const state = this.state;
    if (!this.ready || !state?.together || state[`${place}_day`] === Time.days || V.exposed > 0) return false;
    switch (place) {
      case 'garden':
        return V.location === 'home' && V.mason_pond === 5 && Time.dayState === 'dusk';
      case 'pool':
        return V.location === 'pool' && Time.schoolDay && ((Time.hour === 14 && Time.minute >= 45) || (Time.hour === 15 && Time.minute <= 15));
      case 'lake':
        return V.location === 'lake' && !Weather.isFrozen('lake') && Time.dayState === 'dusk' && !V.daily.masonLake;
    }
  }

  public visit(place: Place): boolean {
    const state = this.state;
    if (!state || !this.available(place)) return false;
    state[`${place}_day`] = Time.days;
    return true;
  }
}
