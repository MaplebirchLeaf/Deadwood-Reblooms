import Hands from './Equipment/Hands';
import Carry, { type CarryState } from './Equipment/Carry';
import Phone, { type PhoneState } from './Equipment/Phone';
import TempleWeapons from './Equipment/TempleWeapons';
import Module from './Module';

export interface EquipmentState extends CarryState {
  phone: PhoneState;
}

export default class Equipment extends Module {
  public readonly hands = new Hands(this.core);
  public readonly carry = new Carry(this.core, this.hands);
  public readonly phone = new Phone(this.core, this.carry);
  public readonly templeWeapons = new TempleWeapons();

  public constructor(core: typeof maplebirch) {
    super(core, 'Equipment', { pockets: [], phone: Phone.defaults });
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
