import Hands from './Equipment/Hands';
import TempleWeapons from './Equipment/TempleWeapons';

export default function Equipment(maplebirch: typeof window.maplebirch): void {
  Hands(maplebirch);
  TempleWeapons(maplebirch);
  maplebirch.tool.addTo('Footer', 'deadwood-reblooms-carry');
}
