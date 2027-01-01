import Base from './Base';
import CDNPC from './CDNPC';
import DoLX from './DoLX';
import ImagePacks from './ImagePacks';

maplebirch.once(':addon:prepare', () => {
  ImagePacks.register(maplebirch);
  Base.register(maplebirch);
  if (maplebirch.get('NPCSidebarPortrait')) CDNPC.register(maplebirch);
  DoLX.register(maplebirch);
});
