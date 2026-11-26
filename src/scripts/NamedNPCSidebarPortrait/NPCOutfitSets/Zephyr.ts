import { wrap } from '../../../compat/Framework';
import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

export default function (maplebirch: MaplebirchCore): void {
  wrap(
    maplebirch,
    'npcClothesType',
    function (next) {
      const [npc, type] = this.args;
      // 框架可能先补了默认候选，原版首次选衣仍需要船长套装在列表里。
      if (npc?.nam === 'Zephyr' && type === 'Zephyr') npc.outfits?.pushUnique('Zephyr');
      return next();
    },
    'storyinit'
  );
}
