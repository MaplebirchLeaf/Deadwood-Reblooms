import Brewing from './Countryside/Brewing';
import Eden from './Countryside/Eden';
import LakeMason from './Countryside/LakeMason';
import Orchard from './Countryside/Orchard';
import Remy from './Countryside/Remy';

export default function Countryside(maplebirch: typeof window.maplebirch): void {
  Remy(maplebirch);
  Orchard(maplebirch);
  Brewing(maplebirch);
  Eden(maplebirch);
  LakeMason(maplebirch);
}
