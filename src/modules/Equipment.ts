import Hands from './Equipment/Hands';
import TempleWeapons from './Equipment/TempleWeapons';

export default class Equipment {
  public readonly hands: Hands;
  public readonly templeWeapons = new TempleWeapons();

  public constructor(private readonly core: typeof maplebirch) {
    this.hands = new Hands(core);
  }

  public preInit(): void {
    this.core.on(':variable', () => this.hands.setup());
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Equipment: Equipment;
  }
}
