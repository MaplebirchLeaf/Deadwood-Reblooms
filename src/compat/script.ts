import Base from './Base';
import Foodstuff from './Foodstuff';
import CDNPC from './CDNPC';
import DoLX from './DoLX';
import ImagePacks from './ImagePacks';
import RBE from './RBE';

maplebirch.once(':addon:prepare', () => {
  ImagePacks.register(maplebirch);
  Base.register(maplebirch);
  Foodstuff.register(maplebirch);
  if (maplebirch.get('NPCSidebarPortrait')) CDNPC.register(maplebirch);
  RBE.register(maplebirch);
  DoLX.register(maplebirch);
});
