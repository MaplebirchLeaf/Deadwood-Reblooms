import Phone from './Countryside/Phone';
import Brewing from './Countryside/Brewing';
import LakeMason from './Countryside/LakeMason';
import Orchard from './Countryside/Orchard';
import Remy from './Countryside/Remy';

export default function Countryside(maplebirch: typeof window.maplebirch): void {
  Phone(maplebirch);
  Remy(maplebirch);
  Orchard(maplebirch);
  Brewing(maplebirch);
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-eden-range-link', passage: ['Eden Shoot', 'Eden Shoot First Focus', 'Eden Shoot Focus'] },
    { widget: 'deadwood-reblooms-eden-hunt-return', passage: 'Eden Hunt 3' }
  );
  LakeMason(maplebirch);
}
