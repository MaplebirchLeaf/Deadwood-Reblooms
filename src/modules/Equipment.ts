import Hands from './Equipment/Hands';
import Carry from './Equipment/Carry';
import TempleWeapons from './Equipment/TempleWeapons';
import Module from './Module';

export default class Equipment extends Module {
  public readonly hands = new Hands(this.core);
  public readonly carry = new Carry(this.core, this.hands);
  public readonly templeWeapons = new TempleWeapons();

  public constructor(core: typeof maplebirch) {
    super(core, 'Equipment', { pockets: [] });
  }

  public override preInit(): void {
    super.preInit();
    this.core.on(':variable', () => this.hands.setup());
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Equipment: Equipment;
  }
}
