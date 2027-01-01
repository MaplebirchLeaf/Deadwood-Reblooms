import Base from './Base';
import DoLX from './DoLX';
import ImagePacks from './ImagePacks';

maplebirch.once(':addon:prepare', () => {
  ImagePacks(maplebirch);
  Base(maplebirch);
  DoLX();
});
