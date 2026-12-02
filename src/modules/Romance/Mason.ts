import Courtship from './Courtship';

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

  public get canGarden(): boolean {
    return this.ready && this.state?.together === true && V.location === 'home' && V.mason_pond === 5 && Time.dayState === 'dusk' && this.state.garden_day !== Time.days;
  }

  public get canPool(): boolean {
    return (
      this.ready &&
      this.state?.together === true &&
      V.location === 'pool' &&
      Time.schoolDay &&
      ((Time.hour === 14 && Time.minute >= 45) || (Time.hour === 15 && Time.minute <= 15)) &&
      this.state.pool_day !== Time.days
    );
  }

  public get canLake(): boolean {
    return this.ready && this.state?.together === true && V.location === 'lake' && !Weather.isFrozen('lake') && Time.dayState === 'dusk' && !V.daily.masonLake && this.state.lake_day !== Time.days;
  }

  public markVisit(place: 'garden' | 'pool' | 'lake'): boolean {
    const state = this.state;
    if (!this.ready || !state?.together) return false;
    if (place === 'garden') {
      if (!this.canGarden) return false;
      state.garden_day = Time.days;
      return true;
    }
    if (place === 'pool') {
      if (!this.canPool) return false;
      state.pool_day = Time.days;
      return true;
    }
    if (!this.canLake) return false;
    state.lake_day = Time.days;
    return true;
  }
}
