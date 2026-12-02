import Phone from './Romance/Phone';
import Kylar from './Romance/Kylar';
import LostLamb from './Romance/Kylar/LostLamb';
import Mason from './Romance/Mason';
import Remy from './Romance/Remy';
import Robin from './Romance/Robin';
import SharedDream from './Romance/Robin/Temple/SharedDream';
import Sydney from './Romance/Sydney';
import Whitney from './Romance/Whitney';
import Wren from './Romance/Wren';

export default function Romance(maplebirch: typeof window.maplebirch): void {
  // 梦境恢复不依赖模块开关，其他挂点只在启用时安装。
  LostLamb(maplebirch);
  SharedDream(maplebirch);
  const romance = maplebirch.get('Romance');
  if (!romance) return;
  maplebirch.tool.wrap(
    'relationshiptext',
    function (next) {
      const name = T.npc;
      if (!((name === 'Wren' && romance.wren.state) || (name === 'Mason' && romance.mason.state) || (name === 'Remy' && romance.remy.hasBond))) return next();
      new maplebirch.SugarCube.Wikifier(this.output, `<<= maplebirch.auto(_npc)>><<${name}relationshiptext>>`);
    },
    'storyinit'
  );
  Phone(maplebirch);
  Sydney(maplebirch);
  Robin(maplebirch);
  Whitney(maplebirch);
  Kylar(maplebirch);
  Remy(maplebirch);
  Mason(maplebirch);
  Wren(maplebirch);
}
