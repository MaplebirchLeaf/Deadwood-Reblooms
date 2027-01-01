import Base from './Base';
import ImagePacks from './ImagePacks';

maplebirch.once(':addon:prepare', () => {
  ImagePacks(maplebirch);
  Base(maplebirch);
});
