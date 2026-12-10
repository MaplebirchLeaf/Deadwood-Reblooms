import BlackWolf from './Romance/BlackWolf';
import Gwylan from './Romance/Gwylan';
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
  const alexTest =
    'C.npc.Alex.pregnancy.sample is true and playerIsPregnant() and !isPregnancyEnding() and (getPlayerPregnancy().donor is "Alex" or !knowsDonor(getPlayerPregnancy().pregnancyId, "pc"))';
  maplebirch.tool.inject({
    locationPassage: {
      'Hospital Foyer': [
        {
          srcmatch: /<<if (\(?C\.npc\.Alex\.pregnancy\.sample[^\r\n]+)>>(?=\s*<<procedureicon "paternity">>)/,
          to: '<<deadwood-reblooms-hospital-paternity-entry>><<if ($1) or _deadwood_hospital_sample>>',
          expected: 1
        }
      ],
      'Hospital Paternity Test': [{ src: '<<if C.npc.Alex.pregnancy.sample is true>>', to: `<<if ${alexTest}>>`, expected: 1 }]
    }
  });
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-paternity-links', passage: 'Hospital Paternity Test' });
  Sydney(maplebirch);
  Robin(maplebirch);
  Whitney(maplebirch);
  Kylar(maplebirch);
  Remy(maplebirch);
  Mason(maplebirch);
  Wren(maplebirch);
  BlackWolf(maplebirch);
  Gwylan(maplebirch);
}
