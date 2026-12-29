import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/Equipment.yaml';
import Carry, { type CarryState } from './Equipment/Carry';
import Hands from './Equipment/Hands';
import Phone, { type PhoneState } from './Equipment/Phone';
import Debug from './Equipment/Debug';

export interface EquipmentState extends CarryState {
  phone: PhoneState;
}

export default class Equipment implements Module {
  public readonly hands = new Hands();
  public readonly carry: Carry;
  public readonly phone: Phone;
  public readonly debug = new Debug(this);

  public constructor(private readonly core: typeof maplebirch) {
    this.carry = new Carry(core, this.hands);
    this.phone = new Phone(this.carry);
  }

  public preInit(): void {
    const defaults = this.core.yaml.load(yaml) as EquipmentState;
    this.core.on(':variable', () => {
      this.core.utils.fill(V, { Equipment: defaults });
      this.hands.refresh();
    });
    this.debug.register();
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Equipment: Equipment;
  }
}
