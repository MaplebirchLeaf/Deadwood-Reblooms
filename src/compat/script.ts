import Base from './Base';
import DoLX from './DoLX';
import ImagePacks from './ImagePacks';

maplebirch.once(':addon:prepare', () => {
  ImagePacks.register(maplebirch);
  Base.register(maplebirch);
  DoLX.register(maplebirch);
});
