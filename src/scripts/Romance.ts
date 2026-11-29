import Phone from './Romance/Phone';
import Kylar from './Romance/Kylar';
import LostLamb from './Romance/Kylar/LostLamb';
import Robin from './Romance/Robin';
import SharedDream from './Romance/Robin/Temple/SharedDream';
import Sydney from './Romance/Sydney';
import Whitney from './Romance/Whitney';

export default function Romance(maplebirch: typeof window.maplebirch): void {
  // 梦境恢复不依赖模块开关，其他挂点只在启用时安装。
  LostLamb(maplebirch);
  SharedDream(maplebirch);
  if (!maplebirch.get('Romance')) return;
  Phone(maplebirch);
  Sydney(maplebirch);
  Robin(maplebirch);
  Whitney(maplebirch);
  Kylar(maplebirch);
}
