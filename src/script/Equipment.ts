import Phone from './Equipment/Phone';
import Model from './Equipment/Model';
import Carry from './Equipment/Carry';
import Effects from './Equipment/Effects';
import Recovery from './Equipment/Recovery';
import Wardrobe from './Equipment/Wardrobe';

export default function Equipment(core: typeof maplebirch): void {
  Wardrobe(core);
  Recovery(core);
  Effects(core);
  Model(core);
  Carry(core);
  Phone(core);
}
